# Solana / CoinGecko migration checklist

Updated 11 December 2026. Checked items have source or verification evidence below. This is not a claim of production or hackathon readiness.

## Implemented

- [x] Read requirements, hackathon rules, architecture, native NFC, payment, identity, history, frontend, backend, database and release flows; record the audit in `docs/SOLANA_MIGRATION_AUDIT.md`.
- [x] Remove active earlier-chain signer, contracts, EVM services, deployment tooling, recovery/passkey flows and dependencies. `npm run check:chain` passes; lockfiles contain no ethers/Hardhat/OpenZeppelin entries. Planning snapshots remain labeled as historical.
- [x] Generate the official Solana Mobile CLI baseline; retain provenance/reference manifests and its license. See the adaptation caveat in `docs/SOLANA_MOBILE_TEMPLATE.md`.
- [x] Install pinned web3.js, MWA protocol/web3 adapter, SPL Token, Solana Pay, exact-decimal math and native QR/camera dependencies.
- [x] Implement MWA connect, expected-account reauthorization, message verification, sign-and-send, secure authorization persistence and disconnect.
- [x] Pin complete live-verified Solana genesis hashes; isolate devnet/mainnet balances, requests, usernames and history.
- [x] Implement SOL and classic SPL payments, token-program checks, exact atomic amounts, recipient ATA creation, fee/rent estimates and mandatory simulation.
- [x] Encode/validate NFC and QR Solana Pay URLs with cluster, reference, mint, amount and expiry; support app deep links.
- [x] Preserve native Android Type 4 HCE and reader transport, APDU chunking and receiver ownership leases; fix reader cancellation and clean up background sessions.
- [x] Wire wallet onboarding, home balances, NFC/QR receive, reader/scanner, address/@handle payment, confirmation review, receipt, history, identity, network and settings screens.
- [x] Save pending intents before wallet invocation; block duplicates, recheck expiry after authorization, recover unknown submissions by reference, and protect confirmed history from stale writes.
- [x] Verify successful transfer instructions, signer/authority, mint, decimals, recipient, reference, exact amount and recipient net credit. An RPC status or memo alone is insufficient.
- [x] Encrypt device-local history with AES-GCM and account/cluster authenticated scope; fail closed on corrupt storage. Persist incoming requests for later lookup.
- [x] Implement server-only CoinGecko batching, cache/coalescing, price freshness, INR-to-USDC rounding and visible attribution; eligible-token input estimates use current CoinGecko token and USDC prices with a slippage margin.
- [x] Implement token price/metadata, authority/reserve acceptance checks and mainnet Jupiter exact-input swap plus exact merchant USDC transfer in one transaction. Real-provider execution is a separate gate below.
- [x] Retain an optional Rust/Axum gateway; deploy an authenticated HTTPS gateway as a Supabase Edge Function so separate server hosting is optional.
- [x] Create fresh Supabase project TapPay-Seeker, Mumbai, ref `uedgoapztnatmathfzbf`, with approved quoted $0/month plan.
- [x] Apply migrations 001-005: Ed25519 identity challenges, atomic single-use proof application, exact lookups, case preservation, 60-day handle cooldown, permissions, rate limits and cleanup jobs.
- [x] Deploy `register-username`, `market-gateway`, `waitlist-signup` and `waitlist-confirm`. Preserve CAPTCHA/email waitlist logic; external waitlist settings remain below.
- [x] Create ignored root, backend and web `.env` files; populate public Supabase/gateway values; provide placeholder `.env.example` files including server-only provider settings. No wallet secret or provider key is tracked.
- [x] Configure GitHub public build variables and replace obsolete CI jobs with app/protocol, Rust, SQL/Edge Function and Android checks; preserve isolated release signing.
- [x] Update website documentation and wallet/network claims, README, architecture, RPC/privacy, Supabase setup and scaffold provenance.

## Verified

