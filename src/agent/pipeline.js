// The agent: app name or website in, shareable guide out.
// Runtime-neutral (only uses fetch), so it runs in the Cloudflare Worker and in Node scripts.
//
// emit({type:"step", id, label, status:"running"|"done"|"warn"|"error", detail})

import { search, extract } from "./tavily.js";
import { chatJSON } from "./groq.js";
import { pickOfficialDomain, chooseSources, relevantText, hostOf, rootDomain, knownHome, homeDomains } from "./sources.js";
import { FACTS_SYSTEM, factsUser, KIT_SYSTEM, kitUser, FACTS_SCHEMA, KIT_SCHEMA } from "./prompts.js";
import { validateInput, exactNameFilter, onDomain, enforceGrounding, confirmedScopes, MIN_CONFIRMED } from "./guardrails.js";
import { normalizeFacts, normalizeKit } from "./normalize.js";
import { labelGuide } from "./verify.js";
import { probeDiscovery, probeAuthorize, probeToken, probePage } from "./probe.js";
import { composioManaged, COMPOSIO_CALLBACKS, OWN_APP_REASONS } from "../data/composio.js";

// Structured input: throws InputError (safe to show) for anything that is not
// a short app name or a public website. See guardrails.js.
export function parseInput(input) {
  return validateInput(input);
}

export const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);

