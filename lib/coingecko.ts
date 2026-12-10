// Pro API when a key is configured, the public API otherwise. The on-chain
// endpoints need a key; simple/price and the coin endpoints work on both.
const PRO_URL = "https://pro-api.coingecko.com/api/v3";
const PUBLIC_URL = "https://api.coingecko.com/api/v3";

export class CoingeckoError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
    this.name = "CoingeckoError";
  }
}

function apiKey(): string | null {
  return process.env.COINGECKO_API_KEY || null;
}

/**
 * Server-only Coingecko API call. Never import this from a client component:
 * the API key must stay on the server.
 */
export async function cg<T>(
  path: string,
  params: Record<string, string | number | boolean | undefined> = {},
  init: { revalidateSeconds?: number } = {},
): Promise<T> {
  const key = apiKey();
  const url = new URL((key ? PRO_URL : PUBLIC_URL) + path);
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined) url.searchParams.set(k, String(v));
  }
  const headers: Record<string, string> = { accept: "application/json" };
  if (key) headers["x-cg-pro-api-key"] = key;
  const res = await fetch(url, {
    headers,
    next: { revalidate: init.revalidateSeconds ?? 30 },
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    const hint =
      res.status === 401 && !key
        ? " (this endpoint needs COINGECKO_API_KEY; set it in .env.local)"
        : "";
    throw new CoingeckoError(
      `Coingecko ${res.status} on ${path}${hint}: ${body.slice(0, 200)}`,
      res.status,
    );
  }
  return (await res.json()) as T;
}
