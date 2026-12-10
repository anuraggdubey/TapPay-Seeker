# TapPay Seeker

Native Android tap-to-pay for [Seeker](https://docs.solanamobile.com). Two phones touch, a Solana wallet signs, and the merchant is paid in USDC. CoinGecko prices the charge in local currency, starting with INR.

This repo builds on an earlier EVM version of TapPay. New work since 1 Dec 2026 is the Seeker product: Solana settlement, CoinGecko prices, and a native Android wallet flow. The phone source in this repo is still that earlier wallet. The port is specified in the docs below and is the remaining code work.

**Price data by [CoinGecko](https://www.coingecko.com/?utm_source=tappay-seeker&utm_medium=referral).** On-chain pool and token data, when shown, is **on-chain data provided by [GeckoTerminal](https://www.geckoterminal.com/)**. Follow the [attribution guide](https://brand.coingecko.com/resources/attribution-guide). Do not describe TapPay as a CoinGecko partner.

## What it is

TapPay Seeker is a native Android app for the Solana Seeker phone. A merchant prices a payment in rupees. The customer taps, pays with SOL or whatever SPL token they hold, and the merchant receives USDC. NFC carries the request. A Solana Pay QR is the fallback when a second phone has no NFC.

## Who it is for

A person in India paying another person, or a small merchant, without pasting a long account address. The merchant thinks in INR. The customer spends the token they already hold.

## Features

- Tap to pay over NFC (Host Card Emulation), plus a Solana Pay QR.
- `@username` instead of a raw address.
- Merchant amount in INR (or another CoinGecko fiat). Customer sees the token amount.
- Pay with SOL, USDC, or another SPL token. Merchant settlement is USDC.
- CoinGecko price, plus a basic token check (mint authority, freeze authority, pool reserve) before an unknown token is accepted.
- Wallet connect and sign through Mobile Wallet Adapter or Seeker Connect. Judges can use the Fake Wallet.
- Non-custodial. TapPay does not hold keys.

## How CoinGecko API is used

The phone never holds the API key. A small backend the owner controls calls the Pro API (`https://pro-api.coingecko.com/api/v3`, header `x-cg-pro-api-key`) with the complimentary Analyst key. Demo (`https://api.coingecko.com/api/v3`, header `x-cg-demo-api-key`) is the fallback toggle.

| Job | Endpoint |
| --- | --- |
| SOL and USDC in INR and USD | `GET /simple/price` |
| Any Solana mint, USD | `GET /onchain/simple/networks/solana/token_price/{addresses}` |
| INR for that mint | USD price times USDC/INR from `/simple/price` |
| Token sanity check | `GET /onchain/networks/solana/tokens/{address}/info` and that token's pools |
| Confirm INR is a supported fiat | `GET /simple/supported_vs_currencies` |

Details, example requests, and plan limits: [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md).

## How Solana is used

The customer connects a Solana wallet and signs a transfer. USDC moves to the merchant. SOL pays the fee. Another SPL token is either transferred directly on devnet or swapped to USDC on mainnet (Jupiter), after CoinGecko says the pool is deep enough. A memo ties the NFC session to the transaction. `@username` still resolves off-chain, then the payee is a Solana address.

## How Solana Mobile is used

The Seeker build starts from `npx solana-mobile@latest create` (Expo or Kotlin template). Connect and sign use Mobile Wallet Adapter 2.0, with Seeker Connect on a certified device. The demo runs on any Android device or emulator with the Fake Wallet. SKR / Seeker Genesis Token and a dApp Store-ready APK are bonus, not required to submit.

## Tech stack

| Layer | Today in this repo | Seeker target |
| --- | --- | --- |
| Phone | React Native 0.87 bare workflow, TypeScript, Android HCE in Kotlin/Java | Official Solana Mobile template (Expo/React Native or Kotlin) plus the existing NFC UI |
| Wallet | On-device key, `ethers` v6 | Mobile Wallet Adapter or Seeker Connect |
| Chain | Earlier EVM wallet, Solidity ledgers, Hardhat | `@solana/kit` or `@solana/web3.js`, `@solana/spl-token`, `@solana/pay` |
| Prices | Hardcoded fiat table in the phone | CoinGecko via a backend proxy |
| Identity | Supabase `@username` | Same service, Solana addresses |
| Gateway | Rust (Axum) payment indexer | Same process, plus the CoinGecko proxy; Solana logs instead of EVM logs |
| Site | Vite + React landing page in `web/` | Unchanged role: marketing site on Vercel |

## Setup

The landing page and the phone app are separate.

Landing page (Vercel project root `web/`):

```bash
cd web
cp .env.example .env
npm ci
npm run build
```

Phone app (the tree that still needs the port in [docs/BUILD_PLAN.md](docs/BUILD_PLAN.md)):

```bash
cp .env.example .env
npm ci
npm start
npx react-native run-android
```

`.env.example` has placeholder names only. Never commit `.env` or an API key. The CoinGecko key belongs on the server, not in the APK and not in git.

## Screenshots

Add 2–4 captures before submission. Drop files in `docs/screenshots/` and link them here.

1. Home, balance in INR, CoinGecko attribution visible.
2. Confirm sheet: token, INR price, USDC the merchant receives.
3. NFC tap or Solana Pay QR.
4. Fake Wallet connect and sign on an Android emulator.

## What is new since 1 Dec 2026

The hackathon window opened 1 Dec 2026, 00:00 UTC (1 Dec 2026, 05:30 IST). New in this repo since then:

- This project as the Seeker entry (a fresh copy, not a fork, no prior git history).
- Product direction: native Android on Seeker, Solana settlement, CoinGecko prices, pay-with-any-token into USDC.
- Landing-page copy for that product.
- The port specification linked below.

The Android payment code has not been switched to Solana yet. That is the work [docs/BUILD_PLAN.md](docs/BUILD_PLAN.md) lists, and it has to land before the deadline or the entry is only a landing page.

## Docs

| Doc | What it is |
| --- | --- |
| [docs/hackathon.md](docs/hackathon.md) | Long Tail rules, dates in UTC and IST, all five tracks, why this entry is Seeker Mobile Apps, submission checklist |
| [docs/IDEA.md](docs/IDEA.md) | The same tap-to-pay idea on Solana, mapped to the judging criteria |
| [docs/BUILD_PLAN.md](docs/BUILD_PLAN.md) | File-by-file port, CoinGecko, Seeker APK, day-by-day through the deadline |
| [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md) | What the repo has now, what to add, remove, and change, API reference, risks, how to win |
| [docs/TapPay-Technical-Spec.md](docs/TapPay-Technical-Spec.md) | NFC and product behaviour to keep |
| [docs/RELEASE_SIGNING.md](docs/RELEASE_SIGNING.md) | How the APK is signed |
| [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md) | How to change the repo |

## Track

[Long Tail: Seeker Mobile Apps with CoinGecko Data](https://superteam.fun/earn/listing/long-tail-seeker-mobile-apps-with-coingecko-data). One project, one track. This one is the native Android app, so it is not also entered as a consumer web app.

Submission needs a public GitHub repo, an installable APK linked from this README, and a demo video of at most 3 minutes (YouTube, Loom, or X) that shows connect and sign. This repository is private until the owner publishes it. Do not put the video or a live site URL here until they exist.

## Team

| | Name | X |
| --- | --- | --- |
| | **Anurag Dubey** — Founder | [@anuraggdubeyy](https://x.com/anuraggdubeyy) |
| | **Aditya Nishad** — Co-founder | [@AdityaNishad987](https://x.com/AdityaNishad987) |
| | **Misbah Ansari** — UI/UX | [@Misbahtwts](https://x.com/Misbahtwts) |
