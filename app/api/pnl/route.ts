import { NextResponse } from "next/server";
import { cg, CoingeckoError } from "@/lib/coingecko";

export const revalidate = 60;

/**
 * Shape of Coingecko /onchain/wallets/{address}/pnl:
 * { data: { attributes: { total_realized_pnl_usd, total_unrealized_pnl_usd, total_tokens, token_stats: [...] } } }
 */
type CgTokenStat = {
  network?: string;
  address?: string;
  name?: string;
  symbol?: string;
  realized_pnl_usd?: string | number | null;
  unrealized_pnl_usd?: string | number | null;
  total_buy_usd?: string | number | null;
  total_sell_usd?: string | number | null;
};

type CgPnl = {
  data?: {
    attributes?: {
      wallet_address?: string;
      total_realized_pnl_usd?: string | number | null;
      total_unrealized_pnl_usd?: string | number | null;
      total_tokens?: number;
      token_stats?: CgTokenStat[];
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
    const data = await cg<CgPnl>(`/onchain/wallets/${wallet}/pnl`, { networks: "solana" });
    const attrs = data.data?.attributes;
    const pnl = (attrs?.token_stats ?? []).map((s) => {
      const realized = num(s.realized_pnl_usd);
      const unrealized = num(s.unrealized_pnl_usd);
      return {
        address: s.address ?? "",
        symbol: s.symbol ?? "?",
        name: s.name ?? "",
        realizedUsd: realized,
        unrealizedUsd: unrealized,
        totalUsd: realized === null && unrealized === null ? null : (realized ?? 0) + (unrealized ?? 0),
        buyUsd: num(s.total_buy_usd),
        sellUsd: num(s.total_sell_usd),
      };
    });
    return NextResponse.json({
      wallet,
      pnl,
      totals: {
        realizedUsd: num(attrs?.total_realized_pnl_usd),
        unrealizedUsd: num(attrs?.total_unrealized_pnl_usd),
        tokens: attrs?.total_tokens ?? pnl.length,
      },
    });
  } catch (err) {
    const status = err instanceof CoingeckoError ? err.status : 500;
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status });
  }
}
