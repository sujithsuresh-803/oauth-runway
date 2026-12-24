// Cloudflare Worker: serves the site (static assets) and the agent API.
//   POST /api/generate  {app, fresh?}  -> NDJSON stream of steps, then {type:"guide"}
//   GET  /api/guide/:id                -> saved guide JSON (share links)
//   GET  /api/recent                   -> recently generated guides
//   GET  /api/quota                    -> runs left for this visitor + model limits left
// Secrets (never in the repo): TAVILY_API_KEY, GROQ_API_KEY  (wrangler secret put ...)

import { generateGuide, parseInput, slugify } from "./agent/pipeline.js";
import { lastLimits } from "./agent/groq.js";

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

const WEEK = 60 * 60 * 24 * 7;
// Bump when the agent changes, so guides cached by an older agent are not reused.
const AGENT_VERSION = "v11";

const rlKey = (ip) => `rl:${ip}:${new Date().toISOString().slice(0, 13)}`; // per IP per clock hour

// What is left: this visitor's runs this hour, and the model's limits as Groq last reported them.
async function quota(env, ip) {
  const limit = Number(env.HOURLY_LIMIT || 12);
  const used = env.GUIDES ? Number((await env.GUIDES.get(rlKey(ip))) || 0) : 0;
  const now = new Date();
  const model = env.GUIDES ? await env.GUIDES.get("quota:groq", "json") : null;
  return {
    you: { runs_left_this_hour: Math.max(0, limit - used), runs_per_hour: limit, resets_in_min: 60 - now.getUTCMinutes() },
    model, // null until the first live run; values are as of model[*].at
    note: "Model figures come from Groq's rate-limit headers on the latest run. Cached and library guides use no model calls.",
  };
}

async function rateLimited(env, ip) {
  if (!env.GUIDES) return false;
  const key = rlKey(ip);
  const n = Number((await env.GUIDES.get(key)) || 0);
  if (n >= Number(env.HOURLY_LIMIT || 12)) return true;
  await env.GUIDES.put(key, String(n + 1), { expirationTtl: 3700 });
  return false;
}

function handleGenerate(request, env, ctx) {
  const { readable, writable } = new TransformStream();
  const writer = writable.getWriter();
  const enc = new TextEncoder();
  const send = (obj) => writer.write(enc.encode(JSON.stringify(obj) + "\n")).catch(() => {});

  const run = async () => {
    try {
      const body = await request.json().catch(() => ({}));
      const input = String(body.app || "").trim();
      if (!input) throw new Error("Enter an app name or website");
      if (!env.TAVILY_API_KEY || !env.GROQ_API_KEY) throw new Error("Server is missing API keys (TAVILY_API_KEY / GROQ_API_KEY)");

      const slug = slugify(parseInput(input).app);
      // Reuse a guide made in the last 7 days unless the user asks for a fresh one.
      if (!body.fresh && env.GUIDES) {
        const id = await env.GUIDES.get(`slug:${AGENT_VERSION}:${slug}`);
        const cached = id && (await env.GUIDES.get(`g:${id}`, "json"));
        if (cached) {
          await send({ type: "step", id: "cache", label: "Found a guide generated in the last 7 days", status: "done", detail: "Use 'Regenerate' for a fresh run" });
          await send({ type: "guide", id, guide: cached, cached: true });
          return;
        }
      }
      const ip = request.headers.get("CF-Connecting-IP") || "local";
      if (await rateLimited(env, ip)) throw new Error("Hourly limit reached for live generation. Try a library guide or come back later.");

      const guide = await generateGuide(input, env, send);
      const id = `${guide.slug}-${crypto.randomUUID().slice(0, 6)}`;
      guide.id = id;
      if (env.GUIDES) {
        await env.GUIDES.put(`g:${id}`, JSON.stringify(guide), { metadata: { v: AGENT_VERSION, app: guide.app, level: guide.difficulty.level, at: guide.generated_at } });
        await env.GUIDES.put(`slug:${AGENT_VERSION}:${guide.slug}`, id, { expirationTtl: WEEK });
      }
      await send({ type: "guide", id, guide });
    } catch (e) {
      await send({ type: "error", message: e.message || String(e) });
    } finally {
      // Keep the model's latest limits so the site can show what is left.
      const l = lastLimits();
      if (env.GUIDES && Object.keys(l).length) {
        const prev = (await env.GUIDES.get("quota:groq", "json")) || {};
        await env.GUIDES.put("quota:groq", JSON.stringify({ ...prev, ...l })).catch(() => {});
      }
      await writer.close().catch(() => {});
    }
  };
  ctx.waitUntil(run());
  return new Response(readable, { headers: { "Content-Type": "application/x-ndjson", "Cache-Control": "no-store" } });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === "/api/generate" && request.method === "POST") return handleGenerate(request, env, ctx);
    if (url.pathname.startsWith("/api/guide/")) {
      const id = decodeURIComponent(url.pathname.slice("/api/guide/".length));
      const g = env.GUIDES && (await env.GUIDES.get(`g:${id}`, "json"));
      return g ? json(g) : json({ error: "Guide not found" }, 404);
    }
    if (url.pathname === "/api/quota") return json(await quota(env, request.headers.get("CF-Connecting-IP") || "local"));
    if (url.pathname === "/api/recent") {
      if (!env.GUIDES) return json([]);
      const list = await env.GUIDES.list({ prefix: "g:", limit: 100 });
      const items = list.keys.filter((k) => k.metadata?.v === AGENT_VERSION)
        .map((k) => ({ id: k.name.slice(2), ...(k.metadata || {}) }))
        .sort((a, b) => String(b.at).localeCompare(String(a.at))).slice(0, 12);
      return json(items);
    }
    return env.ASSETS.fetch(request);
  },
};
