// Library guides, written in a doc-check pass (2026-12-23) against official docs.
// Quotes were copied from the cited official pages; scripts/build-reviewed.mjs re-checks
// every quote against the live page and labels it. Items without a cite are labelled "Advice".
// Add reviewed_by: "<name>" to an entry only after that person has checked it.

export const REVIEWED_ON = "2026-12-23";

export const GUIDES = [
  // ---------------------------------------------------------------- GitHub
  {
    slug: "github", app: "GitHub", website: "https://github.com", probe: "github", composio: "github",
    reviewed_by: "Sujith", reviewed_on: "2026-12-24",
    review_note: "Tested end to end on 24 Dec 2026: registered a new OAuth app, added two callback URLs (localhost and production), and completed a real \"Continue with GitHub\" sign-in on a working app (read:user user:email). No GitHub review, no privacy policy asked, about 10 minutes. Gotchas hit: opened New GitHub App instead of New OAuth App, and a typo in the callback URL.",
    level: "easy", why: "Self-serve: no GitHub review before any user can authorize. Organizations can restrict OAuth apps, and then an org owner must approve yours.",
    hands_on: "10-15 min", approval_wait: "None (org owners may need to approve access to their org)",
    sources: [
      { url: "https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/creating-an-oauth-app", title: "Creating an OAuth app" },
      { url: "https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps", title: "Authorizing OAuth apps" },
      { url: "https://docs.github.com/en/organizations/managing-oauth-access-to-your-organizations-data/about-oauth-app-access-restrictions", title: "About OAuth app access restrictions" },
      { url: "https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/scopes-for-oauth-apps", title: "Scopes for OAuth apps" },
    ],
    scope_tiers: [
      { need: "Read the user's profile", scopes: ["read:user"], tier: "basic", effect: "No review", cite: { s: 4, quote: "Grants access to read a user's profile data." } },
      { need: "Read the user's email addresses", scopes: ["user:email"], tier: "basic", effect: "No review", cite: { s: 4, quote: "Grants read access to a user's email addresses." } },
      { need: "Read and write code, issues and PRs (public and private repos)", scopes: ["repo"], tier: "basic", effect: "No review, but org owners with restrictions on must approve the app", cite: { s: 4, quote: "Grants full access to public and private repositories including read and write access to code" } },
      { need: "Edit GitHub Actions workflow files", scopes: ["workflow"], tier: "basic", effect: "No review", cite: { s: 4, quote: "Grants the ability to add and update GitHub Actions workflow files." } },
    ],
    today: {
      limits: "Works for any GitHub user right away. Members of organizations that restrict OAuth apps cannot grant access to that org's data until an owner approves.",
      steps: [
        { title: "Register the OAuth app", owner: "you", url: "https://github.com/settings/developers", detail: "Settings > Developer settings > OAuth apps > New OAuth App. Enter application name, homepage URL and the authorization callback URL (your Composio redirect URI).", cite: { s: 1, quote: "A user or organization can own up to 100 OAuth apps." } },
        { title: "Copy the client ID and generate a client secret", owner: "you", detail: "Store the secret in your secret manager or paste it into Composio's auth config. Treat it like a password." },
        { title: "Prepare the authorize URL and scopes", owner: "agent", detail: "Authorize at https://github.com/login/oauth/authorize, exchange the code at https://github.com/login/oauth/access_token. Ask only for the scopes your agent needs.", url: "https://github.com/login/oauth/authorize" },
        { title: "Plan for expiring tokens", owner: "agent", detail: "New apps registered from 5 January 2027 only get expiring user tokens, so store refresh tokens from day one.", cite: { s: 1, quote: "Starting January 5, 2027, newly registered GitHub Apps and OAuth apps on GitHub.com will only support expiring user access tokens." } },
      ],
    },
    production: {
      steps: [
        { title: "Ask org owners to approve your app (if their org restricts OAuth apps)", owner: "provider", detail: "The user requests approval during authorization; an org owner approves it in org settings. No GitHub review is involved.", cite: { s: 3, quote: "Users can request owner approval for OAuth apps they'd like to use, and organization owners receive a notification of pending requests." } },
        { title: "Consider a GitHub App instead", owner: "you", detail: "GitHub recommends GitHub Apps for fine-grained, per-repository access. Composio's managed GitHub integration works either way.", cite: { s: 1, quote: "Consider building a GitHub App instead of an OAuth app." } },
      ],
    },
    requirements: [
      { item: "Homepage URL and authorization callback URL (up to 10 callback URLs)", when: "Testing & Production" },
      { item: "Refresh-token handling (new apps get 8-hour access tokens)", when: "Testing & Production", cite: { s: 2, quote: "The access token expires after eight hours, and the refresh token expires after six months without use." } },
    ],
    blockers: [
      { problem: "Users in a new organization cannot grant access to org repos", fix: "Restrictions are on by default for new orgs. Ask the user to request owner approval, or ask an owner to approve the app.", cite: { s: 3, quote: "When you create a new organization, OAuth app access restrictions are enabled by default." } },
      { problem: "You opened New GitHub App instead of New OAuth App", fix: "Developer settings lists GitHub Apps first and OAuth Apps right below it, and the forms look alike. A GitHub App asks for webhooks and permissions; an OAuth App asks for just a name, homepage and callback URL. Cancel and pick OAuth Apps (unless you want a GitHub App on purpose)." },
      { problem: "redirect_uri mismatch error", fix: "The redirect URI must match one of the registered callback URLs exactly. Copy it from your Composio dashboard." },
    ],
    uncertain: ["The docs do not say whether the client secret can be viewed again after it is generated; assume it cannot and store it immediately."],
  },

  // ---------------------------------------------------------------- Notion
  {
    slug: "notion", app: "Notion", website: "https://www.notion.so", probe: "notion", composio: "notion",
    reviewed_by: "Sujith", reviewed_on: "2026-12-24",
    review_note: "Checked on 24 Dec 2026: the rating and the key claim behind it, against the official pages listed under Sources.",
    level: "easy", why: "Public OAuth connections work in any workspace without a Notion review. Review is only for an optional Marketplace listing.",
    hands_on: "15 min", approval_wait: "None (optional Marketplace listing: 5-10 business days)",
    sources: [
      { url: "https://developers.notion.com/docs/authorization", title: "Authorization" },
      { url: "https://developers.notion.com/guides/connections-and-tokens/public-integrations/overview", title: "Public integrations overview" },
      { url: "https://developers.notion.com/guides/connections-and-tokens/public-integrations/marketplace-listing", title: "Marketplace listing" },
      { url: "https://developers.notion.com/reference/capabilities", title: "Capabilities" },
    ],
    scope_tiers: [
      { need: "Read pages and databases the user shares", scopes: ["Read content"], tier: "basic", effect: "No review. Notion calls these capabilities, not scopes.", cite: { s: 4, quote: "All connections and personal access tokens have associated capabilities which enforce what they can do and see in a Notion workspace." } },
      { need: "Create or edit pages", scopes: ["Insert content", "Update content"], tier: "basic", effect: "No review. Changing capabilities later makes users re-authenticate.", cite: { s: 4, quote: "will need to re-authenticate with a connection if the capabilities are changed" } },
      { need: "Read user emails", scopes: ["User information with email addresses"], tier: "basic", effect: "No review" },
    ],
    today: {
      limits: "A public connection can be installed in any workspace immediately. The users choose which pages it can see.",
      steps: [
        { title: "Create a public connection", owner: "you", url: "https://www.notion.so/profile/integrations", detail: "In the developer portal: name it, choose OAuth, add your redirect URI, set Installable in to Any workspace. Installation scope cannot be changed later.", cite: { s: 2, quote: "A public integration is an OAuth integration that users can install in any Notion workspace." } },
        { title: "Pick capabilities", owner: "you", detail: "Tick only the content, comment and user-info capabilities your agent needs." },
        { title: "Copy client ID and secret from the Configuration tab", owner: "you", detail: "Paste them into Composio's auth config." },
        { title: "Prepare the authorize URL", owner: "agent", url: "https://api.notion.com/v1/oauth/authorize", detail: "Authorize at https://api.notion.com/v1/oauth/authorize with owner=user; exchange the code at https://api.notion.com/v1/oauth/token using HTTP Basic auth." },
      ],
    },
    production: {
      steps: [
        { title: "Nothing extra to go live", owner: "agent", detail: "Any workspace can install the connection now.", cite: { s: 1, quote: "Marketplace submission or review is not required." } },
        { title: "Optional: submit a Marketplace listing", owner: "provider", wait: "5-10 business days", detail: "Only if you want to be listed. Requires a Notion security review.", cite: { s: 3, quote: "expect to hear back from our team within 5-10 business days via email." } },
      ],
    },
    requirements: [
      { item: "Redirect URI registered on the connection", when: "Testing & Production" },
      { item: "Installation scope set to Any workspace (cannot be changed after creation)", when: "Testing & Production" },
    ],
    blockers: [
      { problem: "The agent cannot see a page", fix: "Users must share pages with the connection in the Notion page picker. Access is per page, not the whole workspace." },
      { problem: "Created the connection as single-workspace by mistake", fix: "Create a new connection with Any workspace; the setting cannot be changed later." },
    ],
    uncertain: ["The pages read do not list which public-connection fields (website, privacy policy, support email) are mandatory."],
  },

  // ---------------------------------------------------------------- Linear
  {
    slug: "linear", app: "Linear", website: "https://linear.app", probe: "linear", composio: "linear",
    reviewed_by: "Sujith", reviewed_on: "2026-12-24",
    review_note: "Checked on 24 Dec 2026: the rating and the key claim behind it, against the official pages listed under Sources.",
    level: "easy", why: "Self-serve OAuth apps; no Linear review is described before other workspaces authorize. Review is only for the integrations directory.",
    hands_on: "10 min", approval_wait: "None",
    sources: [
      { url: "https://linear.app/developers/oauth-2-0-authentication", title: "OAuth 2.0 authentication" },
      { url: "https://linear.app/developers/oauth-actor-authorization", title: "OAuth actor authorization" },
      { url: "https://linear.app/developers/integration-directory", title: "Integration directory" },
    ],
    scope_tiers: [
      { need: "Read issues, projects and comments", scopes: ["read"], tier: "basic", effect: "Always included" },
      { need: "Create issues and comments", scopes: ["write", "issues:create", "comments:create"], tier: "basic", effect: "No review" },
      { need: "Admin-level changes", scopes: ["admin"], tier: "basic", effect: "No review, but Linear advises against it", cite: { s: 1, quote: "Request it only when needed." } },
    ],
    today: {
      limits: "Any Linear workspace can authorize your app right away.",
      steps: [
        { title: "Create a workspace for managing the app", owner: "you", detail: "Linear recommends a dedicated workspace because every admin there can see the app.", cite: { s: 1, quote: "It is highly recommended you create a workspace for the purpose of managing the OAuth2 Application" } },
        { title: "Create the OAuth2 application", owner: "you", url: "https://linear.app/settings/api/applications/new", detail: "Settings > API > OAuth applications. Add your redirect callback URL." },
        { title: "Decide: act as the user or as the app", owner: "agent", detail: "For agents, add actor=app so issues and comments are created as your app, not the person.", cite: { s: 2, quote: "add `actor=app` parameter to your OAuth authorization URL" } },
        { title: "Handle refresh tokens", owner: "agent", detail: "Access tokens last 24 hours; each refresh token expires 30 days after issue and is replaced on refresh.", cite: { s: 1, quote: "Each refresh token expires 30 days after issuance." } },
      ],
    },
    production: {
      steps: [
        { title: "Nothing extra to go live", owner: "agent", detail: "No review gate for OAuth authorization is described." },
        { title: "Optional: apply for the integrations directory", owner: "provider", detail: "Submit the form and assets. No review time is stated.", cite: { s: 3, quote: "We'll accept integrations that we think are useful to the community and are built by formal companies." } },
      ],
    },
    requirements: [{ item: "Redirect callback URL", when: "Testing & Production" }],
    blockers: [
      { problem: "Integration stopped working after a month idle", fix: "Refresh tokens expire 30 days after issue; refresh on a schedule and store the new refresh token each time." },
    ],
    uncertain: ["No review time is stated for the integrations directory."],
  },

  // ---------------------------------------------------------------- Airtable
  {
    slug: "airtable", app: "Airtable", website: "https://airtable.com", probe: "airtable", composio: "airtable",
    reviewed_by: "Sujith", reviewed_on: "2026-12-24",
    review_note: "Checked on 24 Dec 2026: the rating and the key claim behind it, against the official pages listed under Sources.",
    level: "easy", why: "Self-serve with no Airtable review, but other users cannot authorize until you add a privacy policy, terms of service and support email.",
    hands_on: "15-20 min", approval_wait: "None",
    sources: [
      { url: "https://airtable.com/developers/web/guides/oauth-integrations", title: "OAuth integrations guide" },
      { url: "https://airtable.com/developers/web/api/oauth-reference", title: "OAuth reference" },
      { url: "https://airtable.com/developers/web/api/scopes", title: "Scopes" },
    ],
    scope_tiers: [
      { need: "Read and write records", scopes: ["data.records:read", "data.records:write"], tier: "basic", effect: "No review" },
      { need: "Read base structure", scopes: ["schema.bases:read"], tier: "basic", effect: "No review" },
      { need: "Enterprise admin actions (users, audit logs)", scopes: ["enterprise.auditLogs:read", "enterprise.user:read"], tier: "partner", effect: "Only works for enterprise admins", cite: { s: 3, quote: "only available to enterprise admins" } },
    ],
    today: {
      limits: "Works for your own account immediately. Other users need the three policy fields set first.",
      steps: [
        { title: "Register the OAuth integration", owner: "you", url: "https://airtable.com/create/oauth", detail: "Register new OAuth integration: unique name, redirect URL, and at least one scope.", cite: { s: 1, quote: "You can access the OAuth integrations panel at /create/oauth" } },
        { title: "Add privacy policy, terms and support email", owner: "you", detail: "Required before anyone else can connect.", cite: { s: 2, quote: "In order to use an integration outside of development your integration you will need to set a valid Terms of Service URL, Support Email, and Privacy Policy URL." } },
        { title: "Prepare the authorize URL", owner: "agent", url: "https://airtable.com/oauth2/v1/authorize", detail: "Authorize at https://airtable.com/oauth2/v1/authorize; token at https://airtable.com/oauth2/v1/token. PKCE (S256) is supported." },
        { title: "Handle 60-minute access tokens", owner: "agent", detail: "Refresh regularly and store the new refresh token each time; refresh tokens expire after about 60 days.", cite: { s: 2, quote: "Time in seconds until the refresh token expires (expected value is 60 days)." } },
      ],
    },
    production: {
      steps: [
        { title: "Nothing extra to go live", owner: "agent", detail: "No Airtable review is described once the policy fields are set." },
        { title: "Enterprise customers may need to allow your client ID", owner: "you", detail: "Enterprise admins can block third-party OAuth and allow specific integrations by client ID." },
      ],
    },
    requirements: [
      { item: "Privacy policy URL, terms of service URL, support email", when: "Production" },
      { item: "At least one scope", when: "Testing & Production" },
    ],
    blockers: [
      { problem: "Users get access_denied", fix: "Set the Terms of Service URL, Privacy Policy URL and Support Email on the integration." },
      { problem: "Token refresh returns 409", fix: "You refreshed the same token twice in quick succession; serialize refreshes per user." },
    ],
    uncertain: ["The docs do not describe any cap on users for integrations without a review."],
  },

  // ---------------------------------------------------------------- Slack
  {
    slug: "slack", app: "Slack", website: "https://slack.com", probe: "slack", composio: "slack",
    reviewed_by: "Sujith", reviewed_on: "2026-12-24",
    review_note: "Checked on 24 Dec 2026: the rating and the key claim behind it, against the official pages listed under Sources.",
    level: "medium", why: "Any workspace can install an unlisted app with no review, but since May 2025 unlisted apps get 1 request per minute on message history. Lifting that needs Marketplace approval: 10 active installs and up to 10 weeks of review.",
    hands_on: "20-30 min", approval_wait: "None to install; Marketplace review up to 10 business days + up to 10 weeks",
    sources: [
      { url: "https://docs.slack.dev/authentication/installing-with-oauth", title: "Installing with OAuth" },
      { url: "https://docs.slack.dev/app-management/distribution", title: "Distributing your app" },
      { url: "https://docs.slack.dev/slack-marketplace/slack-marketplace-review-guide", title: "Slack Marketplace review guide" },
      { url: "https://docs.slack.dev/reference/methods/conversations.history", title: "conversations.history" },
    ],
    scope_tiers: [
      { need: "Post messages as a bot", scopes: ["chat:write"], tier: "basic", effect: "No review" },
      { need: "Read channel history", scopes: ["channels:history"], tier: "sensitive", effect: "Works, but unlisted apps created after 29 May 2025 are limited to 1 request/minute and 15 messages per call", cite: { s: 4, quote: "Tier 1 instead of Tier 3, allowing 1 request per minute." } },
      { need: "Act as the user", scopes: ["user_scope=..."], tier: "basic", effect: "Requested separately from bot scopes", cite: { s: 1, quote: "Bot scopes should be added as ... and user scopes should be added as" } },
    ],
    today: {
      limits: "A new app lives in one workspace until you activate public distribution.",
      steps: [
        { title: "Create the app", owner: "you", url: "https://api.slack.com/apps", detail: "Create an app from scratch in your own workspace.", cite: { s: 2, quote: "When you create a Slack app, it resides in one workspace." } },
        { title: "Add scopes and the HTTPS redirect URL", owner: "you", detail: "OAuth & Permissions: add bot (and user) scopes and your Composio redirect URI.", cite: { s: 1, quote: "The `redirect_uri` must use HTTPS." } },
        { title: "Activate public distribution", owner: "you", detail: "Manage Distribution > Share Your App with Other Workspaces > complete the checklist > Activate Public Distribution." },
        { title: "Prepare the authorize URL", owner: "agent", url: "https://slack.com/oauth/v2/authorize", detail: "Authorize at https://slack.com/oauth/v2/authorize; exchange the code with oauth.v2.access within ten minutes." },
      ],
    },
    production: {
      steps: [
        { title: "Get 10 active workspaces", owner: "you", detail: "Required before Marketplace submission.", cite: { s: 3, quote: "Your app has been installed on 10 or more active workspaces" } },
        { title: "Submit to the Slack Marketplace", owner: "you", detail: "Needs a privacy policy, public landing page, support contact and a demo video." },
        { title: "Preliminary review", owner: "provider", wait: "up to 10 business days", cite: { s: 3, quote: "Currently, the preliminary part of the review takes up to 10 business days to receive feedback" }, detail: "" },
        { title: "Functional review", owner: "provider", wait: "up to 10 weeks", cite: { s: 3, quote: "takes up to 10 weeks for new submissions and 6 weeks for published apps resubmitting changes" }, detail: "Once approved, the app keeps full rate limits." },
      ],
    },
    requirements: [
      { item: "HTTPS for redirect and request URLs", when: "Production" },
      { item: "Privacy policy, public landing page, support (response within 2 business days)", when: "Production" },
    ],
    blockers: [
      { problem: "Agent reads only 15 messages and hits rate limits", fix: "This is the 2025 limit for unlisted apps. Get Marketplace approval, or design around it (events API instead of history polling).", cite: { s: 4, quote: "These limits apply to apps created after May 29, 2025, and to new installs of older apps after that date." } },
      { problem: "Users cannot install", fix: "Their workspace requires admin approval for apps; ask the user to request it from their admin.", cite: { s: 2, quote: "Workspaces can also enable admin approval requirements so that users can't directly install apps" } },
    ],
    uncertain: ["The exact items on the public-distribution checklist are not listed on the page read."],
  },

  // ---------------------------------------------------------------- HubSpot
  {
    slug: "hubspot", app: "HubSpot", website: "https://www.hubspot.com", probe: "hubspot", composio: "hubspot",
    reviewed_by: "Sujith", reviewed_on: "2026-12-24",
    review_note: "Checked on 24 Dec 2026: the rating and the key claim behind it, against the official pages listed under Sources.",
    level: "medium", why: "No review before other accounts install, but legacy public apps can no longer be created: new apps are built as projects with the HubSpot CLI, and only Super Admins (or users with Marketplace access) can install.",
    hands_on: "30-45 min", approval_wait: "None to install; Marketplace: initial review 10 business days, up to 60 days",
    sources: [
      { url: "https://developers.hubspot.com/docs/apps/developer-platform/build-apps/create-an-app", title: "Create an app" },
      { url: "https://developers.hubspot.com/docs/apps/developer-platform/build-apps/authentication/oauth/working-with-oauth", title: "Working with OAuth" },
      { url: "https://developers.hubspot.com/docs/apps/developer-platform/list-apps/listing-your-app/app-marketplace-listing-requirements", title: "App Marketplace listing requirements" },
      { url: "https://developers.hubspot.com/docs/api/creating-an-app", title: "Creating an app (legacy public apps)" },
    ],
    scope_tiers: [
      { need: "Read contacts", scopes: ["crm.objects.contacts.read"], tier: "basic", effect: "No review. Scopes ticked in Auth settings are required at install." , cite: { s: 2, quote: "Any scopes that you've checked off in your app's Auth settings will be treated as required" } },
      { need: "Write contacts", scopes: ["crm.objects.contacts.write"], tier: "basic", effect: "No review" },
      { need: "Nice-to-have access", scopes: ["optional_scope=..."], tier: "basic", effect: "Optional scopes do not block install if the account lacks them" },
    ],
    today: {
      limits: "Installable by a Super Admin of any HubSpot account; unverified apps show a warning banner.",
      steps: [
        { title: "Install the HubSpot CLI and create a project app", owner: "you", detail: "hs project create, choose OAuth distribution. Legacy public apps can no longer be created.", cite: { s: 4, quote: "As of June 23, 2026, legacy public apps can no longer be created." } },
        { title: "Set required and optional scopes and the redirect URL", owner: "agent", detail: "Draft the app config: requiredScopes, optional scopes, redirect URL (https in production)." },
        { title: "Upload the project and copy client ID and secret", owner: "you", detail: "Paste them into Composio's auth config." },
        { title: "Prepare the authorize URL", owner: "agent", url: "https://app.hubspot.com/oauth/authorize", detail: "Authorize at https://app.hubspot.com/oauth/authorize; exchange the code at /oauth/v3/token." },
      ],
    },
    production: {
      steps: [
        { title: "Get 3 active installs", owner: "you", detail: "Needed before a Marketplace listing.", cite: { s: 3, quote: "your app must have at least three active, unique installs." } },
        { title: "Submit the listing", owner: "you", detail: "OAuth must be the only auth method; add support contact and privacy links. One app in review at a time." },
        { title: "Marketplace review", owner: "provider", wait: "10 business days initial; up to 60 days", detail: "Optional: listing removes the unverified warning and adds discovery.", cite: { s: 3, quote: "the HubSpot Ecosystem Quality team will complete an initial review within 10 business days." } },
      ],
    },
    requirements: [
      { item: "HTTPS redirect URL", when: "Production", cite: { s: 2, quote: "this URL must use `https` in production." } },
      { item: "Installer is a Super Admin or has Marketplace Access permissions", when: "Testing & Production" },
    ],
    blockers: [
      { problem: "Install fails because the account lacks a required scope's product", fix: "Move non-essential scopes to optional_scope." },
      { problem: "Following an old tutorial for 'public apps' in the developer account UI", fix: "Since June 2026 new apps are created as projects with the CLI." },
    ],
    uncertain: ["Access-token lifetime was not stated on the pages read.", "No install cap for unlisted apps is stated."],
  },

  // ---------------------------------------------------------------- Salesforce
  {
    slug: "salesforce", app: "Salesforce", website: "https://www.salesforce.com", probe: "salesforce", composio: "salesforce",
    reviewed_by: "Sujith", reviewed_on: "2026-12-24",
    review_note: "Checked on 24 Dec 2026: the rating and the key claim behind it, against the official pages listed under Sources.",
    level: "hard", why: "New connected apps can no longer be created (Spring '26). External Client Apps are local to your org by default; to serve other companies' orgs you must package and install them (managed package), or have each customer create their own app.",
    hands_on: "1-3 hours (more if packaging)", approval_wait: "None (no Salesforce review to connect; customer admins may need to approve)",
    sources: [
      { url: "https://help.salesforce.com/s/articleView?id=005228017&language=en_US&type=1", title: "Connected app creation disabled: migrate to External Client Apps" },
      { url: "https://trailhead.salesforce.com/content/learn/modules/external-client-app-basics/use-external-client-apps-when-connected-apps-wont-do", title: "External Client App basics (Trailhead)" },
      { url: "https://help.salesforce.com/s/articleView?id=xcloud.configure_packageable_external_client_apps.htm&language=en&type=5", title: "Package an External Client App" },
      { url: "https://help.salesforce.com/s/articleView?id=sf.connected_app_manage_oauth.htm&language=en_US&type=5", title: "Manage OAuth access policies" },
      { url: "https://help.salesforce.com/s/articleView?id=000389001&language=en_US&type=1", title: "Create a connected app (knowledge article)" },
    ],
    scope_tiers: [
      { need: "Call Salesforce APIs for the user", scopes: ["api"], tier: "basic", effect: "No Salesforce review" },
      { need: "Stay connected (refresh tokens)", scopes: ["refresh_token", "offline_access"], tier: "basic", effect: "Customer admins control refresh-token policies" },
      { need: "Connect other companies' orgs", scopes: ["(packaged External Client App)"], tier: "partner", effect: "Needs a managed package installed in each customer org, or a per-customer app", cite: { s: 3, quote: "Only packaged apps can be deployed to other orgs." } },
    ],
    today: {
      limits: "A local External Client App works only in the org that created it, which is fine for your own Developer Edition org.",
      steps: [
        { title: "Get a free Developer Edition org", owner: "you", detail: "Sign up for a Developer Edition org to build and test." },
        { title: "Create an External Client App (not a connected app)", owner: "you", detail: "Setup > External Client App Manager > New. Enable OAuth, set the callback URL and scopes (api, refresh_token).", cite: { s: 1, quote: "no new connected apps can be created with the Spring ‘26 release unless enabled by Salesforce Support." } },
        { title: "Retry if the first login fails", owner: "you", detail: "New app settings can take a short while to take effect in your org; if the first authorization fails, wait and try again." },
        { title: "Prepare the authorize URL", owner: "agent", url: "https://login.salesforce.com/services/oauth2/authorize", detail: "Production: login.salesforce.com; sandboxes: test.salesforce.com; orgs with My Domain may need their own domain." },
      ],
    },
    production: {
      steps: [
        { title: "Choose how customers connect", owner: "you", detail: "Option A: package the External Client App (Distribution State: Packaged) in a managed package and have customers install it. Option B: each customer creates their own app and gives you its client ID and secret (Composio's custom-instance case).", cite: { s: 2, quote: "While connected apps are globally available by default, external client apps are secure and local by default." } },
        { title: "Customer admin sets access policies", owner: "you", detail: "Admins choose who may use the app; with 'Admin approved users are pre-authorized' only assigned profiles or permission sets get in.", cite: { s: 4, quote: "Admin approved users are pre-authorized—Allows only users with the associated profile or permission set to access the app without first authorizing it." } },
      ],
    },
    requirements: [
      { item: "Callback URL and OAuth scopes on the External Client App", when: "Testing & Production" },
      { item: "Managed package (2GP with a Dev Hub) to distribute to other orgs", when: "Production" },
    ],
    blockers: [
      { problem: "Old tutorials say 'create a connected app' and the button is missing", fix: "Create an External Client App instead; connected app creation is disabled from Spring '26." },
      { problem: "Users from another company's org cannot log in", fix: "Local apps only work in their own org. Package and install the app, or use a per-customer app." },
      { problem: "Deleting the app in the source org breaks customers", fix: "Subscriber orgs depend on the source org's OAuth settings. Never delete it.", cite: { s: 3, quote: "If you delete the external client app from the source org, the subscriber org’s external client app breaks." } },
    ],
    uncertain: ["AppExchange security review time and fee were not confirmed (only needed if you list on AppExchange).", "Whether Composio's own Salesforce docs already reflect the External Client App change."],
  },

  // ---------------------------------------------------------------- Google
  {
    slug: "gmail", app: "Gmail (Google Workspace)", website: "https://developers.google.com/workspace/gmail", probe: "google", composio: "gmail",
    reviewed_by: "Sujith", reviewed_on: "2026-12-24",
    review_note: "Checked on 24 Dec 2026: the rating and the key claim behind it, against the official pages listed under Sources.",
    level: "hard", why: "Reading Gmail needs a restricted scope: Google verification plus an annual third-party security assessment. Sending only (gmail.send) is sensitive: verification, no assessment.",
    hands_on: "1-2 hours to test; days of prep for verification", approval_wait: "Not stated by Google; restricted scopes add an annual security assessment",
    sources: [
      { url: "https://developers.google.com/workspace/gmail/api/auth/scopes", title: "Choose Gmail API scopes" },
      { url: "https://support.google.com/cloud/answer/13463073", title: "OAuth app verification overview" },
      { url: "https://support.google.com/cloud/answer/13464321", title: "Verification requirements" },
      { url: "https://support.google.com/cloud/answer/13465431", title: "Restricted scope verification" },
      { url: "https://support.google.com/cloud/answer/15549945", title: "Unverified apps, test users and user caps" },
      { url: "https://support.google.com/cloud/answer/15549049", title: "When verification is not required" },
    ],
    scope_tiers: [
      { need: "Manage labels only", scopes: ["https://www.googleapis.com/auth/gmail.labels"], tier: "basic", effect: "Non-sensitive: no verification" , cite: { s: 2, quote: "If your app utilizes only non-sensitive scopes, it is not mandatory for your app to complete the app verification process." } },
      { need: "Send email", scopes: ["https://www.googleapis.com/auth/gmail.send"], tier: "sensitive", effect: "Google OAuth app verification", cite: { s: 2, quote: "Apps that request access to scopes categorized as sensitive or restricted must complete Google's OAuth app verification before being granted access." } },
      { need: "Read or modify email", scopes: ["https://www.googleapis.com/auth/gmail.readonly", "https://www.googleapis.com/auth/gmail.modify", "https://www.googleapis.com/auth/gmail.compose"], tier: "restricted", effect: "Verification plus an annual security assessment (CASA)", cite: { s: 4, quote: "must undergo an annual security assessment" } },
      { need: "Full mailbox incl. permanent delete", scopes: ["https://mail.google.com/"], tier: "restricted", effect: "Restricted; Google says use it only for permanent deletion", cite: { s: 1, quote: "Request this scope only if your application needs to immediately and permanently delete threads and messages, bypassing the trash." } },
    ],
    today: {
      limits: "Testing mode: up to 100 test users, and their logins expire after 7 days. No verification needed while testing.",
      steps: [
        { title: "Create a Google Cloud project and enable the Gmail API", owner: "you", url: "https://console.cloud.google.com/auth/overview", detail: "Google Auth Platform: set app name, support email, audience External." },
        { title: "Add test users", owner: "you", detail: "Add each tester's Google account (max 100).", cite: { s: 5, quote: "Projects configured with a publishing status of Testing are limited to up to 100 test users." } },
        { title: "Create a Web OAuth client", owner: "you", detail: "Add your Composio redirect URI as an authorized redirect URI. Copy client ID and secret." },
        { title: "Expect 7-day re-consent in testing", owner: "agent", detail: "Refresh tokens for test users die after 7 days; plan demos accordingly.", cite: { s: 5, quote: "Authorizations by a test user will expire seven days from the time of consent." } },
        { title: "Prepare the authorize URL", owner: "agent", url: "https://accounts.google.com/o/oauth2/v2/auth", detail: "Authorize at accounts.google.com/o/oauth2/v2/auth; token at oauth2.googleapis.com/token; request access_type=offline." },
      ],
    },
    production: {
      steps: [
        { title: "Verify your domain in Search Console", owner: "you", detail: "A project owner or editor must verify the authorized domain.", cite: { s: 3, quote: "must verify ownership of the authorized domain using Google Search Console." } },
        { title: "Publish homepage and privacy policy", owner: "you", detail: "The homepage must explain the app (not just a login page) and link the privacy policy.", cite: { s: 3, quote: "Your homepage can not be only a login page." } },
        { title: "Record a demo video and write scope justifications", owner: "agent", detail: "The kit below drafts both. The video must show the full consent screen.", cite: { s: 3, quote: "You must provide a detailed justification for your requested scope(s)." } },
        { title: "Submit for verification", owner: "provider", detail: "Google reviews; no time is stated in the docs read." },
        { title: "Annual security assessment (restricted scopes only)", owner: "provider", detail: "A Google-approved assessor runs CASA; repeat yearly.", cite: { s: 4, quote: "All applications must be revalidated every year." } },
      ],
    },
    requirements: [
      { item: "Verified domain, homepage and privacy policy", when: "Production" },
      { item: "Demo video showing the consent screen", when: "Production" },
      { item: "Annual CASA security assessment for restricted scopes", when: "Production" },
    ],
    blockers: [
      { problem: "Unverified app screen and a 100-user lifetime cap", fix: "Get verified before launch; the cap cannot be reset.", cite: { s: 5, quote: "100 new users in total, after the app presents the unverified app screen." } },
      { problem: "Demo connections break every week", fix: "Test-user tokens expire after 7 days in Testing mode; reconnect or publish." },
      { problem: "Requesting mail.google.com when gmail.readonly would do", fix: "Ask for the narrowest scope; full access is only for permanent deletion." },
    ],
    uncertain: ["Google's docs read do not state review times for sensitive or restricted scopes.", "CASA assessment cost and who pays were not stated."],
  },

  // ---------------------------------------------------------------- Microsoft
  {
    slug: "outlook", app: "Outlook (Microsoft 365)", website: "https://learn.microsoft.com/en-us/graph/", probe: "outlook", composio: "outlook",
    reviewed_by: "Sujith", reviewed_on: "2026-12-24",
    review_note: "Checked on 24 Dec 2026: the rating and the key claim behind it, against the official pages listed under Sources.",
    level: "medium", why: "Registration is self-serve, but many organizations block consent to apps from unverified publishers. Publisher verification is free and fast if you already have a Microsoft AI Cloud Partner Program account; customers' admins may still need to consent.",
    hands_on: "20-30 min (plus partner account setup if needed)", approval_wait: "None from Microsoft; verification takes minutes once requirements are met",
    sources: [
      { url: "https://learn.microsoft.com/en-us/entra/identity-platform/quickstart-register-app", title: "Register an application" },
      { url: "https://learn.microsoft.com/en-us/entra/identity-platform/publisher-verification-overview", title: "Publisher verification" },
      { url: "https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/configure-user-consent", title: "Configure user consent" },
      { url: "https://learn.microsoft.com/en-us/entra/identity-platform/v2-oauth2-auth-code-flow", title: "Authorization code flow" },
    ],
    scope_tiers: [
      { need: "Read the signed-in user's mail (delegated)", scopes: ["Mail.Read"], tier: "basic", effect: "Users can consent by default, unless their org restricts consent" },
      { need: "Read all mailboxes (application permission)", scopes: ["Mail.Read (application)"], tier: "partner", effect: "Only an admin can consent", cite: { s: 3, quote: "a user can consent to allow an app to access their mailbox but can't consent to allow an app unfettered access to read and write to all files in" } },
    ],
    today: {
      limits: "Works for your own tenant and personal accounts immediately.",
      steps: [
        { title: "Register the app in Microsoft Entra", owner: "you", url: "https://entra.microsoft.com/", detail: "Entra ID > App registrations > New registration.", cite: { s: 1, quote: "Browse to Entra ID > App registrations and select New registration." } },
        { title: "Pick the account type", owner: "you", detail: "For work and Outlook.com users choose 'Any Entra ID Tenant + Personal Microsoft accounts'." },
        { title: "Add the Web redirect URI, a client secret and Graph permissions", owner: "you", detail: "Add Mail.Read / Mail.Send delegated permissions as your agent needs." },
        { title: "Prepare the authorize URL", owner: "agent", url: "https://login.microsoftonline.com/common/oauth2/v2.0/authorize", detail: "Use the common tenant to accept both work and personal accounts.", cite: { s: 4, quote: "Valid values are common, organizations, consumers, and tenant identifiers." } },
      ],
    },
    production: {
      steps: [
        { title: "Get publisher verified", owner: "you", detail: "Needs a Partner One ID from a verified Microsoft AI Cloud Partner Program account and a verified domain. Apps registered with a personal Microsoft account cannot be verified.", cite: { s: 2, quote: "Developers who have already met these requirements can be verified in minutes." } },
        { title: "Customer admins grant consent where required", owner: "you", detail: "Orgs that restrict user consent need an admin to approve your app.", cite: { s: 3, quote: "we recommend that you allow user consent only for applications that have been published by a verified publisher." } },
      ],
    },
    requirements: [
      { item: "Microsoft AI Cloud Partner Program account (for publisher verification)", when: "Production" },
      { item: "Verified publisher domain (not *.onmicrosoft.com)", when: "Production" },
    ],
    blockers: [
      { problem: "Users see 'unverified publisher' and cannot consent", fix: "Get publisher verification.", cite: { s: 2, quote: "users can't consent to most newly registered multitenant apps that aren't publisher verified." } },
      { problem: "Need admin approval in a customer tenant", fix: "Send the admin-consent link to the customer's admin, or reduce to delegated permissions users can grant." },
    ],
    uncertain: ["Maximum client secret lifetime was not stated on the pages read.", "Whether delegated Mail.Read needs admin consent depends on each tenant's consent settings."],
  },

  // ---------------------------------------------------------------- X
  {
    slug: "x", app: "X (Twitter)", website: "https://x.com", probe: "x", composio: "twitter",
    reviewed_by: "Sujith", reviewed_on: "2026-12-24",
    review_note: "Checked on 24 Dec 2026: the rating and the key claim behind it, against the official pages listed under Sources.",
    level: "medium", why: "No app review is stated, but every API call is paid (pay-per-use credits), and Composio has no managed X app, so you must bring your own.",
    hands_on: "20-30 min", approval_wait: "None stated",
    sources: [
      { url: "https://docs.x.com/resources/fundamentals/authentication/oauth-2-0/authorization-code", title: "OAuth 2.0 Authorization Code Flow with PKCE" },
      { url: "https://docs.x.com/x-api/getting-started/pricing", title: "X API pricing" },
    ],
    scope_tiers: [
      { need: "Read posts and users", scopes: ["tweet.read", "users.read"], tier: "paid", effect: "Billed per resource read", cite: { s: 2, quote: "The X API uses pay-per-usage pricing with no subscriptions." } },
      { need: "Post", scopes: ["tweet.write"], tier: "paid", effect: "Billed per post created" },
      { need: "Stay connected beyond 2 hours", scopes: ["offline.access"], tier: "basic", effect: "Needed to get a refresh token", cite: { s: 1, quote: "If this scope is not passed, we will not generate a refresh token." } },
    ],
    today: {
      limits: "You need API credits before calls succeed.",
      steps: [
        { title: "Create an app in the developer console", owner: "you", url: "https://console.x.com", detail: "Create a project and app; buy credits and set a spending limit." },
        { title: "Turn on OAuth 2.0 user authentication", owner: "you", detail: "App settings: app type (Web App for a confidential client), callback URI with exact match, website URL.", cite: { s: 1, quote: "To enable OAuth 2.0 in your App, you must enable it in your App's authentication settings found in the App settings section of the Developer Console." } },
        { title: "Prepare the authorize URL with PKCE", owner: "agent", url: "https://x.com/i/oauth2/authorize", detail: "Authorize at x.com/i/oauth2/authorize with code_challenge; exchange at api.x.com/2/oauth2/token quickly: the code lasts 30 seconds.", cite: { s: 1, quote: "The auth_code has a time limit of 30 seconds" } },
      ],
    },
    production: {
      steps: [
        { title: "Budget for usage", owner: "you", detail: "Reads and posts are billed per resource; set spending limits.", cite: { s: 2, quote: "Pay-per-usage plans are capped at 3 million Post reads per monthly billing cycle." } },
        { title: "Bring your own app in Composio", owner: "you", detail: "Composio has no managed X app; add your client ID and secret to an auth config." },
      ],
    },
    requirements: [
      { item: "API credits (pay-per-use)", when: "Testing & Production" },
      { item: "Exact-match callback URI", when: "Testing & Production", cite: { s: 1, quote: "Your callback URL. You will need to have exact match validation" } },
    ],
    blockers: [
      { problem: "Token exchange fails with invalid_request", fix: "The code expires in 30 seconds; exchange it immediately and send the same code_verifier." },
      { problem: "Connection drops after 2 hours", fix: "Request offline.access to get a refresh token." },
    ],
    uncertain: ["Developer-account signup requirements could not be read (the portal requires login).", "No app review process is stated on the pages read."],
  },
];
