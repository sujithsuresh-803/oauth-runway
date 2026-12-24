# Accuracy report

What was checked, how, and what the checks found. Numbers come from `docs/accuracy-data.json` and `docs/probe-results.json`, which the scripts regenerate.

## 1. How the library guides were made

1. **Agent draft.** The live agent generated each of the 10 library apps (`out/library/`).
2. **Doc-check pass.** An AI review pass (Claude) read each provider's official docs, rewrote the guide and copied the exact sentence that supports each claim. This happened on 2026-12-23 and used 39 official pages.
3. **Quote check by code.** `scripts/build-reviewed.mjs` fetches every cited page and checks each quote word for word against it. A quote that is not found is labelled **Unverified**, never **Sourced**. Tips that have no quote are labelled **Advice**.
4. **Person review.** Not done yet. A guide shows **Reviewed by <name>** only after that person has checked it. Until then the label is **Doc-checked**.

Nothing in a library guide is labelled as checked by a person unless that happened.

## 2. Quote check results

| App | Quotes found / cited | Sourced | Tested | Advice |
|---|---|---|---|---|
| GitHub | 10 / 10 | 10 | 1 | 3 |
| Notion | 5 / 5 | 5 | 1 | 7 |
| Linear | 5 / 5 | 5 | 0 | 6 |
| Airtable | 4 / 4 | 4 | 1 | 8 |
| Slack | 9 / 9 | 9 | 1 | 5 |
| HubSpot | 5 / 5 | 5 | 1 | 8 |
| Salesforce | 5 / 5 | 5 | 1 | 8 |
| Gmail | 11 / 11 | 11 | 1 | 8 |
| Outlook | 6 / 6 | 6 | 0 | 6 |
| X | 6 / 6 | 6 | 0 | 6 |
| **Total** | **66 / 66** | **66** | **7** | **65** |

The first run found 57 of 66 quotes. That run surfaced two kinds of problem.

**Fetch problems.** Airtable's pages and three Salesforce help pages load with JavaScript, so a plain fetch returns an empty shell. The build now falls back to Tavily search, which returns the rendered page. For sites that publish one (Airtable), it also reads the markdown copy at `<url>.md`.

**Errors in the doc-check itself.** Four quotes were wrong or could not be found. Three were real mistakes by the AI pass:

| App | What the doc-check said | What the page says | Fix |
|---|---|---|---|
| Airtable | Quoted "Refresh tokens are valid for 60 days. If the refresh token is not used in this time, the authorization is effectively revoked." | The page only says the refresh token's "expected value is 60 days". It says nothing about revocation when unused. | Quote and claim corrected. |
| Outlook | Quoted a sentence about "high-privilege delegated permissions" needing an administrator. | That sentence is not on the page. The page says a user "can't consent to allow an app unfettered access to read and write to all files". | Quote replaced with the real sentence. |
| Salesforce | Said "a few minutes for settings to propagate" (approval wait and a step with a quote). | Not found on any fetched page. | Wait removed. The step is now unquoted Advice. |
| Slack | Quote included `scope=<bot_scope>`. | The extracted page drops the `<bot_scope>` placeholder. The rest of the sentence matches. | Quote trimmed to the matching words. |

This is the main argument for the design: **a model that writes a confident quote can still be wrong, so the quote has to be checked against the source by code.** That applies to the live agent and to the doc-check pass alike.

**About Advice.** 65 items are Advice: practical steps such as "copy the client secret into your secret manager" that no doc sentence states directly. They are shown with a dotted badge and the text "not checked against a source". A person review should focus on these.

## 3. Agent draft vs doc-check

| App | Agent draft difficulty | Doc-check difficulty | Claims the agent's guardrails removed |
|---|---|---|---|
| GitHub | medium | easy | 8 |
| Notion | hard | easy | 2 |
| Linear | medium | easy | 1 |
| Airtable | medium | easy | 1 |
| Slack | medium | medium | 4 |
| HubSpot | medium | medium | 2 |
| Salesforce | medium | hard | 3 |
| Gmail | hard | hard | 5 |
| Outlook | medium | medium | 2 |
| X | medium | medium | 6 |

- **Same difficulty on 5 of 10 apps.**
- **4 apps rated harder than the doc-check** (GitHub, Notion, Linear, Airtable). These are deliberate misses on the safe side. The agent's difficulty is computed by code from confirmed facts: "easy" needs confirmed self-serve steps, and a confirmed review or approval mention raises the level to at least "medium". For example, GitHub's org-owner approval and Notion's optional Marketplace review both counted as review steps.
- **1 app rated easier than the doc-check** (Salesforce). This is the dangerous direction. The agent did not find the Spring '26 change: new connected apps can no longer be created, and External Client Apps must be packaged to reach other companies' orgs. Search ranked older connected-app pages higher. Known limitation: recent platform changes need sources that search ranks low.
- **34 claims removed** across the 10 drafts. The agent wrote them, but no fetched page backed them, so the guardrails took them out of the guide. They are listed under "Removed" in each agent draft rather than shown as facts.

## 4. Live endpoint tests

`scripts/probe.mjs` calls each provider's authorize and token endpoints with a fake client ID and code. It also looks for an OpenID discovery document. Console pages are loaded too, but they are reported separately and never count as a test.

| Result | Count |
|---|---|
| Pass (endpoint is live and answers like an OAuth server) | 20 |
| Fail | 7 |
| Unclear | 3 |

- **Fails:** 6 are providers with no OpenID discovery document, which is normal for non-OIDC providers. The 7th is GitHub's token endpoint, which returns 404 to a fake code.
- **Unclear:** the Linear, Outlook and X authorize pages return 200 with no recognisable OAuth error.

A guide step is labelled **Tested** only when it links to an endpoint whose probe passed. That covers 7 steps. A passing probe proves the endpoint exists and behaves like OAuth. It does not prove your app will be approved.

## 5. Earlier fixes found by testing the live agent

| Case | What went wrong | Fix |
|---|---|---|
| Rapido | Built a confident "easy" guide from a different company's docs (Rivo). | Exact-name search filter, official-domain check, an "is this about the app" check by the model, and a refusal when no official docs are found. |
| Gmail | Invented a "3-5 business days" verification wait, and rated the app easy when evidence was missing. | A wait is kept only if its quote contains a duration. Difficulty comes from confirmed facts, and is "unknown" when there are none. |
| GitHub | Real quotes attached to claims they did not support, and user `github.io` pages counted as official. | Relevance check between claim and quote; hosting sites are never official. |
| Several | The model cited the wrong source number. | Code searches the other sources and corrects the citation, with a note. |

## 6. Composio callback URL

Composio's docs show two redirect URIs:
- `https://backend.composio.dev/api/v3/toolkits/auth/callback`
- `https://backend.composio.dev/api/v1/auth-apps/add`, which the Google page uses

The guides show the v3 URL and tell developers to copy the exact value their Composio dashboard shows. This is uncertain until it's checked in a real Composio account.

## 7. Known limits

- Provider docs change. Each guide shows the date it was checked, and the build re-checks quotes every time it runs.
- Hands-on time is an estimate.
- Approval waits are only what the docs state. Real waits vary.
- Pages behind a login (some developer consoles, X developer signup) cannot be read, so those parts are listed under "Questions the sources do not answer".
- The live agent runs on Groq's free tier (8,000 tokens per minute), so it can produce about one guide a minute.
