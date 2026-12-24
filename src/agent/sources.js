// Decide which pages are "official", pick the best sources, and cut each page
// down to the paragraphs that matter (keeps the model prompt small).

const THIRD_PARTY = [
  "medium.com", "stackoverflow.com", "reddit.com", "youtube.com", "dev.to", "nango.dev",
  "composio.dev", "pipedream.com", "zapier.com", "merge.dev", "paragon.so", "unified.to",
  "hashnode.dev", "linkedin.com", "quora.com", "wikipedia.org", "auth0.com", "postman.com",
];

// Free hosting domains: anyone can publish here, so a brand name in the
// subdomain (e.g. someone.github.io) does not make a page official.
const HOSTING = ["github.io", "gitlab.io", "vercel.app", "netlify.app", "pages.dev", "herokuapp.com",
  "readthedocs.io", "gitbook.io", "notion.site", "wordpress.com", "blogspot.com", "substack.com"];

// Old or versioned docs (e.g. /enterprise/2.16/, @3.0, /legacy/) rank lower than current ones.
export function looksOutdated(url) {
  return /enterprise(-server)?(@|\/)\d|\/\d+\.\d+(\.\d+)*\/|\b(legacy|deprecated|archive[sd]?)\b/i.test(url);
}

export function hostOf(url) {
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return ""; }
}

// Rough registrable domain: last two labels (three for co.uk-style suffixes).
export function rootDomain(host) {
  const p = host.split(".");
  if (p.length > 2 && /^(co|com|org|net|gov|ac)$/.test(p[p.length - 2])) return p.slice(-3).join(".");
  return p.slice(-2).join(".");
}

