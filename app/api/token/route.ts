import { NextResponse } from "next/server";
import { cg, CoingeckoError } from "@/lib/coingecko";

export const revalidate = 60;

/**
 * /onchain/networks/solana/tokens/{address}/info gives name, logo, GT score,
 * mint/freeze authority and holder distribution. Pool liquidity comes from
 * /onchain/networks/solana/tokens/{address}?include=top_pools.
 * Authorities are the strings "yes" / "no" (or an address), not booleans.
 */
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
      holders?: {
        count?: number | null;
        distribution_percentage?: Record<string, string | number> | null;
      };
    };
  };
};

type CgTokenPools = {
  data?: {
    attributes?: {
      total_reserve_in_usd?: string | number | null;
    };
  };
};

const num = (v: unknown): number | null => {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

/** "no" / null means the authority is renounced; anything else means active. */
const authorityActive = (v: string | null | undefined): string | null => {
  if (v === undefined) return null;
  if (v === null || v === "" || v === "no") return null;
  return v;
};

export async function GET(req: Request) {
  const token = new URL(req.url).searchParams.get("token")?.trim() ?? "";
  if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(token)) {
    return NextResponse.json({ error: "A valid Solana token mint is required" }, { status: 400 });
  }
  try {
    const [info, pools] = await Promise.all([
      cg<CgTokenInfo>(`/onchain/networks/solana/tokens/${token}/info`),
      cg<CgTokenPools>(`/onchain/networks/solana/tokens/${token}`, { include: "top_pools" }).catch(
        () => ({}) as CgTokenPools,
      ),
    ]);
    const a = info.data?.attributes ?? {};
    // Holder distribution keys look like "top_10", "11_20", "rest".
    const dist = a.holders?.distribution_percentage ?? {};
    const top10Pct = num(dist["top_10"]);
    return NextResponse.json({
      address: a.address ?? token,
      name: a.name ?? "Unknown",
      symbol: a.symbol ?? "?",
      imageUrl: a.image_url ?? null,
      gtScore: num(a.gt_score),
      mintAuthority: authorityActive(a.mint_authority),
      freezeAuthority: authorityActive(a.freeze_authority),
      holders: { count: a.holders?.count ?? null, top10Pct },
      poolLiquidityUsd: num(pools.data?.attributes?.total_reserve_in_usd),
    });
  } catch (err) {
    const status = err instanceof CoingeckoError ? err.status : 500;
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status });
  }
}
