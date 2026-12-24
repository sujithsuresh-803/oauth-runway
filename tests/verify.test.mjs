import { test } from "node:test";
import assert from "node:assert/strict";
import { quoteMatch, labelGuide } from "../src/agent/verify.js";
import { pickOfficialDomain, isOfficial, chooseSources, relevantText } from "../src/agent/sources.js";
import { parseInput } from "../src/agent/pipeline.js";
import { normalizeFacts } from "../src/agent/normalize.js";
import { composioManaged } from "../src/data/composio.js";

const page = `## Verification\n\nApps that request **sensitive** or restricted scopes must complete [verification](https://x.y) before they can be used by more than 100 users.\n\nOther text.`;

test("exact quote is found despite markdown", () => {
  assert.equal(quoteMatch("Apps that request sensitive or restricted scopes must complete verification", page), "exact");
});
test("invented quote is rejected", () => {
  assert.equal(quoteMatch("Verification always takes exactly three business days for every app", page), "none");
});
test("slightly altered long quote is a partial match", () => {
  assert.equal(quoteMatch("Apps that request sensitive or restricted scopes must complete verification before they can be used by more than 500 users", page), "partial");
});
test("labels: tested > sourced > unofficial > unverified", () => {
  const sources = [{ id: 1, official: true, raw: page }, { id: 2, official: false, raw: page }];
  const g = {
    requirements: [
      { item: "a", cite: { s: 1, quote: "must complete verification before they can be used" } },
      { item: "b", cite: { s: 2, quote: "must complete verification before they can be used" } },
      { item: "c", cite: { s: 1, quote: "a sentence that is not on the page at all" } },
      { item: "d" },
    ],
    tracks: { today: { steps: [{ title: "open console", url: "https://console.example.com" }] } },
  };
  labelGuide(g, sources, [{ url: "https://console.example.com", ok: true }]);
  assert.deepEqual(g.requirements.map((r) => r.ev), ["sourced", "unofficial", "unverified", "unverified"]);
  assert.equal(g.tracks.today.steps[0].ev, "tested");
});
test("official domain detection ignores third-party sites", () => {
  const res = [{ url: "https://medium.com/x" }, { url: "https://api.slack.com/authentication/oauth-v2" }, { url: "https://docs.slack.dev/x" }];
  assert.equal(pickOfficialDomain(res, "", "Slack"), "slack.com");
  assert.ok(isOfficial("https://docs.slack.dev/authentication", "slack.com"));
  assert.ok(!isOfficial("https://nango.dev/slack", "slack.com"));
});
test("chooseSources caps unofficial pages", () => {
  const all = ["a", "b", "c", "d"].map((x, i) => ({ url: `https://blog${x}.com/p`, score: 1 - i / 10 })).concat([{ url: "https://developers.google.com/identity", score: 0.1 }]);
  const s = chooseSources(all, "google.com");
  assert.equal(s[0].official, true);
  assert.equal(s.filter((x) => !x.official).length, 2);
});
test("relevantText keeps OAuth paragraphs", () => {
  const raw = "Cookie banner text that is long enough to count as a paragraph here.\n\nTo create an OAuth app, set the redirect URI and copy the client ID and client secret.";
  assert.match(relevantText(raw), /redirect URI/);
  assert.doesNotMatch(relevantText(raw), /Cookie/);
});
test("parseInput handles names and URLs", () => {
  assert.deepEqual(parseInput("https://www.calendly.com/"), { app: "Calendly", website: "calendly.com" });
  assert.deepEqual(parseInput("Google Calendar"), { app: "Google Calendar", website: "" });
});
test("normalize survives junk model output", () => {
  const g = normalizeFacts({ difficulty: { level: "EXTREME" }, tracks: { today: { steps: "one step" } }, scope_tiers: [{ tier: "weird", scopes: "repo" }] });
  assert.equal(g.difficulty.level, "medium");
  assert.equal(g.tracks.today.steps[0].owner, "you");
  assert.deepEqual(g.scope_tiers[0].scopes, ["repo"]);
});
test("Composio managed lookup", () => {
  assert.equal(composioManaged("GitHub"), true);
  assert.equal(composioManaged("Twitter"), false);
  assert.equal(composioManaged("Zoho Books"), true);
});

