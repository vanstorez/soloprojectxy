import test from "node:test";
import assert from "node:assert/strict";

test("public market brief keeps factual lines and excludes outlook instructions", async () => {
  const { sanitizeBrief } = await import("../app/api/brief/route.ts");
  const brief = sanitizeBrief({
    generated_at: "2026-12-22T08:06:15+05:30",
    provider: "user-supplied",
    model: "Morning brief · Nifty expiry day",
    text: [
      "- Monday's close: Nifty 50 25,562.55. Breadth was weak (1,882 declines vs 744 advances).",
      "- Flows: FII cash -₹9,430 Cr; DII +₹7,655 Cr.",
      "- Expiry positioning: Max Pain 25,600; Buy if Nifty holds 25,650.",
      "- Watch: Nifty holding above 25,650 for a short-covering squeeze.",
      "- Macro headwinds: Brent $90.75 (+0.82%).",
    ].join("\n"),
  });

  assert.match(brief.text, /Breadth: 1,882 declines vs 744 advances/);
  assert.match(brief.text, /Flows: FII cash/);
  assert.match(brief.text, /Macro indicators: Brent/);
  assert.doesNotMatch(brief.text, /Expiry positioning|Buy if|Watch:|short-covering squeeze|Breadth was weak/);
  assert.equal(brief.provider, "user-supplied");
  assert.equal(brief.ai_generated, false);
});
