import { NextResponse } from "next/server";
import { cg, CoingeckoError } from "@/lib/coingecko";

export const revalidate = 60;

type CgTokenInfo = {
  data?: {
    attributes?: {
      address?: string;
      name?: string;
      symbol?: string;
      image_url?: string | null;
      gt_score?: number | string | null;
      mint_authority?: string | null;
      freeze_authority?: string | null;
      holders?: { count?: number | null; distribution_percentage?: Record<string, string | number> | null };
      total_reserve_in_usd?: string | number | null;
    };
  };
};

const num = (v: unknown): number | null => {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

export async function GET(req: Request) {
  const token = new URL(req.url).searchParams.get("token")?.trim() ?? "";
  if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(token)) {
    return NextResponse.json({ error: "A valid Solana token mint is required" }, { status: 400 });
  }
  try {
    const data = await cg<CgTokenInfo>(`/onchain/networks/solana/tokens/${token}/info`);
    const a = data.data?.attributes ?? {};
    // Holder distribution keys look like "top10": "63.2". Sum the top 10 buckets.
    const dist = a.holders?.distribution_percentage ?? {};
    let top10Pct: number | null = null;
    const top10Keys = Object.keys(dist).filter((k) => /^top\d+$/.test(k) && Number(k.slice(3)) <= 10);
    if (top10Keys.length) {
      top10Pct = top10Keys.reduce((s, k) => s + (num(dist[k]) ?? 0), 0);
    }
    return NextResponse.json({
      address: a.address ?? token,
      name: a.name ?? "Unknown",
      symbol: a.symbol ?? "?",
      imageUrl: a.image_url ?? null,
      gtScore: num(a.gt_score),
      mintAuthority: a.mint_authority ?? null,
      freezeAuthority: a.freeze_authority ?? null,
      holders: { count: a.holders?.count ?? null, top10Pct },
      poolLiquidityUsd: num(a.total_reserve_in_usd),
    });
  } catch (err) {
    const status = err instanceof CoingeckoError ? err.status : 500;
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status });
  }
}
