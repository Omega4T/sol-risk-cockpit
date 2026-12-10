export type WalletBalance = {
  address: string;
  symbol: string;
  name: string;
  balance: number;
  priceUsd: number | null;
  valueUsd: number | null;
  change24hPct: number | null;
  poolLiquidityUsd: number | null;
};

export type WalletBalancesResponse = {
  wallet: string;
  holdings: WalletBalance[];
  totalValueUsd: number;
};

export type TokenInfo = {
  address: string;
  name: string;
  symbol: string;
  imageUrl: string | null;
  gtScore: number | null;
  mintAuthority: string | null;
  freezeAuthority: string | null;
  holders: { count: number | null; top10Pct: number | null };
  poolLiquidityUsd: number | null;
};

export type TokenPnl = {
  address: string;
  symbol: string;
  realizedUsd: number | null;
  unrealizedUsd: number | null;
  totalUsd: number | null;
};

export type RiskInputs = {
  mintAuthority: string | null;
  freezeAuthority: string | null;
  gtScore: number | null;
  top10Pct: number | null;
  poolLiquidityUsd: number | null;
};

export type RiskResult = {
  score: number;
  band: "low" | "medium" | "high";
  reasons: { label: string; weight: number; detail: string }[];
};
