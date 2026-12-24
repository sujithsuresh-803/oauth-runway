// The model's JSON mode guarantees valid JSON, not our shape. Coerce whatever came
// back into the guide format so the site never breaks on a bad field.

const str = (v, max = 600) => (typeof v === "string" ? v.trim().slice(0, max) : v == null ? "" : String(v).slice(0, max));
const arr = (v) => (Array.isArray(v) ? v : v ? [v] : []);
const oneOf = (v, opts, dflt) => (opts.includes(String(v).toLowerCase()) ? String(v).toLowerCase() : dflt);

function cite(c) {
  if (!c || typeof c !== "object") return undefined;
  const s = Number(c.s ?? c.source ?? c.id);
  const quote = str(c.quote, 400);
  return Number.isFinite(s) && quote ? { s, quote } : undefined;
}

function url(u) {
  const s = str(u, 400);
  return /^https?:\/\//.test(s) ? s : undefined;
}

function step(x) {
  return {
    title: str(x?.title, 160) || "Step",
    detail: str(x?.detail, 700),
    owner: oneOf(x?.owner, ["agent", "you", "provider"], "you"),
    ...(url(x?.url) ? { url: url(x.url) } : {}),
    ...(str(x?.wait) ? { wait: str(x.wait, 80) } : {}),
    ...(cite(x?.cite) ? { cite: cite(x.cite) } : {}),
  };
}

import { CHECKS, ANSWERS } from "../data/checks.js";

export function normalizeFacts(j) {
  const g = {};
  g.found = j.about_this_app !== false && j.found !== false;
  g.found_reason = str(j.found_reason, 300);
  g.summary = str(j.summary, 300);
  g.difficulty = { level: oneOf(j.difficulty?.level, ["easy", "medium", "hard"], "medium"), why: str(j.difficulty?.why, 400), cite: cite(j.difficulty?.cite) };
  g.time = { hands_on: str(j.time?.hands_on, 60) || "Not stated", approval_wait: str(j.time?.approval_wait, 80) || "Not stated in docs", notes: str(j.time?.notes, 400), cite: cite(j.time?.cite) };
  g.endpoints = { authorize_url: url(j.endpoints?.authorize_url), token_url: url(j.endpoints?.token_url), console_url: url(j.endpoints?.console_url), cite: cite(j.endpoints?.cite) };
  g.scope_tiers = arr(j.scope_tiers).slice(0, 8).map((t) => ({
    need: str(t?.need, 120) || "Access",
    scopes: arr(t?.scopes).map((s) => str(s, 120)).filter(Boolean).slice(0, 10),
    tier: oneOf(t?.tier, ["basic", "sensitive", "restricted", "paid", "partner"], "basic"),
    effect: str(t?.effect, 300),
    cite: cite(t?.cite),
  }));
  g.tracks = {
    today: { title: "Build and test now", limits: str(j.tracks?.today?.limits, 400), steps: arr(j.tracks?.today?.steps).slice(0, 8).map(step) },
    production: { title: "Go live for any user", steps: arr(j.tracks?.production?.steps).slice(0, 8).map(step) },
  };
  g.requirements = arr(j.requirements).slice(0, 8).map((r) => ({ item: str(r?.item, 200), when: str(r?.when, 40) || "Production", cite: cite(r?.cite) })).filter((r) => r.item);
  g.blockers = arr(j.blockers).slice(0, 6).map((b) => ({ problem: str(b?.problem, 300), fix: str(b?.fix, 400), cite: cite(b?.cite) })).filter((b) => b.problem);
  g.checklist = CHECKS.map((c) => {
    const x = j.checklist?.[c.key] || {};
    return { key: c.key, q: c.q, answer: oneOf(x.answer, ANSWERS, "not stated"), detail: str(x.detail, 300), cite: cite(x.cite) };
  });
  g.uncertain = arr(j.uncertain).map((u) => str(u, 300)).filter(Boolean).slice(0, 8);
  return g;
}

export function normalizeKit(j) {
  return {
    form_values: arr(j?.form_values).slice(0, 10).map((f) => ({ field: str(f?.field, 80), value: str(f?.value, 400) })).filter((f) => f.field),
    scope_justification: str(j?.scope_justification, 1200),
    demo_script: str(j?.demo_script, 1500),
    privacy_checklist: arr(j?.privacy_checklist).map((x) => str(x, 200)).filter(Boolean).slice(0, 10),
  };
}
