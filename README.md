# TapPay Seeker

Native Android NFC and QR payments on Solana, with a device-protected Solana wallet, optional Mobile Wallet Adapter and server-side CoinGecko pricing. A recipient requests an INR amount, the payer reviews the binding USDC amount, and TapPay verifies settlement before showing a confirmed receipt.

**Status:** Solana devnet program, CoinGecko gateway, identity and encrypted recovery services are deployed. The earlier MWA emulator walkthrough passed. The subsequent user-requested embedded wallet, passkey backup and deposit-history changes have separate acceptance in [wallet flows](docs/WALLET_FLOWS.md). See [checklist.md](checklist.md) for remaining gates. No production release or completed physical-device acceptance is claimed.

## Run locally

This Android build is devnet-only. Requires Node 24+, npm, JDK 17, Android SDK 36 / NDK 27.1.12297006, and Rust 1.94+ for the optional standalone gateway.

```sh
npm ci
cp .env.example .env
npm start
npm run android
```

Configure only public client values in root `.env`. Rebuild/restart Metro with `--reset-cache` after changing them. Create/import a TapPay Solana wallet on a phone with a secure screen lock, or connect an external Android MWA wallet. TapPay accepts valid English BIP39 phrases and 64-byte Solana secret keys; an Ethereum private key cannot restore an Ethereum account on Solana. Compare the derived address before import.

`PRICE_PROXY_URL` can point to the hosted Supabase `market-gateway` function or the standalone Rust gateway. For hosted functions use the project's legacy anon JWT as `TAPPAY_SUPABASE_ANON_KEY` because the gateway verifies JWTs. The username function performs its own wallet-signature authentication. Public API configuration is embedded in the APK; provider secrets must never be added there.

```sh
# Optional standalone price gateway: put provider keys only in backend/.env
cd backend
cp .env.example .env
cargo run
```

For local Android testing, `adb reverse tcp:8080 tcp:8080` connects phone loopback to the Rust server. Release builds permit remote HTTPS only; loopback is allowed for the encrypted MWA transport.

## Repository layout

- `src/`: native app screens, components, wallet and payment services.
- `android/`, `ios/`: native platform projects required to build the app.
- `web/`: marketing website.
- `onchain/`: Solana program source, canonical IDL and deployment records.
- `backend/`: optional standalone Rust market gateway.
- `supabase/`: hosted service functions, migrations and database tests.
- `tests/unit/`: Jest component and service tests (`npm test`).
- `tests/protocol/`: Node protocol and settlement tests (`npm run test:protocol`).
- `scripts/`, `docs/`: development tooling and project documentation.

Local `.env`, `.secrets/`, `.scratchpad/`, `.vscode/`, dependencies, APKs and build
outputs are ignored. Keep private signing identities and wallet backups in
`.secrets/`; do not delete that folder as part of cache cleanup. Source folders and
tests stay versioned. [Local disk cleanup](docs/REPOSITORY_CLEANUP.md) explains the
rebuildable folders and the Windows cleanup command.

## How CoinGecko API is used

The gateway batches SOL and USDC prices in INR/USD, caches requests, preserves source timestamps and flags stale data. INR receive requests require a fresh USDC/INR quote and round up to the smallest USDC unit. The UI attributes CoinGecko.

Deferred mainnet checkout code can estimate an input amount from current token and USDC prices, inspect balance/liquidity and metadata verification, then review the executable route. It is inactive in this devnet-only build. For that future token-to-USDC checkout, CoinGecko on-chain endpoints supply token price, metadata, mint/freeze-authority information and pool reserves. Unknown or active authorities and insufficient reserves fail acceptance. Metadata verification is reported separately from settlement verification. The gateway keeps CoinGecko and Jupiter keys server-side. Hosted deployment and key setup are in [docs/SUPABASE.md](docs/SUPABASE.md).

## How Solana Mobile is used

