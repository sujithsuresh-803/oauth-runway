// Composio context, from Composio's own docs (read 23 Dec 2026):
// - Managed list: https://docs.composio.dev/toolkits/managed-auth
//   ("Composio-managed OAuth available (159)"; Zoho variants collapsed to "zoho")
// - Callback + trade-offs: https://docs.composio.dev/docs/authentication/custom-app-vs-managed-app
//   and https://docs.composio.dev/docs/auth-configuration/custom-auth-configs

const MANAGED = `aircall airtable apaleo asana attio basecamp bitbucket blackbaud boldsign box cal calendly canva
capsulecrm clickup confluence contentful crowdin dart daytona dialpad discord discordbot dropbox dub dynamics365
eventbrite excel exist facebook fathom figma freeagent freshbooks github gitlab gmail gong googleads googleadsense
googleanalytics googlebigquery googlebusinessprofile googlecalendar googleclassroom googledocs googledrive googlemaps
googlemeet googlephotos googlesearchconsole googlesheets googleslides googlesuper googletasks gorgias greenhouse
gumroad harvest highlevellocation hubspot huggingface instagram intercom jira kit linear linkedin linkhut mailchimp
metaads microsoft365 microsoftbookings microsoftfabric microsoftonenote microsoftplanner microsoftpowerbi
microsoftpowerpoint microsoftteams microsofttodo microsoftword miro monday moneybird mural notebooklm notion omnisend
onedrive outlook pagerduty pinterest pinterestads pipedrive prisma productboard pushbullet quickbooks reddit redditads
resend roam salesforce sentry servicem8 sharepoint shippo slack slackbot splitwise square stackexchange stripe supabase
ticketmaster ticktick tiktok tiktokads timely todoist trello twitch typeform wakatime webex whatsapp wrike yandex ynab
youtube zendesk zeplin zoho zoom`.split(/\s+/);

const ALIASES = { google: "gmail", "googleworkspace": "gmail", microsoft: "outlook", office365: "microsoft365", atlassian: "jira" };
// Note: Twitter/X is #5 on composio.dev/toolkits but is NOT in the managed list,
// so developers must bring their own X app.

export const COMPOSIO_CALLBACKS = {
  current: "https://backend.composio.dev/api/v3/toolkits/auth/callback",
  legacy: "https://backend.composio.dev/api/v1/auth-apps/add",
  note: "Composio's docs list both URLs (the Google page uses the legacy one). Use the exact redirect URI your Composio dashboard shows for the toolkit; it must match the provider console character for character.",
};

export const OWN_APP_REASONS = [
  "Your app name on the consent screen instead of Composio's",
  "Dedicated provider rate limits (the managed app is shared across Composio customers)",
  "Scopes outside the set Composio's app requests",
  "Faster polling triggers",
  "Connecting to a custom instance (for example a private Salesforce domain)",
];

export function composioManaged(appName) {
  const key = appName.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (key in ALIASES) return ALIASES[key] ? true : "unknown";
  if (MANAGED.includes(key)) return true;
  if (key.startsWith("zoho")) return true;
  return false; // not in the managed list as read on 23 Dec 2026
}
