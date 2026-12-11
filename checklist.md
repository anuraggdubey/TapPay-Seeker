# TapPay Seeker implementation and acceptance checklist

Updated 11 December 2026. Checked items have implementation or verification evidence. This is a devnet application, not a claim of production security or an independent audit.

## Current session: embedded wallet and complete flow review

This section supersedes older MWA-only statements and older open domain/signing
items below. Detailed changes: [updates.md](updates.md); flow behavior and limits:
[docs/WALLET_FLOWS.md](docs/WALLET_FLOWS.md). Native results below apply to the
recorded devnet artifacts, not production or native provider PRF recovery.

- [x] Preserve the user's explicit choice: build Solana wallet creation/import and
  backed-up passkey recovery; keep external MWA optional and this build devnet-only.
- [x] Implement 24-word BIP39 creation, Phantom-compatible Solana derivation,
  optional account path/passphrase and validated 64-byte base58/JSON key imports.
  Reject an Ethereum raw private key as a Solana account import; show exact address
  confirmation before installation. Pure key/crypto tests pass.
- [x] Implement authenticated native key storage, locked startup, device-authenticated
  login/signing, explicit account removal and same-account atomic recovery. Logout
  preserves keys/history; authentication cancelled or interrupted by logout fails
  closed. Storage and lifecycle unit tests pass.
- [x] Implement PRF-encrypted recoverable backups, actual linked-backup status,
  authenticated upload/deletion and backup readback verification. Providers without
  PRF cannot show successful recovery setup.
- [x] Apply the new recovery migration and deploy hosted `passkey-recovery` v1.
  All 41 Edge Function tests, recovery SQL permissions/single-use checks and a live
  HTTPS cryptographic upload/tamper/replay/readback/delete test pass. The live test
  uses a synthetic PRF; native provider acceptance is a separate unchecked gate.
- [x] Provision a local RSA-4096 release identity protected by current-user Windows
  DPAPI and owner/SYSTEM ACLs. No signing secrets uploaded to GitHub. Public
  certificate and backup requirements: `docs/RELEASE_SIGNING.md`.
- [x] Publish exact Android package/certificate association at
  `https://tappay-seeker.vercel.app/.well-known/assetlinks.json` via PR #7, merged
  after all checks passed. Verify HTTP 200, JSON, no redirect and correct fingerprint.
- [x] Implement ordinary SOL/classic SPL/Token-2022 deposit/activity recovery,
  token-account discovery, progressive pagination, retries without cursor skips,
  encrypted index state and exact duplicate suppression. Parser/index tests pass.
- [x] Preserve sent/received direction, display payment method and full receipt
  parties/hash/reference/mint/Explorer link, enrich current usernames honestly,
  and announce only fresh confirmed payments with animation/sound/optional offline
  speech. Incoming receipt UI tests pass.
- [x] Add real wallet/recovery settings, native biometric enrollment link, authenticated
  phrase/key display with automatic hiding, accurate logout text, username availability
  and stale-search guards. Preserve original screen StyleSheet bodies.
- [x] Compile updated Android release Kotlin and run native JVM tests successfully.
  Latest focused Jest run: 17 tests passed. Pure new key/activity tests: 9 passed.
- [x] Complete embedded-wallet emulator creation, real fingerprint prompts,
  taken/available username and signed claim, ordinary SOL/SPL deposit history,
  username and address program payments, both sides' receipts, logout/unlock,
  Solana JSON-key import and phrase import after full uninstall/reinstall. Fix a
  reproduced logout navigation bug by resetting the entire navigation container.
  Final delivery APK: `.scratchpad/tappay-devnet-wallet.apk`, SHA-256
  `bcacbf488f24a25f8ee7459414fcc9d181fe0d726beb864d363935071cf20cbb`.
  Final APK executed the address payment; preceding recorded builds cover the
  username payment and import checks. Public evidence/provenance:
  `onchain/deployments/wallet-flow-acceptance.json`.
- [ ] Complete real native provider PRF passkey creation/recovery. Android opened
  the provider sheet but offered creation on another device. No backup was marked
  linked. Do not substitute unit/service tests for this remaining acceptance gate.
- [x] Final `program:verify`: 17 Anchor, 28 protocol and 55 Jest tests, TypeScript,
  Clippy/IDL, chain/secrets and production JS bundle. Verification time:
  `2026-12-11T12:28:57.950Z`; source hash `aa98fd35ff1580727972cf55a544d7dcb9cddec72a3e95bc3deaeb4a808de47e`.
  ELF unchanged. Release/JVM (42 tests), 41 Deno tests and ESLint (zero errors)
  pass. All 12 original screen StyleSheet bodies match baseline.
- [x] All applicable post-merge checks for domain PR #7/main `13ee808` passed.
- [ ] Re-read current PR #5 checks after the wallet-flow commits; prior check
  results do not certify a later commit. PR remains draft for review/acceptance.
