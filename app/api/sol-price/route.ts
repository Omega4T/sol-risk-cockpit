import { NextResponse } from "next/server";
import { cg, CoingeckoError } from "@/lib/coingecko";

export const revalidate = 30;

export async function GET() {
  try {
    const data = await cg<Record<string, { usd?: number }>>("/simple/price", {
      ids: "solana",
      vs_currencies: "usd",
    });
    return NextResponse.json({ solPriceUsd: data.solana?.usd ?? null });
  } catch (err) {
    const status = err instanceof CoingeckoError ? err.status : 500;
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status });
  }
}
