// Code, not the model, decides each fact's evidence label.
// A fact cites { s: sourceId, quote: "exact words" }. We look for the quote in
// the full fetched page text.
//   tested      - a live test with ok:true covers the fact's URL
//   sourced     - quote found on an official page
//   unofficial  - quote found on a non-official page
//   unverified  - no cite, unknown source, quote not found, or the quote is
//                 real but does not mention what the claim is about

function norm(s) {
  return (s || "")
    .toLowerCase()
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1") // markdown links -> text
    .replace(/[*_`#>|~\\]/g, " ")
    .replace(/[“”‘’"']/g, "")
    .replace(/[‐-―]/g, "-")
    .replace(/\s+/g, " ")
    .replace(/ ([.,;:!?)])/g, "$1")
    .trim();
}

// A quote with "..." is several fragments; every fragment of 12+ characters
// must be found, and the weakest fragment decides the result.
export function quoteMatch(quote, pageText) {
  const parts = String(quote || "").split(/\.\.\.|…/).map((p) => p.trim()).filter((p) => norm(p).length >= 12);
  if (parts.length > 1) {
    const r = parts.map((p) => matchOne(p, pageText));
    return r.includes("none") ? "none" : r.includes("partial") ? "partial" : "exact";
  }
  return matchOne(quote, pageText);
}

function matchOne(quote, pageText) {
  const q = norm(quote);
  if (q.length < 12) return "none";
  const page = norm(pageText);
  if (page.includes(q)) return "exact";
  // Partial: share of 6-word windows from the quote that appear in the page.
  const w = q.split(" ");
  if (w.length < 8) return "none";
  let hit = 0, total = 0;
  for (let i = 0; i + 6 <= w.length; i += 2) {
    total++;
    if (page.includes(w.slice(i, i + 6).join(" "))) hit++;
  }
  return total && hit / total >= 0.6 ? "partial" : "none";
}

const STOP = new Set(("about after again their there these those which while where would could should " +
  "every other using within without before being shall needs needed must your yours this that with from " +
  "have will into when than then them they what only also more most such each some very just make").split(" "));
const stems = (s) => new Set(norm(s).split(/[^a-z0-9]+/).filter((w) => w.length >= 5 && !STOP.has(w)).map((w) => w.slice(0, 5)));

// Does the quote talk about the same thing as the claim? A real quote that
// shares no meaningful word with the claim is not support for it.
export function quoteRelevant(claimText, quote) {
  const c = stems(claimText);
  if (!c.size) return true;
  for (const w of stems(quote)) if (c.has(w)) return true;
  return false;
}

const claimOf = (it) => [it.title, it.detail, it.item, it.problem, it.fix, it.need, it.effect,
  it.why, it.notes, it.approval_wait, ...(it.scopes || [])].filter(Boolean).join(" ");

export function labelCite(cite, sourcesById, testedUrls, itemUrl, claimText = "") {
  if (itemUrl && testedUrls.has(itemUrl)) return { ev: "tested" };
  if (!cite || !cite.quote) return { ev: "unverified", why: "No source quote given" };
  const src = sourcesById.get(Number(cite.s));
  if (!src) return { ev: "unverified", why: "Cited source does not exist" };
  let m = quoteMatch(cite.quote, src.raw);
  let used = src, moved = false;
  if (m === "none") {
    // Models often give the wrong source number. Look on the other fetched
    // pages (official first) and correct the citation if the quote is there.
    const others = [...sourcesById.values()].filter((x) => x !== src).sort((a, b) => Number(b.official) - Number(a.official));
    for (const o of others) {
      const mo = quoteMatch(cite.quote, o.raw);
      if (mo !== "none") { m = mo; used = o; moved = true; break; }
    }
  }
  if (m === "none") return { ev: "unverified", why: "Quote not found on any fetched page" };
  if (moved) cite.s = used.id;
  if (claimText && !quoteRelevant(claimText, cite.quote))
    return { ev: "unverified", why: "Quote is real but does not mention this claim" };
  return { ev: used.official ? "sourced" : "unofficial", match: m, ...(moved ? { why: `Model cited source ${src.id}; quote found on source ${used.id} (citation corrected)` } : {}) };
}

// Walk every cited item in the guide and attach its label.
export function labelGuide(guide, sources, tests) {
  const byId = new Map(sources.map((s) => [s.id, s]));
  // Only OAuth endpoint probes count. A console page loading is not a test.
  const testedUrls = new Set(tests.filter((t) => t.ok === true && !/console/i.test(t.what || "")).map((t) => t.url));
  const counts = { tested: 0, sourced: 0, unofficial: 0, unverified: 0 };
  const visit = (item) => {
    if (!item || typeof item !== "object") return;
    const r = labelCite(item.cite, byId, testedUrls, item.url, claimOf(item));
    item.ev = r.ev;
    if (r.why) item.ev_why = r.why;
    if (r.match) item.ev_match = r.match;
    counts[r.ev]++;
  };
  (guide.scope_tiers || []).forEach(visit);
  for (const t of ["today", "production"]) (guide.tracks?.[t]?.steps || []).forEach(visit);
  (guide.requirements || []).forEach(visit);
  (guide.blockers || []).forEach(visit);
  for (const c of guide.checklist || []) {
    if (c.answer === "not stated" && !c.cite?.quote) continue;
    const r = labelCite(c.cite, byId, testedUrls, null, `${c.q} ${c.detail}`);
    c.ev = r.ev; if (r.why) c.ev_why = r.why;
  }
  if (guide.difficulty) visit(guide.difficulty);
  if (guide.time) visit(guide.time);
  guide.evidence_counts = counts;
  return guide;
}
