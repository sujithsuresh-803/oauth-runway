# OAuth Runway: library review sheet

For each app: open the official links, check the **Doc-check** claims against them, and tick or correct each one in the boxes. The agent draft is shown so you can see what the agent got right and wrong.

How to check a claim: open the source link, press Ctrl+F, paste a few words of the quote. If you find it and it says what the claim says, tick it. If not, write the correction next to it.

Summary table to fill in:

| App | Agent said | Doc-check says | You agree? | Notes |
|---|---|---|---|---|
| GitHub | medium | easy | [ ] | |
| Notion | hard | easy | [ ] | |
| Linear | medium | easy | [ ] | |
| Airtable | medium | easy | [ ] | |
| Slack | medium | medium | [ ] | |
| HubSpot | medium | medium | [ ] | |
| Salesforce | medium | hard | [ ] | |
| Gmail (Google Workspace) | hard | hard | [ ] | |
| Outlook (Microsoft 365) | medium | medium | [ ] | |
| X (Twitter) | medium | medium | [ ] | |

---

## GitHub

### Official docs to open

1. [Creating an OAuth app](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/creating-an-oauth-app)
2. [Authorizing OAuth apps](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps)
3. [About OAuth app access restrictions](https://docs.github.com/en/organizations/managing-oauth-access-to-your-organizations-data/about-oauth-app-access-restrictions)
4. [Scopes for OAuth apps](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/scopes-for-oauth-apps)

### Doc-check (what will be published)

- [ ] **Difficulty to go live: easy.** Self-serve: no GitHub review before any user can authorize. Organizations can restrict OAuth apps, and then an org owner must approve yours.
- [ ] **Setup effort:** 10-15 min (estimate)
- [ ] **Approval wait:** None (org owners may need to approve access to their org)

**Scopes**
- [ ] Read the user's profile: `read:user` = **basic**. No review
  > "Grants access to read a user's profile data." (source 4)
- [ ] Read the user's email addresses: `user:email` = **basic**. No review
  > "Grants read access to a user's email addresses." (source 4)
- [ ] Read and write code, issues and PRs (public and private repos): `repo` = **basic**. No review, but org owners with restrictions on must approve the app
  > "Grants full access to public and private repositories including read and write access to code" (source 4)
- [ ] Edit GitHub Actions workflow files: `workflow` = **basic**. No review
  > "Grants the ability to add and update GitHub Actions workflow files." (source 4)

**Build and test now** (Works for any GitHub user right away. Members of organizations that restrict OAuth apps cannot grant access to that org's data until an owner approves.)
- [ ] [you] **Register the OAuth app.** Settings > Developer settings > OAuth apps > New OAuth App. Enter application name, homepage URL and the authorization callback URL (your Composio redirect URI).
  > "A user or organization can own up to 100 OAuth apps." (source 1)
- [ ] [you] **Copy the client ID and generate a client secret.** Store the secret in your secret manager or paste it into Composio's auth config. Treat it like a password.
  _(no quote: reviewer advice)_
- [ ] [agent] **Prepare the authorize URL and scopes.** Authorize at https://github.com/login/oauth/authorize, exchange the code at https://github.com/login/oauth/access_token. Ask only for the scopes your agent needs.
  _(no quote: reviewer advice)_
- [ ] [agent] **Plan for expiring tokens.** New apps registered from 5 January 2027 only get expiring user tokens, so store refresh tokens from day one.
  > "Starting January 5, 2027, newly registered GitHub Apps and OAuth apps on GitHub.com will only support expiring user access tokens." (source 1)

**Go live**
- [ ] [provider] **Ask org owners to approve your app (if their org restricts OAuth apps).** The user requests approval during authorization; an org owner approves it in org settings. No GitHub review is involved.
  > "Users can request owner approval for OAuth apps they'd like to use, and organization owners receive a notification of pending requests." (source 3)
- [ ] [you] **Consider a GitHub App instead.** GitHub recommends GitHub Apps for fine-grained, per-repository access. Composio's managed GitHub integration works either way.
  > "Consider building a GitHub App instead of an OAuth app." (source 1)

**Requirements**
- [ ] Homepage URL and authorization callback URL (up to 10 callback URLs) (Testing & Production)
  _(no quote: reviewer advice)_
- [ ] Refresh-token handling (new apps get 8-hour access tokens) (Testing & Production)
  > "The access token expires after eight hours, and the refresh token expires after six months without use." (source 2)

**Blockers**
- [ ] Users in a new organization cannot grant access to org repos. Fix: Restrictions are on by default for new orgs. Ask the user to request owner approval, or ask an owner to approve the app.
  > "When you create a new organization, OAuth app access restrictions are enabled by default." (source 3)
- [ ] You opened New GitHub App instead of New OAuth App. Fix: Developer settings lists GitHub Apps first and OAuth Apps right below it, and the forms look alike. A GitHub App asks for webhooks and permissions; an OAuth App asks for just a name, homepage and callback URL. Cancel and pick OAuth Apps (unless you want a GitHub App on purpose).
  _(no quote: reviewer advice)_
- [ ] redirect_uri mismatch error. Fix: The redirect URI must match one of the registered callback URLs exactly. Copy it from your Composio dashboard.
  _(no quote: reviewer advice)_

**Not confirmed (shown as open questions)**
- The docs do not say whether the client secret can be viewed again after it is generated; assume it cannot and store it immediately.

### Agent draft (for comparison, not published)

- Difficulty: **medium** (Computed from confirmed facts: highest confirmed scope tier is basic (offline_access); the docs confirm a provider review or approval step.); the model itself suggested medium
- Approval wait: Not stated in official docs
- Sources it used: [1](https://developer.github.com/apps/building-oauth-apps/understanding-scopes-for-oauth-apps), [2](https://github.com/github/docs/blob/main/content/apps/oauth-apps/using-oauth-apps/reviewing-your-authorized-oauth-apps.md), [3](https://docs.github.com/articles/requesting-organization-approval-for-oauth-apps), [4](https://docs.github.com/en/apps/oauth-apps/using-oauth-apps), [5](https://docs.github.com/en/enterprise-server@3.0/apps/building-integrations/setting-up-and-registering-oauth-apps/about-scopes-for-oauth-apps), [6](https://docs.github.com/enterprise-server@3.23/apps/oauth-apps/using-oauth-apps)
- Steps: Create OAuth app in GitHub Developer settings; Build authorization URL; Test the OAuth flow; Optional: Request organization approval; Submit app for organization approval (if needed); Publish app (optional); Monitor token scopes
- Claims the guardrails removed (8):
  - Scope: Read user profile (Quote is real but does not mention this claim)
  - Scope: Access private repositories (Quote is real but does not mention this claim)
  - Step: Record client ID and client secret (Quote is real but does not mention this claim)
  - Step: Add required legal URLs (Quote is real but does not mention this claim)
  - Step: Maintain and rotate secrets (Quote is real but does not mention this claim)
  - Requirement: Client ID and Client Secret (Quote is real but does not mention this claim)
  - Requirement: Redirect / callback URL (Quote is real but does not mention this claim)
  - Requirement: Privacy policy URL (Quote is real but does not mention this claim)

**Your notes:**


---

## Notion

### Official docs to open

1. [Authorization](https://developers.notion.com/docs/authorization)
2. [Public integrations overview](https://developers.notion.com/guides/connections-and-tokens/public-integrations/overview)
3. [Marketplace listing](https://developers.notion.com/guides/connections-and-tokens/public-integrations/marketplace-listing)
4. [Capabilities](https://developers.notion.com/reference/capabilities)

### Doc-check (what will be published)

- [ ] **Difficulty to go live: easy.** Public OAuth connections work in any workspace without a Notion review. Review is only for an optional Marketplace listing.
- [ ] **Setup effort:** 15 min (estimate)
- [ ] **Approval wait:** None (optional Marketplace listing: 5-10 business days)

**Scopes**
- [ ] Read pages and databases the user shares: `Read content` = **basic**. No review. Notion calls these capabilities, not scopes.
  > "All connections and personal access tokens have associated capabilities which enforce what they can do and see in a Notion workspace." (source 4)
- [ ] Create or edit pages: `Insert content Update content` = **basic**. No review. Changing capabilities later makes users re-authenticate.
  > "will need to re-authenticate with a connection if the capabilities are changed" (source 4)
- [ ] Read user emails: `User information with email addresses` = **basic**. No review
  _(no quote: reviewer advice)_

**Build and test now** (A public connection can be installed in any workspace immediately. The users choose which pages it can see.)
- [ ] [you] **Create a public connection.** In the developer portal: name it, choose OAuth, add your redirect URI, set Installable in to Any workspace. Installation scope cannot be changed later.
  > "A public integration is an OAuth integration that users can install in any Notion workspace." (source 2)
- [ ] [you] **Pick capabilities.** Tick only the content, comment and user-info capabilities your agent needs.
  _(no quote: reviewer advice)_
- [ ] [you] **Copy client ID and secret from the Configuration tab.** Paste them into Composio's auth config.
  _(no quote: reviewer advice)_
- [ ] [agent] **Prepare the authorize URL.** Authorize at https://api.notion.com/v1/oauth/authorize with owner=user; exchange the code at https://api.notion.com/v1/oauth/token using HTTP Basic auth.
  _(no quote: reviewer advice)_

**Go live**
- [ ] [agent] **Nothing extra to go live.** Any workspace can install the connection now.
  > "Marketplace submission or review is not required." (source 1)
- [ ] [provider] **Optional: submit a Marketplace listing.** Only if you want to be listed. Requires a Notion security review. Wait: 5-10 business days.
  > "expect to hear back from our team within 5-10 business days via email." (source 3)

**Requirements**
- [ ] Redirect URI registered on the connection (Testing & Production)
  _(no quote: reviewer advice)_
- [ ] Installation scope set to Any workspace (cannot be changed after creation) (Testing & Production)
  _(no quote: reviewer advice)_

**Blockers**
- [ ] The agent cannot see a page. Fix: Users must share pages with the connection in the Notion page picker. Access is per page, not the whole workspace.
  _(no quote: reviewer advice)_
- [ ] Created the connection as single-workspace by mistake. Fix: Create a new connection with Any workspace; the setting cannot be changed later.
  _(no quote: reviewer advice)_

**Not confirmed (shown as open questions)**
- The pages read do not list which public-connection fields (website, privacy policy, support email) are mandatory.

### Agent draft (for comparison, not published)

- Difficulty: **hard** (Computed from confirmed facts: highest confirmed scope tier is restricted (user:read, permission-group:write); the docs confirm a provider review or approval step.); the model itself suggested medium
- Approval wait: Not stated in docs
- Sources it used: [1](https://developers.notion.com/workers/guides/oauth), [2](https://developers.notion.com/guides/connections-and-tokens/oauth-integrations/overview.md), [3](https://developers.notion.com/reference/admin/scopes), [4](https://developers.notion.com/guides/connections-and-tokens/public-integrations/overview), [5](https://developers.notion.com/guides/connections-and-tokens/overview), [6](https://ai-agent-to-setup-integration.vercel.app/guides/notion) (not official)
- Steps: Open Notion Developer portal; Create a new public integration; Configure OAuth credentials; Implement authorization flow; Exchange code for access token; Submit integration for Marketplace (optional); Test in multiple workspaces; Monitor token revocation
- Claims the guardrails removed (2):
  - Step: Add required legal URLs (Quote is real but does not mention this claim)
  - Requirement: Privacy Policy URL (required for public listing) (Quote is real but does not mention this claim)

**Your notes:**


---

## Linear

### Official docs to open

1. [OAuth 2.0 authentication](https://linear.app/developers/oauth-2-0-authentication)
2. [OAuth actor authorization](https://linear.app/developers/oauth-actor-authorization)
3. [Integration directory](https://linear.app/developers/integration-directory)

### Doc-check (what will be published)

- [ ] **Difficulty to go live: easy.** Self-serve OAuth apps; no Linear review is described before other workspaces authorize. Review is only for the integrations directory.
- [ ] **Setup effort:** 10 min (estimate)
- [ ] **Approval wait:** None

**Scopes**
- [ ] Read issues, projects and comments: `read` = **basic**. Always included
  _(no quote: reviewer advice)_
- [ ] Create issues and comments: `write issues:create comments:create` = **basic**. No review
  _(no quote: reviewer advice)_
- [ ] Admin-level changes: `admin` = **basic**. No review, but Linear advises against it
  > "Request it only when needed." (source 1)

**Build and test now** (Any Linear workspace can authorize your app right away.)
- [ ] [you] **Create a workspace for managing the app.** Linear recommends a dedicated workspace because every admin there can see the app.
  > "It is highly recommended you create a workspace for the purpose of managing the OAuth2 Application" (source 1)
- [ ] [you] **Create the OAuth2 application.** Settings > API > OAuth applications. Add your redirect callback URL.
  _(no quote: reviewer advice)_
- [ ] [agent] **Decide: act as the user or as the app.** For agents, add actor=app so issues and comments are created as your app, not the person.
  > "add `actor=app` parameter to your OAuth authorization URL" (source 2)
- [ ] [agent] **Handle refresh tokens.** Access tokens last 24 hours; each refresh token expires 30 days after issue and is replaced on refresh.
  > "Each refresh token expires 30 days after issuance." (source 1)

**Go live**
- [ ] [agent] **Nothing extra to go live.** No review gate for OAuth authorization is described.
  _(no quote: reviewer advice)_
- [ ] [provider] **Optional: apply for the integrations directory.** Submit the form and assets. No review time is stated.
  > "We'll accept integrations that we think are useful to the community and are built by formal companies." (source 3)

**Requirements**
- [ ] Redirect callback URL (Testing & Production)
  _(no quote: reviewer advice)_

**Blockers**
- [ ] Integration stopped working after a month idle. Fix: Refresh tokens expire 30 days after issue; refresh on a schedule and store the new refresh token each time.
  _(no quote: reviewer advice)_

**Not confirmed (shown as open questions)**
- No review time is stated for the integrations directory.

### Agent draft (for comparison, not published)

- Difficulty: **medium** (Computed from confirmed facts: highest confirmed scope tier is basic (read); the docs confirm a provider review or approval step.); the model itself suggested easy
- Approval wait: Not stated in official docs
- Sources it used: [1](https://linear.app/developers/oauth-2-0-authentication.md), [2](https://linear.app/developers/oauth-app-manifests.md), [3](https://docs.withwillow.ai/docs/admin/build/mcp-servers/connectors/built-in/linear) (not official), [4](https://help.lattice.com/en-us/articles/17607739-productivity-connectors-data-and-permissions) (not official)
- Steps: Create OAuth application; Copy client credentials; Add redirect URI (if needed); Test authorization flow; Exchange code for token; Create public OAuth app (optional); Submit app for public listing (if public); Implement token refresh; Monitor scopes and renew secrets
- Claims the guardrails removed (1):
  - Step: Deploy to production environment (Quote is real but does not mention this claim)

**Your notes:**


---

## Airtable

### Official docs to open

1. [OAuth integrations guide](https://airtable.com/developers/web/guides/oauth-integrations)
2. [OAuth reference](https://airtable.com/developers/web/api/oauth-reference)
3. [Scopes](https://airtable.com/developers/web/api/scopes)

### Doc-check (what will be published)

- [ ] **Difficulty to go live: easy.** Self-serve with no Airtable review, but other users cannot authorize until you add a privacy policy, terms of service and support email.
- [ ] **Setup effort:** 15-20 min (estimate)
- [ ] **Approval wait:** None

**Scopes**
- [ ] Read and write records: `data.records:read data.records:write` = **basic**. No review
  _(no quote: reviewer advice)_
- [ ] Read base structure: `schema.bases:read` = **basic**. No review
  _(no quote: reviewer advice)_
- [ ] Enterprise admin actions (users, audit logs): `enterprise.auditLogs:read enterprise.user:read` = **partner**. Only works for enterprise admins
  > "only available to enterprise admins" (source 3)

**Build and test now** (Works for your own account immediately. Other users need the three policy fields set first.)
- [ ] [you] **Register the OAuth integration.** Register new OAuth integration: unique name, redirect URL, and at least one scope.
  > "You can access the OAuth integrations panel at /create/oauth" (source 1)
- [ ] [you] **Add privacy policy, terms and support email.** Required before anyone else can connect.
  > "In order to use an integration outside of development your integration you will need to set a valid Terms of Service URL, Support Email, and Privacy Policy URL." (source 2)
- [ ] [agent] **Prepare the authorize URL.** Authorize at https://airtable.com/oauth2/v1/authorize; token at https://airtable.com/oauth2/v1/token. PKCE (S256) is supported.
  _(no quote: reviewer advice)_
- [ ] [agent] **Handle 60-minute access tokens.** Refresh regularly and store the new refresh token each time; refresh tokens expire after about 60 days.
  > "Time in seconds until the refresh token expires (expected value is 60 days)." (source 2)

**Go live**
- [ ] [agent] **Nothing extra to go live.** No Airtable review is described once the policy fields are set.
  _(no quote: reviewer advice)_
- [ ] [you] **Enterprise customers may need to allow your client ID.** Enterprise admins can block third-party OAuth and allow specific integrations by client ID.
  _(no quote: reviewer advice)_

**Requirements**
- [ ] Privacy policy URL, terms of service URL, support email (Production)
  _(no quote: reviewer advice)_
- [ ] At least one scope (Testing & Production)
  _(no quote: reviewer advice)_

**Blockers**
- [ ] Users get access_denied. Fix: Set the Terms of Service URL, Privacy Policy URL and Support Email on the integration.
  _(no quote: reviewer advice)_
- [ ] Token refresh returns 409. Fix: You refreshed the same token twice in quick succession; serialize refreshes per user.
  _(no quote: reviewer advice)_

**Not confirmed (shown as open questions)**
- The docs do not describe any cap on users for integrations without a review.

### Agent draft (for comparison, not published)

- Difficulty: **medium** (Computed from confirmed facts: highest confirmed scope tier is basic (data.records:read, data.records:write, schema.bases:read, schema.bases:write, data.recordComments:read, data.recordComments:write, workspacesAndBases:read); the docs confirm a provider review or approval step.); the model itself suggested medium
- Approval wait: Not stated in official docs
- Sources it used: [1](https://airtable.com/developers/web/api/scopes.md), [2](https://airtable.com/developers/agents/mcp/getting-started.md), [3](https://support.airtable.com/docs/airtable-sync-integration-outlook-calendar), [4](https://www.airtable.com/developers/agents/mcp/other), [5](https://airtable.com/developers/web/guides/oauth-integrations.md), [6](https://community.airtable.com/development-apis-11/oauth-2-0-incorrect-authorization-flow-3484)
- Steps: Open OAuth client creation page; Configure scopes; Copy client ID (and secret if needed); Add required URLs; Test OAuth flow; Submit integration for review; Provider review (if required); Publish integration
- Claims the guardrails removed (1):
  - Blocker: Admin consent required for additional Microsoft Graph scopes when connecting Outlook Calendar. (Quote not found on any fetched page)

**Your notes:**


---

## Slack

### Official docs to open

1. [Installing with OAuth](https://docs.slack.dev/authentication/installing-with-oauth)
2. [Distributing your app](https://docs.slack.dev/app-management/distribution)
3. [Slack Marketplace review guide](https://docs.slack.dev/slack-marketplace/slack-marketplace-review-guide)
4. [conversations.history](https://docs.slack.dev/reference/methods/conversations.history)

### Doc-check (what will be published)

- [ ] **Difficulty to go live: medium.** Any workspace can install an unlisted app with no review, but since May 2025 unlisted apps get 1 request per minute on message history. Lifting that needs Marketplace approval: 10 active installs and up to 10 weeks of review.
- [ ] **Setup effort:** 20-30 min (estimate)
- [ ] **Approval wait:** None to install; Marketplace review up to 10 business days + up to 10 weeks

**Scopes**
- [ ] Post messages as a bot: `chat:write` = **basic**. No review
  _(no quote: reviewer advice)_
- [ ] Read channel history: `channels:history` = **sensitive**. Works, but unlisted apps created after 29 May 2025 are limited to 1 request/minute and 15 messages per call
  > "Tier 1 instead of Tier 3, allowing 1 request per minute." (source 4)
- [ ] Act as the user: `user_scope=...` = **basic**. Requested separately from bot scopes
  > "Bot scopes should be added as ... and user scopes should be added as" (source 1)

**Build and test now** (A new app lives in one workspace until you activate public distribution.)
- [ ] [you] **Create the app.** Create an app from scratch in your own workspace.
  > "When you create a Slack app, it resides in one workspace." (source 2)
- [ ] [you] **Add scopes and the HTTPS redirect URL.** OAuth & Permissions: add bot (and user) scopes and your Composio redirect URI.
  > "The `redirect_uri` must use HTTPS." (source 1)
- [ ] [you] **Activate public distribution.** Manage Distribution > Share Your App with Other Workspaces > complete the checklist > Activate Public Distribution.
  _(no quote: reviewer advice)_
- [ ] [agent] **Prepare the authorize URL.** Authorize at https://slack.com/oauth/v2/authorize; exchange the code with oauth.v2.access within ten minutes.
  _(no quote: reviewer advice)_

**Go live**
- [ ] [you] **Get 10 active workspaces.** Required before Marketplace submission.
  > "Your app has been installed on 10 or more active workspaces" (source 3)
- [ ] [you] **Submit to the Slack Marketplace.** Needs a privacy policy, public landing page, support contact and a demo video.
  _(no quote: reviewer advice)_
- [ ] [provider] **Preliminary review.**  Wait: up to 10 business days.
  > "Currently, the preliminary part of the review takes up to 10 business days to receive feedback" (source 3)
- [ ] [provider] **Functional review.** Once approved, the app keeps full rate limits. Wait: up to 10 weeks.
  > "takes up to 10 weeks for new submissions and 6 weeks for published apps resubmitting changes" (source 3)

**Requirements**
- [ ] HTTPS for redirect and request URLs (Production)
  _(no quote: reviewer advice)_
- [ ] Privacy policy, public landing page, support (response within 2 business days) (Production)
  _(no quote: reviewer advice)_

**Blockers**
- [ ] Agent reads only 15 messages and hits rate limits. Fix: This is the 2025 limit for unlisted apps. Get Marketplace approval, or design around it (events API instead of history polling).
  > "These limits apply to apps created after May 29, 2025, and to new installs of older apps after that date." (source 4)
- [ ] Users cannot install. Fix: Their workspace requires admin approval for apps; ask the user to request it from their admin.
  > "Workspaces can also enable admin approval requirements so that users can't directly install apps" (source 2)

**Not confirmed (shown as open questions)**
- The exact items on the public-distribution checklist are not listed on the page read.

### Agent draft (for comparison, not published)

- Difficulty: **medium** (Computed from confirmed facts: highest confirmed scope tier is basic (chat:write, chat:write.customize, chat:write.public); the docs confirm a provider review or approval step.); the model itself suggested medium
- Approval wait: Not stated in docs
- Sources it used: [1](https://docs.slack.dev/reference/scopes.md), [2](https://docs.slack.dev/tools/bolt-python/concepts/authenticating-oauth), [3](https://api.slack.com/docs/oauth), [4](https://api.slack.com/legacy/oauth), [5](https://docs.agno.com/agent-os/interfaces/slack/reference) (not official), [6](https://www.salesforceking.com/slack-app-architecture-oauth-permissions) (not official)
- Steps: Register a new Slack app; Add OAuth & Permissions; Generate Install URL; Exchange authorization code for tokens; Store tokens securely; Test installation in multiple workspaces; Publish the app
- Claims the guardrails removed (4):
  - Step: Submit app for Slack review (if needed) (Quote is real but does not mention this claim)
  - Step: Add required legal URLs (Quote is real but does not mention this claim)
  - Step: Enable required scopes for production (Quote is real but does not mention this claim)
  - Requirement: Privacy Policy URL (Quote is real but does not mention this claim)

**Your notes:**


---

## HubSpot

### Official docs to open

1. [Create an app](https://developers.hubspot.com/docs/apps/developer-platform/build-apps/create-an-app)
2. [Working with OAuth](https://developers.hubspot.com/docs/apps/developer-platform/build-apps/authentication/oauth/working-with-oauth)
3. [App Marketplace listing requirements](https://developers.hubspot.com/docs/apps/developer-platform/list-apps/listing-your-app/app-marketplace-listing-requirements)
4. [Creating an app (legacy public apps)](https://developers.hubspot.com/docs/api/creating-an-app)

### Doc-check (what will be published)

- [ ] **Difficulty to go live: medium.** No review before other accounts install, but legacy public apps can no longer be created: new apps are built as projects with the HubSpot CLI, and only Super Admins (or users with Marketplace access) can install.
- [ ] **Setup effort:** 30-45 min (estimate)
- [ ] **Approval wait:** None to install; Marketplace: initial review 10 business days, up to 60 days

**Scopes**
- [ ] Read contacts: `crm.objects.contacts.read` = **basic**. No review. Scopes ticked in Auth settings are required at install.
  > "Any scopes that you've checked off in your app's Auth settings will be treated as required" (source 2)
- [ ] Write contacts: `crm.objects.contacts.write` = **basic**. No review
  _(no quote: reviewer advice)_
- [ ] Nice-to-have access: `optional_scope=...` = **basic**. Optional scopes do not block install if the account lacks them
  _(no quote: reviewer advice)_

**Build and test now** (Installable by a Super Admin of any HubSpot account; unverified apps show a warning banner.)
- [ ] [you] **Install the HubSpot CLI and create a project app.** hs project create, choose OAuth distribution. Legacy public apps can no longer be created.
  > "As of June 23, 2026, legacy public apps can no longer be created." (source 4)
- [ ] [agent] **Set required and optional scopes and the redirect URL.** Draft the app config: requiredScopes, optional scopes, redirect URL (https in production).
  _(no quote: reviewer advice)_
- [ ] [you] **Upload the project and copy client ID and secret.** Paste them into Composio's auth config.
  _(no quote: reviewer advice)_
- [ ] [agent] **Prepare the authorize URL.** Authorize at https://app.hubspot.com/oauth/authorize; exchange the code at /oauth/v3/token.
  _(no quote: reviewer advice)_

**Go live**
- [ ] [you] **Get 3 active installs.** Needed before a Marketplace listing.
  > "your app must have at least three active, unique installs." (source 3)
- [ ] [you] **Submit the listing.** OAuth must be the only auth method; add support contact and privacy links. One app in review at a time.
  _(no quote: reviewer advice)_
- [ ] [provider] **Marketplace review.** Optional: listing removes the unverified warning and adds discovery. Wait: 10 business days initial; up to 60 days.
  > "the HubSpot Ecosystem Quality team will complete an initial review within 10 business days." (source 3)

**Requirements**
- [ ] HTTPS redirect URL (Production)
  > "this URL must use `https` in production." (source 2)
- [ ] Installer is a Super Admin or has Marketplace Access permissions (Testing & Production)
  _(no quote: reviewer advice)_

**Blockers**
- [ ] Install fails because the account lacks a required scope's product. Fix: Move non-essential scopes to optional_scope.
  _(no quote: reviewer advice)_
- [ ] Following an old tutorial for 'public apps' in the developer account UI. Fix: Since June 2026 new apps are created as projects with the CLI.
  _(no quote: reviewer advice)_

**Not confirmed (shown as open questions)**
- Access-token lifetime was not stated on the pages read.
- No install cap for unlisted apps is stated.

### Agent draft (for comparison, not published)

- Difficulty: **medium** (Computed from confirmed facts: highest confirmed scope tier is basic (contacts, automation); the docs confirm a provider review or approval step.); the model itself suggested medium
- Approval wait: Not stated in official docs
- Sources it used: [1](https://developers.hubspot.com/docs/api/scopes), [2](https://developers.hubspot.com/docs/apps/developer-platform/build-apps/authentication/oauth/working-with-oauth.md), [3](https://developers.hubspot.com/docs/api/working-with-oauth), [4](https://br.developers.hubspot.com/docs/api/working-with-oauth), [5](https://community.hubspot.com/t/verification-process-for-making-oauth-app-public/90758), [6](https://community.hubspot.com/t/question-on-oauth-app-integration/148709)
- Steps: Create a new HubSpot app; Record client ID and client secret; Build the authorization URL; Redirect users to the authorization URL; Exchange code for tokens; Configure required and optional scopes; Submit app for verification; Wait for provider approval; Publish app to Marketplace; Monitor and renew tokens
- Claims the guardrails removed (2):
  - Requirement: Privacy policy URL (Quote is real but does not mention this claim)
  - Requirement: Terms of service URL (Quote is real but does not mention this claim)

**Your notes:**


---

## Salesforce

### Official docs to open

1. [Connected app creation disabled: migrate to External Client Apps](https://help.salesforce.com/s/articleView?id=005228017&language=en_US&type=1)
2. [External Client App basics (Trailhead)](https://trailhead.salesforce.com/content/learn/modules/external-client-app-basics/use-external-client-apps-when-connected-apps-wont-do)
3. [Package an External Client App](https://help.salesforce.com/s/articleView?id=xcloud.configure_packageable_external_client_apps.htm&language=en&type=5)
4. [Manage OAuth access policies](https://help.salesforce.com/s/articleView?id=sf.connected_app_manage_oauth.htm&language=en_US&type=5)
5. [Create a connected app (knowledge article)](https://help.salesforce.com/s/articleView?id=000389001&language=en_US&type=1)

### Doc-check (what will be published)

- [ ] **Difficulty to go live: hard.** New connected apps can no longer be created (Spring '26). External Client Apps are local to your org by default; to serve other companies' orgs you must package and install them (managed package), or have each customer create their own app.
- [ ] **Setup effort:** 1-3 hours (more if packaging) (estimate)
- [ ] **Approval wait:** None (no Salesforce review to connect; customer admins may need to approve)

**Scopes**
- [ ] Call Salesforce APIs for the user: `api` = **basic**. No Salesforce review
  _(no quote: reviewer advice)_
- [ ] Stay connected (refresh tokens): `refresh_token offline_access` = **basic**. Customer admins control refresh-token policies
  _(no quote: reviewer advice)_
- [ ] Connect other companies' orgs: `(packaged External Client App)` = **partner**. Needs a managed package installed in each customer org, or a per-customer app
  > "Only packaged apps can be deployed to other orgs." (source 3)

**Build and test now** (A local External Client App works only in the org that created it, which is fine for your own Developer Edition org.)
- [ ] [you] **Get a free Developer Edition org.** Sign up for a Developer Edition org to build and test.
  _(no quote: reviewer advice)_
- [ ] [you] **Create an External Client App (not a connected app).** Setup > External Client App Manager > New. Enable OAuth, set the callback URL and scopes (api, refresh_token).
  > "no new connected apps can be created with the Spring ‘26 release unless enabled by Salesforce Support." (source 1)
- [ ] [you] **Retry if the first login fails.** New app settings can take a short while to take effect in your org; if the first authorization fails, wait and try again.
  _(no quote: reviewer advice)_
- [ ] [agent] **Prepare the authorize URL.** Production: login.salesforce.com; sandboxes: test.salesforce.com; orgs with My Domain may need their own domain.
  _(no quote: reviewer advice)_

**Go live**
- [ ] [you] **Choose how customers connect.** Option A: package the External Client App (Distribution State: Packaged) in a managed package and have customers install it. Option B: each customer creates their own app and gives you its client ID and secret (Composio's custom-instance case).
  > "While connected apps are globally available by default, external client apps are secure and local by default." (source 2)
- [ ] [you] **Customer admin sets access policies.** Admins choose who may use the app; with 'Admin approved users are pre-authorized' only assigned profiles or permission sets get in.
  > "Admin approved users are pre-authorized—Allows only users with the associated profile or permission set to access the app without first authorizing it." (source 4)

**Requirements**
- [ ] Callback URL and OAuth scopes on the External Client App (Testing & Production)
  _(no quote: reviewer advice)_
- [ ] Managed package (2GP with a Dev Hub) to distribute to other orgs (Production)
  _(no quote: reviewer advice)_

**Blockers**
- [ ] Old tutorials say 'create a connected app' and the button is missing. Fix: Create an External Client App instead; connected app creation is disabled from Spring '26.
  _(no quote: reviewer advice)_
- [ ] Users from another company's org cannot log in. Fix: Local apps only work in their own org. Package and install the app, or use a per-customer app.
  _(no quote: reviewer advice)_
- [ ] Deleting the app in the source org breaks customers. Fix: Subscriber orgs depend on the source org's OAuth settings. Never delete it.
  > "If you delete the external client app from the source org, the subscriber org’s external client app breaks." (source 3)

**Not confirmed (shown as open questions)**
- AppExchange security review time and fee were not confirmed (only needed if you list on AppExchange).
- Whether Composio's own Salesforce docs already reflect the External Client App change.

### Agent draft (for comparison, not published)

- Difficulty: **medium** (Computed from confirmed facts: highest confirmed scope tier is basic (interaction_api); a confirmed quote mentions verification or review.); the model itself suggested medium
- Approval wait: Not stated in official docs
- Sources it used: [1](https://developer.salesforce.com/docs/service/messaging-api/guide/create-connected-app.html), [2](https://developer.salesforce.com/docs/marketing/pardot/guide/getting-started.html), [3](https://developer.salesforce.com/docs/atlas.en-us.api_streaming.meta/api_streaming/code_sample_auth_oauth.htm), [4](https://help.salesforce.com/s/articleView?language=en_US&id=xcloud.remoteaccess_oidc_dynamic_client_reg_flow.htm&type=5), [5](https://rizexlabs.com/salesforce-connected-app-setup-oauth-2-0-guide) (not official), [6](https://www.stevetecharc.com/courses/identity-access-architect/oauth-food-festival/what-the-wristband-lets-you-do) (not official)
- Steps: Open External Client Manager; Create a New External Client App; Enable OAuth Settings; Set Permitted Users to Self‑Authorize; Save and Test Authorization Flow; Set Distribution State to Packaged; Configure Admin‑Approved Users; Add Required OAuth Scopes
- Claims the guardrails removed (3):
  - Step: Submit for Review (if required) (Quote is real but does not mention this claim)
  - Step: Go Live (Quote is real but does not mention this claim)
  - Requirement: Selected OAuth scopes matching needed APIs (Quote is real but does not mention this claim)

**Your notes:**


---

## Gmail (Google Workspace)

### Official docs to open

1. [Choose Gmail API scopes](https://developers.google.com/workspace/gmail/api/auth/scopes)
2. [OAuth app verification overview](https://support.google.com/cloud/answer/13463073)
3. [Verification requirements](https://support.google.com/cloud/answer/13464321)
4. [Restricted scope verification](https://support.google.com/cloud/answer/13465431)
5. [Unverified apps, test users and user caps](https://support.google.com/cloud/answer/15549945)
6. [When verification is not required](https://support.google.com/cloud/answer/15549049)

### Doc-check (what will be published)

- [ ] **Difficulty to go live: hard.** Reading Gmail needs a restricted scope: Google verification plus an annual third-party security assessment. Sending only (gmail.send) is sensitive: verification, no assessment.
- [ ] **Setup effort:** 1-2 hours to test; days of prep for verification (estimate)
- [ ] **Approval wait:** Not stated by Google; restricted scopes add an annual security assessment

**Scopes**
- [ ] Manage labels only: `https://www.googleapis.com/auth/gmail.labels` = **basic**. Non-sensitive: no verification
  > "If your app utilizes only non-sensitive scopes, it is not mandatory for your app to complete the app verification process." (source 2)
- [ ] Send email: `https://www.googleapis.com/auth/gmail.send` = **sensitive**. Google OAuth app verification
  > "Apps that request access to scopes categorized as sensitive or restricted must complete Google's OAuth app verification before being granted access." (source 2)
- [ ] Read or modify email: `https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/gmail.modify https://www.googleapis.com/auth/gmail.compose` = **restricted**. Verification plus an annual security assessment (CASA)
  > "must undergo an annual security assessment" (source 4)
- [ ] Full mailbox incl. permanent delete: `https://mail.google.com/` = **restricted**. Restricted; Google says use it only for permanent deletion
  > "Request this scope only if your application needs to immediately and permanently delete threads and messages, bypassing the trash." (source 1)

**Build and test now** (Testing mode: up to 100 test users, and their logins expire after 7 days. No verification needed while testing.)
- [ ] [you] **Create a Google Cloud project and enable the Gmail API.** Google Auth Platform: set app name, support email, audience External.
  _(no quote: reviewer advice)_
- [ ] [you] **Add test users.** Add each tester's Google account (max 100).
  > "Projects configured with a publishing status of Testing are limited to up to 100 test users." (source 5)
- [ ] [you] **Create a Web OAuth client.** Add your Composio redirect URI as an authorized redirect URI. Copy client ID and secret.
  _(no quote: reviewer advice)_
- [ ] [agent] **Expect 7-day re-consent in testing.** Refresh tokens for test users die after 7 days; plan demos accordingly.
  > "Authorizations by a test user will expire seven days from the time of consent." (source 5)
- [ ] [agent] **Prepare the authorize URL.** Authorize at accounts.google.com/o/oauth2/v2/auth; token at oauth2.googleapis.com/token; request access_type=offline.
  _(no quote: reviewer advice)_

**Go live**
- [ ] [you] **Verify your domain in Search Console.** A project owner or editor must verify the authorized domain.
  > "must verify ownership of the authorized domain using Google Search Console." (source 3)
- [ ] [you] **Publish homepage and privacy policy.** The homepage must explain the app (not just a login page) and link the privacy policy.
  > "Your homepage can not be only a login page." (source 3)
- [ ] [agent] **Record a demo video and write scope justifications.** The kit below drafts both. The video must show the full consent screen.
  > "You must provide a detailed justification for your requested scope(s)." (source 3)
- [ ] [provider] **Submit for verification.** Google reviews; no time is stated in the docs read.
  _(no quote: reviewer advice)_
- [ ] [provider] **Annual security assessment (restricted scopes only).** A Google-approved assessor runs CASA; repeat yearly.
  > "All applications must be revalidated every year." (source 4)

**Requirements**
- [ ] Verified domain, homepage and privacy policy (Production)
  _(no quote: reviewer advice)_
- [ ] Demo video showing the consent screen (Production)
  _(no quote: reviewer advice)_
- [ ] Annual CASA security assessment for restricted scopes (Production)
  _(no quote: reviewer advice)_

**Blockers**
- [ ] Unverified app screen and a 100-user lifetime cap. Fix: Get verified before launch; the cap cannot be reset.
  > "100 new users in total, after the app presents the unverified app screen." (source 5)
- [ ] Demo connections break every week. Fix: Test-user tokens expire after 7 days in Testing mode; reconnect or publish.
  _(no quote: reviewer advice)_
- [ ] Requesting mail.google.com when gmail.readonly would do. Fix: Ask for the narrowest scope; full access is only for permanent deletion.
  _(no quote: reviewer advice)_

**Not confirmed (shown as open questions)**
- Google's docs read do not state review times for sensitive or restricted scopes.
- CASA assessment cost and who pays were not stated.

### Agent draft (for comparison, not published)

- Difficulty: **hard** (Computed from confirmed facts: highest confirmed scope tier is sensitive (https://www.googleapis.com/auth/gmail.readonly); a confirmed quote mentions restricted scopes or a security assessment.); the model itself suggested medium
- Approval wait: Not stated in docs
- Sources it used: [1](https://developers.google.com/gmail/api/auth/scopes), [2](https://developers.google.com/workspace/gmail/api/auth/web-server), [3](https://developers.google.com/identity/protocols/oauth2/scopes), [4](https://developers.google.com/identity/protocols/oauth2/resources/granular-permissions.md.txt), [5](https://developers.google.com/workspace/add-ons/concepts/gmail-addon-review), [6](https://groups.google.com/g/tyt-bce-hacpem/c/JG11rm3T9n8)
- Steps: Read Gmail API documentation; Create OAuth client ID; Configure OAuth consent screen; Test authorization flow; Add test users (optional); Publish to Google Workspace Marketplace (optional); Monitor usage and renew tokens; Maintain compliance
- Claims the guardrails removed (5):
  - Step: Submit OAuth verification request (Quote not found on any fetched page)
  - Step: Address verification feedback (Quote is real but does not mention this claim)
  - Requirement: Privacy policy URL (Quote is real but does not mention this claim)
  - Requirement: Terms of Service URL (Quote is real but does not mention this claim)
  - Blocker: App fails verification due to insufficient scope justification (Quote not found on any fetched page)

**Your notes:**


---

## Outlook (Microsoft 365)

### Official docs to open

1. [Register an application](https://learn.microsoft.com/en-us/entra/identity-platform/quickstart-register-app)
2. [Publisher verification](https://learn.microsoft.com/en-us/entra/identity-platform/publisher-verification-overview)
3. [Configure user consent](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/configure-user-consent)
4. [Authorization code flow](https://learn.microsoft.com/en-us/entra/identity-platform/v2-oauth2-auth-code-flow)

### Doc-check (what will be published)

- [ ] **Difficulty to go live: medium.** Registration is self-serve, but many organizations block consent to apps from unverified publishers. Publisher verification is free and fast if you already have a Microsoft AI Cloud Partner Program account; customers' admins may still need to consent.
- [ ] **Setup effort:** 20-30 min (plus partner account setup if needed) (estimate)
- [ ] **Approval wait:** None from Microsoft; verification takes minutes once requirements are met

**Scopes**
- [ ] Read the signed-in user's mail (delegated): `Mail.Read` = **basic**. Users can consent by default, unless their org restricts consent
  _(no quote: reviewer advice)_
- [ ] Read all mailboxes (application permission): `Mail.Read (application)` = **partner**. Only an admin can consent
  > "a user can consent to allow an app to access their mailbox but can't consent to allow an app unfettered access to read and write to all files in" (source 3)

**Build and test now** (Works for your own tenant and personal accounts immediately.)
- [ ] [you] **Register the app in Microsoft Entra.** Entra ID > App registrations > New registration.
  > "Browse to Entra ID > App registrations and select New registration." (source 1)
- [ ] [you] **Pick the account type.** For work and Outlook.com users choose 'Any Entra ID Tenant + Personal Microsoft accounts'.
  _(no quote: reviewer advice)_
- [ ] [you] **Add the Web redirect URI, a client secret and Graph permissions.** Add Mail.Read / Mail.Send delegated permissions as your agent needs.
  _(no quote: reviewer advice)_
- [ ] [agent] **Prepare the authorize URL.** Use the common tenant to accept both work and personal accounts.
  > "Valid values are common, organizations, consumers, and tenant identifiers." (source 4)

**Go live**
- [ ] [you] **Get publisher verified.** Needs a Partner One ID from a verified Microsoft AI Cloud Partner Program account and a verified domain. Apps registered with a personal Microsoft account cannot be verified.
  > "Developers who have already met these requirements can be verified in minutes." (source 2)
- [ ] [you] **Customer admins grant consent where required.** Orgs that restrict user consent need an admin to approve your app.
  > "we recommend that you allow user consent only for applications that have been published by a verified publisher." (source 3)

**Requirements**
- [ ] Microsoft AI Cloud Partner Program account (for publisher verification) (Production)
  _(no quote: reviewer advice)_
- [ ] Verified publisher domain (not *.onmicrosoft.com) (Production)
  _(no quote: reviewer advice)_

**Blockers**
- [ ] Users see 'unverified publisher' and cannot consent. Fix: Get publisher verification.
  > "users can't consent to most newly registered multitenant apps that aren't publisher verified." (source 2)
- [ ] Need admin approval in a customer tenant. Fix: Send the admin-consent link to the customer's admin, or reduce to delegated permissions users can grant.
  _(no quote: reviewer advice)_

**Not confirmed (shown as open questions)**
- Maximum client secret lifetime was not stated on the pages read.
- Whether delegated Mail.Read needs admin consent depends on each tenant's consent settings.

### Agent draft (for comparison, not published)

- Difficulty: **medium** (Computed from confirmed facts: highest confirmed scope tier is basic (Mail.Read.All); the docs confirm a provider review or approval step.); the model itself suggested medium
- Approval wait: Not stated in official docs
- Sources it used: [1](https://learn.microsoft.com/sr-cyrl-rs/azure/Databricks/agents/mcp-tools/managed-oauth), [2](https://learn.microsoft.com/fil-ph/azure/Databricks/agents/mcp-tools/managed-oauth), [3](https://learn.microsoft.com/en-us/outlook/rest/compare-graph), [4](https://learn.microsoft.com/en-us/samples/officedev/office-add-in-samples/outlook-add-in-sso-naa-ie), [5](https://learn.microsoft.com/en-us/office/dev/Add-ins/develop/register-sso-add-in-aad-v2), [6](https://learn.microsoft.com/en-in/answers/questions/2142972/how-to-verify-publish-outlook-app)
- Steps: Create Azure AD app registration; Configure client secret or certificate (if using client‑credentials flow); Test authorization flow; Request admin consent for sensitive scopes; Verify publisher (MPN) ID if publishing to Marketplace; Submit app for Microsoft certification (optional)
- Claims the guardrails removed (2):
  - Scope: Read user mail (Quote is real but does not mention this claim)
  - Step: Add required API permissions (Quote is real but does not mention this claim)

**Your notes:**


---

## X (Twitter)

### Official docs to open

1. [OAuth 2.0 Authorization Code Flow with PKCE](https://docs.x.com/resources/fundamentals/authentication/oauth-2-0/authorization-code)
2. [X API pricing](https://docs.x.com/x-api/getting-started/pricing)

### Doc-check (what will be published)

- [ ] **Difficulty to go live: medium.** No app review is stated, but every API call is paid (pay-per-use credits), and Composio has no managed X app, so you must bring your own.
- [ ] **Setup effort:** 20-30 min (estimate)
- [ ] **Approval wait:** None stated

**Scopes**
- [ ] Read posts and users: `tweet.read users.read` = **paid**. Billed per resource read
  > "The X API uses pay-per-usage pricing with no subscriptions." (source 2)
- [ ] Post: `tweet.write` = **paid**. Billed per post created
  _(no quote: reviewer advice)_
- [ ] Stay connected beyond 2 hours: `offline.access` = **basic**. Needed to get a refresh token
  > "If this scope is not passed, we will not generate a refresh token." (source 1)

**Build and test now** (You need API credits before calls succeed.)
- [ ] [you] **Create an app in the developer console.** Create a project and app; buy credits and set a spending limit.
  _(no quote: reviewer advice)_
- [ ] [you] **Turn on OAuth 2.0 user authentication.** App settings: app type (Web App for a confidential client), callback URI with exact match, website URL.
  > "To enable OAuth 2.0 in your App, you must enable it in your App's authentication settings found in the App settings section of the Developer Console." (source 1)
- [ ] [agent] **Prepare the authorize URL with PKCE.** Authorize at x.com/i/oauth2/authorize with code_challenge; exchange at api.x.com/2/oauth2/token quickly: the code lasts 30 seconds.
  > "The auth_code has a time limit of 30 seconds" (source 1)

**Go live**
- [ ] [you] **Budget for usage.** Reads and posts are billed per resource; set spending limits.
  > "Pay-per-usage plans are capped at 3 million Post reads per monthly billing cycle." (source 2)
- [ ] [you] **Bring your own app in Composio.** Composio has no managed X app; add your client ID and secret to an auth config.
  _(no quote: reviewer advice)_

**Requirements**
- [ ] API credits (pay-per-use) (Testing & Production)
  _(no quote: reviewer advice)_
- [ ] Exact-match callback URI (Testing & Production)
  > "Your callback URL. You will need to have exact match validation" (source 1)

**Blockers**
- [ ] Token exchange fails with invalid_request. Fix: The code expires in 30 seconds; exchange it immediately and send the same code_verifier.
  _(no quote: reviewer advice)_
- [ ] Connection drops after 2 hours. Fix: Request offline.access to get a refresh token.
  _(no quote: reviewer advice)_

**Not confirmed (shown as open questions)**
- Developer-account signup requirements could not be read (the portal requires login).
- No app review process is stated on the pages read.

### Agent draft (for comparison, not published)

- Difficulty: **medium** (Computed from confirmed facts: highest confirmed scope tier is basic (tweet.read, tweet.write, media.write, users.read, offline.access); a confirmed quote mentions verification or review.); the model itself suggested medium
- Approval wait: Not stated in official docs
- Sources it used: [1](https://devcommunity.x.com/t/permissions-not-set-for-basic-developer-account/233668/3), [2](https://devcommunity.x.com/t/review-request-sensitive-permissions-requested-warning-on-oauth-2-0-screen-rawwij-app-id-32447959/275832), [3](https://devcommunity.x.com/t/urgent-enable-oauth-2-0-scopes-for-app-id-29865829-basic-tier/241340), [4](https://devcommunity.x.com/t/announcing-the-hosted-x-mcp/269558), [5](https://devcommunity.x.com/t/cant-reach-redirect-uri/164355), [6](https://developer.twitter.com/content/developer-twitter/en/docs/authentication/oauth-2-0/user-access-token)
- Steps: Create X app; Copy client credentials; Build authorize URL; Exchange code for tokens; Request sensitive scopes (if needed); Enable requested scopes in portal
- Claims the guardrails removed (6):
  - Step: Register redirect URI (Quote not found on any fetched page)
  - Step: Provide required legal URLs (Quote is real but does not mention this claim)
  - Step: Submit app for production review (Quote is real but does not mention this claim)
  - Step: Go live (Quote is real but does not mention this claim)
  - Requirement: Redirect URI registered in the app (Quote not found on any fetched page)
  - Requirement: Privacy Policy URL (required for production) (Quote is real but does not mention this claim)

**Your notes:**

