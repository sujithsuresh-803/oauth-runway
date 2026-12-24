// End-to-end OAuth test for a provider app you registered yourself.
//
//   node scripts/oauth-test.mjs <provider>        e.g. notion | linear | airtable
//
// 1. Register an OAuth app in the provider's console with redirect URI
//      http://localhost:8789/callback
// 2. Put <PROVIDER>_CLIENT_ID and <PROVIDER>_CLIENT_SECRET in .dev.vars (gitignored).
// 3. Run this script, open the printed link, click Allow.
//
// It runs the real flow: authorize -> code -> token exchange -> one "who am I" API call,
// then prints what worked. It never prints or saves the token or the secret.
// Results are appended to docs/setup-tests.json so guides can cite them.

import http from "node:http";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { randomBytes, createHash } from "node:crypto";

const PORT = 8789;
const REDIRECT = `http://localhost:${PORT}/callback`;

const PROVIDERS = {
  notion: {
    authorize: "https://api.notion.com/v1/oauth/authorize",
    extra: { owner: "user" },
    token: "https://api.notion.com/v1/oauth/token",
    tokenStyle: "basic-json",
    whoami: async (t) => {
      const r = await fetch("https://api.notion.com/v1/users/me", { headers: { Authorization: `Bearer ${t}`, "Notion-Version": "2022-06-28" } });
      const j = await r.json();
      return r.ok ? `bot "${j.name || j.id}" in a workspace` : `HTTP ${r.status}`;
    },
  },
  linear: {
    authorize: "https://linear.app/oauth/authorize",
    scope: "read",
    token: "https://api.linear.app/oauth/token",
    tokenStyle: "form",
    whoami: async (t) => {
      const r = await fetch("https://api.linear.app/graphql", { method: "POST", headers: { Authorization: `Bearer ${t}`, "Content-Type": "application/json" }, body: JSON.stringify({ query: "{ viewer { name } }" }) });
      const j = await r.json();
      return r.ok && j.data ? `user "${j.data.viewer.name}"` : `HTTP ${r.status}`;
    },
  },
  airtable: {
    authorize: "https://airtable.com/oauth2/v1/authorize",
    scope: "user.email:read",
    pkce: true,
    token: "https://airtable.com/oauth2/v1/token",
    tokenStyle: "basic-form",
    whoami: async (t) => {
      const r = await fetch("https://api.airtable.com/v0/meta/whoami", { headers: { Authorization: `Bearer ${t}` } });
      const j = await r.json();
      return r.ok ? `user id ${j.id}` : `HTTP ${r.status}`;
    },
  },
};

const name = (process.argv[2] || "").toLowerCase();
const P = PROVIDERS[name];
if (!P) { console.error(`Usage: node scripts/oauth-test.mjs <${Object.keys(PROVIDERS).join("|")}>`); process.exit(1); }

const vars = Object.fromEntries((existsSync(".dev.vars") ? readFileSync(".dev.vars", "utf8") : "").split(/\r?\n/)
  .map((l) => l.match(/^\s*([A-Z0-9_]+)\s*=\s*"?([^"\r\n]*)"?\s*$/)).filter(Boolean).map((m) => [m[1], m[2].trim()]));
const id = vars[`${name.toUpperCase()}_CLIENT_ID`], secret = vars[`${name.toUpperCase()}_CLIENT_SECRET`];
if (!id || !secret) { console.error(`Add ${name.toUpperCase()}_CLIENT_ID and ${name.toUpperCase()}_CLIENT_SECRET to .dev.vars first.`); process.exit(1); }

const b64url = (b) => b.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const state = b64url(randomBytes(16));
const verifier = b64url(randomBytes(48));
const q = new URLSearchParams({ client_id: id, redirect_uri: REDIRECT, response_type: "code", state, ...(P.scope ? { scope: P.scope } : {}), ...(P.extra || {}) });
if (P.pkce) { q.set("code_challenge", b64url(createHash("sha256").update(verifier).digest())); q.set("code_challenge_method", "S256"); }
const authUrl = `${P.authorize}?${q}`;

const steps = [];
const step = (what, ok, detail = "") => { steps.push({ what, ok, detail }); console.log(`  ${ok ? "PASS" : "FAIL"}  ${what}${detail ? ` - ${detail}` : ""}`); };

async function exchange(code) {
  const basic = "Basic " + Buffer.from(`${id}:${secret}`).toString("base64");
  const body = { grant_type: "authorization_code", code, redirect_uri: REDIRECT, ...(P.pkce ? { code_verifier: verifier } : {}) };
  let r;
  if (P.tokenStyle === "basic-json") r = await fetch(P.token, { method: "POST", headers: { Authorization: basic, "Content-Type": "application/json" }, body: JSON.stringify(body) });
  else if (P.tokenStyle === "basic-form") r = await fetch(P.token, { method: "POST", headers: { Authorization: basic, "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(body) });
  else r = await fetch(P.token, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ ...body, client_id: id, client_secret: secret }) });
  const j = await r.json().catch(() => ({}));
  return { status: r.status, token: j.access_token, refresh: Boolean(j.refresh_token), expires: j.expires_in ?? null, error: j.error_description || j.error || null };
}

function save(result) {
  const f = "docs/setup-tests.json";
  const all = existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : [];
  all.push(result);
  writeFileSync(f, JSON.stringify(all, null, 2) + "\n");
}

const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, REDIRECT);
  if (u.pathname !== "/callback") { res.writeHead(404).end(); return; }
  const done = (msg) => { res.writeHead(200, { "Content-Type": "text/html" }).end(`<p style="font:16px sans-serif">${msg} You can close this tab and go back to the terminal.</p>`); };
  try {
    if (u.searchParams.get("error")) { step("Consent", false, u.searchParams.get("error_description") || u.searchParams.get("error")); done("The provider returned an error."); return finish(); }
    step("Redirected back with a code", Boolean(u.searchParams.get("code")));
    step("State matches (CSRF check)", u.searchParams.get("state") === state);
    const t = await exchange(u.searchParams.get("code"));
    step("Token exchange", Boolean(t.token), t.token ? `HTTP ${t.status}${t.expires ? `, expires in ${t.expires}s` : ", no expiry given"}${t.refresh ? ", refresh token issued" : ", no refresh token"}` : `HTTP ${t.status}: ${t.error}`);
    if (t.token) { const who = await P.whoami(t.token); step("API call with the token", !who.startsWith("HTTP"), who); }
    done(steps.every((s) => s.ok) ? "All checks passed." : "Some checks failed.");
  } catch (e) { step("Unexpected error", false, String(e.message || e)); done("Error."); }
  finish();
});

function finish() {
  const ok = steps.length > 0 && steps.every((s) => s.ok);
  save({ provider: name, at: new Date().toISOString(), redirect_uri: REDIRECT, ok, steps });
  console.log(`\n${ok ? "End-to-end OAuth test PASSED" : "Test FAILED"} for ${name}. Saved to docs/setup-tests.json`);
  server.close();
}

server.listen(PORT, () => {
  console.log(`Testing ${name}. Open this link in your browser and click Allow:\n\n${authUrl}\n\nWaiting for the redirect to ${REDIRECT} ...`);
});
