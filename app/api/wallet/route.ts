import { NextResponse } from "next/server";
import { cg, CoingeckoError } from "@/lib/coingecko";

export const revalidate = 60;

/** Shape of Coingecko /onchain/wallets/{address}/balances (only fields we read are typed). */
type CgBalancesRow = {
  attributes?: {
    address?: string;
    name?: string;
    symbol?: string;
    balance?: string | number;
    price_usd?: string | number | null;
    value_usd?: string | number | null;
    price_change_percentage_24h?: string | number | null;
    pool_liquidity_usd?: string | number | null;
  };
};

const num = (v: unknown): number | null => {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

export async function GET(req: Request) {
  const wallet = new URL(req.url).searchParams.get("wallet")?.trim() ?? "";
  if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(wallet)) {
    return NextResponse.json({ error: "A valid Solana wallet address is required" }, { status: 400 });
  }
  try {
    const data = await cg<{ data?: CgBalancesRow[] }>(`/onchain/wallets/${wallet}/balances`, {
      networks: "solana",
    });
    const holdings = (data.data ?? [])
      .map((row) => row.attributes)
      .filter((a): a is NonNullable<CgBalancesRow["attributes"]> => Boolean(a))
      .map((a) => ({
        address: a.address ?? "",
        symbol: a.symbol ?? "?",
        name: a.name ?? "Unknown",
        balance: num(a.balance) ?? 0,
        priceUsd: num(a.price_usd),
        valueUsd: num(a.value_usd),
        change24hPct: num(a.price_change_percentage_24h),
        poolLiquidityUsd: num(a.pool_liquidity_usd),
      }))
      .sort((x, y) => (y.valueUsd ?? 0) - (x.valueUsd ?? 0));
    const totalValueUsd = holdings.reduce((s, h) => s + (h.valueUsd ?? 0), 0);
    return NextResponse.json({ wallet, holdings, totalValueUsd });
  } catch (err) {
    const status = err instanceof CoingeckoError ? err.status : 500;
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status });
  }
}
