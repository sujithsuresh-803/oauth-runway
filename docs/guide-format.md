# Guide format

Every guide (reviewed library guide or live agent guide) is one JSON object with this shape.
The website renders only this format, so library and live guides look the same.

```jsonc
{
  "slug": "github",
  "app": "GitHub",
  "website": "https://github.com",
  "kind": "doc-checked",         // "reviewed" (named person checked) | "doc-checked" (AI review pass, quotes verified by code) | "auto" (live agent only)
  "reviewed_on": "2026-12-23",   // reviewed guides only
  "generated_at": "2026-12-23T10:00:00Z",
  "summary": "One sentence: how hard, how long, what decides it.",

  "composio": {
    "managed": true,             // Composio offers a managed OAuth app (from its directory)
    "own_app_when": ["Your brand on the consent screen", "..."]
  },

  "difficulty": { "level": "easy", "why": "..." },   // easy | medium | hard
  "time": { "hands_on": "15–30 min", "approval_wait": "None", "notes": "..." },

  // What the developer's agent needs decides the difficulty for many providers.
  "scope_tiers": [
    { "need": "Read repositories", "scopes": ["repo"], "tier": "basic",
      "effect": "No review needed", "cite": { "s": 1, "quote": "..." } }
  ],

  "tracks": {
    "today":      { "title": "Build and test now", "limits": "...", "steps": [ /* step */ ] },
    "production": { "title": "Go live for any user", "steps": [ /* step */ ] }
  },
  // step = { "title", "detail", "owner": "agent" | "you" | "provider",
  //          "url"?, "wait"?, "cite"?: { "s": 1, "quote": "..." } }

  "requirements": [ { "item": "Privacy policy URL", "when": "Production", "cite": {} } ],
  "blockers":     [ { "problem": "...", "fix": "...", "cite": {} } ],

  "kit": {                       // drafted by the agent for the developer to copy
    "form_values": [ { "field": "Callback URL", "value": "..." } ],
    "scope_justification": "...",
    "demo_script": "...",
    "privacy_checklist": ["..."]
  },

  "tests":   [ { "what": "Authorize endpoint", "url": "...", "result": "HTTP 302 to login", "ok": true, "at": "ISO time" } ],
  "sources": [ { "id": 1, "url": "...", "title": "...", "official": true } ],
  "uncertain": ["Things the agent could not confirm"]
}
```

## Evidence labels

Every fact with a `cite` gets a label when the guide is built:

| Label | Meaning | How it is decided |
|---|---|---|
| Tested | We ran a live check | An entry in `tests` with `ok: true` (probe or a real setup attempt) |
| Sourced | An official page says it | The quoted text was found in the fetched page (checked by code, not by the model) |
| Unofficial source | A non-official page says it | Quote found, but the page is not on the provider's domain |
| Unverified | Nothing backs it | No quote, or the quote was not found in the page |

The model is never trusted to label its own evidence. Code decides the label.