- [ ] Confirm a portable owner-controlled signing-key/password backup before distribution.
- [ ] Two physical NFC phones, production MWA/Seeker acceptance and independent
  security review remain external gates; only an emulator is available.

## Implemented

- [x] Read the requirements, hackathon rules, app architecture, native NFC/APDU pipeline, backend, Supabase, wallet, payments, history and website documentation. Audit: `docs/SOLANA_MIGRATION_AUDIT.md`.
- [x] Remove active Monad/EVM signer, contracts, deployment tooling, relayer and dependencies. Historical planning snapshots are labeled; no active old-chain integration remains.
- [x] Restore the original APK designs: all 12 screen StyleSheet bodies match baseline `b749b3e`; preserve original artwork, wallet-card fan, animation components, keypad, sheets, grouped settings and floating navigation. Restore website Docs layout too.
- [x] Install Solana Mobile Wallet Adapter, web3.js, classic SPL Token, Solana Pay, exact decimal, encrypted-storage and native-camera/QR dependencies. Generate the official Solana Mobile CLI baseline and preserve adaptation provenance.
- [x] Restrict this Android build to Solana **devnet**. Mainnet configuration is rejected; Jupiter is outside the current acceptance scope and no Jupiter key is required now.
- [x] Implement MWA connect, secure authorization restoration, expected-account reauthorization, disconnect and transaction approval. Validate real Ed25519 message signatures in MWA's message-then-signature format.
- [x] Create a multi-file Anchor 1.2.2 payment program in `onchain/programs/tappay_payments/` and its generated IDL.
- [x] Enforce payer signatures, positive u64 amounts, distinct recipients, reference constraints, classic Token Program ownership, source owner/mint and canonical recipient ATA on chain.
- [x] Create permanent payer/reference receipt PDAs; reject reuse across amounts, assets and recipients. Enforce expiry using the Clock sysvar. Provide no custody, withdrawal, receipt-close or reset instruction.
- [x] Wire SOL/SPL transaction construction, own-account SPL consolidation, atomic recipient ATA/receipt creation, exact amount math, fee/rent display and mandatory simulation.
- [x] Route address, username, NFC, QR and INR-to-USDC intents through the custom program. Bind new requests to its canonical ID and reject direct transfers as settlement of program-bound requests.
- [x] Require the correctly owned permanent receipt **and** actual successful CPI transfer, authority, mint, amount, recipient and net credit before success.
- [x] Preserve native Android Type 4 HCE/reader transport, APDU chunking, foreground cleanup and ownership leases; fix cancellation and unsupported-hardware handling. Add native QR scanning and decodable QR output with a quiet zone.
- [x] Preserve original open-amount receiving behavior; record the actual verified amount. Support fixed SOL/USDC and fresh CoinGecko-priced INR requests.
- [x] Persist pending intents before opening the wallet; block active duplicate references, recheck review expiry after authorization, reconcile lost responses and protect confirmed receipt facts from stale writes.
- [x] Encrypt local history with account/cluster-bound AES-GCM and a device-protected key. Recover this program's verified on-chain receipts after a fresh installation; throttle/bound recovery and preserve pending identity/metadata.
- [x] Create the user-approved fresh Supabase project **TapPay-Seeker**, Mumbai, `uedgoapztnatmathfzbf`, quoted $0/month plan.
- [x] Apply migrations 001-005; implement wallet-signed registration/release, exact handle lookup, base58 case preservation, cluster isolation, atomic single-use challenges, 60-day release cooldown, RLS/permissions, rate limits and cleanup.
- [x] Deploy identity, market gateway and preserved waitlist functions. Keep waitlist verification fail-closed until its optional external credentials are supplied.
- [x] Implement Rust/Axum and hosted HTTPS CoinGecko gateways with provider keys server-side, caching/coalescing, freshness checks, INR conversion and token authority/reserve checks.
- [x] Create ignored root/backend/web env files and public `.env.example` templates. User supplied the Analyst key locally and in Supabase; no wallet/private provider key is tracked.
- [x] Update compatible vulnerable dependencies, upgrade Solana Pay, replace native bigint-buffer with the reviewed pinned pure-JS shim and test integer boundaries. Remaining audit findings are documented in `docs/SECURITY_REVIEW.md`.
- [x] Add guarded artifact verification/deployment scripts and CI for the compiled Anchor program. Preserve isolated production APK signing.

## Deployed and live-verified

