# OAuth Runway

Before an AI agent can act in Gmail, Slack or Salesforce, a developer has to create an OAuth app with that provider and often get it approved. OAuth Runway shows how hard that is for any app, how long it takes including the provider's review wait, what you need, and which steps an agent can do for you. Every fact shows the evidence behind it.

**Live:** https://oauth-runway.svenelle.workers.dev

- **Library:** 10 reviewed guides for widely used apps: 4 easy, 4 medium and 2 hard (GitHub, Notion, Linear, Airtable, Slack, HubSpot, Outlook, X, Salesforce, Gmail). It also includes 23 guides written by the live agent alone, labelled Agent draft. 9 apps across two rounds were spot-checked against official docs ([docs/spot-check.md](docs/spot-check.md)).
- **Live agent:** type any app name or website. The agent searches the provider's docs, writes a guide, tests the OAuth endpoints live, checks every quote against its source, and gives you a shareable link in about 10 seconds.

## What each guide covers

- **Difficulty to go live** (easy, medium or hard) and the reason for it. The scope picker recalculates it from the scopes you actually need.
  - Easy: no one at the provider has to approve your app before real users connect.
  - Medium: the provider reviews the app (usually days), customer admins must approve it, or the API is paid (it costs money, but nobody has to approve you).
  - Hard: restricted scopes, a security assessment, a partner programme, or a required wait of 2 weeks or more.
  - Time counts: the live agent also reads the confirmed approval wait. A required wait of days makes it at least medium; 2+ weeks makes it hard. Waits for optional extras (a marketplace listing) are ignored.
  - Why not rate how hard it is to plug in? Creating the app, copying the client ID and secret, and pasting the redirect URL takes 10-30 minutes almost everywhere. Approval is where providers differ and where developers get stuck, so that drives the level.
- **Before you start**: five fixed questions per app (paid plan, limits before approval, customer admin approval, token expiry, what to prepare). Each answer is yes, no or not stated, with a quote where one exists.
- **Setup effort** (hands-on time, an estimate) and the **approval wait** (the time the provider takes, as its docs state it). "Start these first" lists the steps where the clock depends on the provider.
- **Two tracks:** *Build and test now* and *Go live for any user*. Each step is tagged **Agent can do**, **You** (needs your login, decision or legal details) or **Provider** (you wait).
- **Composio box:** whether Composio has a managed app for this provider, when you need your own, and the redirect URI to paste.
- Requirements, blockers with fixes, a copy-paste kit, and the open questions the sources don't answer.

## Evidence labels (decided by code, not by the model)

| Label | Meaning |
|---|---|
| **Tested** | A live probe of this OAuth endpoint passed. The probe sends a fake client ID, and the server rejects it the way an OAuth server does. A console page loading never counts. |
| **Sourced** | The quote was found word for word on the provider's official page. |
| **Unofficial source** | The quote was found, but on a page that isn't the provider's own. |
| **Unverified** | Nothing fetched backs it. The live agent removes these from the guide and lists them under "Removed". |
| **Advice** | A practical tip with no quote behind it (library guides only). |

Guide kinds:
- **Doc-checked:** written in an AI review pass against official docs, with every quote re-checked by code.
- **Reviewed by <name>:** also checked by that person.
- **Agent draft:** made by the live agent alone.

All 10 library guides were written in an AI doc-check pass (every quote re-checked by code), then reviewed by a person on 24 Dec 2026. GitHub was tested end to end: a real OAuth app was registered and a real "Continue with GitHub" sign-in completed on a working app. The other 9 were checked by reading: the rating and its key claim against the official pages. See [docs/accuracy.md](docs/accuracy.md) for the doc-check and [docs/spot-check.md](docs/spot-check.md) for the agent spot-check.

## How the agent works

```
input --> validate --> search (exact name) --> pick official domain + sources --> read
      --> write facts (strict JSON schema) --> probe endpoints --> verify quotes
      --> enforce grounding --> draft kit --> guide (cached in KV, shareable link)
```

