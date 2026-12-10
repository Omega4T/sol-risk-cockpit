import { NextResponse } from "next/server";
import { cg, CoingeckoError } from "@/lib/coingecko";

export const revalidate = 60;

/**
 * Shape of Coingecko /onchain/wallets/{address}/balances:
 * { data: { attributes: { total_value_usd, total_holdings, networks, balances: [...] } } }
 * Only the fields we read are typed.
 */
type CgBalance = {
  network?: string;
  address?: string;
  token_type?: string;
  name?: string;
  symbol?: string;
  decimals?: number;
  balance?: string | number;
  price_usd?: string | number | null;
  value_usd?: string | number | null;
  h24_price_change_percentage?: string | number | null;
  total_reserve_in_usd?: string | number | null;
};

type CgBalances = {
  data?: {
    attributes?: {
      wallet_address?: string;
      total_value_usd?: string | number | null;
      total_holdings?: number;
      balances?: CgBalance[];
    };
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
    const data = await cg<CgBalances>(`/onchain/wallets/${wallet}/balances`, {
      networks: "solana",
    });
    const attrs = data.data?.attributes;
    const holdings = (attrs?.balances ?? [])
      .map((b) => ({
        address: b.address ?? "",
        symbol: b.symbol ?? "?",
        name: b.name ?? "Unknown",
        balance: num(b.balance) ?? 0,
        priceUsd: num(b.price_usd),
        valueUsd: num(b.value_usd),
        change24hPct: num(b.h24_price_change_percentage),
        poolLiquidityUsd: num(b.total_reserve_in_usd),
        tokenType: b.token_type ?? "",
      }))
      .sort((x, y) => (y.valueUsd ?? 0) - (x.valueUsd ?? 0));
    const totalValueUsd =
      num(attrs?.total_value_usd) ?? holdings.reduce((s, h) => s + (h.valueUsd ?? 0), 0);
    return NextResponse.json({
      wallet,
      holdings,
      totalValueUsd,
      totalHoldings: attrs?.total_holdings ?? holdings.length,
    });
  } catch (err) {
    const status = err instanceof CoingeckoError ? err.status : 500;
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status });
  }
}