Mobile Wallet Adapter connects, reauthorizes, signs username ownership messages and signs/sends versioned payments. The native Android app contains Kotlin reader mode and a Java HostApduService for Type 4 NDEF. The receiver advertises a Solana Pay transfer URL; the payer reads it over NFC or scans its QR with the native camera. Wallet approval follows explicit recipient, amount, fee and rent review.

SOL and classic SPL Token payments now pass through the custom **TapPay Anchor payment program**, which invokes the existing System/Token programs and records a permanent payer-scoped receipt. Funds move directly between wallets; the program has no custody or withdrawal instruction. See [program rules, deployment and tooling](docs/ANCHOR_PROGRAM.md). The app is restricted to **devnet**. Mainnet/Jupiter code is deferred and cannot be enabled in this build. Receiving assets in the app are SOL and Circle devnet USDC; program-level classic SPL tests also use an explicitly labeled fixture mint. Quote and request expiry are enforced before wallet invocation; blockhash expiry bounds the signed attempt. A reference alone is never settlement evidence: program-bound requests require the correctly owned program receipt plus the actual successful inner transfer, mint, recipient ATA, authority, amount and recipient net credit. The program enforces expiry at execution and rejects an already settled payer/reference.

The official Solana Mobile CLI baseline was generated and adapted into the existing native shell. See [template provenance and eligibility caveat](docs/SOLANA_MOBILE_TEMPLATE.md). Retaining the bare native shell differs from running the generated Expo application unchanged.

## Identity, history and recovery

Fresh Supabase migrations implement exact handle lookup, case-sensitive Solana addresses, cluster isolation, expiring Ed25519 challenges, atomic single-use proof consumption, a 60-day release cooldown, hashed rate buckets and cleanup jobs. Anonymous clients cannot enumerate or modify identity tables.

Payment intents are saved before invoking the wallet. Account/cluster history is encrypted with AES-GCM and a device-protected key. Logout preserves keys and history. Unknown submissions are reconciled by reference before another attempt is permitted. Incoming intents also persist so a backgrounded receiver can discover settlement later. Verified program receipts and ordinary SOL/SPL/Token-2022 activity are recovered progressively from RPC, including token-account signatures. This is bounded transfer indexing: unavailable/pruned RPC data, unsupported instructions, and token accounts closed before discovery can limit recovery.

Embedded keys use authenticated native Keychain/Android Keystore storage; login and signing require fingerprint, supported face unlock or device screen lock. Optional discoverable recovery passkeys derive an AES-GCM backup key using WebAuthn PRF. Supabase receives ciphertext only. The stable recovery domain is `tappay-seeker.vercel.app`; keep that domain and the release signing identity. Cross-device recovery requires a compatible provider and access to the same synced passkey. Keep a phrase backup. External MWA wallets retain their own recovery model. Details: [wallet flows](docs/WALLET_FLOWS.md).

## Verification

```sh
npm run typecheck
npm run test:protocol
npm test
npm run lint
npm run check:chain
npm run check:secrets
npx deno test --config supabase/deno.json --deny-net --deny-env supabase/functions
cargo test --manifest-path backend/Cargo.toml
cargo clippy --manifest-path backend/Cargo.toml --all-targets -- -D warnings
npm ci --prefix web
npm run web:build
cd android && ./gradlew :app:assembleDebug :app:testDebugUnitTest --max-workers=2
```

`npm run test:smoke` uses only an isolated ignored devnet keypair and sends a small test payment when funded. `npx tsx scripts/identity-smoke.ts` checks the configured live identity service with that keypair. It registers and releases a unique test handle. Never use a funded mainnet account for these tests.

## New work since 1 December 2026

The migration replaces the earlier chain integration, local signer/recovery paths, contract tooling and event backend with Solana MWA, SOL/SPL transfers, NFC/QR request references, payment reconciliation, fresh Solana identity, server-side CoinGecko pricing and guarded mainnet swap checkout. The existing native NFC transport is retained. The landing page is documentation/marketing and is not the Android product.

