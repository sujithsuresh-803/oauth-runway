// Run the agent from the command line (same code as the website).
//   node scripts/generate.mjs "Notion"             -> prints steps, saves out/notion.json
//   node scripts/generate.mjs Calendly Zoom Trello  -> batch
// Keys come from .dev.vars (gitignored) or environment variables.

import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { generateGuide } from "../src/agent/pipeline.js";

function loadEnv() {
  const env = { ...process.env };
  if (existsSync(".dev.vars")) {
    for (const line of readFileSync(".dev.vars", "utf8").split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z_]+)\s*=\s*"?([^"]*)"?\s*$/);
      if (m) env[m[1]] = m[2];
    }
  }
  return env;
}

const env = loadEnv();
if (!env.TAVILY_API_KEY || !env.GROQ_API_KEY) {
  console.error("Missing TAVILY_API_KEY or GROQ_API_KEY (put them in .dev.vars)");
  process.exit(1);
}
// Options: --out=<dir> (default out), --gap=<seconds> between apps (Groq free tier: ~1 guide/minute).
const opt = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || "").split("=")[1] || d;
const outDir = opt("out", "out");
const gap = Number(opt("gap", "0"));
const apps = process.argv.slice(2).filter((a) => !a.startsWith("--"));
if (!apps.length) { console.error('Usage: node scripts/generate.mjs "App name" [...] [--out=dir] [--gap=65]'); process.exit(1); }
mkdirSync(outDir, { recursive: true });

for (const [i, app] of apps.entries()) {
  if (i && gap) await new Promise((r) => setTimeout(r, gap * 1000));
  console.log(`\n=== ${app} ===`);
  try {
    const g = await generateGuide(app, env, (e) => {
      if (e.status !== "running" || e.detail) console.log(`  [${e.status}] ${e.label}${e.detail ? " - " + e.detail : ""}`);
    });
    const file = `${outDir}/${g.slug}.json`;
    writeFileSync(file, JSON.stringify(g, null, 2));
    console.log(`  -> ${file}  (${g.difficulty.level}, wait: ${g.time.approval_wait}, ${g.duration_s}s)`);
  } catch (e) {
    console.log(`  FAILED: ${e.message}`);
  }
}
