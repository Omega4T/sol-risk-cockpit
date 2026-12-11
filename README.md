# Sol Risk Cockpit

A Solana portfolio cockpit: connect a wallet, see every holding priced, and get a risk
read plus a position size before you trade. Built for the Coingecko API x Superteam
Long Tail hackathon, Trading & Financial Markets track.

## What it does

- **Holdings, priced.** Connect a Solana wallet (Phantom or Solflare) and the app lists
  its top holdings with balance, USD value, 24h change and pool liquidity.
- **Risk read per token.** Expand a row to see the mint authority, freeze authority, GT
  score, top-10 holder share and pool liquidity, rolled into a 0-100 risk score with the
  reasons that produced it.
- **Portfolio PnL.** Realized and unrealized PnL per token and for the wallet.
- **Position sizer.** Risk-per-trade, stop distance and the live SOL price produce an
  exact position size in USD and SOL, capped by a max position.

The risk score and the position size are this app's own rules, computed from Coingecko
fields. They are not Coingecko fields and not financial advice.

## Screenshots

![Home: connect a wallet](docs/screenshots/01-home.png)
![Wallet picker](docs/screenshots/02-connect-modal.png)
![Holdings with real Coingecko data, risk badges and the position sizer](docs/screenshots/03-dashboard-real.png)
![Demo route with a high-risk token](docs/screenshots/04-preview-demo.png)

Shots 3 and 4 are the dev routes `/dev-check` (real data for one wallet, server-rendered)
and `/preview` (fixed demo data), which exist so the UI can be reviewed without a wallet
extension. The real dashboard is `/` and requires a connected wallet.

## Setup

```bash
cp .env.example .env.local   # fill in COINGECKO_API_KEY
npm install
npm run dev                 # http://localhost:3000
npm test                    # risk-score and sizer unit tests
npm run lint
npm run build
```

`.env.local`:

```
COINGECKO_API_KEY=CG-your-key-here
```

Without a key the app falls back to the public Coingecko API: the SOL price still works,
the on-chain endpoints answer 401 with a hint naming the missing variable. The key is
read only on the server, in `lib/coingecko.ts`.

## How Coingecko API is used

| Screen | Endpoint |
|---|---|
| Holdings, prices, liquidity | `/onchain/wallets/{address}/balances?networks=solana` |
| Token risk detail | `/onchain/networks/solana/tokens/{address}/info` |
| Pool liquidity | `/onchain/networks/solana/tokens/{address}?include=top_pools` |
| PnL per token + totals | `/onchain/wallets/{address}/pnl?networks=solana` |
| SOL live price (sizer) | `/simple/price?ids=solana&vs_currencies=usd` |

Every call goes through this app's own Next.js route handlers (`app/api/*`), so the API
key never reaches the browser. Coingecko data is attributed in the UI ("Data by
Coingecko API") wherever it is shown.

## How Solana is used

- The user connects a real Solana wallet through the wallet-standard adapter
  (`@solana/wallet-adapter-*`, Phantom and Solflare).
- The connected public key is the address every Coingecko wallet endpoint is queried
  with, and the tokens shown are Solana SPL holdings (`network=solana`).
- Read-only by design: the app never asks for a signature and never sees a private key.

## What I built during the hackathon

Everything in this repo was written during the Long Tail build window (1-15 Dec 2026).

## Layout

```
app/
  page.tsx            dashboard (wallet required)
  preview/page.tsx    demo data route
  dev-check/page.tsx  real-data route, server rendered
  api/wallet|token|pnl|sol-price/route.ts   Coingecko proxies
components/           Dashboard, PositionSizer, DashboardPreview, WalletProviders
lib/                  coingecko client, risk score, formatting, types
tests/                risk score and sizer tests (node:test)
```

## Notes

- The wallet endpoints return the top 50 holdings by value; the header shows the
  wallet's total holding count.
- `mint_authority` / `freeze_authority` come back as `"yes"` / `"no"` strings; the app
  maps `"no"` to "renounced" before scoring.
- Reads are public-data only; a wallet address is a public identifier.

## Demo video

[`docs/demo-long-tail.mp4`](docs/demo-long-tail.mp4) (45 s, silent) walks the three
screens: home, the real-data dashboard and the demo route. Re-record it with
`./scripts/record-demo.sh` while the app runs on port 3128.
