/**
 * Dev-only preview renderer: the holdings table, risk badges and position sizer
 * with either demo data (/preview) or real Coingecko data (/dev-check), so the
 * UI can be screenshotted and reviewed without a browser wallet extension.
 * Never shipped: the real page requires a connected wallet.
 */
"use client";

import { useMemo, useState } from "react";
import { scoreToken, sizePosition } from "@/lib/risk";
import { pct, usd } from "@/lib/format";
import { Attribution, LegalNote } from "./Notes";
import type { RiskInputs } from "@/lib/types";

const DEMO_WALLET = "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU";

const DEMO_HOLDINGS: Holding[] = [
  { address: "So11111111111111111111111111111111111111112", symbol: "SOL", name: "Solana", balance: 12.4, priceUsd: 142.5, valueUsd: 1767, change24hPct: 3.2, poolLiquidityUsd: 42_000_000 },
  { address: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v", symbol: "USDC", name: "USD Coin", balance: 850, priceUsd: 1, valueUsd: 850, change24hPct: 0.01, poolLiquidityUsd: 90_000_000 },
  { address: "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263", symbol: "BONK", name: "Bonk", balance: 41_000_000, priceUsd: 0.0000234, valueUsd: 959.4, change24hPct: -8.4, poolLiquidityUsd: 3_200_000 },
  { address: "9n4nbM75f5Ui33ZbPYXn59EwSgE8CGsHtAeTH5YFeJ9E", symbol: "NEWT", name: "Fresh Launch", balance: 2_000_000, priceUsd: 0.00012, valueUsd: 240, change24hPct: 41.7, poolLiquidityUsd: 4_800 },
];

const DEMO_RISK: RiskInputs[] = [
  { mintAuthority: null, freezeAuthority: null, gtScore: 88, top10Pct: 18, poolLiquidityUsd: 42_000_000 },
  { mintAuthority: null, freezeAuthority: null, gtScore: 92, top10Pct: 30, poolLiquidityUsd: 90_000_000 },
  { mintAuthority: null, freezeAuthority: null, gtScore: 61, top10Pct: 47, poolLiquidityUsd: 3_200_000 },
  { mintAuthority: "9xQe...", freezeAuthority: "9xQe...", gtScore: 12, top10Pct: 91, poolLiquidityUsd: 4_800 },
];

type Holding = {
  address: string;
  symbol: string;
  name: string;
  balance: number;
  priceUsd: number | null;
  valueUsd: number | null;
  change24hPct: number | null;
  poolLiquidityUsd: number | null;
};

export type PreviewProps = {
  wallet?: string;
  totalValueUsd?: number;
  holdings?: Holding[];
  details?: (RiskInputs | null)[];
  solPriceUsd?: number;
  subtitle?: string;
};

export function DashboardPreview({
  wallet = DEMO_WALLET,
  totalValueUsd,
  holdings,
  details,
  solPriceUsd,
  subtitle,
}: PreviewProps = {}) {
  const rows = holdings ?? DEMO_HOLDINGS;
  const risks = details ?? DEMO_RISK;
  const solPrice = solPriceUsd ?? 142.5;
  const totalValue = totalValueUsd ?? rows.reduce((s, h) => s + (h.valueUsd ?? 0), 0);
  const [riskUsd, setRiskUsd] = useState(50);
  const [stopPct, setStopPct] = useState(8);
  const sized = useMemo(
    () => sizePosition({ riskUsd, solPriceUsd: solPrice, stopPct, maxPositionUsd: 1000 }),
    [riskUsd, stopPct, solPrice],
  );

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <header className="mb-8">
        <h1 className="text-2xl font-semibold">Sol Risk Cockpit</h1>
        <p className="mt-1 text-sm text-neutral-400">{subtitle ?? "Preview with demo data, no wallet needed."}</p>
      </header>

      <section className="mb-4 grid gap-3 md:grid-cols-3">
        <div className="rounded-lg border border-line bg-panel p-4">
          <div className="text-xs uppercase tracking-wide text-neutral-500">Portfolio value</div>
          <div className="mt-1 font-mono text-2xl">{usd(totalValue)}</div>
        </div>
        <div className="rounded-lg border border-line bg-panel p-4">
          <div className="text-xs uppercase tracking-wide text-neutral-500">Wallet</div>
          <div className="mt-1 font-mono">{wallet.slice(0, 6)}…{wallet.slice(-4)}</div>
        </div>
        <div className="rounded-lg border border-line bg-panel p-4">
          <div className="text-xs uppercase tracking-wide text-neutral-500">Tokens</div>
          <div className="mt-1 font-mono text-2xl">{rows.length}</div>
        </div>
      </section>

      <section className="rounded-lg border border-line bg-panel">
        <div className="border-b border-line px-3 py-2 text-sm font-medium uppercase tracking-wide text-neutral-400">Holdings</div>
        {rows.map((h, i) => {
          const risk = risks[i] ? scoreToken(risks[i]) : null;
          const cls = !risk ? "" : risk.band === "high" ? "bg-danger/15 text-danger" : risk.band === "medium" ? "bg-warn/15 text-warn" : "bg-good/15 text-good";
          return (
            <div key={`${h.address}-${i}`} className="border-b border-line px-3 py-2.5 last:border-0">
              <div className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-3">
                <div className="min-w-0"><span className="font-medium">{h.symbol}</span> <span className="text-sm text-neutral-500">{h.name}</span></div>
                <span className={`font-mono text-sm ${(h.change24hPct ?? 0) >= 0 ? "text-good" : "text-danger"}`}>{pct(h.change24hPct)}</span>
                <span className="font-mono text-sm text-neutral-300">{usd(h.valueUsd)}</span>
                <span className={`rounded px-2 py-0.5 font-mono text-xs ${cls}`}>{risk ? risk.score : "n/a"}</span>
              </div>
              {risk && risk.reasons.length > 0 && (
                <div className="mt-1 text-xs text-neutral-500">{risk.reasons.map((r) => r.label).join(" · ")}</div>
              )}
            </div>
          );
        })}
      </section>

      <section className="mt-6 rounded-lg border border-line bg-panel p-4">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="text-sm font-medium uppercase tracking-wide text-neutral-400">Position sizer</h2>
          <span className="font-mono text-xs text-neutral-500">SOL {usd(solPrice)}</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="text-sm">
            <span className="mb-1 block text-neutral-500">Risk per trade (USD)</span>
            <input type="number" value={riskUsd} onChange={(e) => setRiskUsd(Number(e.target.value))} className="w-full rounded border border-line bg-ink px-2 py-1.5 font-mono" />
          </label>
          <label className="text-sm">
            <span className="mb-1 block text-neutral-500">Stop distance (%)</span>
            <input type="number" value={stopPct} onChange={(e) => setStopPct(Number(e.target.value))} className="w-full rounded border border-line bg-ink px-2 py-1.5 font-mono" />
          </label>
          <label className="text-sm">
            <span className="mb-1 block text-neutral-500">Result</span>
            <div className="rounded border border-line bg-ink px-2 py-1.5 font-mono">
              {sized ? `${usd(sized.positionUsd)} (${sized.positionSol.toFixed(3)} SOL)` : "n/a"}
            </div>
          </label>
        </div>
      </section>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-2">
        <Attribution />
        <LegalNote />
      </div>
    </main>
  );
}
