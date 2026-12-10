export const usd = (n: number | null | undefined): string => {
  if (n === null || n === undefined) return "n/a";
  const a = Math.abs(n);
  const sign = n < 0 ? "-" : "";
  if (a >= 1e9) return `${sign}$${(a / 1e9).toFixed(2)}B`;
  if (a >= 1e6) return `${sign}$${(a / 1e6).toFixed(2)}M`;
  if (a >= 1e3) return `${sign}$${(a / 1e3).toFixed(1)}K`;
  return `${sign}$${a.toFixed(2)}`;
};

export const pct = (n: number | null | undefined, digits = 1): string => {
  if (n === null || n === undefined) return "n/a";
  return `${n > 0 ? "+" : ""}${n.toFixed(digits)}%`;
};

export const shortAddr = (addr: string, keep = 4): string =>
  addr.length > keep * 2 + 3 ? `${addr.slice(0, keep)}…${addr.slice(-keep)}` : addr;