- [x] Fund the isolated ignored devnet payer through user-provided test SOL. Public address: `5o4yk2Sw6Pazu2NvHFXPzPFw8cX1PWSFmyonmswrzGUo`.
- [x] Deploy Anchor program `8XC7SEseRBVien2uGqvW8sEGLBW6FW5n3iQdqGTLNfwD` to devnet only, after final code/tests/client integration checks.
- [x] Download deployed program bytes and compare the exact ELF plus zero padding against the tested artifact. ELF SHA-256: `995f0aac659cd71427759b804b8eac8c1a0a69e954faeeeacadca19f4ddbfa90`.
- [x] Publish canonical on-chain IDL metadata at `44UrtjrareV8zcHHXyJdLFbjqcWZCQEBVKwPaD5RVksE`; fetch it back and compare the full JSON with the generated IDL.
- [x] Verify live SOL and classic SPL payments through the custom program, exact receipt data and actual credit; reject replay simulations against both settled payer/reference pairs. Evidence: `onchain/deployments/live-checks.json`.
- [x] Hosted gateway health reports `pricesConfigured: true`; authenticated price calls return fresh SOL/USDC INR/USD data and the token endpoint returns real CoinGecko/GeckoTerminal data. No fabricated or stale checkout price was used.
- [x] Verify Supabase valid/tampered signatures, replay rejection, exact lookup, case preservation, cluster isolation, enumeration denial and release; run SQL proof/permission checks and issue review.
- [x] Verify initial Android MWA username registration, username lookup/payment, address payment and app-generated open-amount QR receive on real devnet transactions with the restored original UI. Those earlier payments used the direct-transfer stage.
- [x] Complete the final packaged-APK walkthrough through the newly deployed program: native MWA payment, hosted INR request, receipt persistence and cold-install on-chain history recovery. Originally deferred, then resumed and completed on 11 December with the corrected APK. Exact evidence and limits: `docs/NATIVE_ACCEPTANCE.md`.

## Automated checks

- [x] 17 compiled Anchor/LiteSVM tests covering actual SOL/SPL execution and adversarial account, signer, reference, expiry, replay and rollback behavior.
- [x] 19 protocol/preflight/settlement/IDL tests using real SDK instruction fixtures, including owned receipt plus CPI verification.
- [x] 42 Jest tests covering wallet lifecycle, durable submission, encryption, immutable history, program-history recovery, bigint boundaries, NFC cancellation and platform security.
- [x] TypeScript and ESLint: zero errors. Original styling definitions remain unchanged.
- [x] Anchor Clippy with warnings denied and Rust formatting.
- [x] 37 Deno Edge Function tests and 4 Rust gateway tests; prior Rust fmt/clippy checks pass.
- [x] Production Android JavaScript bundle resolves with program integration and updated dependencies.
- [x] 42 Android JVM tests, debug APK and release lint passed. The final Anchor-integrated release APK with the client-state correction compiled successfully (721 tasks; final incremental build 5m24s). The local review APK verifies with v2/v3 development signatures.
- [x] Website production build passes; Vite's large-chunk warning remains non-blocking.
- [x] Active-chain and tracked-secret checks pass; env, private wallets, program keypairs and build directories are ignored.
- [x] GitHub application checks and the independent Linux Anchor build/tests passed for `1d15dc5`; production signing is isolated from unsigned compilation. The same final source passed local `program:verify` and Android release/JVM checks; final GitHub workflow statuses should be read from PR #2.

## Live evidence

Program deployment: `2mCXZm9A3iq4e11uhczTd5UFSpxd78gnypDKp87RXnr6PBc2D7gVqS11GG6UVS9M8EFLktGJHbJ64FHc2kPysQ9`.

Program SOL payment: `fvgp2aiUEA66gBXuijLzPBsKCzX1RjXBfFmp2kMVuhdzSDGDs7MrWXobTGZB1CGM7TZ4zaYchSynHcL6jCx6RGf`.

Program SPL fixture payment: `3X6b7oZc3REK4psLsMr4hXPBdNpDMz4KyG2EKfFRYsAeh2XX3nLhm5SCqAQWB2UXAZKnbW6caVprop8PZJSKKgk2`. Mint `Arimtey5ZXWVwtpT9bQNuUYZERiBo2Le9NreuUeShDtt` is an isolated test mint, **not Circle USDC**.

Earlier direct-transfer Android evidence: username `JMLFNsoeo7w2VZZiCJTLY3mubG6SQ1zM2zh44syKmWY4KzG6x9ohy1Wtp4mCF3umRBdBTgY9nLiFZcYKx7UrgD4`; address `cDJNhKGJLZR4JrpN8TvjV81fv59xZqv6cPqYL4jxPeds8oD6EPd1wYjCkQ9qnAjwHyDZGAxBPeF6XMEwcBdWGmr`; receive `57eFfXPmF8zzsAxNy4FvvFUKJLAjEBgzfno3wVqe3D7RHNATect7rRUMgyqY8hv612MJsCPHgg7e9VRPhThURSW9`. All explorer links must select **devnet**.

## Final integration notes

