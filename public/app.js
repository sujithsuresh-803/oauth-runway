// OAuth Runway front end. No framework: hash routes, one render function per page.
//   #/               library + live agent box
//   #/guide/<slug>   library guide   (static file /guides/<slug>.json)
//   #/g/<id>         live guide      (saved in KV, /api/guide/<id>) - share links
//   #/live/<app>     run the agent now, then show the guide
//   #/about          how it works + evidence labels

const $app = document.getElementById("app");
const TIER_RANK = { basic: 0, sensitive: 1, restricted: 2, paid: 1, partner: 2 };
const RANK_LEVEL = ["easy", "medium", "hard"];
const EV_TEXT = {
  tested: "Tested", sourced: "Sourced", unofficial: "Unofficial source", unverified: "Unverified", advice: "Advice",
};
const EV_HELP = {
  tested: "A live check passed: we called this URL or endpoint and it responded as expected.",
  sourced: "The quote below was found, word for word, on the provider's official page. Checked by code, not by the AI.",
  unofficial: "The quote was found, but on a page that is not the provider's own.",
  unverified: "Nothing we fetched backs this. Treat it as a lead to check yourself.",
  advice: "A practical tip with no quote behind it. Not checked against a source; verify it before relying on it.",
};
const OWNER_TEXT = { agent: "Agent can do", you: "You", provider: "Provider" };

