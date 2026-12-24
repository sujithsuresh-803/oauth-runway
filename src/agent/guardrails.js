// Guardrails. Every rule here is enforced by code; none depends on the model
// choosing to behave. Four layers:
//   1. Input   - validateInput: what a visitor may type (and what we refuse)
//   2. Search  - exactNameFilter: results must contain the exact name typed
//   3. Network - isSafePublicUrl / onDomain: we only fetch public https URLs,
//                and live tests only hit the provider's own domains
//   4. Output  - enforceGrounding: claims without a verified quote are removed
//                from the guide; difficulty, wait and summary are computed by
//                code from confirmed facts only; too little evidence = no guide

import { hostOf, rootDomain, homeDomains, onHome } from "./sources.js";

// ---------- 1. Input ----------
const MAX_LEN = 60;
const MAX_WORDS = 5;
// App names are short: letters, digits, spaces and a few symbols (Monday.com, AT&T, Zoho CRM).
const ALLOWED = /^[\p{L}\p{N} .&+'’\-_()]+$/u;
const INJECTION = [
  /\b(ignore|disregard|forget|override)\b.{0,30}\b(instruction|prompt|rule|previous|above|system)/i,
  /\b(system prompt|you are now|act as|pretend|jailbreak|developer mode)\b/i,
  /<\s*\/?\s*(script|iframe|img|svg)/i,
  /\{\{|\}\}|```|\$\{/,
];

export class InputError extends Error {}

// Returns { app, website } or throws InputError with a message safe to show.
export function validateInput(input) {
  if (typeof input !== "string") throw new InputError("Enter an app name or website.");
  const raw = input.normalize("NFKC").trim();
  if (raw.length < 2) throw new InputError("Enter an app name or website (at least 2 characters).");
  if (raw.length > MAX_LEN) throw new InputError(`Keep it under ${MAX_LEN} characters: just the app name or its website.`);
  if (/[\r\n\t]/.test(raw)) throw new InputError("Enter a single app name or website, on one line.");
  if (INJECTION.some((re) => re.test(raw))) throw new InputError("That looks like an instruction, not an app name. Enter just the app name or website.");
  // Anything with a scheme, slash or port is a URL attempt and must be a safe public https URL.
  if (/:\/\/|\/|:\d/.test(raw)) {
    const url = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    if (!isSafePublicUrl(url)) throw new InputError("Enter a public https website (no internal, local or IP addresses).");
  }
  const looksUrl = /^(https?:\/\/)?[a-z0-9-]+(\.[a-z0-9-]+)+(:\d+)?(\/\S*)?$/i.test(raw);
  if (!looksUrl && !ALLOWED.test(raw)) throw new InputError("Use only letters, numbers, spaces and . & + - in the app name.");
  if (looksUrl) {
    const url = raw.startsWith("http") ? raw : `https://${raw}`;
    if (!isSafePublicUrl(url)) throw new InputError("Enter a public website (no internal, local or IP addresses).");
    const host = hostOf(url);
    const name = rootDomain(host).split(".")[0];
    return { app: name.charAt(0).toUpperCase() + name.slice(1), website: host };
  }
  const app = raw.replace(/\s+/g, " ");
  if (app.split(" ").length > MAX_WORDS) throw new InputError(`App names are short. Enter at most ${MAX_WORDS} words.`);
  return { app, website: "" };
}

// ---------- 2. Search ----------
// The exact name typed, as a whole word, case-insensitive. "Rapido" matches
// "Rapido Partner API" but not "Rivo" or "Rapidops".
export function nameRegex(app) {
  const esc = app.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "[\\s\\-_]*");
  return new RegExp(`(^|[^\\p{L}\\p{N}])${esc}($|[^\\p{L}\\p{N}])`, "iu");
}

