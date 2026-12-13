# TapPay submission checklist

Based on the complete [Long Tail: Seeker Mobile Apps with CoinGecko Data listing](https://superteam.fun/earn/listing/long-tail-seeker-mobile-apps-with-coingecko-data), reviewed 13 December 2026. This is an evidence checklist, not an eligibility certificate.

| Requirement | Evidence / remaining action |
| --- | --- |
| Public GitHub repository | [TapPay-Seeker](https://github.com/anuraggdubey/TapPay-Seeker); verify it opens while signed out |
| Installable APK linked from README | [Download page](https://tappay-seeker.vercel.app/download), [direct TapPay.apk](https://tappay-seeker.vercel.app/download/TapPay.apk), [pinned release](https://github.com/anuraggdubey/TapPay-Seeker/releases/tag/v1.0.3) |
| Native Android app | React Native Android project, native NFC reader/HCE and CameraX scanner; website is a companion |
| Official template scaffold | [Provenance](solana-mobile-template/PROVENANCE.md); **organizer confirmation of the existing-shell adaptation remains pending** |
| Wallet connect and sign | [MWA implementation](../src/services/wallet.ts); recorded native devnet payment linked in README; **repeat the exact final APK's flow on the demo device** |
| CoinGecko core integration | [Hosted gateway](../supabase/functions/market-gateway/handler.ts), [client freshness checks](../src/services/prices.ts), INR request conversion and in-app attribution |
| Server-only CoinGecko key | Root example has public client configuration only; provider key lives in server environment; do not include server credentials in APK or Git |
| Deployed on Solana | [Program](https://explorer.solana.com/address/8XC7SEseRBVien2uGqvW8sEGLBW6FW5n3iQdqGTLNfwD?cluster=devnet), [deployment record](../onchain/deployments/devnet.json), [payment/replay evidence](../onchain/deployments/live-checks.json) |
| Setup and `.env.example` | README setup; examples at [root](../.env.example), [web](../web/.env.example), [Supabase](../supabase/.env.example) and [Rust backend](../backend/.env.example) |
| Two to four screenshots/GIFs | Four recorded native integration screenshots in README; their build provenance is labeled |
| Public demo, at most 3 minutes | README links to the [existing website demo](https://tappay-seeker.vercel.app/#watch-demo); check its duration and coverage of MWA authorization, signing and receipt |
| Existing-project work after 1 December | README names the imported baseline and the separate December Solana/CoinGecko port; dated commit history is linked |
| One project, one track | Submit this mobile project only to the Seeker Mobile Apps track; owner to confirm at submission |
| Attribution wherever data appears | CoinGecko on INR/payment/price screens; GeckoTerminal on token funding; check the exact recorded demo |

## Before pressing Submit

- Check the existing demo link while signed out and confirm it meets the track's duration and wallet-flow requirements.
- Install the exact downloadable APK; connect and sign through an MWA wallet on the recording device. Start with devnet SOL and a small SOL payment.
- Confirm the organizer accepts the documented scaffold adaptation.
- Confirm repo, APK, deployment and demo links open without authentication.
- Test physical NFC/camera/passkey-provider behavior before describing those as device-accepted. Use QR/address payment when two compatible phones are unavailable.
- Complete the sponsor's eligibility and submission declarations yourself. Do not claim SKR, Genesis Token, Seed Vault or dApp Store publication as implemented.

## Recorded evidence and limits

The repository's 11 December live-check records contain native MWA SOL payments, permanent receipt addresses and replay-rejection simulations. INR request generation and same-wallet history recovery were recorded during the native integration walkthrough. They do not establish two-phone NFC, Circle USDC settlement, current Seeker/production-wallet compatibility, or acceptance of the final 1.0.3 artifact.

The signed 1.0.3 APK is identified by size, SHA-256, version code and release certificate in [release.json](../web/public/download/release.json). The certificate matches the production domain's [Android association](../web/public/.well-known/assetlinks.json). APK verification uses Android `apksigner` and `aapt`; the website build independently checks its exact bytes.

## Presentation references

Submission-preparation verification on 13 December: app TypeScript, chain checks and committed-key scan passed; ESLint completed with zero errors and existing warnings. All 29 protocol tests passed. The app suite passed 90/91 tests on the first run; a scanner test exceeded the five-second limit during concurrent checks, then its complete seven-test file passed alone with the default timeout. The production website build passed, the APK matched its recorded SHA-256, corrupted-download rejection was checked, and local documentation links resolved.

The README emphasizes a clear user problem, an immediate install path, working integrations and inspectable proof. References reviewed for presentation patterns:

- [Solana Mobile's Monolith winners](https://solanamobile.com/blog/solana-mobile-monolith-hackathon-winners-announced), including phone-specific products such as Echo Protocol and SeekerClaw.
- [SeekerClaw README](https://github.com/sepivip/SeekerClaw/blob/main/README.md), for installation, architecture and explicit operating boundaries.
- [Colosseum's presentation guidance](https://blog.colosseum.com/how-to-win-a-colosseum-hackathon/), for a concise problem/product/demo story.

These references inform structure. TapPay does not claim an award, affiliation or performance result from another project.
