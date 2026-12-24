// Builds the library guides (public/guides/<slug>.json) from data/reviewed.mjs.
//
// Labels are decided by code, never by hand:
//   tested      - the step links to an OAuth endpoint (authorize, token or discovery)
//                 that passed the live probe in docs/probe-results.json.
//                 Loading a console page is NOT counted as a test.
//   sourced     - the quote was found on the official page, fetched by this script.
//   unverified  - the item cites a quote that was not found on any fetched page.
//   advice      - the item has no quote: a practical tip from the doc-check.
//
// Guide kind:
//   reviewed     - a named person checked it (entry has reviewed_by).
//   doc-checked  - written in an AI review pass against official docs; quotes verified by code.
//
// Usage: node scripts/build-reviewed.mjs [--refetch]
// Needs TAVILY_API_KEY in .dev.vars (pages are cached in data/source-cache/, gitignored).
import { CHECKS, CHECKLISTS } from "../data/checklist.mjs";
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, unlinkSync } from "node:fs";
import { createHash } from "node:crypto";
import { GUIDES, REVIEWED_ON } from "../data/reviewed.mjs";
import { quoteMatch } from "../src/agent/verify.js";

const ROOT = new URL("../", import.meta.url);
const CACHE = new URL("data/source-cache/", ROOT);
const OUT = new URL("public/guides/", ROOT);
mkdirSync(CACHE, { recursive: true });
const refetch = process.argv.includes("--refetch");
const SHELL = 2000; // fewer characters than this = a JS shell, not the page

function devVar(name) {
  try {
    const m = readFileSync(new URL(".dev.vars", ROOT), "utf8").match(new RegExp(`^${name}\\s*=\\s*"?([^"\\r\\n]+)`, "m"));
    return m ? m[1].trim() : process.env[name];
  } catch { return process.env[name]; }
}
const TAVILY = devVar("TAVILY_API_KEY");

// ---------- fetch official pages (cached) ----------
const cacheFile = (url) => new URL(createHash("sha1").update(url).digest("hex").slice(0, 16) + ".json", CACHE);

async function tavilyExtract(urls) {
  const r = await fetch("https://api.tavily.com/extract", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${TAVILY}` },
    body: JSON.stringify({ urls, extract_depth: "advanced", format: "markdown" }),
  });
  if (!r.ok) throw new Error(`Tavily extract HTTP ${r.status}`);
  const d = await r.json();
  return Object.fromEntries((d.results || []).map((x) => [x.url, x.raw_content || ""]));
}

async function plainFetch(url) {
  try {
    const r = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 (OAuth Runway doc-check)", Accept: "text/html,*/*" }, redirect: "follow" });
    if (!r.ok) return "";
    return (await r.text()).replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&rsquo;/g, "'").replace(/&quot;/g, '"');
  } catch { return ""; }
}

// JS-rendered pages (Airtable, Salesforce help) come back as empty shells; Tavily
// search returns the rendered text, so look the page up by its title on its own host.
async function tavilySearchPage(url, title) {
  if (!TAVILY) return "";
  try {
    const r = await fetch("https://api.tavily.com/search", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${TAVILY}` },
      body: JSON.stringify({ query: title, include_domains: [new URL(url).host], include_raw_content: "markdown", max_results: 5 }),
    });
    if (!r.ok) return "";
    const d = await r.json();
    const key = (u) => u.replace(/^https?:\/\//, "").replace(/\.md$/, "").replace(/\/$/, "");
    const hit = (d.results || []).find((x) => key(x.url) === key(url)) || (d.results || []).find((x) => key(x.url).split("?")[0] === key(url).split("?")[0]);
    return hit?.raw_content || "";
  } catch { return ""; }
}