// Keep only results that mention the exact name in the title, URL or text.
// When the user gave a website we searched that site only, so every result is kept.
export function exactNameFilter(results, app, website) {
  if (website) return results;
  const re = nameRegex(app);
  const urlTok = app.toLowerCase().replace(/[^a-z0-9]/g, "");
  const urlHasName = (u) => (u || "").toLowerCase().split(/[^a-z0-9]+/).includes(urlTok); // whole segment only
  return results.filter((r) =>
    re.test(r.title || "") || re.test((r.snippet || "") + " " + (r.raw || "").slice(0, 20000)) || urlHasName(r.url));
}

// ---------- 3. Network ----------
// Only public https URLs: no localhost, private IPs, internal names or credentials.
export function isSafePublicUrl(u) {
  let url;
  try { url = new URL(u); } catch { return false; }
  if (url.protocol !== "https:") return false;
  if (url.username || url.password) return false;
  if (url.port && url.port !== "443") return false;
  const h = url.hostname.toLowerCase();
  if (!h.includes(".") || h === "localhost" || /\.(local|localhost|internal|lan|home|corp|test|invalid)$/.test(h)) return false;
  if (/^\d+\.\d+\.\d+\.\d+$/.test(h) || h.includes(":") || /^\[/.test(h)) return false; // raw IPv4 / IPv6
  return true;
}

// Is this URL on the provider's own domain (or a known sibling)?
export function onDomain(u, officialDomain) {
  if (!officialDomain || !isSafePublicUrl(u)) return false;
  const h = hostOf(u);
  return Boolean(h) && onHome(u, officialDomain);
}

// ---------- 4. Output ----------
// Paid access is medium: it costs money but nobody has to approve you. Hard is for weeks of review or an audit.
const TIER_RANK = { basic: 0, sensitive: 1, restricted: 2, paid: 1, partner: 2 };
const LEVELS = ["easy", "medium", "hard"];
const CONFIRMED = new Set(["tested", "sourced"]);
export const MIN_CONFIRMED = 4;

// Wording that means the provider has to say yes before the app can serve other users.
export const REVIEW_QUOTE = /verif|review|approv|must request|request (a|an) [^.]{0,40}(client|access|credentials)|production access|extended quota|apply for (access|a)/i;

// A duration like "3-5 business days", "2 weeks", "a few days".
export const DURATION = /\b\d+(\.\d+)?\s*(-|–|to)?\s*\d*\s*(business\s+|working\s+)?(minute|hour|day|week|month)s?\b|\b(a|one|two|three|few|several|couple of)\s+(business\s+|working\s+)?(day|week|month)s?\b/i;

// Longest duration in a text, in days ("3-5 business days" -> 5, "up to 10 weeks" -> 70).
const UNIT_DAYS = { minute: 1 / 1440, hour: 1 / 24, day: 1, week: 7, month: 30 };
const WORD_NUM = { a: 1, one: 1, two: 2, three: 3, few: 3, several: 5, "couple of": 2 };
export function waitDays(text) {
  let max = 0;
  const s = String(text || "").toLowerCase();
  for (const m of s.matchAll(/(\d+(?:\.\d+)?)(?:\s*(?:-|–|to)\s*(\d+(?:\.\d+)?))?\s*(?:business\s+|working\s+)?(minute|hour|day|week|month)s?\b/g))
    max = Math.max(max, Number(m[2] || m[1]) * UNIT_DAYS[m[3]]);
  for (const m of s.matchAll(/\b(a|one|two|three|few|several|couple of)\s+(?:business\s+|working\s+)?(day|week|month)s?\b/g))
    max = Math.max(max, WORD_NUM[m[1]] * UNIT_DAYS[m[2]]);
  return max;
}
// Waits for optional extras (a marketplace listing, a directory entry) don't block going live.
const OPTIONAL_STEP = /optional|if you want|listing|marketplace|directory|featured/i;

const textOf = (it) => it.title || it.item || it.problem || it.need || "";

// Runs after verify.labelGuide. Mutates and returns the guide.
export function enforceGrounding(guide, officialDomain) {
  const unconfirmed = [];
  const keep = (list, kind) => (list || []).filter((it) => {
    if (it.ev === "unverified") { unconfirmed.push({ kind, text: textOf(it), why: it.ev_why || "No supporting quote" }); return false; }
    return true;
  });
  guide.scope_tiers = keep(guide.scope_tiers, "Scope");
  // A tier above "basic" changes the difficulty, so its quote must actually talk
  // about review, verification, plans or partners. Otherwise it is set to basic.
  const REVIEW_WORDS = /verif|review|approv|restricted|sensitive|security|assessment|audit|paid|plan|tier|pricing|partner|enterprise|premium|elevated|admin consent/i;
  for (const t of guide.scope_tiers) {
    if (t.tier !== "basic" && !REVIEW_WORDS.test(t.cite?.quote || "")) {
      t.tier_note = `Model said "${t.tier}", but its quote does not mention review or access limits; shown as basic.`;
      t.tier = "basic";
    } else if (t.tier === "restricted" && !/restricted|security assessment|casa|audit/i.test(t.cite?.quote || "")) {
      // "Hard" needs the quote to say restricted or security assessment; approval alone is medium.
      t.tier_note = `Model said "restricted", but its quote only mentions approval; shown as sensitive.`;
      t.tier = "sensitive";
    }
  }
  for (const t of ["today", "production"]) if (guide.tracks?.[t]) guide.tracks[t].steps = keep(guide.tracks[t].steps, "Step");
  guide.requirements = keep(guide.requirements, "Requirement");
  guide.blockers = keep(guide.blockers, "Blocker");

  // Checklist: an answer the agent could not back with a quote becomes "not stated".
  for (const c of guide.checklist || []) {
    if (c.answer === "not stated" && !c.cite?.quote) c.detail = "Not stated on the official pages the agent read.";
    if (c.answer !== "not stated" && !CONFIRMED.has(c.ev) && c.ev !== "unofficial") {
      c.answer = "not stated";
      c.detail = "The agent could not confirm this on official pages.";
      delete c.cite; delete c.ev; delete c.ev_why;
    }
  }

  // Links in steps must point at the provider's own site.
  for (const t of ["today", "production"]) for (const s of guide.tracks?.[t]?.steps || []) {
    if (s.url && !onDomain(s.url, officialDomain)) delete s.url;
  }

  // Difficulty is computed from confirmed facts, never taken from the model.
  const allSteps = [...(guide.tracks?.today?.steps || []), ...(guide.tracks?.production?.steps || [])];
  const confTiers = guide.scope_tiers.filter((t) => CONFIRMED.has(t.ev));
  // Partner-only scopes (a partner programme most apps never join) do not set the
  // headline difficulty when other confirmed tiers exist; the scope picker shows them.
  const headlineTiers = confTiers.some((t) => t.tier !== "partner") ? confTiers.filter((t) => t.tier !== "partner") : confTiers;
  const topTier = headlineTiers.reduce((a, t) => (!a || (TIER_RANK[t.tier] ?? 0) > (TIER_RANK[a.tier] ?? 0) ? t : a), null);
  const tierRank = topTier ? TIER_RANK[topTier.tier] ?? 0 : -1;
  // A provider step counts as a review only if its quote talks about review or approval,
  // and it is not an optional extra (Twitch: "Publish app (optional)" quoting the app-name rule).
  const reviewStep = allSteps.some((s) => s.owner === "provider" && CONFIRMED.has(s.ev)
    && REVIEW_QUOTE.test(s.cite?.quote || "") && !OPTIONAL_STEP.test(`${s.title} ${s.detail || ""}`));
  const reasons = [];
  let rank = -1;
  if (tierRank >= 0) { rank = tierRank; reasons.push(`highest confirmed scope tier is ${topTier.tier} (${(topTier.scopes || []).join(", ") || topTier.need})`); }
  if (reviewStep) { rank = Math.max(rank, 1); reasons.push("the docs confirm a provider review or approval step"); }
  // "Easy" needs proof. If any confirmed quote mentions review or verification,
  // it is at least medium; restricted scopes or a security assessment make it hard.
  const confChecks = (guide.checklist || []).filter((c) => CONFIRMED.has(c.ev));
  const confirmedQuotes = [...confTiers, ...allSteps, ...guide.requirements, ...guide.blockers, guide.time, ...confChecks]
    .filter((x) => x && CONFIRMED.has(x.ev)).map((x) => x.cite?.quote || "").join(" ");
  if (/restricted scope|security assessment|casa|third-party (security )?audit/i.test(confirmedQuotes) && rank < 2) {
    rank = 2; reasons.push("a confirmed quote mentions restricted scopes or a security assessment");
  } else if (REVIEW_QUOTE.test(confirmedQuotes) && rank < 1) {
    rank = 1; reasons.push("a confirmed quote mentions verification or review");
  }
  if (confChecks.some((c) => c.key === "cost" && c.answer === "yes") && rank < 1) {
    rank = 1; reasons.push("a confirmed quote says API access is paid");
  }
  // Time counts too: a confirmed, required wait of 2+ weeks is hard; days are at least medium.
  const waits = allSteps
    .filter((s) => s.owner === "provider" && CONFIRMED.has(s.ev) && DURATION.test(s.cite?.quote || "") && !OPTIONAL_STEP.test(`${s.title} ${s.detail || ""}`))
    .map((s) => waitDays(s.cite.quote));
  if (CONFIRMED.has(guide.time?.ev) && DURATION.test(guide.time?.cite?.quote || "") && !OPTIONAL_STEP.test(guide.time.approval_wait || "")) waits.push(waitDays(guide.time.cite.quote));
  const longest = Math.max(0, ...waits);
  if (longest >= 14 && rank < 2) { rank = 2; reasons.push(`a confirmed required wait of about ${Math.round(longest / 7)} weeks`); }
  else if (longest >= 1 && rank < 1) { rank = 1; reasons.push(`a confirmed required wait of about ${Math.round(longest)} days`); }
  if (rank < 0 && allSteps.some((s) => CONFIRMED.has(s.ev))) { rank = 0; reasons.push("confirmed steps are all self-serve and no confirmed quote mentions a review"); }
  const modelLevel = guide.difficulty?.level;
  guide.difficulty = {
    level: rank >= 0 ? LEVELS[rank] : "unknown",
    why: rank >= 0 ? `Computed from confirmed facts: ${reasons.join("; ")}.` : "Not enough confirmed facts to rate it.",
    computed: true,
    model_suggested: modelLevel || null,
  };

  // Wait times only if the confirmed quote itself states a duration.
  for (const st of allSteps) if (st.wait && !(CONFIRMED.has(st.ev) && DURATION.test(st.cite?.quote || ""))) delete st.wait;
  // Wait time only if a confirmed quote backs it; hands-on time is labelled an estimate.
  if (!CONFIRMED.has(guide.time?.ev) || (DURATION.test(guide.time.approval_wait || "") && !DURATION.test(guide.time.cite?.quote || ""))) {
    guide.time.approval_wait = "Not stated in official docs";
    guide.time.notes = "The agent could not confirm a review time from official pages.";
  }
  guide.time.hands_on_is_estimate = true;

  // Summary is assembled by code, not written by the model.
  guide.summary = `${guide.difficulty.level === "unknown" ? "Difficulty unknown" : cap(guide.difficulty.level)}. Approval wait: ${guide.time.approval_wait}. Built only from facts confirmed on official pages or by live tests.`;

  guide.unconfirmed = unconfirmed;
  const c = { tested: 0, sourced: 0, unofficial: 0 };
  const count = (it) => { if (it && c[it.ev] !== undefined) c[it.ev]++; };
  [...guide.scope_tiers, ...allSteps, ...guide.requirements, ...guide.blockers].forEach(count);
  guide.evidence_counts = { ...c, unverified: unconfirmed.length };
  guide.confirmed = c.tested + c.sourced;
  return guide;
}

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// Kit may only mention scopes that survived grounding.
export function confirmedScopes(guide) {
  return [...new Set((guide.scope_tiers || []).filter((t) => CONFIRMED.has(t.ev) || t.ev === "unofficial").flatMap((t) => t.scopes || []))];
}