// ---------- helpers ----------
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const safeUrl = (u) => (/^https?:\/\//i.test(String(u || "")) ? String(u) : "");
const link = (u, text) => (safeUrl(u) ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(text || u)}</a>` : esc(text || ""));
const lvl = (l) => `<span class="pill lvl-${esc(l)}">${esc(cap(l))}</span>`;
const KIND = {
  reviewed: (g) => `<span class="pill kind-reviewed" title="A named person tested or checked this guide; the note on the guide says exactly what">Reviewed${g?.reviewed_by ? ` by ${esc(g.reviewed_by)}` : ""}</span>`,
  "doc-checked": () => `<span class="pill kind-doc" title="Written in an AI review pass against official docs. Every quote is re-checked by code against the live page. Not yet checked by a person.">Doc-checked</span>`,
  auto: () => `<span class="pill kind-auto" title="Written by the agent alone, no review">Agent draft</span>`,
};
const kind = (k, g) => (KIND[k] || KIND.auto)(g);
const cap = (s) => String(s || "").charAt(0).toUpperCase() + String(s || "").slice(1);
let evSeq = 0;

function toast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg; t.classList.add("show");
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("show"), 1600);
}
async function copy(text) {
  try { await navigator.clipboard.writeText(text); toast("Copied"); } catch { toast("Copy failed"); }
}
document.addEventListener("click", (e) => {
  const c = e.target.closest("[data-copy]");
  if (c) { copy(c.getAttribute("data-copy")); return; }
  const ev = e.target.closest(".ev[data-ev]");
  if (ev) document.getElementById(ev.getAttribute("data-ev"))?.classList.toggle("open");
});

// Evidence badge + hidden box with the quote and source link.
// "Before you start": five fixed questions, same evidence rules as every other fact.
const ANSWER_CLASS = { yes: "ans-yes", no: "ans-no", "not stated": "ans-ns" };
function checklistBox(g, S) {
  if (!(g.checklist || []).length) return "";
  return `<section class="panel" style="margin-top:12px"><h3>Before you start</h3>
    <p class="small muted">Five questions that decide how long going live really takes. "Yes" means something to plan for.</p>
    <ul class="plain checklist">${g.checklist.map((c) =>
      `<li><div class="row"><span class="ans ${ANSWER_CLASS[c.answer] || "ans-ns"}">${esc(c.answer === "not stated" ? "Not stated" : cap1(c.answer))}</span><b>${esc(c.q)}</b><span class="spacer"></span>${c.answer === "not stated" && !c.cite ? "" : evBadge(c, S)}</div><div class="small" style="margin-top:2px">${esc(c.detail)}</div></li>`).join("")}</ul></section>`;
}
const cap1 = (x) => String(x || "").charAt(0).toUpperCase() + String(x || "").slice(1);

function evBadge(item, sources) {
  if (!item || !item.ev) return "";
  const id = `ev${++evSeq}`;
  const src = item.cite && sources.find((s) => s.id === Number(item.cite.s));
  const quote = item.cite?.quote ? `<blockquote>"${esc(item.cite.quote)}"</blockquote>` : "";
  const from = src ? `<div>Source [${src.id}]: ${link(src.url, src.title || src.url)}${src.official ? "" : " (not official)"}</div>` : "";
  const why = item.ev_why ? `<div><b>${item.ev === "unverified" ? "Why unverified" : "Note"}:</b> ${esc(item.ev_why)}</div>` : "";
  const match = item.ev_match === "partial" ? `<div class="muted">Close match (most of the quote's wording appears on the page).</div>` : "";
  return `<button class="ev ev-${esc(item.ev)}" data-ev="${id}" title="${esc(EV_HELP[item.ev])}">${esc(EV_TEXT[item.ev] || item.ev)}</button>
    <div class="evbox" id="${id}"><div>${esc(EV_HELP[item.ev])}</div>${why}${quote}${from}${match}</div>`;
}

// ---------- data ----------
async function getJSON(url) {
  const r = await fetch(url, { headers: { Accept: "application/json" } });
  if (!r.ok) throw new Error(r.status === 404 ? "Guide not found" : `HTTP ${r.status}`);
  // Unknown paths fall back to the app page (HTML), so a wrong guide link is "not found", not a JSON error.
  if (!(r.headers.get("content-type") || "").includes("json")) throw new Error("Guide not found");
  return r.json();
}

// ---------- pages ----------
async function pageHome() {
  $app.innerHTML = `
    <section class="hero">
      <h1>How long until your OAuth app is approved?</h1>
      <p>Before your agent can act in Gmail, Slack or Salesforce, someone has to create an OAuth app with that provider and often get it approved. Each guide shows how hard that is, how long it takes including review wait, what you need, and which steps an agent can do for you. Every fact shows its evidence.</p>
      <form class="live" id="live-form">
        <input id="live-input" placeholder="Any app name or website, e.g. Zoom or calendly.com" autocomplete="off" maxlength="80" required>
        <button type="submit">Generate guide</button>
      </form>
      <div class="hint">The agent searches the provider's docs, writes the guide, tests the OAuth endpoints live, and checks every quote against the source page. Takes about 10 seconds.</div>
      <div class="quota small muted" id="quota"></div>
    </section>
    <div class="row"><h2 style="margin:0">Guide library</h2><span class="spacer"></span>
      <div class="filters" id="filters">
        <button data-f="all" class="on">All</button><button data-f="easy">Easy</button><button data-f="medium">Medium</button><button data-f="hard">Hard</button>
      </div>
    </div>
    <p class="small muted" style="margin:6px 0 14px"><b>Doc-checked</b> guides were written in an AI review pass against the providers' official docs, and code re-checks every quote against the live page. <b>Reviewed</b> guides were also checked by a named person. <b>Agent drafts</b> come from the live agent alone. Evidence labels on each fact show what backs it.</p>
    <div class="grid" id="lib"><div class="muted">Loading...</div></div>
    <div id="recent"></div>
    <footer>OAuth Runway. Facts change; each guide shows when it was checked and links its sources.</footer>`;

  document.getElementById("live-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const v = document.getElementById("live-input").value.trim();
    if (v) location.hash = `#/live/${encodeURIComponent(v)}`;
  });
  showQuota();
  if (sessionStorage.getItem("focusSearch")) {
    sessionStorage.removeItem("focusSearch");
    const inp = document.getElementById("live-input"); inp.scrollIntoView({ block: "center" }); inp.focus();
  }

  let lib = [];
  try { lib = await getJSON("/guides/index.json"); } catch { lib = []; }
  const order = { reviewed: 0, "doc-checked": 1, auto: 2 };
  lib.sort((a, b) => (order[a.kind] - order[b.kind]) || a.app.localeCompare(b.app));
  const draw = (f) => {
    const items = lib.filter((g) => f === "all" || g.level === f);
    document.getElementById("lib").innerHTML = items.length ? items.map(card).join("") : `<div class="muted">No guides yet.</div>`;
  };
  draw("all");
  document.getElementById("filters").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-f]"); if (!b) return;
    document.querySelectorAll("#filters button").forEach((x) => x.classList.toggle("on", x === b));
    draw(b.dataset.f);
  });

  try {
    const recent = await getJSON("/api/recent");
    if (recent.length) {
      document.getElementById("recent").innerHTML = `<h2>Recently generated by visitors</h2><div class="grid">${recent.map((r) =>
        `<a class="card" href="#/g/${encodeURIComponent(r.id)}"><div class="row"><span class="name">${esc(r.app)}</span><span class="spacer"></span>${r.level ? lvl(r.level) : ""}</div><div class="meta">${esc(String(r.at || "").slice(0, 10))} · Agent draft</div></a>`).join("")}</div>`;
    }
  } catch { /* recent list is optional (not available on static hosting) */ }
}

function card(g) {
  return `<a class="card" href="#/guide/${encodeURIComponent(g.slug)}">
    <div class="row"><span class="name">${esc(g.app)}</span><span class="spacer"></span>${lvl(g.level)}</div>
    <div class="meta">Setup <b>${esc(g.hands_on)}</b></div>
    <div class="meta">Approval wait <b>${esc(g.approval_wait)}</b></div>
    <div class="meta row" style="margin-top:8px">${kind(g.kind, g)}${g.managed === false ? `<span class="pill kind-auto" title="Composio has no managed app for this provider">Own app required</span>` : ""}</div>
  </a>`;
}