- [x] TypeScript app typecheck and ESLint (zero errors).
- [x] 29 Jest tests: NFC cancellation/transport, durable submission ordering, duplicate/expiry/account guards, unknown-send recovery, history encryption/isolation and monotonic receipts, Metro and platform security checks.
- [x] 11 protocol/preflight/settlement tests using real Solana SDK instruction fixtures.
- [x] 37 Deno Edge Function tests, including identity signatures/replay, CoinGecko freshness/cache/key handling, risk gates and preserved waitlist checks.
- [x] Rust fmt, clippy with warnings denied, and 4 gateway tests.
- [x] Live Supabase signature rejection, valid proof, replay rejection, exact lookup, case preservation, cluster isolation, enumeration denial and release smoke test.
- [x] Live database permission/proof SQL tests in a rolled-back transaction; all migrations and SQL checks also passed fresh PostgreSQL CI.
- [x] Supabase issue scan complete. Public exact-lookup SECURITY DEFINER warnings and deny-all RLS notices are intentional and documented in `docs/SUPABASE.md`.
- [x] Hosted HTTPS health returns 200; unconfigured CoinGecko pricing returns 503 rather than a fabricated price.
- [x] Live Solana CLI confirms full devnet and mainnet genesis hashes; devnet SDK confirms initialized Circle USDC mint with 6 decimals.
- [x] Website production build passes. Vite reports a non-blocking large-chunk warning.
- [x] Android debug APK builds; 42 native JVM tests pass with zero failures/errors.
- [x] Production Android JavaScript bundle resolves and builds with the Solana/MWA/native-camera dependencies.
- [x] Active-chain-removal check, committed-secret check and `git check-ignore` for all local env/test-wallet files pass.
- [x] GitHub application, Rust and Supabase CI passed on `3362ee8` and `9e88bf6`; later commits are locally checked and their CI/release jobs are followed separately.
- [x] Generate isolated ignored devnet test keypair and provide a guarded real-transfer smoke script. CLI airdrops of 2, 1 and 0.1 SOL were rejected by the devnet faucet; no transaction success is fabricated.

## Remaining external acceptance / release gates

- [ ] Add `COINGECKO_API_KEY` and matching `COINGECKO_API_PLAN` to Supabase Edge Function secrets; verify real authenticated prices and INR checkout. Add `JUPITER_API_KEY` for mainnet swaps and deliberately fund/verify that route. The deployed gateway and Android build must use the same cluster.
- [ ] Fund devnet test address `5o4yk2Sw6Pazu2NvHFXPzPFw8cX1PWSFmyonmswrzGUo` (at least 0.003 devnet SOL) and rerun `npm run test:smoke` to record a real transfer signature. Secret key remains only in ignored `.secrets/devnet-payer.json`.
- [ ] Install on Android with an MWA wallet or Fake Wallet and verify connect, approval, cancellation, account switching, process restart and real payment. No connected device or configured AVD was available locally.
- [ ] Test NFC on two physical Android phones and QR camera fallback; confirm foreground/background and phone-to-phone interoperability.
- [ ] Supply the protected release signing identity, build/install the signed release APK and validate the final provider configuration. The debug APK is local at `android/app/build/outputs/apk/debug/app-debug.apk`; it needs Metro and is not a distribution release.
- [ ] Configure optional website waitlist CAPTCHA/origins/email credentials if enabling signup. Deployed handlers deliberately fail closed without them.
- [ ] Confirm organizer acceptance of the official-template adaptation; capture 2-4 current Android screenshots and a public wallet-flow demo of at most 3 minutes; approve public repo visibility and publish the signed APK link; complete the human-only submission. Historical screenshots are not current acceptance evidence.

## Limits to preserve in reviews

Confirmed commitment is not finalized irreversibility. References/memos do not create global on-chain exactly-once execution. Incoming expired requests are reconciled for 24 hours while the owning account is connected. History is TapPay activity on this installation, not a full wallet indexer. A trusted configured RPC and route service remain required. No custom custody program was introduced; direct transfers use existing Solana programs, and atomic mainnet swaps use Jupiter.