import { quoteRelevant } from "../src/agent/verify.js";
import { looksOutdated } from "../src/agent/sources.js";

test("a real but unrelated quote does not support a claim", () => {
  const q = "All developers need to register their application before getting started.";
  assert.equal(quoteRelevant("Add privacy policy and terms URLs", q), false);
  assert.equal(quoteRelevant("Register an OAuth app as a developer", q), true);
});

test("free hosting subdomains are not official", () => {
  assert.equal(isOfficial("https://layeredapps.github.io/oauth", "github.com"), false);
  assert.equal(isOfficial("https://docs.github.com/en/apps", "github.com"), true);
  assert.equal(isOfficial("https://github.com/grinich/yap/blob/main/Distribution.md", "github.com"), false);
  assert.equal(isOfficial("https://github.com/github/docs/blob/main/content/apps/x.md", "github.com"), true);
});

test("outdated versioned docs are detected", () => {
  assert.equal(looksOutdated("https://docs.github.com/enterprise/11.10.340/developer/v3/oauth"), true);
  assert.equal(looksOutdated("https://docs.github.com/en/enterprise-server@3.0/apps"), true);
  assert.equal(looksOutdated("https://docs.github.com/en/apps/oauth-apps/building-oauth-apps"), false);
});

import { knownHome } from "../src/agent/sources.js";
test("products on a parent company's domain", () => {
  assert.equal(knownHome("Gmail"), "google.com");
  assert.equal(knownHome("Outlook"), "microsoft.com");
  assert.equal(knownHome("X"), "x.com");
  assert.equal(knownHome("Notion"), null);
  assert.equal(isOfficial("https://developer.twitter.com/en/docs", "x.com"), true);
});

import { pageKey, nonEnglish } from "../src/agent/sources.js";
test("duplicate formats and non-English copies are dropped", () => {
  const a = "https://developers.google.com/identity/protocols/oauth2/native-app";
  assert.equal(pageKey(a + ".md.txt"), pageKey(a));
  assert.equal(nonEnglish(a + "?hl=zh-tw"), true);
  assert.equal(nonEnglish("https://learn.microsoft.com/de-de/entra/identity"), true);
  assert.equal(nonEnglish("https://learn.microsoft.com/en-us/entra/identity"), false);
  assert.equal(nonEnglish("https://docs.github.com/en/apps"), false);
  assert.equal(nonEnglish("https://api.slack.com/authentication/oauth-v2"), false);
});

test("quotes joined with ... are checked fragment by fragment", () => {
  const page = "In the Name field, enter a name for the OAuth client. Then other text here. Click Create. Your client ID and client secret are generated.";
  assert.equal(quoteMatch('In the \\Name\\ field, enter a name for the OAuth client. ... Click \\Create\\. Your client ID and client secret are generated', page), "exact");
  assert.equal(quoteMatch("In the Name field, enter a name for the OAuth client ... this fragment was invented by the model", page), "none");
});

import { domainMatchesApp } from "../src/agent/sources.js";
test("a similar-named company is not the provider (Rapido vs Rivo)", () => {
  assert.equal(domainMatchesApp("rivo.io", "Rapido"), false);
  assert.equal(domainMatchesApp("rapido.bike", "Rapido"), true);
  assert.equal(domainMatchesApp("notion.so", "Notion"), true);
  assert.equal(domainMatchesApp("zoho.com", "Zoho CRM"), true);
  assert.equal(domainMatchesApp("box.com", "Box"), true);
  assert.equal(domainMatchesApp("linear.app", "Linear"), true);
  assert.equal(pickOfficialDomain([{ url: "https://help.rivo.io/en/articles/1" }, { url: "https://developer.deel.com/api/oauth" }], "", "Rapido"), "");
});