async function loadPages(urls, titles = {}) {
  const pages = {};
  const need = [];
  for (const u of urls) {
    const f = cacheFile(u);
    const cached = existsSync(f) ? JSON.parse(readFileSync(f, "utf8")).text : null;
    if (!refetch && cached !== null && cached.length >= SHELL) pages[u] = cached;
    else need.push(u);
  }
  for (let i = 0; i < need.length; i += 10) {
    const batch = need.slice(i, i + 10);
    let got = {};
    if (TAVILY) { try { got = await tavilyExtract(batch); } catch (e) { console.warn("  extract failed:", e.message); } }
    for (const u of batch) {
      let text = got[u] || Object.entries(got).find(([k]) => k.replace(/\/$/, "") === u.replace(/\/$/, ""))?.[1] || "";
      const plain = await plainFetch(u);
      // Some doc sites (Airtable, Notion) also serve a markdown copy at <url>.md.
      const md = u.includes("?") ? "" : await plainFetch(u.replace(/\/$/, "") + ".md");
      if (md.length > 2000 && !/<html/i.test(md.slice(0, 500))) text = text ? `${text}\n\n${md}` : md;
      if (plain.length > 0) text = text ? `${text}\n\n${plain}` : plain; // both views: quotes can live in either
      if (text.length < SHELL) {
        const viaSearch = await tavilySearchPage(u, titles[u] || u);
        if (viaSearch.length > text.length) text = viaSearch;
      }
      pages[u] = text;
      writeFileSync(cacheFile(u), JSON.stringify({ url: u, fetched_at: new Date().toISOString(), text }));
    }
  }
  return pages;
}

// ---------- labelling ----------
const probes = JSON.parse(readFileSync(new URL("docs/probe-results.json", ROOT), "utf8"));
const ENDPOINT_CHECK = /^(Authorize endpoint|Token endpoint|OAuth discovery)/;
const bare = (u) => { try { const x = new URL(u); return (x.host + x.pathname).replace(/\/$/, ""); } catch { return ""; } };

function label(item, sources, pages, passedEndpoints, counts, stats) {
  if (!item) return item;
  const out = { ...item };
  if (item.url && passedEndpoints.has(bare(item.url))) {
    out.ev = "tested";
    out.ev_why = "The live probe of this endpoint passed (see Live tests).";
  } else if (item.cite?.quote) {
    const cited = sources.find((s) => s.id === Number(item.cite.s));
    const tryOn = (s) => (s && pages[s.url] ? quoteMatch(item.cite.quote, pages[s.url]) : "none");
    let m = tryOn(cited), on = cited;
    if (m === "none") for (const s of sources) { if (s === cited) continue; const r = tryOn(s); if (r !== "none") { m = r; on = s; break; } }
    if (m !== "none") {
      out.ev = "sourced";
      if (m === "partial") out.ev_match = "partial";
      if (on !== cited) { out.cite = { ...item.cite, s: on.id }; out.ev_why = `Quote found on source [${on.id}], not the one first cited.`; }
      stats.found++;
    } else {
      out.ev = "unverified";
      out.ev_why = cited && !pages[cited.url] ? "The source page could not be fetched, so the quote was not checked." : "The quote was not found on the fetched page (it may have changed, or loads with JavaScript).";
      stats.missing.push(item.cite.quote.slice(0, 70));
    }
    stats.cited++;
  } else {
    out.ev = "advice";
  }
  counts[out.ev] = (counts[out.ev] || 0) + 1;
  return out;
}

// ---------- Composio box ----------
const OWN_APP_WHEN = [
  "Your app name on the consent screen instead of Composio's",
  "Dedicated provider rate limits (the managed app is shared across Composio customers)",
  "Scopes outside the set Composio's app requests",
  "Connecting to a custom instance (for example a private Salesforce domain)",
];
const CALLBACK = {
  current: "https://backend.composio.dev/api/v3/toolkits/auth/callback",
  legacy: "https://backend.composio.dev/api/v1/auth-apps/add",
  note: "Composio's docs list both URLs. Use the exact redirect URI your Composio dashboard shows for the toolkit; it must match the provider console character for character.",
};
const NOT_MANAGED = new Set(["twitter"]);

function draftOf(slug) {
  const f = new URL(`out/library/${slug === "x" ? "twitter" : slug}.json`, ROOT);
  if (!existsSync(f)) return null;
  const d = JSON.parse(readFileSync(f, "utf8"));
  return { level: d.difficulty?.level, approval_wait: d.time?.approval_wait, removed: (d.unconfirmed || []).length, confirmed: d.confirmed ?? null, sources: (d.sources || []).length, generated_at: d.generated_at };
}