async function pageGuide(loader) {
  $app.innerHTML = `<p class="muted" style="padding:30px 0">Loading guide...</p>`;
  try { renderGuide(await loader()); }
  catch (e) { $app.innerHTML = `<div class="error-box" style="margin-top:30px">${esc(e.message)}. <a href="#/">Back to the library</a></div>`; }
}

async function pageLive(input) {
  $app.innerHTML = `
    <div class="g-head"><h1>Generating: ${esc(input)}</h1><p class="summary">Live agent run. Each step appears as it finishes.</p></div>
    <div class="panel"><ul class="steps" id="steps"></ul></div><div id="live-out"></div>`;
  const stepsEl = document.getElementById("steps");
  const rows = new Map();
  const upd = (ev) => {
    let li = rows.get(ev.id);
    if (!li) { li = document.createElement("li"); rows.set(ev.id, li); stepsEl.appendChild(li); }
    li.className = ev.status;
    li.innerHTML = `<span class="ico"></span><span><b>${esc(ev.label)}</b>${ev.detail ? ` <span class="detail">- ${esc(ev.detail)}</span>` : ""}</span>`;
  };
  const fresh = sessionStorage.getItem("fresh") === input; sessionStorage.removeItem("fresh");
  try {
    const res = await fetch("/api/generate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ app: input, fresh }) });
    if (!res.ok || !res.body) throw new Error(`Server error (HTTP ${res.status})`);
    const reader = res.body.getReader(); const dec = new TextDecoder(); let buf = "";
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      let i;
      while ((i = buf.indexOf("\n")) >= 0) {
        const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
        if (!line) continue;
        const ev = JSON.parse(line);
        if (ev.type === "step") upd(ev);
        else if (ev.type === "error") throw new Error(ev.message);
        else if (ev.type === "guide") {
          history.replaceState(null, "", `#/g/${encodeURIComponent(ev.id)}`);
          const out = document.getElementById("live-out");
          out.innerHTML = "";
          renderGuide(ev.guide, { keepSteps: true, cached: ev.cached });
          return;
        }
      }
    }
    throw new Error("The agent stopped before finishing. Try again.");
  } catch (e) {
    // After a refusal: go back, or try again with a website (prefilled with a guess).
    const guess = /\./.test(input) ? input : `${input.toLowerCase().replace(/\s+/g, "")}.com`;
    document.getElementById("live-out").innerHTML = `<div class="error-box" style="margin-top:12px">${esc(e.message)}</div>
      <form class="live row retry" id="retry-form" style="margin-top:12px;gap:8px;flex-wrap:wrap">
        <input id="retry-input" value="${esc(guess)}" aria-label="App name or website" style="flex:1;min-width:220px">
        <button type="submit">Try again</button>
        <a class="btn ghost" href="#/">Back to the library</a>
      </form>
      <p class="small muted">Tip: a website (for example ${esc(guess)}) makes the agent search only that site.</p>`;
    document.getElementById("retry-form").addEventListener("submit", (ev) => {
      ev.preventDefault();
      const v = document.getElementById("retry-input").value.trim();
      if (v) location.hash = `#/live/${encodeURIComponent(v)}`;
    });
  }
}