- [x] Clear a previous username and fee estimate when a new payment request opens, and clear obsolete fee estimates when changing payment modes/assets. No layout or styling changes.
- [x] Recompare every original screen StyleSheet body against `b749b3e`: all 12 match.
- [x] Confirm the installed release renders onboarding through its native UI hierarchy. Black ADB captures are expected because release `FLAG_SECURE` blocks screenshots; this is not a blank app screen. Keep the protection enabled.
- [x] Re-run final `program:verify` after the client-state correction: 17 Anchor, 19 protocol and 42 Jest tests, TypeScript, Clippy, IDL, chain/secrets and production JS passed. Tested ELF remains identical to the deployed program; no unnecessary redeployment.
- [x] Build the final installable review APK at `.scratchpad/tappay-devnet-review.apk`, signed with the public development certificate. SHA-256: `441dfa186864ee899dd01c73b0fc52ff6da5f30d43456a6dff14655d8806823e`.
- [x] Add `takeover.md` with deployment/configuration, evidence, limitations and continuation steps. Provider/private keys are excluded.
- [x] Complete the deferred emulator walkthrough above with real program settlement and same-account reinstall recovery; physical/production-wallet acceptance remains separate.

## Remaining external acceptance / release gates

- [ ] Test two physical Android phones for NFC/HCE, native camera QR scanning, background/foreground behavior, and a production MWA wallet/Seeker account. The emulator cannot prove physical NFC interoperability.
- [ ] Confirm portable owner-controlled signing-key/password backup, actual native provider PRF recovery and production-wallet cancellation/account-switch/interruption acceptance. Protected local signing, live DAL association and signed devnet APK installation are now completed; a signature alone is not production acceptance.
- [ ] Obtain an independent security/dependency review before production funds. Current npm audit still has one high build-tool parser finding and moderate transitive findings; no vulnerability-free/audited claim is made. Devnet upgrade authority remains protected in ignored local storage.
- [ ] Configure optional website CAPTCHA/origins/email credentials if enabling waitlist signup.
- [ ] Confirm organizer acceptance of the official-template adaptation; approve public repository visibility, publish the signed APK and public wallet-flow video (at most three minutes), and complete the human-only hackathon submission. Current screenshots are in `docs/screenshots/solana-*.png`.

Mainnet/Jupiter rollout is deferred by explicit user instruction and is not a missing devnet dependency. Program rules, permanent receipt rent, payer-scoped replay semantics, authority and tooling are documented in `docs/ANCHOR_PROGRAM.md`.

## Continuation on 11 December 2026

- [x] Confirm PR #2 merged as `ca3a038d2ab7a9c7aefa79f24e2a8bac47572211`.
- [x] Confirm all four post-merge workflows passed: [application](https://github.com/anuraggdubey/TapPay-Seeker/actions/runs/48764157507), [Rust](https://github.com/anuraggdubey/TapPay-Seeker/actions/runs/48764157694), [Anchor](https://github.com/anuraggdubey/TapPay-Seeker/actions/runs/48764157658), [APK](https://github.com/anuraggdubey/TapPay-Seeker/actions/runs/48764157748). These results cover the merge, not later acceptance fixes.
- [x] Resume packaged native testing and reproduce a real Android failure before wallet approval: Anchor discriminator slices lost Buffer methods. Fix instruction encoding and both receipt discriminator comparisons without changing the deployed program or UI.
- [x] Add two regression tests using the npm Buffer package with Hermes slice behavior. All 44 Jest and 19 protocol tests pass; TypeScript and ESLint have zero errors. Exclude generated `onchain/target/` from ESLint traversal.
- [x] Build corrected release-mode review APK with development v2/v3 signatures at `.scratchpad/tappay-devnet-review-fixed.apk`; SHA-256 `0848bd5f3cd3d76785a6e994ffa70d3c6485c56de262041edc979bd955ae3217`.
- [x] Refresh dependency advisory counts (0 critical, 1 high, 39 moderate), prepare independent-review scope and add the physical-device matrix in `docs/NATIVE_ACCEPTANCE.md`.
- [x] Check protected signing support. GitHub rejected required reviewers on this private repository's plan (HTTP 422); remove the incomplete environment created by the failed request. No production key/secrets were provisioned. See `docs/RELEASE_SIGNING.md`.
- [x] Finish the corrected packaged-APK walkthrough: two real MWA program payments, fresh hosted INR request, receipt persistence, same-account full uninstall/reinstall recovery and RPC replay checks. Evidence: `docs/NATIVE_ACCEPTANCE.md`, `onchain/deployments/live-checks.json`.
- [x] Re-run full `program:verify` on the corrected source; all required checks pass and the tested ELF remains identical. No redeployment.

Only the emulator is currently available, per the user's confirmation. Physical NFC and production-wallet acceptance remain open.
