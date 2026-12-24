// Run the live, account-free OAuth checks for the library apps (no API keys needed).
//   node scripts/probe.mjs            -> prints results, writes docs/probe-results.json
import { writeFileSync } from "node:fs";
import { probeDiscovery, probeAuthorize, probeToken, probePage } from "../src/agent/probe.js";

// Endpoints as documented by each provider (see the library guides for source links).
export const ENDPOINTS = {
  github: { domain: "github.com", authorize: "https://github.com/login/oauth/authorize", token: "https://github.com/login/oauth/access_token", console: "https://github.com/settings/developers" },
  notion: { domain: "notion.com", authorize: "https://api.notion.com/v1/oauth/authorize", token: "https://api.notion.com/v1/oauth/token", console: "https://www.notion.so/profile/integrations" },
  linear: { domain: "linear.app", authorize: "https://linear.app/oauth/authorize", token: "https://api.linear.app/oauth/token", console: "https://linear.app/settings/api/applications/new" },
  airtable: { domain: "airtable.com", authorize: "https://airtable.com/oauth2/v1/authorize", token: "https://airtable.com/oauth2/v1/token", console: "https://airtable.com/create/oauth" },
  slack: { domain: "slack.com", authorize: "https://slack.com/oauth/v2/authorize", token: "https://slack.com/api/oauth.v2.access", console: "https://api.slack.com/apps" },
  hubspot: { domain: "hubspot.com", authorize: "https://app.hubspot.com/oauth/authorize", token: "https://api.hubapi.com/oauth/v3/token", console: "https://developers.hubspot.com/" },
  salesforce: { domain: "salesforce.com", authorize: "https://login.salesforce.com/services/oauth2/authorize", token: "https://login.salesforce.com/services/oauth2/token", console: "https://login.salesforce.com/" },
  google: { domain: "google.com", authorize: "https://accounts.google.com/o/oauth2/v2/auth", token: "https://oauth2.googleapis.com/token", console: "https://console.cloud.google.com/auth/overview" },
  outlook: { domain: "login.microsoftonline.com", discovery: "https://login.microsoftonline.com/common/v2.0/.well-known/openid-configuration", authorize: "https://login.microsoftonline.com/common/oauth2/v2.0/authorize", token: "https://login.microsoftonline.com/common/oauth2/v2.0/token", console: "https://entra.microsoft.com/" },
  x: { domain: "x.com", authorize: "https://x.com/i/oauth2/authorize", token: "https://api.x.com/2/oauth2/token", console: "https://console.x.com" },
};

const out = {};
for (const [app, e] of Object.entries(ENDPOINTS)) {
  const tests = (await Promise.all([
    probeDiscovery(e.domain, e.discovery ? [e.discovery] : []),
    probeAuthorize(e.authorize),
    probeToken(e.token),
    probePage(e.console),
  ])).map((t) => { if (t) delete t.data; return t; });
  out[app] = tests;
  console.log(`\n${app}`);
  for (const t of tests) console.log(`  ${t.ok === true ? "PASS" : t.ok === null ? "????" : "----"} ${t.what}: ${t.result}`);
}
writeFileSync("docs/probe-results.json", JSON.stringify({ run_at: new Date().toISOString(), results: out }, null, 2));
console.log("\nSaved docs/probe-results.json");