// ---------- guide rendering ----------
function renderGuide(g, opts = {}) {
  evSeq = 0;
  const S = g.sources || [];
  const steps = opts.keepSteps ? document.querySelector(".steps")?.closest(".panel")?.outerHTML || "" : "";
  const when = g.kind === "reviewed" ? `Reviewed ${esc(g.reviewed_on)}` : g.kind === "doc-checked" ? `Doc-checked ${esc(g.checked_on)}` : `Generated ${esc(String(g.generated_at || "").slice(0, 10))}`;
  const shareUrl = location.href;

  $app.innerHTML = `
    <section class="g-head">
      <nav class="back-nav row"><a class="btn small ghost" href="#/">&larr; Back to the library</a><a class="btn small ghost" href="#/" data-focus-search>Try another app</a></nav>
      <div class="row">${kind(g.kind, g)}<span class="small muted">${when}</span>${opts.cached ? `<span class="small muted">(cached copy)</span>` : ""}</div>
      <h1 style="margin-top:8px">${esc(g.app)} OAuth app</h1>
      <p class="summary">${esc(g.summary)}</p>
      <div class="row" style="margin-top:12px">
        <button class="small ghost" data-copy="${esc(shareUrl)}">Copy share link</button>
        <button class="small ghost" id="dl-md">Download Markdown</button>
        ${g.kind === "auto" || !g.kind ? `<button class="small ghost" id="regen">Regenerate</button>` : ""}
        ${g.website ? link(g.website.startsWith("http") ? g.website : `https://${g.website}`, "Provider site") : ""}
      </div>
    </section>
    ${g.kind === "reviewed" ? `<div class="notice">Reviewed by ${esc(g.reviewed_by)} on ${esc(g.reviewed_on)}. ${esc(g.review_note || "")} Quotes: code found ${esc(g.quote_check?.found)} of ${esc(g.quote_check?.cited)} word for word on the live pages.</div>` : ""}
    ${g.kind === "doc-checked" ? `<div class="notice">Doc-checked: written in an AI review pass against ${esc((g.sources || []).length)} official pages, not yet checked by a person. Code found ${esc(g.quote_check?.found)} of ${esc(g.quote_check?.cited)} quotes word for word on the live pages. Items marked Advice have no quote behind them.${g.agent_draft ? ` For comparison, the live agent's own draft rated this ${esc(g.agent_draft.level)} and had ${esc(g.agent_draft.removed)} claims removed by its guardrails.` : ""}</div>` : ""}
    ${g.kind === "auto" || !g.kind ? `<div class="notice">Agent draft: written in ${esc(g.duration_s ?? "?")}s by the agent with no human review. Click any badge to see the exact quote behind it. Unverified items are leads, not facts.</div>` : ""}
    ${steps}

    <div class="facts">
      <div class="fact"><div class="k" title="Setup itself takes under an hour almost everywhere. The level is about whether the provider must approve your app before real users can connect.">Difficulty to go live</div><div class="v">${lvl(g.difficulty?.level)}</div><div class="why">${esc(g.difficulty?.why)}</div><div>${evBadge(g.difficulty, S)}</div></div>
      <div class="fact"><div class="k">Setup effort${g.time?.hands_on_is_estimate ? " (estimate)" : ""}</div><div class="v">${esc(g.time?.hands_on)}</div><div class="why">${esc(g.time?.notes)}</div><div>${evBadge(g.time, S)}</div></div>
      <div class="fact"><div class="k">Approval wait</div><div class="v">${esc(g.time?.approval_wait)}</div><div class="why">Time the provider takes, not you. Start these steps first.</div></div>
    </div>

    ${checklistBox(g, S)}
    ${composioBox(g)}
    ${scopeBox(g, S)}
    ${tracksBox(g, S)}

    <div class="cols" style="margin-top:12px">
      <div class="panel"><h3>Requirements</h3>${(g.requirements || []).length ? `<ul class="plain">${g.requirements.map((r) =>
        `<li><div class="row"><b>${esc(r.item)}</b>${r.when ? `<span class="small muted">${esc(r.when)}</span>` : ""}<span class="spacer"></span>${evBadge(r, S)}</div></li>`).join("")}</ul>` : `<p class="muted small">None listed.</p>`}</div>
      <div class="panel"><h3>Blockers and how to fix them</h3>${(g.blockers || []).length ? `<ul class="plain">${g.blockers.map((b) =>
        `<li><div class="row"><b>${esc(b.problem)}</b><span class="spacer"></span>${evBadge(b, S)}</div><div class="small" style="margin-top:2px">Fix: ${esc(b.fix)}</div></li>`).join("")}</ul>` : `<p class="muted small">None listed.</p>`}</div>
    </div>

    ${kitBox(g)}
    ${evidenceBox(g, S)}
    <footer><a href="#/">Back to the library</a></footer>`;

  // Scope picker: difficulty follows the most demanding scope you tick.
  const sc = document.getElementById("scope-form");
  if (sc) {
    const upd = () => {
      const picked = [...sc.querySelectorAll("input:checked")].map((i) => g.scope_tiers[Number(i.value)]);
      const out = document.getElementById("scope-result");
      if (!picked.length) { out.innerHTML = `Tick what your agent needs to see how it changes the work.`; return; }
      const worst = picked.reduce((a, b) => ((TIER_RANK[b.tier] ?? 0) > (TIER_RANK[a.tier] ?? 0) ? b : a));
      const level = RANK_LEVEL[TIER_RANK[worst.tier] ?? 0];
      const scopes = [...new Set(picked.flatMap((p) => p.scopes || []))];
      out.innerHTML = `With these scopes: ${lvl(level)} <b>${esc(cap(worst.tier))}</b> tier. ${esc(worst.effect || "")}
        ${scopes.length ? `<div style="margin-top:6px" class="row"><code>${esc(scopes.join(" "))}</code><button class="small ghost" data-copy="${esc(scopes.join(" "))}">Copy scopes</button></div>` : ""}`;
    };
    sc.addEventListener("change", upd); upd();
  }
  document.querySelectorAll(".tabs button").forEach((b) => b.addEventListener("click", () => {
    document.querySelectorAll(".tabs button").forEach((x) => x.classList.toggle("on", x === b));
    document.querySelectorAll(".track-pane").forEach((p) => { p.hidden = p.dataset.t !== b.dataset.t; });
  }));
  document.getElementById("dl-md")?.addEventListener("click", () => {
    const blob = new Blob([toMarkdown(g)], { type: "text/markdown" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `${g.slug || "guide"}-oauth-guide.md`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  document.getElementById("regen")?.addEventListener("click", () => {
    sessionStorage.setItem("fresh", g.app); location.hash = `#/live/${encodeURIComponent(g.app)}`;
  });
  window.scrollTo(0, 0);
}

