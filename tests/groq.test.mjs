import { test } from "node:test";
import assert from "node:assert/strict";
import { chatJSON } from "../src/agent/groq.js";

test("groq: daily limit on both models gives a plain message with when to retry", async () => {
  const real = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async () => { calls++; return new Response(
    JSON.stringify({ error: { message: "Rate limit reached for model on tokens per day (TPD): Limit 200000, Used 199000. Please try again in 7m12.5s." } }),
    { status: 429, headers: { "retry-after": "1" } }); };
  try {
    await assert.rejects(
      chatJSON({ system: "s", user: "u", key: "k", model: "openai/gpt-oss-120b", fallbackModel: "openai/gpt-oss-20b" }),
      (e) => e.code === "MODEL_LIMIT" && /usage limit is used up/.test(e.message) && /7m12s/.test(e.message));
    assert.equal(calls, 2); // one try per model, no pointless waiting on a daily limit
  } finally { globalThis.fetch = real; }
});
