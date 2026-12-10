import assert from "node:assert/strict";
import { test } from "node:test";
import { scoreToken, sizePosition } from "../lib/risk.ts";

test("a clean token scores low", () => {
  const r = scoreToken({
    mintAuthority: null,
    freezeAuthority: null,
    gtScore: 85,
    top10Pct: 20,
    poolLiquidityUsd: 2_000_000,
  });
  assert.ok(r.score <= 5, `expected low score, got ${r.score}`);
  assert.equal(r.band, "low");
});

test("mint + freeze + concentration + dust liquidity scores high", () => {
  const r = scoreToken({
    mintAuthority: "abc",
    freezeAuthority: "abc",
    gtScore: 10,
    top10Pct: 95,
    poolLiquidityUsd: 1_000,
  });
  assert.equal(r.score, 100, "expected the cap at 100");
  assert.equal(r.band, "high");
  const labels = r.reasons.map((x) => x.label);
  for (const l of ["Mint authority active", "Freeze authority active", "Extreme holder concentration", "Very thin liquidity", "Low GT score"]) {
    assert.ok(labels.includes(l), `missing reason ${l}`);
  }
});

test("concentration and thin liquidity push the score up", () => {
  const r = scoreToken({
    mintAuthority: null,
    freezeAuthority: null,
    gtScore: 50,
    top10Pct: 60,
    poolLiquidityUsd: 50_000,
  });
  assert.equal(r.score, 22, "12 for concentration + 10 for thin liquidity");
  assert.equal(r.band, "low");
});

test("one authority alone lands in the medium band", () => {
  const r = scoreToken({
    mintAuthority: "abc",
    freezeAuthority: null,
    gtScore: 50,
    top10Pct: 20,
    poolLiquidityUsd: 2_000_000,
  });
  assert.equal(r.score, 30);
  assert.equal(r.band, "medium");
});

test("position sizer returns null on bad inputs", () => {
  assert.equal(sizePosition({ riskUsd: 0, solPriceUsd: 100, stopPct: 5 }), null);
  assert.equal(sizePosition({ riskUsd: 50, solPriceUsd: 0, stopPct: 5 }), null);
  assert.equal(sizePosition({ riskUsd: 50, solPriceUsd: 100, stopPct: 0 }), null);
});

test("position sizer honours the max cap", () => {
  const r = sizePosition({ riskUsd: 100, solPriceUsd: 200, stopPct: 5, maxPositionUsd: 500 });
  assert.ok(r);
  assert.equal(r.positionUsd, 500);
  assert.equal(r.cappedByMax, true);
  assert.equal(r.positionSol, 2.5);
});