export async function generateGuide(input, env, emit = () => {}) {
  const t0 = Date.now();
  const { app, website } = validateInput(input);
  const step = (id, label, status, detail = "") => emit({ type: "step", id, label, status, detail });

  // 1. Search
  step("search", "Searching the web for the provider's OAuth docs", "running");
  const q = [
    `"${app}" developer docs register create OAuth app client ID redirect URI`,
    `"${app}" OAuth app review verification approval publish public distribution`,
    `"${app}" OAuth scopes list permissions`,
  ];
  // If we already know the provider's home domain, keep the searches on it.
  // If the user gave a website, search only that site.
  const home = website ? rootDomain(hostOf(website.startsWith("http") ? website : `https://${website}`)) : knownHome(app);
  const opts = home ? { includeDomains: homeDomains(home) } : {};
  const results = await Promise.all(q.map((query) => search(query, env.TAVILY_API_KEY, opts).catch(() => [])));
  const all = results.flat();
  // Guardrail: keep only results that contain the exact name typed.
  const flat = exactNameFilter(all, app, website);
  step("search", "Searching the web for the provider's OAuth docs", flat.length ? "done" : "error",
    `${all.length} results from 3 searches; ${flat.length} mention "${app}" exactly`);

  // 2. Pick sources
  step("sources", "Picking official sources", "running");
  const officialDomain = pickOfficialDomain(flat, website, app);
  const notFound = () => {
    step("sources", "Picking official sources", "error", "No official developer docs found");
    const guess = `${app.toLowerCase().replace(/\s+/g, "")}.com`;
    throw new Error(`We searched the web for "${app}" OAuth developer docs${website ? ` on ${website}` : ""} and found ${flat.length} result${flat.length === 1 ? "" : "s"} naming "${app}" exactly, but no official developer docs. ${app} may not offer OAuth apps (common for consumer apps such as browsers, ride-hailing or banking). If you meant a different product, or ${app} does offer OAuth apps, enter its website (for example ${guess}) so the agent searches only that site.`);
  };
  if (!flat.length || !officialDomain) notFound();
  let sources = chooseSources(flat, officialDomain);
  const missing = sources.filter((s) => !s.raw || s.raw.length < 500).map((s) => s.url);
  if (missing.length) {
    const got = await extract(missing, env.TAVILY_API_KEY).catch(() => []);
    for (const g of got) {
      const s = sources.find((x) => x.url === g.url.replace(/\/$/, "") || x.url === g.url);
      if (s && g.raw) s.raw = g.raw;
    }
  }
  sources = sources.filter((s) => (s.raw || s.snippet).length > 200);
  sources.forEach((s, i) => { s.id = i + 1; if (!s.raw) s.raw = s.snippet; });
  const nOff = sources.filter((s) => s.official).length;
  if (!nOff) notFound(); // never write a guide from unofficial pages alone
  step("sources", "Picking official sources", nOff ? "done" : "warn",
    `${sources.length} pages (${nOff} official on ${officialDomain || "unknown domain"})`);

  // 3. Read: keep the relevant paragraphs only
  step("read", "Reading pages and keeping the OAuth-relevant parts", "running");
  // Groq free tier: 8,000 tokens per minute per model, counting the prompt AND
  // the reserved answer. ~8,500 chars of source text (~2.2k tokens) + rules +
  // a 4k-token answer keeps one request under that cap.
  const budget = Math.floor(8500 / Math.max(sources.length, 1));
  for (const s of sources) s.text = relevantText(s.raw, budget) || s.snippet;
  const chars = sources.reduce((n, s) => n + s.text.length, 0);
  step("read", "Reading pages and keeping the OAuth-relevant parts", "done", `${Math.round(chars / 1000)}k characters passed to the model`);

  // 4. Write facts with quotes
  step("write", "Writing the guide (gpt-oss on Groq)", "running");
  const facts = await chatJSON({
    system: FACTS_SYSTEM,
    user: factsUser({ app, officialDomain, sources }),
    key: env.GROQ_API_KEY,
    model: env.GROQ_MODEL || "openai/gpt-oss-120b",
    fallbackModel: env.GROQ_FALLBACK_MODEL || "openai/gpt-oss-20b",
    onNote: (n) => step("write", "Writing the guide (gpt-oss on Groq)", "running", n),
    schema: FACTS_SCHEMA, schemaName: "oauth_guide",
  });
  const guide = normalizeFacts(facts.json);
  // Guardrail: the model itself says the sources are not about this app.
  if (!guide.found) {
    // Two cases: the pages are the provider's own (so it likely has no OAuth apps), or they are about something else.
    const ownPages = sources.some((x) => x.official);
    step("write", "Writing the guide (gpt-oss on Groq)", "error", ownPages ? "Official pages don't describe OAuth apps" : "Sources are about a different product");
    throw new Error(ownPages
      ? `We searched ${officialDomain} for "${app}" and read ${sources.filter((x) => x.official).length} of its official pages. None describe OAuth app setup for developers, so ${app} probably doesn't offer OAuth apps; no guide was made rather than guess. If you meant a different product named "${app}", enter that product's website instead.${guide.found_reason ? ` Agent's note: ${guide.found_reason}` : ""}`
      : `The pages found are about a different product, not "${app}"${guide.found_reason ? ` (${guide.found_reason})` : ""}. If "${app}" offers OAuth apps, enter its website instead.`);
  }
  step("write", "Writing the guide (gpt-oss on Groq)", "done", `model ${facts.model}`);

  // 5a. Live tests
  step("test", "Testing OAuth endpoints live", "running");
  const ep = guide.endpoints;
  // Guardrail: live tests only call URLs on the provider's own domains.
  const skipped = [];
  for (const k of ["authorize_url", "token_url", "console_url"]) {
    if (ep[k] && !onDomain(ep[k], officialDomain)) { skipped.push({ what: `Skipped ${k.replace("_url", "")} URL`, url: ep[k], ok: null, at: new Date().toISOString(), result: "Not on the provider's official domain, so it was not called" }); ep[k] = undefined; }
  }
  const tests = (await Promise.all([
    officialDomain ? probeDiscovery(officialDomain) : null,
    probeAuthorize(ep.authorize_url),
    probeToken(ep.token_url),
    probePage(ep.console_url),
  ])).filter(Boolean).concat(skipped);
  // If discovery found real endpoints the model missed or got wrong, test those too.
  const disc = tests.find((t) => t.what.startsWith("OAuth discovery") && t.ok);
  if (disc?.data) {
    if (disc.data.authorization_endpoint && disc.data.authorization_endpoint !== ep.authorize_url && onDomain(disc.data.authorization_endpoint, officialDomain)) {
      tests.push(await probeAuthorize(disc.data.authorization_endpoint));
      if (ep.authorize_url) guide.uncertain.push(`Docs-derived authorize URL (${ep.authorize_url}) differs from the discovery document (${disc.data.authorization_endpoint}).`);
      ep.authorize_url = ep.authorize_url || disc.data.authorization_endpoint;
    }
    delete disc.data;
  }
  const passed = tests.filter((t) => t.ok).length;
  step("test", "Testing OAuth endpoints live", passed ? "done" : "warn", `${passed}/${tests.length} checks passed`);

  // 5b. Check every quote against the page text
  step("verify", "Checking every claim against its source", "running");
  labelGuide(guide, sources, tests);
  // Guardrail: drop unbacked claims, compute difficulty/wait/summary from what is left.
  enforceGrounding(guide, officialDomain);
  const c = guide.evidence_counts;
  if (guide.confirmed < MIN_CONFIRMED) {
    step("verify", "Checking every claim against its source", "error", `Only ${guide.confirmed} confirmed facts`);
    const onFallback = facts.model === (env.GROQ_FALLBACK_MODEL || "openai/gpt-oss-20b");
    throw new Error(`Only ${guide.confirmed} facts about "${app}" could be confirmed on official pages (minimum ${MIN_CONFIRMED}), so no guide was published.` +
      (onFallback ? ` The main AI model was at its usage limit, so the smaller backup model wrote this attempt; try again later for a better result.` : ` Try its developer website, e.g. developers.${officialDomain}.`));
  }
  step("verify", "Checking every claim against its source", "done",
    `${c.tested} tested, ${c.sourced} sourced, ${c.unofficial} unofficial; ${c.unverified} unconfirmed claims removed`);
  guide.confirmed_scopes = confirmedScopes(guide);

  // 6. Kit
  step("kit", "Drafting your copy-paste kit", "running");
  let kit = null;
  try {
    const k = await chatJSON({
      system: KIT_SYSTEM,
      user: kitUser({ app, guide, callback: COMPOSIO_CALLBACKS.current }),
      key: env.GROQ_API_KEY,
      model: env.GROQ_KIT_MODEL || env.GROQ_FALLBACK_MODEL || "openai/gpt-oss-20b",
      fallbackModel: env.GROQ_MODEL || "openai/gpt-oss-120b",
      maxTokens: 1500,
      schema: KIT_SCHEMA, schemaName: "oauth_kit",
    });
    kit = normalizeKit(k.json);
    step("kit", "Drafting your copy-paste kit", "done");
  } catch (e) {
    step("kit", "Drafting your copy-paste kit", "warn", "Skipped: " + e.message);
  }

  const managed = composioManaged(app);
  return {
    slug: slugify(app),
    app,
    website: website || officialDomain,
    kind: "auto",
    generated_at: new Date().toISOString(),
    duration_s: Math.round((Date.now() - t0) / 1000),
    ...guide,
    guardrails: { exact_name: app, official_domain: officialDomain, min_confirmed: MIN_CONFIRMED },
    composio: {
      managed,
      own_app_when: OWN_APP_REASONS,
      callback: COMPOSIO_CALLBACKS,
    },
    kit,
    tests,
    sources: sources.map(({ id, url, title, official }) => ({ id, url, title, official })),
  };
}
