"use client";

import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import { useWallet } from "@solana/wallet-adapter-react";
import { useCallback, useEffect, useState } from "react";
import type { PnlResponse, TokenInfo, TokenPnl, WalletBalancesResponse } from "@/lib/types";
import { scoreToken } from "@/lib/risk";
import { pct, shortAddr, usd } from "@/lib/format";
import { Attribution, LegalNote } from "./Notes";
import { PositionSizer } from "./PositionSizer";

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  const body = await res.json();
  if (!res.ok) throw new Error((body as { error?: string }).error ?? `HTTP ${res.status}`);
  return body as T;
}

function RiskBadge({ score, band }: { score: number; band: "low" | "medium" | "high" }) {
  const cls =
    band === "high" ? "bg-danger/15 text-danger" : band === "medium" ? "bg-warn/15 text-warn" : "bg-good/15 text-good";
  return <span className={`rounded px-2 py-0.5 font-mono text-xs ${cls}`}>{score}</span>;
}

function HoldingRow({
  holding,
}: {
  holding: WalletBalancesResponse["holdings"][number];
}) {
  const [info, setInfo] = useState<TokenInfo | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  const risk = info
    ? scoreToken({
        mintAuthority: info.mintAuthority,
        freezeAuthority: info.freezeAuthority,
        gtScore: info.gtScore,
        top10Pct: info.holders.top10Pct,
        poolLiquidityUsd: info.poolLiquidityUsd,
      })
    : null;

  const load = useCallback(async () => {
    setErr(null);
    try {
      setInfo(await getJson<TokenInfo>(`/api/token?token=${holding.address}`));
    } catch (e) {
      setErr(e instanceof Error ? e.message : "failed");
    }
  }, [holding.address]);

  useEffect(() => {
    if (open && !info && !err) void load();
  }, [open, info, err, load]);

  return (
    <div className="border-b border-line last:border-0">
      <button
        className="grid w-full grid-cols-[1fr_auto_auto_auto] items-center gap-3 px-3 py-2.5 text-left hover:bg-white/[0.02]"
        onClick={() => setOpen((v) => !v)}
      >
        <div className="min-w-0">
          <span className="font-medium">{holding.symbol}</span>{" "}
          <span className="truncate text-sm text-neutral-500">{holding.name}</span>
        </div>
        <span className={`font-mono text-sm ${((holding.change24hPct ?? 0) >= 0) ? "text-good" : "text-danger"}`}>
          {pct(holding.change24hPct)}
        </span>
        <span className="font-mono text-sm text-neutral-300">{usd(holding.valueUsd)}</span>
        {risk ? (
          <RiskBadge score={risk.score} band={risk.band} />
        ) : (
          <span className="font-mono text-xs text-neutral-600">{open && !err ? "…" : "risk"}</span>
        )}
      </button>
      {open && (
        <div className="bg-panel/60 px-4 pb-4 pt-1 text-sm">
          <div className="mb-1 font-mono text-xs text-neutral-500">{holding.address}</div>
          <div className="grid grid-cols-2 gap-x-6 gap-y-1 md:grid-cols-4">
            <div>
              Balance: <span className="font-mono">{holding.balance.toLocaleString()}</span>
            </div>
            <div>
              Price: <span className="font-mono">{usd(holding.priceUsd)}</span>
            </div>
            <div>
              Pool liquidity: <span className="font-mono">{usd(holding.poolLiquidityUsd)}</span>
            </div>
            <div>
              Value: <span className="font-mono">{usd(holding.valueUsd)}</span>
            </div>
          </div>
          {err && <p className="mt-2 text-danger">Risk data failed: {err}</p>}
          {risk && (
            <div className="mt-3">
              <div className="mb-1 text-xs uppercase tracking-wide text-neutral-500">
                Risk score {risk.score}/100 ({risk.band}) - app&apos;s own heuristic
              </div>
              <ul className="space-y-1">
                {risk.reasons.length === 0 && <li className="text-good">No risk flags fired.</li>}
                {risk.reasons.map((r) => (
                  <li key={r.label} className="flex gap-2">
                    <span className={`font-mono text-xs ${r.weight > 0 ? "text-warn" : "text-good"}`}>
                      {r.weight > 0 ? `+${r.weight}` : r.weight}
                    </span>
                    <span>
                      <span className="font-medium">{r.label}.</span>{" "}
                      <span className="text-neutral-400">{r.detail}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function Dashboard() {
  const { publicKey, connected } = useWallet();
  const wallet = publicKey?.toBase58() ?? "";
  const [data, setData] = useState<WalletBalancesResponse | null>(null);
  const [pnl, setPnl] = useState<TokenPnl[] | null>(null);
  const [pnlTotals, setPnlTotals] = useState<PnlResponse["totals"] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!wallet) return;
    setLoading(true);
    setError(null);
    try {
      const [bal, p] = await Promise.all([
        getJson<WalletBalancesResponse>(`/api/wallet?wallet=${wallet}`),
        getJson<PnlResponse>(`/api/pnl?wallet=${wallet}`).catch(
          () => ({ wallet, pnl: [], totals: { realizedUsd: null, unrealizedUsd: null, tokens: 0 } }),
        ),
      ]);
      setData(bal);
      setPnl(p.pnl);
      setPnlTotals(p.totals);
    } catch (e) {
      setError(e instanceof Error ? e.message : "failed");
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [wallet]);

  useEffect(() => {
    if (connected && wallet) void refresh();
    if (!connected) {
      setData(null);
      setPnl(null);
    }
  }, [connected, wallet, refresh]);

  const pnlByAddr = new Map((pnl ?? []).map((p) => [p.address, p]));
  const totalPnl =
    pnlTotals !== null
      ? (pnlTotals.realizedUsd ?? 0) + (pnlTotals.unrealizedUsd ?? 0)
      : (pnl ?? []).reduce((s, p) => s + (p.totalUsd ?? 0), 0);

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Sol Risk Cockpit</h1>
          <p className="mt-1 text-sm text-neutral-400">
            Holdings, PnL and a risk read on every token, before you trade.
          </p>
        </div>
        <WalletMultiButton />
      </header>

      {!connected && (
        <section className="rounded-lg border border-line bg-panel p-8 text-center text-neutral-400">
          Connect a Solana wallet (Phantom or Solflare) to load your holdings. Read-only: no
          signature, no private key, ever.
        </section>
      )}

      {connected && (
        <>
          <section className="mb-4 grid gap-3 md:grid-cols-3">
            <div className="rounded-lg border border-line bg-panel p-4">
              <div className="text-xs uppercase tracking-wide text-neutral-500">Portfolio value</div>
              <div className="mt-1 font-mono text-2xl">{usd(data?.totalValueUsd)}</div>
            </div>
            <div className="rounded-lg border border-line bg-panel p-4">
              <div className="text-xs uppercase tracking-wide text-neutral-500">Total PnL (unrealized + realized)</div>
              <div className={`mt-1 font-mono text-2xl ${totalPnl >= 0 ? "text-good" : "text-danger"}`}>
                {pnl ? usd(totalPnl) : "n/a"}
              </div>
            </div>
            <div className="rounded-lg border border-line bg-panel p-4">
              <div className="text-xs uppercase tracking-wide text-neutral-500">Wallet</div>
              <div className="mt-1 font-mono">{shortAddr(wallet, 6)}</div>
              <button onClick={() => void refresh()} className="mt-2 text-xs text-accent underline">
                {loading ? "refreshing…" : "refresh"}
              </button>
            </div>
          </section>

          {error && <p className="mb-4 rounded border border-danger/40 bg-danger/10 p-3 text-sm text-danger">{error}</p>}

          <section className="rounded-lg border border-line bg-panel">
            <div className="flex items-center justify-between border-b border-line px-3 py-2">
              <h2 className="text-sm font-medium uppercase tracking-wide text-neutral-400">Holdings</h2>
              <span className="text-xs text-neutral-500">{data ? `${data.holdings.length} tokens` : "…"}</span>
            </div>
            {data && data.holdings.length === 0 && (
              <p className="p-6 text-center text-sm text-neutral-500">No token holdings found for this wallet.</p>
            )}
            {data?.holdings.map((h) => (
              <div key={h.address}>
                <HoldingRow holding={h} />
                {pnlByAddr.get(h.address) && (
                  <div className="border-b border-line px-4 pb-2 text-xs text-neutral-500 last:border-0">
                    PnL: realized {usd(pnlByAddr.get(h.address)?.realizedUsd)} / unrealized{" "}
                    {usd(pnlByAddr.get(h.address)?.unrealizedUsd)}
                  </div>
                )}
              </div>
            ))}
          </section>

          <PositionSizer />
          <div className="mt-6 flex flex-wrap items-center justify-between gap-2">
            <Attribution />
            <LegalNote />
          </div>
        </>
      )}
    </main>
  );
}
