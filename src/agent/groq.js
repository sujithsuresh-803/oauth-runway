// Groq chat completions (OpenAI-compatible). Default model: openai/gpt-oss-120b
// (Groq stopped listing Llama chat models for this account in Dec 2026).
// Docs: https://console.groq.com/docs/models , https://console.groq.com/docs/structured-outputs
// We use JSON Object Mode (valid JSON, not schema-enforced),
// so callers must validate the shape themselves (see normalize.js).

const URL = "https://api.groq.com/openai/v1/chat/completions";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Latest rate-limit headers per model, read from Groq's own responses (no extra calls).
const limits = {};
export const lastLimits = () => limits;
function noteLimits(model, res) {
  const h = (n) => res.headers.get(`x-ratelimit-${n}`);
  if (h("limit-requests") == null) return;
  limits[model] = {
    requests_left: Number(h("remaining-requests")), requests_limit: Number(h("limit-requests")),
    requests_full_in: h("reset-requests"),
    tokens_left_this_minute: Number(h("remaining-tokens")), tokens_per_minute: Number(h("limit-tokens")),
    at: new Date().toISOString(), limited: res.status === 429,
  };
}

// schema: optional JSON Schema. When given, Groq enforces it (strict structured
// output, supported by gpt-oss). If strict mode fails twice we fall back to
// plain JSON mode; normalize.js still coerces the shape either way.
export async function chatJSON({ system, user, key, model, fallbackModel, maxTokens = 3000, onNote, schema, schemaName = "output" }) {
  const models = [model, fallbackModel].filter(Boolean);
  let lastErr;
  let limited = 0, tryAgain = "";
  for (const m of models) {
    for (let attempt = 0; attempt < 2; attempt++) {
      const res = await fetch(URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
        body: JSON.stringify({
          model: m,
          temperature: 0.1,
          max_tokens: m.includes("gpt-oss") ? maxTokens + 1000 : maxTokens, // room for low-effort reasoning
          ...(m.includes("gpt-oss") ? { reasoning_effort: "low" } : {}),
          response_format: schema && attempt === 0
            ? { type: "json_schema", json_schema: { name: schemaName, strict: true, schema } }
            : { type: "json_object" },
          messages: [
            { role: "system", content: system },
            { role: "user", content: user },
          ],
        }),
      });
      noteLimits(m, res);
      if (res.status === 429) {
        limited++;
        const body429 = await res.clone().text().catch(() => "");
        const hint = body429.match(/try again in ([0-9hms.]+)/i)?.[1] || res.headers.get("x-ratelimit-reset-requests") || "";
        if (hint) tryAgain = hint.replace(/\.\d+s/, "s");
        if (/per day|TPD|RPD/i.test(body429)) { lastErr = new Error(`Groq daily limit on ${m}`); break; } // waiting won't help
        const wait = Math.min(Number(res.headers.get("retry-after") || 5), 20);
        onNote?.(`Groq rate limit on ${m}; waiting ${wait}s`);
        lastErr = new Error(`Groq rate limit on ${m}`);
        if (attempt === 0) { await sleep(wait * 1000); continue; }
        break; // try fallback model
      }
      if (!res.ok) {
        const body = await res.clone().text();
        if (res.status === 400 && body.includes("json_validate_failed") && attempt === 0) {
          onNote?.(`${m} produced broken JSON; retrying`);
          lastErr = new Error("Model returned invalid JSON");
          continue;
        }
        lastErr = new Error(`Groq HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
        onNote?.(`${m} failed: ${lastErr.message.slice(0, 120)}`);
        break;
      }
      const data = await res.json();
      const text = data.choices?.[0]?.message?.content || "";
      try {
        return { json: JSON.parse(text), model: m };
      } catch {
        lastErr = new Error("Model returned invalid JSON");
        onNote?.(`Invalid JSON from ${m}, retrying`);
      }
    }
    if (m !== models[models.length - 1]) onNote?.(`Switching to fallback model ${models[models.length - 1]}`);
  }
  // Every model said "rate limited": tell the user plainly, with when to try again.
  if (limited && /rate limit|daily limit/.test(lastErr?.message || "")) {
    const e = new Error(`The AI model's free usage limit is used up for now${tryAgain ? ` (Groq says try again in about ${tryAgain})` : ""}. Nothing is wrong with your input. Library guides still work; please try again later.`);
    e.code = "MODEL_LIMIT"; throw e;
  }
  throw lastErr || new Error("Groq call failed");
}