function composioBox(g) {
  const c = g.composio || {};
  const cb = c.callback || {};
  const managedText = c.managed === true
    ? `<b>Composio has a managed app for ${esc(g.app)}.</b> You can connect users today without creating anything. Create your own app when you need:`
    : c.managed === false
      ? `<b>Composio has no managed app for ${esc(g.app)}.</b> You must create your own OAuth app before any user can connect. Your own app also gives you:`
      : `<b>Composio managed app status unknown.</b> Reasons to use your own app:`;
  return `<div class="panel composio" style="margin-top:12px">
    <h3>Do you need your own app?</h3>
    <div class="small">${managedText}</div>
    <ul class="small">${(c.own_app_when || []).map((r) => `<li>${esc(r)}</li>`).join("")}</ul>
    ${cb.current ? `<div class="callback small"><span>Redirect URI to paste in the provider console:</span><code>${esc(cb.current)}</code><button class="small ghost" data-copy="${esc(cb.current)}">Copy</button></div>
    <div class="small muted" style="margin-top:6px">${esc(cb.note || "")}${cb.legacy ? ` Older URL seen in Composio docs: <code>${esc(cb.legacy)}</code>.` : ""}</div>` : ""}
  </div>`;
}

function scopeBox(g, S) {
  const tiers = g.scope_tiers || [];
  if (!tiers.length) return "";
  return `<div class="panel scopes" style="margin-top:12px">
    <h3>What does your agent need?</h3>
    <p class="small muted" style="margin:0 0 6px">The scopes you ask for decide whether the provider reviews your app.</p>
    <form id="scope-form">${tiers.map((t, i) => `
      <label><input type="checkbox" value="${i}" ${i === 0 ? "checked" : ""}>
        <span style="flex:1"><span class="row"><b>${esc(t.need)}</b><span class="pill lvl-${RANK_LEVEL[TIER_RANK[t.tier] ?? 0]}">${esc(cap(t.tier))}</span>${evBadge(t, S)}</span>
        <span class="small muted">${(t.scopes || []).map((s) => `<code>${esc(s)}</code>`).join(" ") || "No special scope"} · ${esc(t.effect)}</span>${t.tier_note ? `<span class="small muted" style="display:block">${esc(t.tier_note)}</span>` : ""}</span>
      </label>`).join("")}</form>
    <div class="scope-result" id="scope-result"></div>
  </div>`;
}

function stepItem(s, S) {
  return `<li>
    <div class="row"><span class="step-title">${esc(s.title)}</span><span class="owner owner-${esc(s.owner)}">${esc(OWNER_TEXT[s.owner] || s.owner)}</span>${s.wait ? `<span class="wait">Wait: ${esc(s.wait)}</span>` : ""}<span class="spacer"></span>${evBadge(s, S)}</div>
    <div class="step-detail">${esc(s.detail)}${safeUrl(s.url) ? ` ${link(s.url, "Open")}` : ""}</div>
  </li>`;
}

function tracksBox(g, S) {
  const t = g.tracks || {};
  const all = [...(t.today?.steps || []), ...(t.production?.steps || [])];
  const slow = all.filter((s) => s.wait || s.owner === "provider");
  const pane = (key, tr) => tr ? `<div class="track-pane" data-t="${key}" ${key === "today" ? "" : "hidden"}>
      ${tr.limits ? `<p class="track-limits">${esc(tr.limits)}</p>` : ""}
      <ol class="track">${(tr.steps || []).map((s) => stepItem(s, S)).join("")}</ol></div>` : "";
  return `<div class="panel" style="margin-top:12px">
    <h3>Steps</h3>
    ${slow.length ? `<div class="slow"><b>Start these first:</b> they depend on the provider, so the clock starts when you submit.<ul>${slow.map((s) => `<li>${esc(s.title)}${s.wait ? ` (${esc(s.wait)})` : ""}</li>`).join("")}</ul></div>` : ""}
    <div class="tabs"><button class="on" data-t="today">${esc(t.today?.title || "Test today")}</button>${t.production ? `<button data-t="production">${esc(t.production.title || "Go live")}</button>` : ""}</div>
    ${pane("today", t.today)}${pane("production", t.production)}
    <p class="small muted" style="margin:10px 0 0"><span class="owner owner-agent">Agent can do</span> an agent with browser or API access can do it. <span class="owner owner-you">You</span> needs your login, decision or legal details. <span class="owner owner-provider">Provider</span> you wait for the provider.</p>
  </div>`;
}

