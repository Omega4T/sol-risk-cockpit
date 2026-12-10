# AGENTS.md - Sol Risk Cockpit

## Overview
Next.js (App Router) app for the Coingecko API x Superteam Long Tail hackathon,
Trading & Financial Markets track. It reads a connected Solana wallet's holdings from
Coingecko onchain endpoints, prices them, scores each token's risk, and sizes a position.
Stack: Next.js 15 (TypeScript), Tailwind CSS, @solana/wallet-adapter (Phantom + Solflare).
Package manager: npm.

## Commands
- Setup: `cp .env.example .env && npm install`
- Dev: `npm run dev` (http://localhost:3000)
- Build: `npm run build`
- Lint: `npm run lint`
- API smoke test: `curl -s localhost:3000/api/sol-price`

## Conventions
- Every Coingecko call goes through a server route under `app/api/*/route.ts`. The key is
  read with `process.env.COINGECKO_API_KEY` and never reaches the client.
- Shared fetch helper: `lib/coingecko.ts`, typed response shapes in `lib/types.ts`.
- Risk math lives in `lib/risk.ts` as pure functions so it can be unit-tested.
- Client components are marked `"use client"`; data-fetching components stay server-side
  where possible.

## Boundaries
- **NEVER** commit `.env` or a real API key. `.env.example` holds placeholders only.
- **NEVER** request or store a private key, seed phrase, or transaction signature.
- **ALWAYS** show "Data by Coingecko API" wherever Coingecko data appears.
- **ALWAYS** label the risk score as this app's own heuristic, not a Coingecko field.

## Dependencies
- next, react, react-dom: framework
- @solana/wallet-adapter-*: wallet connection (Phantom, Solflare)
- tailwindcss: styling
- No Coingecko SDK: plain `fetch` against `https://pro-api.coingecko.com/api/v3`.

## Config
- `COINGECKO_API_KEY`: Coingecko pro API key (Analyst plan for this hackathon). Shape: a
  short alphanumeric string starting with `CG-`. Server-side only.
