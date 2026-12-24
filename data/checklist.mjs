// "Before you start" checklist for the library guides (doc-check pass, 2026-12-24).
// Five fixed questions per app. Each answer is yes, no or not stated. Quotes are copied from
// the guide's own sources (s = source number in data/reviewed.mjs); scripts/build-reviewed.mjs
// checks every quote against the live page. An answer with no quote is labelled Advice.

export { CHECKS } from "../src/data/checks.js";

export const CHECKLISTS = {
  github: {
    cost: { answer: "no", detail: "OAuth apps are free to create on any GitHub account." },
    test_limits: { answer: "no", detail: "Any GitHub user can authorize the app as soon as it is registered." },
    admin: { answer: "yes", detail: "Organizations that restrict OAuth apps need an owner to approve yours. Restrictions are on by default for new organizations.", cite: { s: 3, quote: "When you create a new organization, OAuth app access restrictions are enabled by default." } },
    token_expiry: { answer: "yes", detail: "Access tokens last 8 hours; refresh tokens expire after 6 months unused. Apps registered from 5 Jan 2027 must use expiring tokens.", cite: { s: 2, quote: "The access token expires after eight hours, and the refresh token expires after six months without use." } },
    review_prep: { answer: "no", detail: "Only an app name, homepage URL and callback URL. No privacy policy or review." },
  },
  notion: {
    cost: { answer: "no", detail: "Creating a public connection is free." },
    test_limits: { answer: "no", detail: "Authorization works as soon as client credentials and the redirect URI are set.", cite: { s: 1, quote: "You can start authorization as soon as you configure the integration’s client credentials and redirect URI; Marketplace submission or review is not required." } },
    admin: { answer: "yes", detail: "Workspace admins can control which connections are installed. Asking for fewer capabilities helps.", cite: { s: 4, quote: "The fewer capabilities you request, the more likely a workspace admin will be able to install your connection." } },
    token_expiry: { answer: "not stated", detail: "The docs describe refreshing (each refresh returns a new refresh token) but do not state a lifetime. Store and rotate the refresh token.", cite: { s: 1, quote: "Refreshing an access token will generate a new access token and a new refresh token." } },
    review_prep: { answer: "no", detail: "Only for an optional Marketplace listing, which needs a Notion security review.", cite: { s: 2, quote: "Public connections must undergo a Notion security review before being listed on the Marketplace" } },
  },
  linear: {
    cost: { answer: "no", detail: "OAuth applications are free to create." },
    test_limits: { answer: "no", detail: "Other workspaces can authorize right away." },
    admin: { answer: "yes", detail: "In most workspaces only an admin can install integrations.", cite: { s: 3, quote: "For most integrations, you’ll have to be a workspace admin to install them for your workspace." } },
    token_expiry: { answer: "yes", detail: "Access tokens last 24 hours by default; each refresh token expires 30 days after it is issued.", cite: { s: 1, quote: "Each refresh token expires 30 days after issuance." } },
    review_prep: { answer: "no", detail: "Review is only for a listing in Linear's integrations directory.", cite: { s: 4, quote: "We'll accept integrations that we think are useful to the community and are built by formal companies." } },
  },
  airtable: {
    cost: { answer: "not stated", detail: "The pages checked do not mention a fee for OAuth integrations." },
    test_limits: { answer: "yes", detail: "Until you add a privacy policy, terms of service and support email, the integration only works for you.", cite: { s: 2, quote: "In order to use an integration outside of development your integration you will need to set a valid Terms of Service URL, Support Email, and Privacy Policy URL" } },
    admin: { answer: "not stated", detail: "The pages checked do not say whether workspace or enterprise admins can block integrations." },
    token_expiry: { answer: "yes", detail: "Access tokens expire after 60 minutes; refresh tokens after 60 days.", cite: { s: 2, quote: "Time in seconds until the access token expires (expected value is 60 minutes)." } },
    review_prep: { answer: "yes", detail: "A privacy policy URL, terms of service URL and support email. No review.", cite: { s: 1, quote: "the Privacy policy URL and Terms of service URL must be provided before sharing your OAuth integration with other users" } },
  },
  slack: {
    cost: { answer: "no", detail: "Creating and distributing a Slack app is free." },
    test_limits: { answer: "yes", detail: "Unlisted apps created after 29 May 2025 get 1 request per minute on message history until they are approved for the Marketplace.", cite: { s: 4, quote: "These limits apply to apps created after May 29, 2025, and to new installs of older apps after that date." } },
    admin: { answer: "yes", detail: "Workspace admins can require approval before members install apps." },
    token_expiry: { answer: "no", detail: "Tokens do not expire unless you turn on token rotation.", cite: { s: 1, quote: "OAuth tokens do not expire." } },
    review_prep: { answer: "yes", detail: "Only for the Marketplace: listing details, a reason for each scope, and a way for Slack to test the app.", cite: { s: 3, quote: "As part of the submission process, you will be asked to review your app listing information, your app’s scopes" } },
  },
  hubspot: {
    cost: { answer: "not stated", detail: "The pages checked do not mention a fee for building or distributing an app." },
    test_limits: { answer: "yes", detail: "Not a hard limit: until the app is verified, installers must tick a box to accept an unverified app.", cite: { s: 1, quote: "select the checkbox to authorize installing an unverified app" } },
    admin: { answer: "yes", detail: "Only Super Admins, or users with App Marketplace access, can install apps in a HubSpot account." },
    token_expiry: { answer: "yes", detail: "Access tokens expire; use the refresh token to get a new one.", cite: { s: 2, quote: "Once the access_token expires, use the refresh_token to generate a new access_token." } },
    review_prep: { answer: "yes", detail: "Only for the Marketplace: live terms of service and privacy policy, at least three installs, then review.", cite: { s: 3, quote: "URLs for your app’s Terms of Service and Privacy Policy must be live and up-to-date." } },
  },
  salesforce: {
    cost: { answer: "not stated", detail: "No fee is stated, but the customer's edition matters: Group Edition can't manage user access with profiles.", cite: { s: 4, quote: "In a Group Edition org, you can’t manage individual user access with profiles." } },
    test_limits: { answer: "yes", detail: "External client apps only work in your own org until you package them.", cite: { s: 3, quote: "While connected apps are globally available by default, external client apps are secure and local by default." } },
    admin: { answer: "yes", detail: "Customer admins decide who can use third-party apps and what data they reach.", cite: { s: 2, quote: "Admins can also define who can use the third-party app." } },
    token_expiry: { answer: "yes", detail: "Access lasts for the session timeout; each customer admin sets how long refresh tokens stay valid.", cite: { s: 4, quote: "Select a Refresh Token Policy to determine how long a refresh token is valid for." } },
    review_prep: { answer: "yes", detail: "To serve other companies' orgs you must package the app and have it installed there.", cite: { s: 3, quote: "Only packaged apps can be deployed to other orgs." } },
  },
  gmail: {
    cost: { answer: "not stated", detail: "Google's pages don't state a fee, but reading Gmail needs an annual security assessment by an outside assessor.", cite: { s: 4, quote: "applications requesting access to restricted scopes must undergo an annual security assessment." } },
    test_limits: { answer: "yes", detail: "In Testing mode, only up to 100 listed test users can sign in, and their access expires after 7 days.", cite: { s: 5, quote: "Projects configured with a publishing status of Testing are limited to up to 100 test users listed in the OAuth consent screen." } },
    admin: { answer: "yes", detail: "Google Workspace admins can block or allow third-party apps for their organization." },
    token_expiry: { answer: "yes", detail: "In Testing mode, consent and refresh tokens expire after 7 days. Once published, refresh tokens last until revoked.", cite: { s: 5, quote: "Authorizations by a test user will expire seven days from the time of consent." } },
    review_prep: { answer: "yes", detail: "A homepage that links your privacy policy, a demo video, a verified domain, and for restricted scopes a security assessment.", cite: { s: 3, quote: "You must add the link of your privacy policy to your homepage" } },
  },
  outlook: {
    cost: { answer: "no", detail: "App registration and publisher verification are free (you need a free Azure account).", cite: { s: 2, quote: "Microsoft doesn't charge developers for publisher verification." } },
    test_limits: { answer: "no", detail: "No test-user cap, but many organizations block consent to apps from unverified publishers." },
    admin: { answer: "yes", detail: "Users can only consent to permissions that don't need an admin; organizations can also restrict user consent.", cite: { s: 3, quote: "By default, all users are allowed to consent to applications for permissions that don't require administrator consent." } },
    token_expiry: { answer: "yes", detail: "Access tokens are short-lived. Request offline_access to get a refresh token." },
    review_prep: { answer: "yes", detail: "Publisher verification: a Microsoft partner account and a verified domain. It takes minutes once those exist.", cite: { s: 2, quote: "Developers who have already met these requirements can be verified in minutes." } },
  },
  x: {
    cost: { answer: "yes", detail: "Every API call is paid (pay-per-use credits).", cite: { s: 2, quote: "The X API uses pay-per-usage pricing with no subscriptions." } },
    test_limits: { answer: "no", detail: "There is no free test mode; you pay from the first call." },
    admin: { answer: "no", detail: "X accounts are personal; there is no organization admin to approve apps." },
    token_expiry: { answer: "yes", detail: "Ask for the offline.access scope, or no refresh token is issued.", cite: { s: 1, quote: "If this scope is not passed, we will not generate a refresh token." } },
    review_prep: { answer: "no", detail: "No app review is stated. You need a developer account and credits." },
  },
};
