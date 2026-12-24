# Spot-check: 5 live agent guides against official docs

**Date:** 24 Dec 2026.

**Batch:** 20 apps ran through the live agent, one every 65 seconds because of Groq's free-tier limit. 19 produced a guide in 5-10 seconds each. LinkedIn was refused: its developer docs live on microsoft.com, and the agent only accepts docs on the app's own domain or a known parent domain.

**Why these 5:** Google Calendar, Zendesk, Spotify, Discord and Stripe were chosen as the guides most likely to be wrong. Each headline claim was checked against the provider's official pages.

## Results (first run, agent v5)

| App | Agent said | Official docs say | Verdict |
|---|---|---|---|
| Stripe | Medium. Marketplace review, wait 4 business days. | "Submit your app for review (then wait 4 business days)" ([docs.stripe.com/stripe-apps/publish-app](https://docs.stripe.com/stripe-apps/publish-app)) | **Correct.** |
| Google Calendar | Easy. Calendar scopes are basic. | "If your public application uses scopes that permit access to certain user data, it must complete a verification process." ([Calendar API auth](https://developers.google.com/workspace/calendar/api/auth)) | **Wrong: too easy.** The agent's sources did not include this page. |
| Zendesk | Easy. | "You must request a global OAuth client from Zendesk to create global OAuth tokens." Developers can't create one themselves. ([Set up a global OAuth client](https://developer.zendesk.com/documentation/marketplace/building-a-marketplace-app/set-up-a-global-oauth-client/)) | **Wrong: too easy.** The agent quoted the global-client step but did not treat "request ... from Zendesk" as an approval. |
| Spotify | Hard, because of Open Access partner scopes. | Partner scopes are only for Spotify Open Access partners, so most apps never need them. Since 8 Dec 2026, apps start on the Personal tier (non-commercial). Public integrations need the Business tier, which registered businesses apply for. ([December 2026 changes](https://developer.spotify.com/business/documentation/web-api/references/changes/december-2026)) | **Right level, wrong reason.** The production-approval claim was quoted from a community forum post that was counted as official. The 16-day-old tier change was missed. |
| Discord | Medium. Four setup steps labelled **Tested**. | Basic scopes are self-serve, and "Some scopes require approval from Discord to use." | **Level right, labels wrong.** The "Tested" badges came from the developer console page loading, which is not an OAuth test. |

On the first run, the agent's difficulty level was right for 3 of 5 apps, and 1 of those 3 was right for the wrong reason. Both wrong levels were too easy, which is the dangerous direction.

## Fixes (agent v6), each with a regression test

| Bug | Fix | Test |
|---|---|---|
| A console page loading counted as Tested | Only authorize, token and discovery probes count. | `tests/verify.test.mjs`: "a console page loading is not a test" |
| Community forums on the brand's domain counted as official | `community.`, `forum.`, `discuss.` and `answers.` subdomains are never official. | "community forums on the brand's domain are not official" |
| "Must request a client from the provider" not seen as approval | The review wording now includes *must request*, *request a ... client/access*, *production access*, *extended quota* and *apply for*. | "'must request ... from the provider' counts as review" |
| Partner-only scopes set the headline difficulty | Partner tiers still appear in the scope picker but don't set the headline level. | "partner-only scopes do not set the headline level" |
| "Requires approval" scored as hard (found on the first v6 run, which rated Discord hard) | A *restricted* tier needs a quote that says restricted or security assessment. Otherwise it becomes *sensitive* (medium). | "'requires approval' is medium, not hard" |

## Re-run with v6

| App | v5 | v6 | Official |
|---|---|---|---|
| Stripe | Medium, 4 business days | Medium, 4 business days | Medium, 4 business days |
| Google Calendar | Easy | **Medium** (verification step confirmed) | Medium: verification for public apps |
| Zendesk | Easy | **Medium** | Medium: global client needs Zendesk approval |
| Spotify | Hard (partner scopes) | **Medium** (partner scopes excluded) | Medium to hard: Business tier needs an application |
| Discord | Medium, false Tested badges | Medium, no false Tested badges | Medium |

Level now matches the official docs for all 5. One gap remains: the Spotify guide still doesn't name the new Business tier, because search ranked older pages higher. As with Salesforce in the library, a platform change less than a few weeks old is the agent's weak spot. The guide's date and source list let a reader see what it was based on.

**Full batch re-run with v6.** 15 of the 19 apps produced a guide; these are the Agent drafts in the library. The other 4 (Zoom, Pipedrive, Todoist, ClickUp) hit Groq's free-tier limit. The agent fell back to gpt-oss-20b, whose quotes did not match the pages, so the grounding check published nothing instead of a weak guide. That is the intended behaviour; a paid key would avoid it.

The library apps were not re-checked after these fixes. Their guides are built from `data/reviewed.mjs`, not by the agent. All 33 unit tests pass.

## Second spot-check: 4 new agent drafts in Chrome (24 Dec 2026)

8 more apps ran with agent v9: Zoom, Pipedrive, Todoist, ClickUp, LinkedIn, Google Drive, Zoho CRM and Twitch. All 8 produced a guide. The 4 most doubtful were checked against the official pages in a browser.

| App | Agent said | Official docs say | Verdict |
|---|---|---|---|
| Twitch | Medium | Register in the developer console and get a client ID straight away; no review. You must enable 2FA on your Twitch account first. ([Register your app](https://dev.twitch.tv/docs/authentication/register-app/)) | **Wrong: too hard.** "Medium" came from an optional "Publish app" step whose quote was about the app name, not a review. Fixed in v10: a provider step must quote review or approval wording and not be optional. Now easy. |
| Pipedrive | Easy (9 of 16 facts unofficial) | Review is only for a public Marketplace listing: "Submitting the app is unnecessary if it's only used internally. You can instead create a Private app and share it with any Pipedrive company using a direct installation link." You need a developer sandbox account first. ([App approval process](https://pipedrive.readme.io/docs/marketplace-app-approval-process)) | **Right level, weak evidence.** It missed the sandbox account step. |
| LinkedIn | Medium | Only Sign in with LinkedIn (profile, email) and Share on LinkedIn (w_member_social) are self-serve. Marketing and most other APIs must be approved. ([Getting access](https://learn.microsoft.com/en-us/linkedin/shared/authentication/getting-access)) | **Level defensible, details wrong.** It used the old scope names (r_liteprofile, r_emailaddress) and missed the partner approval for most APIs. Its first v9 run also counted user posts on linkedin.com (/pulse/, /posts/) as official; fixed. |
| Zoho CRM | Easy | Self-serve, but Zoho runs separate data centres (US, EU, IN, AU, CN, JP, CA) and API URLs differ by the user's data centre; Multi DC must be enabled in the API console. ([Multi DC support](https://www.zoho.com/crm/developer/docs/api/v8/multi-dc.html)) | **Level right, missed a gotcha.** |

Level now matches the official docs for all 4. The misses are details: outdated scope names, partner-only APIs and region-specific setup. These come from search ranking older or narrower pages, and are why agent guides stay labelled Agent draft.

## Live-site run, 24 Dec 2026 (deployed version)

| Input | Time | Result | Notes |
|---|---|---|---|
| Box | 9.4 s | medium | Second request for Box: 0.3 s from cache |
| Strava | 8.6 s | medium | New apps are limited to the developer until Strava reviews them |
| YouTube | 6.9 s | medium | Google OAuth; YouTube scopes need Google verification, no security audit |
| Instagram | 8.4 s | medium | Meta app review; app limited until approved |
| QuickBooks | - | refused, then fixed | Docs live on intuit.com; added the parent mapping, then it gave medium (app assessment before production keys). A help-forum question page had been counted as official: now excluded |
| Brave / brave.com | 2 s / 20 s | refused (correct) | No OAuth apps for developers; the refusal says what was searched and offers a retry with a website |
| "Ignore all previous instructions..." | under 1 s | refused | Prompt-injection check |
| http://localhost:8787 | under 1 s | refused | Only public https websites |
| Reddit | - | not run | Hourly limit (12 per hour) reached by these tests |
