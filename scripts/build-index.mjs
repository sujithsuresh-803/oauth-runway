// Builds public/guides/index.json (the library list) from public/guides/*.json.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
const dir = new URL("../public/guides/", import.meta.url);
const items = readdirSync(dir)
  .filter((f) => f.endsWith(".json") && f !== "index.json")
  .map((f) => {
    const g = JSON.parse(readFileSync(new URL(f, dir), "utf8"));
    return {
      slug: g.slug, app: g.app, kind: g.kind, level: g.difficulty?.level,
      hands_on: g.time?.hands_on, approval_wait: g.time?.approval_wait,
      managed: g.composio?.managed, reviewed_on: g.reviewed_on || null,
    };
  })
  .sort((a, b) => a.app.localeCompare(b.app));
writeFileSync(new URL("index.json", dir), JSON.stringify(items, null, 2) + "\n");
console.log(`index.json: ${items.length} guides (${items.filter((i) => i.kind === "reviewed").length} person-reviewed, ${items.filter((i) => i.kind === "doc-checked").length} doc-checked)`);