| Step | Where | What it does |
|---|---|---|
| Validate input | `src/agent/guardrails.js` | 2-60 characters, max 5 words, allowed characters only, prompt-injection patterns refused, URLs must be public https. |
| Search | `src/agent/tavily.js` | Three Tavily queries using the app name in quotes. Results must contain the exact name as a whole word. If a website is given, search is limited to that domain. |
| Pick sources | `src/agent/sources.js` | The official domain must match the app name or the given website (known parents too: Gmail is on google.com, Jira on atlassian.com, QuickBooks on intuit.com). Community forums, help-forum questions and user posts are never official. Hosting sites, user repos, translations and old versioned docs are skipped or ranked down. With no official docs, the agent stops rather than guess, says what it searched, and offers a retry with a website (for example Brave, which has no OAuth apps). |
| Write facts | `src/agent/prompts.js`, `groq.js` | gpt-oss-120b on Groq, with strict `json_schema` output and the sources wrapped as untrusted data. Every claim must carry a quote. The model also says whether the sources are about this app at all. |
| Probe | `src/agent/probe.js` | Discovery document, authorize endpoint with a fake client ID, token endpoint with a fake code. Probes run only on the official domain. |
| Verify | `src/agent/verify.js` | Finds each quote in the full fetched page, checks the quote is relevant to the claim, and corrects wrong source numbers. |
| Enforce grounding | `src/agent/guardrails.js` | Removes unverified claims and keeps a wait only if its quote states a duration. Difficulty is computed from confirmed facts (the model's own rating is kept only for comparison). Fewer than 4 confirmed facts means no guide. |
| Kit | `src/agent/prompts.js` | Drafts form values, a scope justification, a demo script and a privacy checklist, using only confirmed scopes. |

## Run it locally

Needs Node 20+ and free API keys for [Groq](https://console.groq.com) and [Tavily](https://tavily.com).

1. Create `.dev.vars` in the project root. It is gitignored, so never commit it.

   ```
   GROQ_API_KEY=...
   TAVILY_API_KEY=...
   ```

2. Start the dev server and open http://localhost:8787.

   ```
   npx wrangler dev
   ```

Other commands:

```
npm test                  # 43 unit tests: quote matching, relevance, guardrails
npm run probe             # live endpoint checks for the 10 library apps -> docs/probe-results.json
npm run build:library     # re-check every library quote against the live pages, rebuild public/guides/
npm run generate -- Zoom  # run the agent from the command line -> out/<slug>.json
```

## Deploy (Cloudflare Workers)

```
npx wrangler kv namespace create GUIDES      # put the id into wrangler.jsonc
npx wrangler secret put GROQ_API_KEY
npx wrangler secret put TAVILY_API_KEY
npx wrangler deploy
```

Each IP can generate 12 guides an hour (`HOURLY_LIMIT`). Generated guides are cached for 7 days per app and agent version.

## Decisions

- **Evidence over fluency.** Each fact carries a quote, and code (not the model) decides whether it is backed. Both the live agent and the AI doc-check pass made confident, wrong quotes (see [docs/accuracy.md](docs/accuracy.md)), which is why the check runs on everything.
- **Refuse rather than guess.** An early version built a confident "easy" guide for Rapido from another company's docs. Now an exact-name search, an official-domain match and an identity check stop it with "Couldn't find official developer docs".
- **Difficulty computed by code from confirmed facts.** When evidence is missing, the agent rates the app harder or "unknown", never easier. In practice this misses on the safe side: 4 of 10 apps were rated harder than the doc-check.
- **Open model on free tiers.** gpt-oss-120b on Groq plus Tavily keeps the whole thing runnable at no cost. The trade-off is a token-per-minute limit of about one guide a minute.
- **One guide format for library and live guides.** Both render the same way, so a live guide can be promoted into the library after review.

## Limitations and what is uncertain

- **Salesforce** is the agent's worst case. It missed the Spring '26 change (new connected apps can't be created), because search ranks older pages higher.
- Approval waits are only what the docs state. Real review times vary and are often longer.
- Setup effort is an estimate.
- **Groq free tier:** after about 30 guides in a day, Groq rate-limits the main model, and the agent falls back to the smaller gpt-oss-20b. Its quotes rarely match the pages, so the grounding check refuses to publish ("Only 0 facts could be confirmed") rather than show a weak guide. A paid Groq key removes this limit. When both models are at their limit, the user sees a plain message ("the AI model's free usage limit is used up for now", with Groq's retry time) instead of a technical error; library guides keep working. The key's limits (read from Groq's response headers on 24 Dec 2026): 100 requests per day and 8,000 tokens per minute per model, so about one guide per minute. The home page shows what is left (runs left for you this hour, and the model's requests left today as Groq last reported them); the same data is at `GET /api/quota`. It is read from the headers of real runs, so checking it costs no model calls.
- Login-only pages (developer consoles, X signup) can't be read. Those gaps appear under "Questions the sources do not answer".
- The Composio redirect URI shown is from Composio's docs, which list two versions. Use the one your dashboard shows.
- Full app registration was not automated. Registering needs the developer's own login, and some steps (legal details, verification forms) are the developer's to complete. What the agent does attempt on its own: live probes of each provider's authorize, token and discovery endpoints (fake client ID, no login), labelled Tested when they pass.
- One setup was attempted end to end by a person: GitHub. A real OAuth app was registered and a real "Continue with GitHub" sign-in completed on a working app. `scripts/oauth-test.mjs` repeats that test for Notion, Linear and Airtable once you register an app; it was not run for them.
- Agent drafts can miss details even when the level is right: outdated scope names (LinkedIn), partner-only APIs, region-specific setup (Zoho data centres). See docs/spot-check.md.

## Repository layout

```
src/worker.js          API: POST /api/generate (NDJSON stream), GET /api/guide/:id, GET /api/recent
src/agent/             pipeline, guardrails, sources, verify, probe, prompts, Groq and Tavily clients
public/                website (no framework) and the library guides (public/guides/*.json)
data/reviewed.mjs      library guide content with source quotes
scripts/               build-reviewed (quote check), probe, generate, review-sheet, build-index
docs/                  accuracy report, probe results, guide format, review sheet
tests/                 node --test unit tests
```
