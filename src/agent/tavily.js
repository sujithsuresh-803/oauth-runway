// Tavily web search + page extraction.
// Docs: https://docs.tavily.com/documentation/api-reference/endpoint/search
//       https://docs.tavily.com/documentation/api-reference/endpoint/extract
// Cost: search basic = 1 credit; extract basic = 1 credit per 5 successful URLs.

const BASE = "https://api.tavily.com";

async function call(path, body, key) {
  const res = await fetch(BASE + path, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    const err = new Error(`Tavily ${path} failed: HTTP ${res.status} ${text.slice(0, 200)}`);
    err.status = res.status;
    throw err;
  }
  return res.json();
}

export async function search(query, key, opts = {}) {
  const data = await call(
    "/search",
    {
      query,
      search_depth: "basic",
      max_results: opts.maxResults ?? 6,
      include_raw_content: "markdown",
      ...(opts.includeDomains ? { include_domains: opts.includeDomains } : {}),
    },
    key
  );
  return (data.results || []).map((r) => ({
    url: r.url,
    title: r.title || r.url,
    snippet: r.content || "",
    raw: r.raw_content || "",
    score: r.score ?? 0,
  }));
}

export async function extract(urls, key) {
  if (!urls.length) return [];
  const data = await call("/extract", { urls: urls.slice(0, 20), extract_depth: "basic", format: "markdown" }, key);
  return (data.results || []).map((r) => ({ url: r.url, raw: r.raw_content || "" }));
}