// ---------- build ----------
// Remove old library guides, but keep agent drafts (kind "auto") copied in from out/.
for (const f of readdirSync(OUT)) {
  if (!f.endsWith(".json") || f === "index.json") continue;
  const kind = (() => { try { return JSON.parse(readFileSync(new URL(f, OUT), "utf8")).kind; } catch { return null; } })();
  if (kind !== "auto") unlinkSync(new URL(f, OUT));
}
const allUrls = [...new Set(GUIDES.flatMap((g) => g.sources.map((s) => s.url)))];
console.log(`Fetching ${allUrls.length} official pages (cached ones are reused)...`);
const titles = Object.fromEntries(GUIDES.flatMap((g) => g.sources.map((s) => [s.url, s.title])));
const pages = await loadPages(allUrls, titles);
const accuracy = [];

for (const g of GUIDES) {
  const sources = g.sources.map((s, i) => ({ id: i + 1, url: s.url, title: s.title, official: true, fetched: (pages[s.url] || "").length >= SHELL }));
  const tests = (probes.results[g.probe] || []).map((t) => ({ ...t, what: t.what === "Developer console page" ? "Developer console page loads (not a test of registration)" : t.what }));
  const passed = new Set(tests.filter((t) => t.ok === true && ENDPOINT_CHECK.test(t.what)).map((t) => bare(t.url)));
  const counts = {}, stats = { cited: 0, found: 0, missing: [] };
  const L = (x) => label(x, sources, pages, passed, counts, stats);
  const track = (t, title) => t && { title, limits: t.limits, steps: (t.steps || []).map(L) };

  const managed = !NOT_MANAGED.has(g.composio);
  const tiers = (g.scope_tiers || []).map(L);
  const basicScopes = [...new Set(tiers.filter((t) => t.tier === "basic").flatMap((t) => t.scopes || []).filter((s) => !s.startsWith("(")))];
  const reviewed = Boolean(g.reviewed_by);
  const guide = {
    slug: g.slug, app: g.app, website: g.website,
    kind: reviewed ? "reviewed" : "doc-checked",
    reviewed_by: g.reviewed_by || null,
    reviewed_on: reviewed ? (g.reviewed_on || REVIEWED_ON) : null,
    review_note: reviewed ? (g.review_note || null) : null,
    checked_on: REVIEWED_ON,
    summary: `${g.level === "easy" ? "Easy" : g.level === "medium" ? "Medium" : "Hard"}. ${g.why}`,
    difficulty: { level: g.level, why: g.why },
    time: { hands_on: g.hands_on, hands_on_is_estimate: true, approval_wait: g.approval_wait, notes: "Setup effort is our estimate for filling in the forms; approval wait is what the provider's docs state." },
    scope_tiers: tiers,
    tracks: { today: track(g.today, "Build and test now"), production: track(g.production, "Go live for any user") },
    requirements: (g.requirements || []).map(L),
    blockers: (g.blockers || []).map(L),
    checklist: CHECKS.map((c) => ({ key: c.key, q: c.q, ...L(CHECKLISTS[g.slug]?.[c.key] || { answer: "not stated", detail: "Not checked yet." }) })),
    uncertain: g.uncertain || [],
    composio: { managed, own_app_when: OWN_APP_WHEN, callback: CALLBACK },
    kit: {
      form_values: [
        { field: "Redirect / callback URI", value: CALLBACK.current },
        ...(basicScopes.length ? [{ field: "Scopes that need no review", value: basicScopes.join(" ") }] : []),
      ],
    },
    tests,
    sources,
    evidence_counts: counts,
    quote_check: { cited: stats.cited, found: stats.found },
    agent_draft: draftOf(g.slug),
  };
  writeFileSync(new URL(`${g.slug}.json`, OUT), JSON.stringify(guide, null, 2) + "\n");
  accuracy.push({ slug: g.slug, app: g.app, level: g.level, agent_level: guide.agent_draft?.level ?? null, agent_removed: guide.agent_draft?.removed ?? null, quotes_cited: stats.cited, quotes_found: stats.found, quotes_missing: stats.missing, counts, unfetched: sources.filter((s) => !s.fetched).map((s) => s.url) });
  console.log(`${g.slug.padEnd(11)} ${guide.kind.padEnd(11)} quotes ${stats.found}/${stats.cited} found  ${JSON.stringify(counts)}${stats.missing.length ? `\n    missing: ${stats.missing.join(" | ")}` : ""}`);
}
writeFileSync(new URL("docs/accuracy-data.json", ROOT), JSON.stringify({ built_at: new Date().toISOString(), guides: accuracy }, null, 2) + "\n");
