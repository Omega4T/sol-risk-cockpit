"use client";

import { useEffect, useMemo, useState } from "react";
import { sizePosition } from "@/lib/risk";
import { usd } from "@/lib/format";

export function PositionSizer() {
  const [solPrice, setSolPrice] = useState<number | null>(null);
  const [riskUsd, setRiskUsd] = useState(50);
  const [stopPct, setStopPct] = useState(8);
  const [maxUsd, setMaxUsd] = useState(1000);

  useEffect(() => {
    fetch("/api/sol-price")
      .then((r) => r.json())
      .then((d: { solPriceUsd?: number | null }) => setSolPrice(d.solPriceUsd ?? null))
      .catch(() => setSolPrice(null));
  }, []);

  const result = useMemo(
    () => sizePosition({ riskUsd, solPriceUsd: solPrice ?? 0, stopPct, maxPositionUsd: maxUsd || null }),
    [riskUsd, stopPct, maxUsd, solPrice],
  );

  return (
    <section className="mt-6 rounded-lg border border-line bg-panel p-4">
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="text-sm font-medium uppercase tracking-wide text-neutral-400">Position sizer</h2>
        <span className="font-mono text-xs text-neutral-500">
          SOL {solPrice ? usd(solPrice) : "…"}
        </span>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="text-sm">
          <span className="mb-1 block text-neutral-500">Risk per trade (USD)</span>
          <input
            type="number"
            min={1}
            value={riskUsd}
            onChange={(e) => setRiskUsd(Number(e.target.value))}
            className="w-full rounded border border-line bg-ink px-2 py-1.5 font-mono"
          />
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-neutral-500">Stop distance (%)</span>
          <input
            type="number"
            min={0.5}
            step={0.5}
            value={stopPct}
            onChange={(e) => setStopPct(Number(e.target.value))}
            className="w-full rounded border border-line bg-ink px-2 py-1.5 font-mono"
          />
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-neutral-500">Max position (USD, 0 = none)</span>
          <input
            type="number"
            min={0}
            value={maxUsd}
            onChange={(e) => setMaxUsd(Number(e.target.value))}
            className="w-full rounded border border-line bg-ink px-2 py-1.5 font-mono"
          />
        </label>
      </div>
      <div className="mt-4 rounded border border-line bg-ink p-3 font-mono text-sm">
        {result ? (
          <>
            Position size: <span className="text-accent">{usd(result.positionUsd)}</span> (
            {result.positionSol.toFixed(3)} SOL)
            {result.cappedByMax && <span className="ml-2 text-warn">capped by max position</span>}
          </>
        ) : (
          <span className="text-neutral-500">Enter a risk, a stop and wait for the SOL price.</span>
        )}
      </div>
    </section>
  );
}
