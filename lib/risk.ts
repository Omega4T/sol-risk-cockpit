import type { RiskInputs, RiskResult } from "./types";

/**
 * Risk score for a Solana token, 0 (safest) to 100 (riskiest).
 *
 * This is this app's own heuristic, built from Coingecko token-info fields.
 * It is NOT a Coingecko field and it is NOT financial advice.
 */
export function scoreToken(input: RiskInputs): RiskResult {
  const reasons: RiskResult["reasons"] = [];
  let score = 0;

  if (input.mintAuthority) {
    score += 30;
    reasons.push({
      label: "Mint authority active",
      weight: 30,
      detail: "The issuer can mint new supply at any time and dilute holders.",
    });
  }
  if (input.freezeAuthority) {
    score += 25;
    reasons.push({
      label: "Freeze authority active",
      weight: 25,
      detail: "The issuer can freeze your token account and block transfers.",
    });
  }

  const top10 = input.top10Pct;
  if (top10 !== null && top10 !== undefined) {
    if (top10 >= 80) {
      score += 25;
      reasons.push({
        label: "Extreme holder concentration",
        weight: 25,
        detail: `Top 10 holders own ${top10.toFixed(1)}% of supply.`,
      });
    } else if (top10 >= 50) {
      score += 12;
      reasons.push({
        label: "High holder concentration",
        weight: 12,
        detail: `Top 10 holders own ${top10.toFixed(1)}% of supply.`,
      });
    }
  }

  const liq = input.poolLiquidityUsd;
  if (liq !== null && liq !== undefined) {
    if (liq < 10_000) {
      score += 20;
      reasons.push({
        label: "Very thin liquidity",
        weight: 20,
        detail: `Deepest pool holds only $${Math.round(liq).toLocaleString()}.`,
      });
    } else if (liq < 100_000) {
      score += 10;
      reasons.push({
        label: "Thin liquidity",
        weight: 10,
        detail: `Deepest pool holds $${Math.round(liq).toLocaleString()}.`,
      });
    }
  }

  const gt = input.gtScore;
  if (gt !== null && gt !== undefined) {
    if (gt < 30) {
      score += 15;
      reasons.push({
        label: "Low GT score",
        weight: 15,
        detail: `Coingecko GT score is ${gt.toFixed(0)} out of 100.`,
      });
    } else if (gt >= 70) {
      score = Math.max(0, score - 5);
      reasons.push({
        label: "Strong GT score",
        weight: -5,
        detail: `Coingecko GT score is ${gt.toFixed(0)} out of 100.`,
      });
    }
  }

  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const band: RiskResult["band"] = clamped >= 60 ? "high" : clamped >= 30 ? "medium" : "low";
  return { score: clamped, band, reasons };
}

/**
 * Position size in SOL for a dollar risk budget.
 * stopPct is the distance to the stop, in percent of entry.
 */
export function sizePosition(args: {
  riskUsd: number;
  solPriceUsd: number;
  stopPct: number;
  maxPositionUsd?: number | null;
}): { positionUsd: number; positionSol: number; cappedByMax: boolean } | null {
  const { riskUsd, solPriceUsd, stopPct } = args;
  if (!(solPriceUsd > 0) || !(stopPct > 0) || !(riskUsd > 0)) return null;
  let positionUsd = (riskUsd / stopPct) * 100;
  let cappedByMax = false;
  if (args.maxPositionUsd && positionUsd > args.maxPositionUsd) {
    positionUsd = args.maxPositionUsd;
    cappedByMax = true;
  }
  return { positionUsd, positionSol: positionUsd / solPriceUsd, cappedByMax };
}
