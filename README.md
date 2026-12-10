# Sol Risk Cockpit

A Solana portfolio cockpit: connect a wallet, see every holding priced and risk-scored,
and size a position before you trade. Built for the Coingecko API x Superteam Long Tail
hackathon (Trading & Financial Markets track).

## Features

- **Wallet holdings** from Coingecko onchain wallet-balances (Solana included), each token
  priced with 24h change and pool liquidity.
- **Risk score per token** computed from mint/freeze authority, GT score, holder
  concentration and pool liquidity. The score is this app's own rule, not a Coingecko field.
- **PnL per holding** from Coingecko wallet-PnL (realized and unrealized).
- **Position sizer**: live SOL price from Coingecko, position size, stop distance and
  risk-per-trade produce an exact SOL amount, with liquidity check against the pool.

## Screenshots

![Home, wallet connect](docs/screenshots/01-home.png)
![Wallet picker](docs/screenshots/02-connect-modal.png)
![Holdings, risk badges and position sizer on demo data](docs/screenshots/03-dashboard-demo.png)

The third shot is the dev demo route `/preview` (demo data, no wallet needed) so the
holdings table, risk badges and sizer are visible without a wallet extension.

## Setup

```bash
cp .env.example .env.local   # then fill in the values
npm install
npm run dev                 # http://localhost:3000
npm test                    # risk-score and sizer unit tests
```

`COINGECKO_API_KEY` is the only required variable. It stays on the server: the browser
never sees it, every Coingecko call goes through this app's own `/api/*` routes. Without
a key the app falls back to the public Coingecko API: the SOL price still works, the
on-chain endpoints answer 401 with a clear hint.

## How Coingecko API is used

| Screen | Endpoint |
|---|---|
| Holdings + prices | `/onchain/wallets/{address}/balances?networks=solana` |
| Token risk detail | `/onchain/networks/solana/tokens/{address}/info` |
| PnL per token | `/onchain/wallets/{address}/pnl?networks=solana` |
| SOL live price | `/simple/price?ids=solana&vs_currencies=usd` |
| Pool liquidity check | `/onchain/networks/solana/tokens/{address}?include=top_pools` |

All Coingecko data is shown with "Data by Coingecko API" attribution.

## How Solana is used

The user connects a real Solana wallet (Phantom or Solflare through the wallet-standard
adapter). The connected public key is what every Coingecko wallet endpoint is queried with,
and holdings are Solana onchain tokens (network id `solana`). No private keys ever touch
this app: it is read-only, it never asks for a signature.

## What I built during the hackathon

Everything in this repo was written during the Long Tail build window (1-15 Dec 2026).

## Notes

- The risk score is this app's own heuristic. It is not a Coingecko field and not financial advice.
- Reads are public-data only; a wallet address is a public identifier.
