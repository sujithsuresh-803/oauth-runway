// Live, account-free checks. These are the "attempt the setup" part an agent
// can do without logging in:
//  1. OIDC / OAuth discovery document on the provider's domain
//  2. Authorize endpoint with a fake client_id: a real OAuth server answers
//     with a login redirect or an "invalid client" error, not a 404
//  3. Token endpoint with a fake code: a real one answers 400/401 with a JSON
//     OAuth error such as invalid_client / invalid_grant
//  4. Developer console URL reachable (usually redirects to login)
// Results are recorded with status codes and time so they can be re-checked.

const FAKE_ID = "oauth-runway-probe";
const UA = "OAuthRunwayProbe/1.0 (guide verification; no credentials)";

async function timed(url, init = {}, ms = 7000) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try {
    return await fetch(url, { redirect: "manual", ...init, signal: ctl.signal, headers: { "User-Agent": UA, ...(init.headers || {}) } });
  } finally {
    clearTimeout(t);
  }
}

function now() { return new Date().toISOString(); }
function hostLabel(loc) { try { return new URL(loc).hostname; } catch { return "a login page"; } }

export async function probeDiscovery(domain, extra = []) {
  const candidates = [
    ...extra,
    `https://${domain}/.well-known/openid-configuration`,
    `https://${domain}/.well-known/oauth-authorization-server`,
    `https://accounts.${domain}/.well-known/openid-configuration`,
  ];
  for (const url of candidates) {
    try {
      const r = await timed(url, {}, 5000);
      if (r.status === 200) {
        const j = await r.json().catch(() => null);
        if (j?.authorization_endpoint) {
          return { what: "OAuth discovery document", url, ok: true, at: now(),
            result: `Found. authorization_endpoint=${j.authorization_endpoint}`, data: j };
        }
      }
    } catch { /* try next */ }
  }
  return { what: "OAuth discovery document", url: candidates[0], ok: false, at: now(),
    result: "No discovery document (normal for many providers; endpoints come from docs)" };
}

export async function probeAuthorize(url) {
  if (!url) return null;
  const u = new URL(url);
  u.searchParams.set("client_id", FAKE_ID);
  u.searchParams.set("response_type", "code");
  u.searchParams.set("redirect_uri", "https://example.com/callback");
  u.searchParams.set("state", "probe");
  try {
    const r = await timed(u.toString());
    const s = r.status;
    let result, ok;
    if (s >= 300 && s < 400) {
      ok = true;
      result = `HTTP ${s}: redirects to ${hostLabel(r.headers.get("location") || "")} (endpoint is live)`;
    } else if (s === 200 || s === 400 || s === 401 || s === 403) {
      const body = (await r.text().catch(() => "")).slice(0, 20000).toLowerCase();
      // Only claim "rejects the fake client" when the page clearly says so.
      const clientErr = /invalid[_ ]client|client[_ ]id|invalid_request|unknown client|invalid app|application (was )?not found|app (was )?not found|no application|doesn.t exist/.test(body);
      ok = clientErr ? true : s === 200 ? null : false; // null = inconclusive, never counted as tested
      result = `HTTP ${s}: ${clientErr ? "rejects the fake client_id (OAuth server is live)" : "responds with a page (login or error; not conclusive)"}`;
    } else {
      ok = false;
      result = `HTTP ${s}: unexpected (endpoint may be wrong or blocked)`;
    }
    return { what: "Authorize endpoint (fake client_id)", url, ok, result, at: now() };
  } catch (e) {
    return { what: "Authorize endpoint (fake client_id)", url, ok: false, result: `Not reachable: ${e.name}`, at: now() };
  }
}

export async function probeToken(url) {
  if (!url) return null;
  try {
    const r = await timed(url, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
      body: new URLSearchParams({ grant_type: "authorization_code", code: "probe", client_id: FAKE_ID,
        client_secret: "probe", redirect_uri: "https://example.com/callback" }).toString(),
    });
    const text = (await r.text().catch(() => "")).slice(0, 2000);
    let err = "";
    try { err = JSON.parse(text).error || ""; } catch { const m = text.match(/error=([a-z_]+)/); if (m) err = m[1]; }
    if (typeof err === "object") err = err.code || err.message || "error";
    const ok = [400, 401, 403].includes(r.status) || (r.status === 200 && /error/.test(text));
    return { what: "Token endpoint (fake code)", url, ok, at: now(),
      result: `HTTP ${r.status}${err ? `: OAuth error "${String(err).slice(0, 40)}"` : ""}${ok ? " (endpoint is live)" : ""}` };
  } catch (e) {
    return { what: "Token endpoint (fake code)", url, ok: false, result: `Not reachable: ${e.name}`, at: now() };
  }
}

export async function probePage(url, what = "Developer console page") {
  if (!url) return null;
  try {
    const r = await timed(url);
    const s = r.status;
    const ok = s === 200 || (s >= 300 && s < 400);
    const loc = r.headers.get("location");
    return { what, url, ok, at: now(),
      result: `HTTP ${s}${loc ? `: redirects to ${hostLabel(loc)} (login needed)` : ok ? ": page loads" : ""}` };
  } catch (e) {
    return { what, url, ok: false, result: `Not reachable: ${e.name}`, at: now() };
  }
}