function kitBox(g) {
  const k = g.kit || {};
  const parts = [];
  if ((k.form_values || []).length) parts.push(`<h3>Form values</h3><table>${k.form_values.map((f) =>
    `<tr><td>${esc(f.field)}</td><td><code>${esc(f.value)}</code> <button class="small ghost" data-copy="${esc(f.value)}">Copy</button></td></tr>`).join("")}</table>`);
  if (k.scope_justification) parts.push(`<h3 style="margin-top:14px">Scope justification (for the review form)</h3><pre>${esc(k.scope_justification)}</pre><button class="small ghost" data-copy="${esc(k.scope_justification)}" style="margin-top:6px">Copy</button>`);
  if (k.demo_script) parts.push(`<h3 style="margin-top:14px">Demo video script</h3><pre>${esc(k.demo_script)}</pre><button class="small ghost" data-copy="${esc(k.demo_script)}" style="margin-top:6px">Copy</button>`);
  if ((k.privacy_checklist || []).length) parts.push(`<h3 style="margin-top:14px">Privacy policy checklist</h3><ul class="small">${k.privacy_checklist.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`);
  if (!parts.length) return "";
  return `<div class="panel kit" style="margin-top:12px"><div class="row"><h3 style="margin:0">Copy-paste kit</h3><span class="small muted">Drafted by the agent. Edit before you submit.</span></div><div style="margin-top:10px">${parts.join("")}</div></div>`;
}

function evidenceBox(g, S) {
  const c = g.evidence_counts || {};
  const total = (c.tested || 0) + (c.sourced || 0) + (c.unofficial || 0) + (c.unverified || 0) + (c.advice || 0) || 1;
  const seg = (k, color) => `<span style="width:${((c[k] || 0) / total) * 100}%;background:var(${color})"></span>`;
  const okTxt = (o) => (o === true ? "Pass" : o === false ? "Fail" : "Unclear");
  return `<div class="panel" style="margin-top:12px">
    <h3>Evidence</h3>
    <div class="evbar">${seg("tested", "--tested")}${seg("sourced", "--sourced")}${seg("unofficial", "--unofficial")}${seg("unverified", "--unverified")}${seg("advice", "--advice")}</div>
    <div class="legend">${["tested", "sourced", "unofficial", "unverified", "advice"].map((k) => `<span><span class="dot" style="background:var(--${k})"></span>${EV_TEXT[k]}: ${c[k] || 0}</span>`).join("")}</div>
    <h3 style="margin-top:16px">Live tests</h3>
    ${(g.tests || []).length ? `<table class="tests"><tr><th>Check</th><th>Result</th><th></th></tr>${g.tests.map((t) =>
      `<tr><td>${esc(t.what)}<div class="small muted mono">${esc(t.url || "")}</div></td><td>${esc(t.result)}</td><td class="okc ok-${t.ok === true ? "true" : t.ok === false ? "false" : "null"}">${okTxt(t.ok)}</td></tr>`).join("")}</table>
      <p class="small muted">Probes send a fake client ID. A live OAuth server rejects it with an OAuth error or redirects to login; that proves the endpoint exists, not that your app will be approved.</p>` : `<p class="small muted">No live tests.</p>`}
    <h3 style="margin-top:16px">Sources</h3>
    <ol class="small">${S.map((s) => `<li>${link(s.url, s.title || s.url)} ${s.official ? `<span class="pill kind-reviewed">Official</span>` : `<span class="pill kind-auto">Not official</span>`}</li>`).join("")}</ol>
    ${(g.unconfirmed || []).length ? `<h3 style="margin-top:16px">Removed: claims the agent could not back up</h3>
      <p class="small muted" style="margin:0 0 4px">The model wrote these, but no quote was found on a fetched page, so they are not in the guide above. Treat them as leads to check.</p>
      <ul class="small">${g.unconfirmed.map((u) => `<li><b>${esc(u.kind)}:</b> ${esc(u.text)} <span class="muted">(${esc(u.why)})</span></li>`).join("")}</ul>` : ""}
    ${(g.uncertain || []).length ? `<h3 style="margin-top:16px">Questions the sources do not answer</h3><ul class="small">${g.uncertain.map((u) => `<li>${esc(u)}</li>`).join("")}</ul>` : ""}
    ${g.guardrails ? `<p class="small muted" style="margin-top:14px">Guardrails: searched for the exact name "${esc(g.guardrails.exact_name)}"; official domain ${esc(g.guardrails.official_domain)}; live tests only on that domain; difficulty computed by code from confirmed facts${g.difficulty?.model_suggested ? ` (the model suggested ${esc(g.difficulty.model_suggested)})` : ""}.</p>` : ""}
  </div>`;
}