## Release and submission

Release builds intentionally block screenshots and screen recordings with Android `FLAG_SECURE`; a black ADB capture does not mean the app is blank. Use a debug build for development captures.

Use [release signing instructions](docs/RELEASE_SIGNING.md), a protected release keystore and a real HTTPS gateway. CI separates unsigned compilation from protected signing. A debug or throwaway-signed APK is not a production release.

Outstanding submission artifacts are explicitly tracked in [checklist.md](checklist.md): a public wallet-flow video of at most 3 minutes, an installable signed APK link, public repository visibility and the human-owned submission. Existing images in `docs/screenshots/social` predate the migration and are not proof of this flow.

## Previous Android acceptance screenshots

These captures document the earlier app design and its devnet payment acceptance;
they do not show the refreshed wallet UI. The wallet and transaction examples use
devnet only. Updated native visual acceptance remains to be completed.

| Home | Wallet-signed registration |
| --- | --- |
| ![Solana home](docs/screenshots/solana-home.png) | ![Registered account](docs/screenshots/solana-account.png) |

| Payment review | Verified devnet receipt |
| --- | --- |
| ![Payment review](docs/screenshots/solana-payment-review.png) | ![Verified receipt](docs/screenshots/solana-receipt.png) |

Live MWA username payment: [0.001 SOL on devnet](https://explorer.solana.com/tx/JMLFNsoeo7w2VZZiCJTLY3mubG6SQ1zM2zh44syKmWY4KzG6x9ohy1Wtp4mCF3umRBdBTgY9nLiFZcYKx7UrgD4?cluster=devnet). Live address and QR receive evidence is recorded in [checklist.md](checklist.md). `npm run test:smoke -- --spl` additionally creates an isolated six-decimal devnet fixture token; it never represents that token as USDC.

Read [security boundaries and review status](docs/SECURITY_REVIEW.md) before production use. Passing tests and devnet transfers are not an independent security audit.

## Deployed Anchor program

[TapPay on devnet](https://explorer.solana.com/address/8XC7SEseRBVien2uGqvW8sEGLBW6FW5n3iQdqGTLNfwD?cluster=devnet) is deployed and its downloaded ELF matches the tested artifact. The canonical on-chain IDL also matches the generated interface.

- [Program SOL payment](https://explorer.solana.com/tx/fvgp2aiUEA66gBXuijLzPBsKCzX1RjXBfFmp2kMVuhdzSDGDs7MrWXobTGZB1CGM7TZ4zaYchSynHcL6jCx6RGf?cluster=devnet).
- [Program SPL fixture payment](https://explorer.solana.com/tx/3X6b7oZc3REK4psLsMr4hXPBdNpDMz4KyG2EKfFRYsAeh2XX3nLhm5SCqAQWB2UXAZKnbW6caVprop8PZJSKKgk2?cluster=devnet), explicitly not Circle USDC.

Both permanent receipts and replay-rejection simulations are recorded in `onchain/deployments/live-checks.json`. Build, testing, authority and rent details are in [docs/ANCHOR_PROGRAM.md](docs/ANCHOR_PROGRAM.md). Earlier direct-transfer screenshots/signatures document the initial migration stage; packaged-program Android acceptance is tracked separately in the checklist.

The corrected packaged APK has now completed two real MWA program payments,
hosted INR request generation, restart persistence and same-account history
recovery after a full uninstall/reinstall. Exact APK/source hashes, devnet
signatures and test limits are in [native acceptance](docs/NATIVE_ACCEPTANCE.md).
Physical NFC, production-wallet behavior, owner-controlled signing-key backup
and independent security review remain open release gates. A protected local
release identity and live domain association are now provisioned; native recovery
acceptance for the embedded-wallet changes is tracked separately.