import { labelCite } from "../src/agent/verify.js";
test("wrong source number is corrected when the quote is on another page", () => {
  const byId = new Map([[1, { id: 1, official: true, raw: "Page one talks about something else entirely here." }],
                        [2, { id: 2, official: true, raw: "Select the API methods (scopes) the app uses to interact with the platform." }]]);
  const cite = { s: 1, quote: "Select the API methods (scopes) the app uses to interact with the platform." };
  const r = labelCite(cite, byId, new Set(), "", "Select scopes for the app");
  assert.equal(r.ev, "sourced");
  assert.equal(cite.s, 2);
});

// Regressions found by the 5-guide spot-check (24 Dec 2026).

test("tested: a console page loading is not a test (Discord)", () => {
  const sources = [{ id: 1, url: "https://discord.com/developers/docs", official: true, raw: "Visit the Developer Portal and create an application." }];
  const tests = [
    { what: "Developer console page", url: "https://discord.com/developers/applications", ok: true },
    { what: "Token endpoint (fake code)", url: "https://discord.com/api/oauth2/token", ok: true },
  ];
  const g = { tracks: { today: { steps: [
    { title: "Create application", url: "https://discord.com/developers/applications", cite: { s: 1, quote: "Visit the Developer Portal and create an application." } },
    { title: "Exchange the code", url: "https://discord.com/api/oauth2/token" },
  ] } } };
  labelGuide(g, sources, tests);
  assert.equal(g.tracks.today.steps[0].ev, "sourced");
  assert.equal(g.tracks.today.steps[1].ev, "tested");
});

test("sources: community forums on the brand's domain are not official (Spotify)", () => {
  assert.equal(isOfficial("https://community.spotify.com/t5/Spotify-for-Developers/x", "spotify.com"), false);
  assert.equal(isOfficial("https://developer.spotify.com/documentation/web-api", "spotify.com"), true);
  assert.equal(isOfficial("https://support.google.com/cloud/answer/9110914", "google.com"), true);
});

test("sources: LinkedIn docs on learn.microsoft.com count only under /linkedin/", () => {
  assert.equal(knownHome("LinkedIn"), "linkedin.com");
  assert.equal(isOfficial("https://learn.microsoft.com/en-us/linkedin/shared/authentication/authorization-code-flow", "linkedin.com"), true);
  assert.equal(isOfficial("https://learn.microsoft.com/en-us/entra/identity-platform/v2-oauth2-auth-code-flow", "linkedin.com"), false);
  assert.equal(isOfficial("https://www.linkedin.com/developers/apps", "linkedin.com"), true);
});

test("sources: user posts on the brand's domain are not official (LinkedIn pulse/posts)", () => {
  assert.equal(isOfficial("https://www.linkedin.com/pulse/integrating-authentication-oauth-20-someone", "linkedin.com"), false);
  assert.equal(isOfficial("https://www.linkedin.com/posts/some-company_the-linkedin-api-activity-1", "linkedin.com"), false);
  assert.equal(isOfficial("https://www.linkedin.com/developers/apps", "linkedin.com"), true);
});

test("sources: parent-company docs (QuickBooks -> intuit.com)", () => {
  assert.equal(knownHome("QuickBooks"), "intuit.com");
  assert.equal(isOfficial("https://developer.intuit.com/app/developer/qbo/docs/develop/authentication-and-authorization/oauth-2.0", "intuit.com"), true);
});

test("sources: help-forum questions are not official", () => {
  assert.equal(isOfficial("https://help.developer.intuit.com/s/question/0D54R00008dE9UZSA0/we-can-no-longer-connect", "intuit.com"), false);
});
