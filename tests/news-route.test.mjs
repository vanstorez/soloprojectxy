import test from "node:test";
import assert from "node:assert/strict";

test("news proxy returns timestamped, source-linked summaries without full article text", async () => {
  process.env.FINNHUB_API_KEY = "test-key";
  process.env.FINNHUB_CONTENT_REUSE_ALLOWED = "true";
  process.env.GEMINI_API_KEY = "test-key";
  delete process.env.MARKETAUX_API_KEY;
  delete process.env.MARKETAUX_API_TOKEN;
  delete process.env.SUPABASE_URL;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  const originalFetch = globalThis.fetch;
  let fetchCount = 0;
  globalThis.fetch = async (url) => {
    fetchCount += 1;
    const hostname = new URL(url).hostname;
    if (hostname === "generativelanguage.googleapis.com") {
      return new Response(JSON.stringify({
        candidates: [{
          content: {
            parts: [{
              text: JSON.stringify({
                items: [{
                  id: "finnhub-45",
                  summaryLines: [
                    "The Federal Reserve published a policy statement.",
                    "The release describes its latest policy decision.",
                  ],
                }],
              }),
            }],
          },
        }],
      }), { status: 200, headers: { "Content-Type": "application/json" } });
    }
    assert.equal(hostname, "finnhub.io");
    return new Response(JSON.stringify([{
      id: 45,
      datetime: Date.parse("2026-12-24T15:00:00Z") / 1000,
      headline: "Federal Reserve publishes a policy statement",
      summary: "The Federal Reserve released a statement. The document reports its latest policy decision.",
      source: "Federal Reserve",
      url: "https://www.federalreserve.gov/newsevents/pressreleases.htm",
    }, {
      id: 46,
      datetime: Date.parse("2026-12-24T15:00:00Z") / 1000,
      headline: "Analyst reiterates a Buy rating",
      summary: "A public analyst note includes a recommendation.",
      source: "Example source",
      url: "https://example.com/analyst-note",
    }]), { status: 200, headers: { "Content-Type": "application/json" } });
  };
  try {
    const { GET } = await import("../app/api/news/route.ts");
    process.env.FINNHUB_CONTENT_REUSE_ALLOWED = "false";
    const disabled = await GET();
    assert.equal(disabled.status, 503);
    assert.equal(fetchCount, 0);

    process.env.FINNHUB_CONTENT_REUSE_ALLOWED = "true";
    const first = await GET();
    const body = await first.json();
    assert.equal(first.status, 200);
    assert.equal(body.items.length, 1);
    assert.equal(body.items[0].publishedAt, "2026-12-24T15:00:00.000Z");
    assert.equal(body.items[0].dataTypeLabel, "Published news");
    assert.equal(body.items[0].sourceUrl, "https://www.federalreserve.gov/newsevents/pressreleases.htm");
    assert.equal(body.items[0].category, "policy");
    assert.equal(body.items[0].summaryKind, "ai");
    assert.equal("articleText" in body.items[0], false);

    const second = await GET();
    assert.equal((await second.json()).cached, true);
    assert.equal(fetchCount, 2);
  } finally {
    globalThis.fetch = originalFetch;
    delete process.env.FINNHUB_API_KEY;
    delete process.env.FINNHUB_CONTENT_REUSE_ALLOWED;
    delete process.env.GEMINI_API_KEY;
  }
});
