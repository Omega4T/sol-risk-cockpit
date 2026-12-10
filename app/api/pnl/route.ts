import { NextResponse } from "next/server";
import { cg, CoingeckoError } from "@/lib/coingecko";

export const revalidate = 60;

type CgPnlRow = {
  attributes?: {
    realized_pnl_usd?: string | number | null;
    unrealized_pnl_usd?: string | number | null;
    total_pnl_usd?: string | number | null;
    token?: { address?: string; symbol?: string };
  };
};

type CgPnl = { data?: CgPnlRow[] | CgPnlRow };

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
    const raw = data.data ?? [];
    const list: CgPnlRow[] = Array.isArray(raw) ? raw : [raw];
    const rows = list
      .map((r) => r.attributes)
      .filter((a): a is NonNullable<CgPnlRow["attributes"]> => Boolean(a))
      .map((a) => ({
        address: a.token?.address ?? "",
        symbol: a.token?.symbol ?? "?",
        realizedUsd: num(a.realized_pnl_usd),
        unrealizedUsd: num(a.unrealized_pnl_usd),
        totalUsd: num(a.total_pnl_usd),
      }));
    return NextResponse.json({ wallet, pnl: rows });
  } catch (err) {
    const status = err instanceof CoingeckoError ? err.status : 500;
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status });
  }
}