function toMarkdown(g) {
  const evl = (x) => (x?.ev ? ` _[${EV_TEXT[x.ev]}]_` : "");
  const L = [];
  L.push(`# ${g.app} OAuth app guide`, "");
  L.push(`${g.kind === "reviewed" ? `Reviewed by ${g.reviewed_by || "a person"} on ${g.reviewed_on}${g.review_note ? `. ${g.review_note}` : ""}` : g.kind === "doc-checked" ? `Doc-checked ${g.checked_on} (AI review pass against official docs; quotes verified by code; not yet checked by a person)` : `Agent draft, generated ${String(g.generated_at || "").slice(0, 10)}`}`, "");
  L.push(g.summary || "", "");
  L.push(`- **Difficulty to go live:** ${g.difficulty?.level} - ${g.difficulty?.why || ""}${evl(g.difficulty)}`);
  L.push(`- **Setup effort:** ${g.time?.hands_on}`);
  L.push(`- **Approval wait:** ${g.time?.approval_wait}`, "");
  if (g.composio) {
    L.push(`## Do you need your own app?`, "", g.composio.managed ? "Composio has a managed app; create your own when you need:" : "Composio has no managed app; you must create your own.");
    (g.composio.own_app_when || []).forEach((r) => L.push(`- ${r}`));
    if (g.composio.callback?.current) L.push("", `Redirect URI: \`${g.composio.callback.current}\` (use the exact value your Composio dashboard shows)`);
    L.push("");
  }
  if ((g.scope_tiers || []).length) {
    L.push(`## Scopes`, "", "| Need | Scopes | Tier | Effect |", "|---|---|---|---|");
    g.scope_tiers.forEach((t) => L.push(`| ${t.need} | ${(t.scopes || []).join(" ")} | ${t.tier} | ${t.effect}${evl(t)} |`));
    L.push("");
  }
  for (const k of ["today", "production"]) {
    const t = g.tracks?.[k]; if (!t) continue;
    L.push(`## ${t.title}`, "");
    if (t.limits) L.push(`_${t.limits}_`, "");
    (t.steps || []).forEach((s, i) => L.push(`${i + 1}. **${s.title}** (${OWNER_TEXT[s.owner] || s.owner}${s.wait ? `, wait: ${s.wait}` : ""}) - ${s.detail}${s.url ? ` ${s.url}` : ""}${evl(s)}`));
    L.push("");
  }
  if ((g.checklist || []).length) { L.push(`## Before you start`, ""); g.checklist.forEach((c) => L.push(`- **${c.q}** ${c.answer}. ${c.detail}${evl(c)}`)); L.push(""); }
  if ((g.requirements || []).length) { L.push(`## Requirements`, ""); g.requirements.forEach((r) => L.push(`- ${r.item}${r.when ? ` (${r.when})` : ""}${evl(r)}`)); L.push(""); }
  if ((g.blockers || []).length) { L.push(`## Blockers`, ""); g.blockers.forEach((b) => L.push(`- **${b.problem}** - Fix: ${b.fix}${evl(b)}`)); L.push(""); }
  const kit = g.kit || {};
  if (kit.scope_justification) L.push(`## Scope justification`, "", kit.scope_justification, "");
  if (kit.demo_script) L.push(`## Demo video script`, "", kit.demo_script, "");
  if ((kit.privacy_checklist || []).length) { L.push(`## Privacy checklist`, ""); kit.privacy_checklist.forEach((x) => L.push(`- [ ] ${x}`)); L.push(""); }
  if ((g.tests || []).length) { L.push(`## Live tests`, ""); g.tests.forEach((t) => L.push(`- ${t.what}: ${t.result} (${t.ok === true ? "pass" : t.ok === false ? "fail" : "unclear"})`)); L.push(""); }
  if ((g.sources || []).length) { L.push(`## Sources`, ""); g.sources.forEach((s) => L.push(`${s.id}. ${s.url}${s.official ? "" : " (not official)"}`)); L.push(""); }
  if ((g.unconfirmed || []).length) { L.push(`## Removed (could not be backed up)`, ""); g.unconfirmed.forEach((u) => L.push(`- ${u.kind}: ${u.text} (${u.why})`)); L.push(""); }
  if ((g.uncertain || []).length) { L.push(`## Questions the sources do not answer`, ""); g.uncertain.forEach((u) => L.push(`- ${u}`)); }
  return L.join("\n");
}