// Products whose developer docs live on a parent company's domain. The name
// alone would never point the agent there (Gmail docs are on google.com).
const BRAND_HOME = [
  [/^(gmail|google.*|youtube|gsuite|workspace)$/, "google.com"],
  [/^(outlook|microsoft.*|office ?365|onedrive|sharepoint|teams|excel|azure.*)$/, "microsoft.com"],
  [/^(jira|confluence|trello|bitbucket|atlassian)$/, "atlassian.com"],
  [/^(x|twitter|x ?\(twitter\))$/, "x.com"],
  [/^(instagram|whatsapp|facebook|messenger|meta)$/, "facebook.com"],
  [/^linkedin( api)?$/, "linkedin.com"],
  // Products whose developer docs live on the parent company's site.
  [/^(quickbooks( online)?|qbo|intuit|turbotax)$/, "intuit.com"],
  [/^(power ?bi|dynamics( 365)?|bing)$/, "microsoft.com"],
  [/^(google (drive|calendar|sheets|docs|analytics|ads)|gcp|firebase)$/, "google.com"],
];
// Extra domains that count as official for a home domain.
const SIBLINGS = { "x.com": ["twitter.com"], "google.com": ["googleapis.com"], "facebook.com": ["meta.com"], "microsoft.com": ["microsoftonline.com", "live.com", "azure.com"], "linkedin.com": ["learn.microsoft.com"] };
// A sibling that hosts many brands only counts for this brand's own section
// (LinkedIn's developer docs live under learn.microsoft.com/.../linkedin/).
const SCOPED = { "linkedin.com": { "learn.microsoft.com": /\/linkedin\// } };
export function onHome(url, officialDomain) {
  const h = hostOf(url);
  for (const d of homeDomains(officialDomain)) {
    if (!(h === d || h.endsWith("." + d))) continue;
    const scope = SCOPED[officialDomain]?.[d];
    if (!scope) return true;
    try { return scope.test(new URL(url).pathname.toLowerCase()); } catch { return false; }
  }
  return false;
}

export function knownHome(appName) {
  const a = (appName || "").toLowerCase().trim();
  for (const [re, d] of BRAND_HOME) if (re.test(a)) return d;
  return null;
}
export const homeDomains = (d) => (d ? [d, ...(SIBLINGS[d] || [])] : []);

function brandToken(domain) {
  return domain.split(".")[0].toLowerCase();
}

// Official domain: the website the developer typed, else the domain that ranks
// highest across the setup-docs search, ignoring known third-party sites.
export function pickOfficialDomain(results, website, appName) {
  if (website) return rootDomain(hostOf(website.startsWith("http") ? website : `https://${website}`));
  const home = knownHome(appName);
  if (home) return home;
  // Without a website or known home, only a domain whose name matches the app
  // can be "official". Otherwise a similar-named company (Rapido -> rivo.io)
  // would be passed off as the provider. No match = no official docs found.
  const tally = new Map();
  results.forEach((r, i) => {
    const d = rootDomain(hostOf(r.url));
    if (!d || THIRD_PARTY.some((t) => d.endsWith(t)) || HOSTING.some((h) => d === h)) return;
    if (!domainMatchesApp(d, appName)) return;
    tally.set(d, (tally.get(d) || 0) + 1 / (i + 1));
  });
  return [...tally.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || "";
}

export function domainMatchesApp(domain, appName) {
  const label = domain.split(".")[0].toLowerCase().replace(/[^a-z0-9]/g, "");
  const full = appName.toLowerCase().replace(/\.(com|io|ai|app|so|co)$/, "").replace(/[^a-z0-9]/g, "");
  const first = appName.toLowerCase().split(/[\s.]+/)[0].replace(/[^a-z0-9]/g, "");
  if (!label) return false;
  if (label === full || label === first) return true;
  if (full.length >= 4 && label.includes(full)) return true;       // zoom -> zoomvideo? hubspot -> hubspot
  if (label.length >= 4 && full.includes(label)) return true;      // "Zoho CRM" -> zoho
  return false;
}

export function isOfficial(url, officialDomain) {
  if (!officialDomain) return false;
  const h = hostOf(url);
  // Code hosts: github.com/<owner>/<repo>/blob/... is user content; official
  // only when the owner is the brand itself (github.com/github/docs).
  if (/^(github\.com|gitlab\.com|bitbucket\.org)$/.test(h)) {
    const m = (() => { try { return new URL(url).pathname.match(/^\/([^/]+)\/[^/]+\/(blob|tree|raw|wiki)\//); } catch { return null; } })();
    if (m) return m[1].toLowerCase() === brandToken(officialDomain);
  }
  if (HOSTING.some((d) => h === d || h.endsWith("." + d)) && !officialDomain.endsWith(h)) return false;
  // User forums on the brand's own domain are not documentation.
  if (/^(community|forums?|discuss(ion)?|answers|stackoverflow)\./.test(h)) return false;
  // User-written posts that live on the brand's own domain (LinkedIn articles, posts, profiles).
  try { if (/^\/(pulse|posts|feed|in|groups|s\/question|questions|t)\//.test(new URL(url).pathname)) return false; } catch { /* ignore */ }
  if (onHome(url, officialDomain)) return true;
  // Same brand on a sibling domain, e.g. slack.com -> slack.dev, x.com -> twitter.com handled via token.
  const tok = brandToken(officialDomain);
  return tok.length >= 4 && h.split(".").some((part) => part === tok);
}

// Same page in another format or language counts once:
// /native-app.md.txt, /native-app?hl=zh-tw and /native-app are one page.
export function pageKey(url) {
  try {
    const u = new URL(url);
    const path = u.pathname.replace(/\.md(\.txt)?$/, "").replace(/\/$/, "").toLowerCase();
    return u.hostname.replace(/^www\./, "") + path;
  } catch { return url; }
}
// Non-English copies of docs (hl=zh-tw, /ja/, /de-de/) are skipped.
export function nonEnglish(url) {
  try {
    const u = new URL(url);
    const hl = u.searchParams.get("hl") || u.searchParams.get("lang") || u.searchParams.get("locale");
    if (hl && !/^en/i.test(hl)) return true;
    const seg = u.pathname.split("/")[1] || "";
    return /^[a-z]{2}(-[a-z]{2,4})?$/i.test(seg) && !/^en(-|$)/i.test(seg) && !/^(v\d|ai|io|go|js|ui|me)$/i.test(seg);
  } catch { return false; }
}

export function chooseSources(all, officialDomain, max = 6, maxUnofficial = 2) {
  const seen = new Set();
  const uniq = [];
  for (const r of all) {
    if (nonEnglish(r.url)) continue;
    const k = pageKey(r.url);
    if (seen.has(k)) continue;
    seen.add(k);
    const url = r.url.split("#")[0].replace(/\/$/, "");
    uniq.push({ ...r, url, official: isOfficial(url, officialDomain) });
  }
  const rank = (r) => (r.score || 0) * (looksOutdated(r.url) ? 0.3 : 1);
  const official = uniq.filter((r) => r.official).sort((a, b) => rank(b) - rank(a));
  const other = uniq.filter((r) => !r.official).sort((a, b) => b.score - a.score).slice(0, maxUnofficial);
  return [...official, ...other].slice(0, max).map((r, i) => ({ ...r, id: i + 1 }));
}

const KEYWORDS = [
  "oauth", "client id", "client secret", "redirect", "callback", "scope", "consent",
  "verification", "verify", "review", "approval", "approve", "publish", "marketplace",
  "directory", "distribution", "public app", "private app", "install", "test user",
  "privacy policy", "terms of service", "domain", "business days", "weeks", "days",
  "security assessment", "partner", "rate limit", "pricing", "tier", "admin consent",
  "authorize", "token", "developer portal", "create an app", "new app", "submit",
];

// Split markdown into paragraphs, score each by keyword hits, keep the best
// ones (in original order) up to a character budget.
export function relevantText(raw, budget = 4500) {
  const text = (raw || "").slice(0, 80000);
  const paras = text.split(/\n\s*\n/).map((p) => p.trim()).filter((p) => p.length > 40 && p.length < 3000);
  const scored = paras.map((p, i) => {
    const low = p.toLowerCase();
    let s = 0;
    for (const k of KEYWORDS) if (low.includes(k)) s += 1;
    return { i, p, s };
  });
  const picked = scored.filter((x) => x.s > 0).sort((a, b) => b.s - a.s);
  const keep = [];
  let used = 0;
  for (const x of picked) {
    if (used + x.p.length > budget) continue;
    keep.push(x);
    used += x.p.length;
  }
  return keep.sort((a, b) => a.i - b.i).map((x) => x.p).join("\n\n");
}
