import test from "node:test";
import assert from "node:assert/strict";

test("SEC institution records are neutral, source-linked, and cached", async () => {
  delete process.env.SEC_USER_AGENT;
  process.env.SEC_EDGAR_USER_AGENT = "SoloxEmpire tests test@example.com";
  process.env.FINNHUB_API_KEY = "test-key";
  process.env.FINNHUB_CONTENT_REUSE_ALLOWED = "true";
  delete process.env.MARKETAUX_API_KEY;
  delete process.env.MARKETAUX_API_TOKEN;
  delete process.env.GEMINI_API_KEY;
  delete process.env.SUPABASE_URL;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  const originalFetch = globalThis.fetch;
  let fetchCount = 0;
  globalThis.fetch = async (url) => {
    fetchCount += 1;
    if (new URL(url).hostname === "finnhub.io") {
      return new Response(JSON.stringify([{
        id: 88,
        datetime: Date.parse("2026-12-24T15:00:00Z") / 1000,
        headline: "Analyst reiterates a Buy rating for BlackRock",
        summary: "A public analyst note includes a recommendation.",
        source: "Example source",
        url: "https://example.com/analyst-note",
      }]), { status: 200, headers: { "Content-Type": "application/json" } });
    }
    assert.match(String(url), /CIK\d+\.json/);
    return new Response(JSON.stringify({
      filings: {
        recent: {
          form: ["13F-HR"],
          filingDate: ["2026-12-24"],
          accessionNumber: ["0001000000-26-000001"],
          primaryDocument: ["xslForm13F_X02/primary_doc.xml"],
          primaryDocDescription: ["Quarterly report"],
        },
      },
    }), { status: 200, headers: { "Content-Type": "application/json" } });
  };
  try {
    const { GET } = await import("../app/api/institutions/route.ts");
    const first = await GET(new Request("http://localhost/api/institutions"));
    const body = await first.json();
    assert.equal(first.status, 200);
    assert.equal(body.items.length, 5);
    assert.equal(body.items[0].kind, "SEC 13F Filing");
    assert.equal(body.items[0].source, "U.S. SEC EDGAR");
    assert.equal(body.items[0].url.startsWith("https://www.sec.gov/Archives/edgar/data/"), true);
    assert.match(body.items[0].url, /\/xslForm13F_X02\/primary_doc\.xml$/);
    assert.equal(body.items[0].summaryLines.length, 2);
    assert.equal("excerpt" in body.items[0], false);
    assert.match(body.items[0].timestampLabel, /time not provided/);
    assert.equal(fetchCount, 6);

    const second = await GET(new Request("http://localhost/api/institutions"));
    const cached = await second.json();
    assert.equal(second.status, 200);
    assert.equal(cached.cached, true);
    assert.equal(fetchCount, 6);
  } finally {
    globalThis.fetch = originalFetch;
    delete process.env.SEC_USER_AGENT;
    delete process.env.SEC_EDGAR_USER_AGENT;
    delete process.env.FINNHUB_API_KEY;
    delete process.env.FINNHUB_CONTENT_REUSE_ALLOWED;
  }
});