function pageAbout() {
  $app.innerHTML = `<section class="g-head"><h1>How it works</h1></section>
    <div class="panel"><h3>The agent</h3><ol class="small">
      <li><b>Search</b> the web for the provider's OAuth setup, review and scope docs (Tavily).</li>
      <li><b>Pick sources</b>: the provider's own pages first; personal blogs, free hosting sites, translations and old versioned docs are skipped or ranked down.</li>
      <li><b>Read</b>: keep only the paragraphs about OAuth, review, scopes and policies.</li>
      <li><b>Write</b> the guide with an open model (gpt-oss-120b on Groq). Every claim must quote its source.</li>
      <li><b>Test</b> the real OAuth endpoints with a fake client ID. A live server rejects it in a recognisable way.</li>
      <li><b>Verify</b>: code, not the model, checks each quote against the fetched page and labels the claim.</li>
      <li><b>Kit</b>: draft form values, a scope justification, a demo script and a privacy checklist.</li></ol></div>
    <div class="panel"><h3>Evidence labels</h3><ul class="plain">${["tested", "sourced", "unofficial", "unverified", "advice"].map((k) =>
      `<li><span class="ev ev-${k}">${EV_TEXT[k]}</span> ${esc(EV_HELP[k])}</li>`).join("")}</ul>
      <p class="small muted">A quote that is real but does not mention the claim it is attached to is also marked Unverified.</p></div>
    <div class="panel"><h3>Library guides</h3><p class="small"><b>Doc-checked</b> guides were written in an AI review pass (Claude) that read each provider's official docs and copied the supporting quote for each claim. A build script then fetches every cited page and checks each quote word for word, so a quote that is not on the page is labelled Unverified, never Sourced. Tips without a quote are labelled Advice. These guides have not yet been checked by a person.</p>
      <p class="small"><b>Reviewed</b> guides were also checked claim by claim by the named person.</p>
      <p class="small"><b>Tested</b> is only used when a live probe of that OAuth endpoint passed. A console page loading does not count as a test.</p></div>`;
}

// ---------- router ----------
function route() {
  const h = decodeURIComponent(location.hash.slice(1) || "/");
  let m;
  if ((m = h.match(/^\/guide\/([a-z0-9-]+)$/))) return pageGuide(() => getJSON(`/guides/${m[1]}.json`));
  if ((m = h.match(/^\/g\/(.+)$/))) return pageGuide(() => getJSON(`/api/guide/${encodeURIComponent(m[1])}`));
  if ((m = h.match(/^\/live\/(.+)$/))) return pageLive(m[1]);
  if (h === "/about") return pageAbout();
  return pageHome();
}
window.addEventListener("hashchange", route);
route();

// "Try another app" on guide pages: go home and put the cursor in the search box.
document.addEventListener("click", (e) => {
  if (e.target.closest("[data-focus-search]")) sessionStorage.setItem("focusSearch", "1");
});

// What is left: the visitor's live runs this hour, and the AI model's limits as Groq last reported them.
function ago(iso) {
  const m = Math.round((Date.now() - new Date(iso)) / 60000);
  return m < 1 ? "just now" : m < 60 ? `${m} min ago` : `${Math.round(m / 60)} h ago`;
}
async function showQuota() {
  const el = document.getElementById("quota");
  if (!el) return;
  let q;
  try { q = await getJSON("/api/quota"); } catch { return; }
  const parts = [`<b>${q.you.runs_left_this_hour} of ${q.you.runs_per_hour}</b> live runs left for you this hour`];
  // Main model first (the larger one); the backup model's figures are in the tooltip.
  const size = (n) => Number((n.match(/(\d+)b\b/i) || [])[1] || 0);
  const models = Object.entries(q.model || {}).sort(([a], [b]) => size(b) - size(a));
  if (models.length) {
    const [name, m] = models[0];
    const anyLimited = models.some(([, x]) => x.limited || x.requests_left <= 0);
    parts.push(anyLimited
      ? `<span class="quota-warn">AI model at its usage limit</span> (as of ${ago(m.at)}); library guides still work`
      : `AI model (${esc(name.replace("openai/", ""))}): <b>${m.requests_left} of ${m.requests_limit}</b> requests left today, as of ${ago(m.at)}`);
  }
  const detail = models.map(([n, m]) => `${n.replace("openai/", "")}: ${m.requests_left}/${m.requests_limit} requests left today (full again in ${m.requests_full_in}), ${m.tokens_left_this_minute}/${m.tokens_per_minute} tokens this minute`).join("\n");
  el.innerHTML = parts.join(" &middot; ") + ` <span title="${esc(q.note + (detail ? "\n\n" + detail : ""))}" style="cursor:help">&#9432;</span>`;
}
