import test from "node:test";
import assert from "node:assert/strict";

test("macro proxy labels FRED observations and never enables unlicensed EOD feeds", async () => {
  process.env.FRED_API_KEY = "test-key";
  process.env.ALPHA_VANTAGE_API_KEY = "test-key";
  process.env.ALPHA_VANTAGE_REDISTRIBUTION_ALLOWED = "false";
  delete process.env.SUPABASE_URL;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  const originalFetch = globalThis.fetch;
  let fredFetchCount = 0;
  globalThis.fetch = async (url) => {
    const parsed = new URL(url);
    assert.equal(parsed.hostname, "api.stlouisfed.org");
    fredFetchCount += 1;
    return new Response(JSON.stringify({
      observations: [
        { date: "2026-12-23", value: "5.02" },
        { date: "2026-12-22", value: "5.01" },
      ],
    }), { status: 200, headers: { "Content-Type": "application/json" } });
  };
  try {
    const { GET } = await import("../app/api/macro/route.ts");
    const first = await GET();
    const body = await first.json();
    assert.equal(first.status, 200);
    assert.equal(body.items.length, 4);
    assert.equal(body.items[0].dataTypeLabel, "Official Release");
    assert.equal(body.items[0].observationDate, "2026-12-23");
    assert.match(body.items[0].timestampLabel, /release time not provided by FRED/);
    assert.equal(body.items[0].sourceUrl.startsWith("https://fred.stlouisfed.org/series/"), true);

    const second = await GET();
    assert.equal((await second.json()).cached, true);
    assert.equal(fredFetchCount, 4);
  } finally {
    globalThis.fetch = originalFetch;
    delete process.env.FRED_API_KEY;
    delete process.env.ALPHA_VANTAGE_API_KEY;
    delete process.env.ALPHA_VANTAGE_REDISTRIBUTION_ALLOWED;
  }
});
