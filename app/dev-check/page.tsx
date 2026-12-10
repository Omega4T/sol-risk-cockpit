/**
 * Dev-only end-to-end check: server-renders the same components the dashboard
 * uses against real Coingecko data for one wallet, so the full path (API routes
 * -> parsing -> risk score -> UI) can be verified and screenshotted without a
 * browser wallet extension. Not linked from the app.
 */
import { DashboardPreview } from "@/components/DashboardPreview";

export const dynamic = "force-dynamic";

type WalletRes = {
  holdings: {
    address: string;
    symbol: string;
    name: string;
    balance: number;
    priceUsd: number | null;
    valueUsd: number | null;
    change24hPct: number | null;
    poolLiquidityUsd: number | null;
  }[];
  totalValueUsd: number;
  totalHoldings: number;
};

type TokenRes = {
  gtScore: number | null;
  mintAuthority: string | null;
  freezeAuthority: string | null;
  holders: { count: number | null; top10Pct: number | null };
  poolLiquidityUsd: number | null;
};

async function getJson<T>(path: string): Promise<T | null> {
  const base = process.env.DEV_CHECK_BASE ?? "http://localhost:3128";
  try {
    const res = await fetch(base + path, { cache: "no-store" });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export default async function DevCheckPage({
  searchParams,
}: {
  searchParams: Promise<{ wallet?: string; limit?: string }>;
}) {
  const sp = await searchParams;
  const wallet = sp.wallet ?? "5tzFkiKscXHK5ZXCGbXZxdw7gTjjD1mBwuoFbhUvuAi9";
  const limit = Math.min(Number(sp.limit ?? 12), 50);
  const bal = await getJson<WalletRes>(`/api/wallet?wallet=${wallet}`);
  if (!bal) {
    return <main className="p-10 text-danger">Wallet endpoint failed for {wallet}</main>;
  }
  const price = await getJson<{ solPriceUsd: number | null }>(`/api/sol-price`);
  const top = bal.holdings.slice(0, limit);
  const details = await Promise.all(
    top.map(async (h) => {
      if (!h.address || h.address.length < 32) return null;
      const t = await getJson<TokenRes>(`/api/token?token=${h.address}`);
      if (!t) return null;
      return {
        mintAuthority: t.mintAuthority,
        freezeAuthority: t.freezeAuthority,
        gtScore: t.gtScore,
        top10Pct: t.holders.top10Pct,
        poolLiquidityUsd: t.poolLiquidityUsd,
      };
    }),
  );
  return (
    <DashboardPreview
      wallet={wallet}
      totalValueUsd={bal.totalValueUsd}
      holdings={top}
      details={details}
      solPriceUsd={price?.solPriceUsd ?? undefined}
      subtitle={`Real Coingecko data for ${wallet}, ${bal.totalHoldings} holdings total, top ${top.length} shown.`}
    />
  );
}
