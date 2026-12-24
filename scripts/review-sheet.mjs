// Writes docs/review/REVIEW.md: for each library app, the agent's draft next to
// the doc-check, with the official links, so a person can verify each claim.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { GUIDES } from "../data/reviewed.mjs";
const AGENT = { gmail: "gmail", outlook: "outlook", x: "twitter" };
const L = [];
L.push("# OAuth Runway: library review sheet", "");
L.push("For each app: open the official links, check the **Doc-check** claims against them, and tick or correct each one in the boxes. The agent draft is shown so you can see what the agent got right and wrong.", "");
L.push("How to check a claim: open the source link, press Ctrl+F, paste a few words of the quote. If you find it and it says what the claim says, tick it. If not, write the correction next to it.", "");
L.push("Summary table to fill in:", "", "| App | Agent said | Doc-check says | You agree? | Notes |", "|---|---|---|---|---|");
for (const g of GUIDES) {
  const p = new URL(`../out/library/${AGENT[g.slug] || g.slug}.json`, import.meta.url);
  const a = existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : null;
  L.push(`| ${g.app} | ${a?.difficulty?.level ?? "?"} | ${g.level} | [ ] | |`);
}
L.push("");
for (const g of GUIDES) {
  const p = new URL(`../out/library/${AGENT[g.slug] || g.slug}.json`, import.meta.url);
  const a = existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : null;
  L.push("---", "", `## ${g.app}`, "");
  L.push("### Official docs to open", "");
  g.sources.forEach((s, i) => L.push(`${i + 1}. [${s.title}](${s.url})`));
  L.push("", "### Doc-check (what will be published)", "");
  L.push(`- [ ] **Difficulty to go live: ${g.level}.** ${g.why}`);
  L.push(`- [ ] **Setup effort:** ${g.hands_on} (estimate)`);
  L.push(`- [ ] **Approval wait:** ${g.approval_wait}`);
  const q = (c) => (c?.quote ? `\n  > "${c.quote}" (source ${c.s})` : "\n  _(no quote: reviewer advice)_");
  L.push("", "**Scopes**");
  g.scope_tiers.forEach((t) => L.push(`- [ ] ${t.need}: \`${t.scopes.join(" ")}\` = **${t.tier}**. ${t.effect}${q(t.cite)}`));
  L.push("", "**Build and test now**" + (g.today.limits ? ` (${g.today.limits})` : ""));
  g.today.steps.forEach((s) => L.push(`- [ ] [${s.owner}] **${s.title}.** ${s.detail || ""}${s.wait ? ` Wait: ${s.wait}.` : ""}${q(s.cite)}`));
  L.push("", "**Go live**");
  g.production.steps.forEach((s) => L.push(`- [ ] [${s.owner}] **${s.title}.** ${s.detail || ""}${s.wait ? ` Wait: ${s.wait}.` : ""}${q(s.cite)}`));
  L.push("", "**Requirements**");
  g.requirements.forEach((r) => L.push(`- [ ] ${r.item} (${r.when})${q(r.cite)}`));
  L.push("", "**Blockers**");
  g.blockers.forEach((b) => L.push(`- [ ] ${b.problem}. Fix: ${b.fix}${q(b.cite)}`));
  if (g.uncertain?.length) { L.push("", "**Not confirmed (shown as open questions)**"); g.uncertain.forEach((u) => L.push(`- ${u}`)); }
  L.push("", "### Agent draft (for comparison, not published)", "");
  if (!a) { L.push("_No agent draft._", ""); continue; }
  L.push(`- Difficulty: **${a.difficulty?.level}** (${a.difficulty?.why})${a.difficulty?.model_suggested ? `; the model itself suggested ${a.difficulty.model_suggested}` : ""}`);
  L.push(`- Approval wait: ${a.time?.approval_wait}`);
  L.push(`- Sources it used: ${(a.sources || []).map((s) => `[${s.id}](${s.url})${s.official ? "" : " (not official)"}`).join(", ")}`);
  L.push(`- Steps: ${[...(a.tracks?.today?.steps || []), ...(a.tracks?.production?.steps || [])].map((s) => s.title).join("; ")}`);
  if (a.unconfirmed?.length) { L.push(`- Claims the guardrails removed (${a.unconfirmed.length}):`); a.unconfirmed.forEach((u) => L.push(`  - ${u.kind}: ${u.text} (${u.why})`)); }
  L.push("", "**Your notes:**", "", "");
}
writeFileSync(new URL("../docs/review/REVIEW.md", import.meta.url), L.join("\n"));
console.log("wrote docs/review/REVIEW.md", L.length, "lines");
