# TapPay session handoff

Updated 11 December 2026. Read this together with `checklist.md`, `docs/requirement.txt`, `docs/REQUIREMENTS.md`, `docs/hackathon.md`, `docs/ANCHOR_PROGRAM.md` and `docs/SECURITY_REVIEW.md`. Checked implementation is distinct from physical-device acceptance or an independent security audit.

## Latest session: read first

The user explicitly changed the recovery scope: **build native Solana wallet
creation/import and backed-up passkey recovery**, keeping external MWA optional.
This supersedes older statements below saying TapPay never imports or stores keys.
The correct stable domain is **tappay-seeker.vercel.app** (the earlier `tappe` spelling
was corrected). Do not ask the user to choose a domain again. Keep devnet only,
the original screen styling and the physical-test limitations. User has an emulator
only. See [updates.md](updates.md) for file-level behavior and [wallet flows](README.md#wallets-and-recovery).

Current branch `codex/native-acceptance`, draft PR #5, linked issues #4 and #8.
Implementation and emulator checks below are complete; native PRF/provider,
physical-device and independent-review gates remain open. Inspect current PR state
and checks before merging. Domain-only PR #7 passed all checks and merged
as `13ee808` on main; main was merged into the working branch. Production DAL JSON
returned HTTP 200 with the correct certificate, no redirect. Do not change visibility.

Implemented in this session:

- `localWalletKeys.ts`: 24-word English BIP39, hardened SLIP-0010 Ed25519 with Phantom
  account-1 default path, configurable Solana account path/BIP39 passphrase, exact
  64-byte base58/JSON keypairs. Ethereum raw keys cannot restore an Ethereum account
  on Solana. Preview exact address before import.
- `localWalletStore.ts`/`wallet.ts`: authenticated Keychain/Keystore keys, locked
  startup, biometric/device-lock login and signing, logout preserving keys/history,
  epoch guards and atomic same-account replacement after key invalidation. No
  implicit overwrite of a different account. External MWA remains supported.
- `passkeyRecovery/`: discoverable user-verified PRF credential, HKDF/AES-GCM backup
  bound to domain/credential/exact address/cluster, signed upload/deletion, durable
  readback before linked status, decryption validates derived address. No PRF means
  fail closed; biometric enrollment alone is not cross-device recovery.
- Supabase project `uedgoapztnatmathfzbf`: new timestamped recovery migration applied,
  `passkey-recovery` v1 deployed, service-only RLS tables and atomic single-use proofs.
  41 Deno tests and rolled-back SQL recovery checks pass. Live HTTPS generated-key,
  synthetic-PRF upload/tamper/replay/readback/delete checks pass. No plaintext secret
  uploaded. These checks do not establish native provider PRF acceptance.
  Hosted recovery migration version is `20261211114030`; the local SQL filename is
  `20261211112522_solana_passkey_recovery.sql`. See SUPABASE.md before any CLI push;
  existing 001-005 migrations also have server-assigned hosted versions.
- `walletActivity.ts`/parser: progressive wallet + classic/Token-2022-account RPC
  indexing, cursor retries/backfill, actual token net credits and full mint. Regular
  deposits appear as received. Closed accounts discovered earlier remain indexed;
  accounts closed before discovery/pruned RPC/unsupported instructions remain limits.
- History survives logout, deduplicates chain/program rows using exact amount,
  direction, asset, transaction and counterparty, sorts by confirmed time, enriches
  names as current where historical names are unavailable. Generic chain activity
  cannot fulfill program-bound invoices.
- Receipt direction, full parties/hash/reference/method/Explorer/mint, fresh-only
  voice/sound/tick, username lookup/claim guards, biometric enrollment/settings,
  authenticated phrase display/autohide and clearer logout behavior. Original
  `createStyles` screen bodies remain intact.

Signing: `.secrets/release-signing/tappay-release.p12` and `password.dpapi` already
exist, current-user DPAPI + owner/SYSTEM ACL. **Do not reinitialize or print them.**
Use `scripts/sign-android-release.ps1`; public fingerprint is in RELEASE_SIGNING.md
and live DAL JSON. Owner-controlled portable backup is not confirmed. GitHub's
private-plan reviewer protection returned 422, so no unprotected CI signing was set up.

Final delivery artifact: `.scratchpad/tappay-devnet-wallet.apk`, SHA-256
`bcacbf488f24a25f8ee7459414fcc9d181fe0d726beb864d363935071cf20cbb`, protected release
certificate, v2/v3 signatures verified. Final `program:verify` passed at
`2026-12-11T12:28:57.950Z`, source SHA-256
`aa98fd35ff1580727972cf55a544d7dcb9cddec72a3e95bc3deaeb4a808de47e`, unchanged ELF.
17 Anchor, 28 protocol, 55 Jest, 41 Deno and 42 Android JVM tests pass; TypeScript,
Clippy/IDL, chain/secrets, production JS, release compilation and ESLint (zero
errors) pass. All 12 original screen styling bodies still match the baseline.

Native API 36 emulator completed creation/fingerprint protection, signed handle
claim, SOL/SPL deposits as Received, username payment and both parties' receipts,
logout/fingerprint unlock retaining history, JSON-key import, and phrase import
after full uninstall/reinstall recovering the username plus three rows. A reproduced
logout bug left Settings visible after session clear: reset the whole navigation
container, then verify immediate Unlock Wallet without restart. The final delivery
APK executed a 0.0001 SOL address payment with native fingerprint approval; its
receipt resolved the registered name and retained Wallet address method. Exact
signatures, verified receipt PDAs and intermediate APK provenance:
`onchain/deployments/wallet-flow-acceptance.json`. Native audible speech is unverified.

Native passkey creation opened Android's provider sheet, which offered creation on
another device. No local provider flow completed, no backup was marked linked,
and **native PRF recovery remains unverified**. A compatible provider/account is
needed to complete create/get/PRF/upload/logout/reinstall/recover acceptance.

Emulator `emulator-5580` has a synthetic PIN and enrolled fingerprint 1; isolated
fixture only. Probe APK `.scratchpad/native-probe/probe.apk` observes current UI;
`adb emu finger touch 1` supplies the synthetic fingerprint when a real emulator
prompt is open. Never print seed/private-key hierarchy captures. One isolated
emulator phrase appeared in a tool response: treat wallet
`4nwwTbvwFq6raKAwFLDuxByAAd2cvxvM18xuJyW1CoWL` as public devnet test data, never a
production wallet. Other local secrets/signing passwords were not printed. Release
screenshots remain blocked by FLAG_SECURE. Older APK hashes below are historical.

Continue with current PR #5/check status; actual native provider PRF acceptance;
two physical NFC phones and production-wallet matrix when hardware is available;
owner-controlled portable signing-key backup; independent review. Latest user
specifically requested `checklist.md`, `takeover.md` and `updates.md`; all are updated.
Do not claim physical NFC, production wallets, native PRF recovery or independent
review passed without evidence. Do not redeploy the unchanged Anchor program.

## User decisions to preserve

- Replace the active Monad/EVM stack with Solana Mobile wallet payments and server-side CoinGecko, including backend, identity, history, frontend and native Android wiring.
- **Devnet only.** Mainnet is explicitly out of scope. Jupiter is deferred and no Jupiter key is needed for this build.
- **Preserve the user's original Android UI.** An earlier minimal replacement UI was rejected and the original screens were restored. Do not redesign, replace artwork, change layouts/animations or remove unrelated features. All 12 screen `createStyles` bodies match baseline `b749b3e85987b035cb926f30bb4b86553e7117c5`, normalizing line endings. The unused `SolanaScreens.tsx` is not the navigation entry point.
- The user explicitly requested a custom Anchor payment program and authorized devnet deployment using the isolated funded wallet. They supplied the devnet SOL and CoinGecko Analyst credentials and approved the fresh Supabase project at quoted $0/month.
- The user requested meaningful commits/pushes and then authorized this agent to merge the migration. Do not force-push or change repository visibility. PR: https://github.com/anuraggdubey/TapPay-Seeker/pull/2 ; linked migration issue #3 is required by the repository contribution check. Check its actual state before continuing; do not assume a merge happened merely because a PR exists.
- The user initially deferred the extended emulator walkthrough, then resumed it. It is now completed with the Buffer-corrected review APK; see `docs/NATIVE_ACCEPTANCE.md`. Physical NFC, production wallets, signing/domain association and independent review remain open.

## Repository and implementation

- Workspace: `C:\Projects\TapPay-Seeker`; PowerShell on Windows. Migration branch: `codex/solana-coingecko`, target `main`. Origin: `https://github.com/anuraggdubey/TapPay-Seeker.git` (private).
- Thirteen substantive commits were pushed through `1d15dc52d4bcaa8770c24d877db77b11a5051c91`, followed by the final client-state/documentation delivery commit. Use `git log` for the actual final HEAD and merge state.
- Read the requirements/hackathon rules and audited documentation, native APDU pipeline, architecture, backend/database, contract, payment, identity/history and website flows. Audit: `docs/SOLANA_MIGRATION_AUDIT.md`.
- Removed active EVM dependencies, contracts, signer/recovery, deployment tooling and event/relayer backend. Historical planning documents remain explicitly historical. `npm run check:chain` checks active integration removal.
- Restored the original 12 Android screens, original payment/insufficient-balance sheets and original website Docs layout. Updated controllers/copy for Solana, preserving the existing screen styles and navigation design. Username/address selections now open the requested mode.
- Implemented MWA connect/reauthorize/disconnect, expected-account enforcement, Ed25519 ownership proof, versioned transaction approval and secure session persistence. MWA signed-message results are the payload followed by a 64-byte signature; validate both. Close wallet association before network/storage operations. Storage writes are serialized and guarded against disconnect races.
- Implemented SOL and classic SPL amounts, Circle devnet USDC, positive/exact decimal validation, fees plus receipt/ATA rent, mandatory simulation, expiring reviews, persisted pending intents and unknown-submission reconciliation. Approval is required. The subsequent user-approved embedded wallet adds key creation/import and authenticated local signing; MWA stays optional.
- Implemented address and username payments, registration/exact lookup/release, Solana Pay NFC/QR requests, open/fixed receive amounts, fresh INR-to-USDC conversion, status/history, native QR scanner and QR quiet zone. Receiving UI accepts SOL and the configured Circle USDC mint; arbitrary fixture tokens must not be called USDC.
- Preserved Kotlin NFC reader / Java Type 4 HCE, APDU chunking, ownership leases and lifecycle cleanup. Fixed cancellation and quiet unsupported-hardware handling. Two-phone physical interoperability is still unverified.
- History is AES-GCM encrypted per wallet/cluster using device-protected keys. Confirmed facts cannot be overwritten by stale records. Program receipt recovery remains bounded. Ordinary SOL/SPL/Token-2022 transfer indexing now adds progressive wallet/token-account activity recovery; pruned RPC data, unsupported instructions and token accounts closed before discovery remain limits. See WALLET_FLOWS.md.
- The final small screen correction clears old username/fee/preview state when adopting a different request or payment mode and clears fee estimates on token change. It does not change styles/layout.

## Deployed Anchor program

- Program: **`8XC7SEseRBVien2uGqvW8sEGLBW6FW5n3iQdqGTLNfwD`**.
- Explorer: https://explorer.solana.com/address/8XC7SEseRBVien2uGqvW8sEGLBW6FW5n3iQdqGTLNfwD?cluster=devnet .
- ProgramData: `3dEdUyP1VNgCFMzoTUQN2Z3fpVU6KWHKxbR5Pk2nuy9M`.
- Public upgrade authority / isolated payer: `5o4yk2Sw6Pazu2NvHFXPzPFw8cX1PWSFmyonmswrzGUo`.
- Deployment transaction: `2mCXZm9A3iq4e11uhczTd5UFSpxd78gnypDKp87RXnr6PBc2D7gVqS11GG6UVS9M8EFLktGJHbJ64FHc2kPysQ9`; slot `531863711`.
- Tested ELF SHA-256: `995f0aac659cd71427759b804b8eac8c1a0a69e954faeeeacadca19f4ddbfa90`. Downloaded deployed executable matched that ELF plus zero padding. Do not redeploy identical bytes merely because client/docs change.
- Canonical on-chain IDL account: `44UrtjrareV8zcHHXyJdLFbjqcWZCQEBVKwPaD5RVksE`; fetched JSON matched the generated IDL exactly.
- Source/IDL: `onchain/programs/tappay_payments/`, `onchain/idl/tappay_payments.json`. Deployment metadata and live checks: `onchain/deployments/`.
- Program supports `pay_sol` and classic `pay_token`: signed payer, positive u64 amount, distinct recipient, restricted independent reference, Clock-enforced expiry within 300 seconds, canonical recipient ATA, source ownership/mint and classic Token Program checks. Transfers use System/Token CPI directly between wallets.
- A permanent receipt PDA is derived from `["payment", payer, reference]`. It prevents the same payer/reference being reused across amount/recipient/asset changes. There is no custody, withdrawal, close/reset or receipt-update instruction. Receipt rent is permanent and is included in review.
- Replay protection is payer-scoped, not a global invoice lock. There are no merchant-signed terms, escrow, refunds or arbitrary Token-2022 extension support. The recipient verifies its own requested terms.
- New intents bind the canonical program ID. Success requires the correctly owned/decoded receipt **and** corresponding successful CPI transfer, actual mint/authority/amount/destination and recipient net credit. Old direct transfers cannot fulfill program-bound requests.
- The program is upgradeable on devnet. Do not freeze/rotate its authority or deploy to mainnet without explicit authorization. Tests/devnet execution do not constitute an independent audit.

## Supabase, gateways and configuration

- Fresh project **TapPay-Seeker**, Mumbai `ap-south-1`, ref **`uedgoapztnatmathfzbf`**. Dashboard: https://supabase.com/dashboard/project/uedgoapztnatmathfzbf . Do not touch the unrelated older project.
- Applied migrations 001-005: case-preserving addresses, cluster isolation, exact handles, expiring Ed25519 challenges, atomic single use, 60-day release cooldown, hashed rate buckets, cleanup, RLS and restricted permissions. Anonymous table enumeration/modification is denied; intentional exact-lookup RPCs have restricted SECURITY DEFINER/search-path behavior.
- Deployed `register-username` v3 (own signature verification), `market-gateway` v2 (JWT verification), and preserved waitlist functions v1. Optional waitlist remains fail-closed pending its separate credentials.
- Hosted URL: `https://uedgoapztnatmathfzbf.supabase.co/functions/v1/market-gateway`. Root `.env` uses it. Hosted gateway requests use the project's **legacy anon JWT**, not a modern publishable key, because of gateway JWT verification.
- CoinGecko Analyst key is configured in ignored `backend/.env` and the user saved hosted secrets `COINGECKO_API_KEY` and `COINGECKO_API_PLAN=pro`. Hosted health, fresh SOL/USDC INR/USD and token metadata/reserves/authority calls returned 200. No CoinGecko/Jupiter credential remains a prerequisite for current devnet scope.
- Rust/Axum and hosted gateways keep keys server-side, batch/cache/coalesce, retain timestamps, reject stale INR checkout prices and perform token liquidity/authority checks. Swaps remain inactive in devnet.
- The local Supabase CLI account received project 403s. The connected Supabase plugin worked for project/schema/functions; secrets were supplied by the user in the dashboard. Do not overwrite their CLI login or print access tokens.
- Root `.env`, `backend/.env`, `web/.env`, `.secrets/`, `.scratchpad/`, program/backend targets are ignored. Public `.env.example` files describe required names. Never put provider/private keys in client env; only public values are embedded in an APK. Never print raw env contents or wallet JSON.
- Ignored devnet payer keypair: `.secrets/devnet-payer.json`. Ignored program keypair: `.secrets/tappay-program.json`. Keep them local, backed up securely by the owner. No private key is included here.

## Tooling and commands

- RN 0.87.1 / React 19 / TypeScript 6; web3.js 1.99.0, MWA 3.0.2, SPL Token 0.4.15, Solana Pay 1.2.0. The reviewed pure-JS `@layerzerolabs/bigint-buffer-shim@4.0.24` replaces vulnerable native bigint-buffer through an npm alias/override.
- Anchor 1.2.2, Agave CLI 4.0.2 / cargo-build-sbf 4.0.0, **platform-tools v1.53**, SBPF v3. On this Windows host the newer default tools crashed; retain the explicit build flags.
- `npm run program:verify`: build, compiled program tests, TypeScript, protocol/Jest, chain/secrets, Clippy, generated IDL comparison and production Android JS bundle. Ignored `.scratchpad/anchor-verification.json` binds the source and ELF hashes. Re-run after relevant source changes. The source hash includes raw file bytes, so line endings matter.
- `npm run program:build`: `anchor build --tools-version v1.53 --arch v3 -- --jobs 2` under `onchain`. Do not append `--locked` to Anchor's forwarded IDL arguments; it breaks IDL tests. Cargo tests/Clippy do use `--locked`.
- `npm run program:deploy:devnet` is check-only; `-- --deploy` actually deploys after strict genesis/keypair/artifact/funding checks. It is **already deployed**. Diagnostics/buffer keys are ignored.
- Windows Anchor IDL wrapper cannot spawn `npx.cmd` and misleadingly says "program not found". The official pinned `@solana-program/program-metadata@0.5.1` CLI was used directly to publish/fetch the IDL; exact command is in `docs/ANCHOR_PROGRAM.md`.
- Client: `npm run typecheck`, `npm run test:protocol`, `npm test`, `npm run lint`, `npm run check:chain`, `npm run check:secrets`.
- Backend: `cargo test --manifest-path backend/Cargo.toml`; functions: `npx deno test --config supabase/deno.json --deny-net --deny-env supabase/functions`; website: `npm run web:build`.
- Local unsigned release/JVM checks: `.\android\gradlew.bat -p android :app:assembleRelease :app:testDebugUnitTest -PtappayUnsignedRelease --console=plain --max-workers=2`.
- Unsigned APK: `android/app/build/outputs/apk/release/app-release-unsigned.apk`. Installable local review copy: `.scratchpad/tappay-devnet-review.apk` (SHA-256 `441dfa186864ee899dd01c73b0fc52ff6da5f30d43456a6dff14655d8806823e`), signed with the public Android development certificate, **not a production distribution identity**. See `docs/RELEASE_SIGNING.md` for protected signing.

## Verification evidence

- 17 compiled Anchor/LiteSVM tests: real SOL/SPL CPI, signer/account/program/PDA/reference constraints, expiry boundaries, wrong/frozen/insufficient token accounts, cross-asset replay, payer namespaces and atomic rollback (normal failed transaction fees still apply).
- 19 protocol/preflight/settlement/IDL tests; 42 Jest tests; 37 Deno function tests; 4 Rust gateway tests; 42 Android JVM tests. TypeScript, Anchor Clippy/Rust formatting, production JS bundle, website build, tracked-secret and active-chain checks passed in the implementation passes. Final rerun also passed all 17/19/42 program/protocol/Jest tests, TypeScript, chain/secrets, Clippy/IDL and production JS. Final release/JVM build succeeded in 5m24s (721 tasks); review APK v2/v3 signatures verified.
- GitHub application checks and independent Linux Anchor build/tests passed for `1d15dc5`. Final local verification completed at `2026-12-11T10:28:23.522Z`; ELF stayed unchanged, and `devnet.json` retains both deployment-source and final integration-source hashes. APK workflow and final delivery commit status should be checked live; do not infer success from a queued job.
- Live program SOL transaction: `fvgp2aiUEA66gBXuijLzPBsKCzX1RjXBfFmp2kMVuhdzSDGDs7MrWXobTGZB1CGM7TZ4zaYchSynHcL6jCx6RGf`.
- Live program SPL transaction: `3X6b7oZc3REK4psLsMr4hXPBdNpDMz4KyG2EKfFRYsAeh2XX3nLhm5SCqAQWB2UXAZKnbW6caVprop8PZJSKKgk2`. Fixture mint `Arimtey5ZXWVwtpT9bQNuUYZERiBo2Le9NreuUeShDtt` is **not Circle USDC**. Both settled references rejected replay simulations. See `onchain/deployments/live-checks.json`.
- Earlier real Android MWA tests covered signed username registration, username/address SOL payments and native QR receiving using the direct-transfer stage. Exact signatures are in `checklist.md` and README links. Those tests are not evidence of a final packaged native payment through the later custom program.
- Official Solana Mobile Fake Wallet is only an isolated testing app. Its account is a real devnet keypair; actual broadcast required choosing **SEND TRANSACTION TO CLUSTER**, never simulated submission. It is not bundled into TapPay. Account `3Pm2mVs9NNarELDN5sRkgr6fps5UVhsYKohkdpE5vpWS` has test SOL and handle `tapreview11dec`. Fixture recipient `2DdaFAsmPLujHU7oP66FcTgBJQbSgLnzpG3K2ZkVtsvA` has handle `taprecipient11dec`.
- Original UI screenshots in `docs/screenshots/solana-*.png` are from the direct-transfer testing stage, not new program acceptance.
- **Release screenshots are black by design:** `MainActivity.kt` enables `FLAG_SECURE` for non-debuggable builds. The native hierarchy proved onboarding rendered. Do not remove this protection or spend time debugging a nonexistent blank screen; use a debug build for screenshots.

## What remains / where to take over

1. PR #2 is merged as `ca3a038d2ab7a9c7aefa79f24e2a8bac47572211`; all four post-merge workflows passed. The continuation branch `codex/native-acceptance` fixes the Android Buffer failure and records final emulator acceptance. Inspect its actual PR/check status before merging. The earlier merge authorization concerned the migration; do not infer approval to publish, change visibility or redeploy.
2. The resumed packaged emulator walkthrough **passed** after fixing Buffer subarray assumptions in Anchor instruction/receipt handling. Two real MWA program payments, a fresh hosted INR request, restart persistence and same-account full uninstall/reinstall recovery are recorded in `docs/NATIVE_ACCEPTANCE.md`. Current review APK: `.scratchpad/tappay-devnet-review-fixed.apk`, SHA-256 `0848bd5f3cd3d76785a6e994ffa70d3c6485c56de262041edc979bd955ae3217`. Full `program:verify` passed with 17 Anchor, 19 protocol and 44 Jest tests; ELF unchanged. Do not replace physical/production-wallet acceptance with this emulator evidence.
3. Test two real Android phones for reader/HCE/NFC, camera QR, lifecycle/cancellation/account changes and a real production MWA wallet/Seeker account. The emulator cannot prove NFC radio compatibility.
4. Protected local release signing and production-domain DAL association are now provisioned and the new APK is signed/installed. Owner-controlled portable keystore/password backup and actual native provider PRF recovery remain open. GitHub rejected required-reviewer protection on the private repository's plan (422), so no signing secrets were uploaded there. The older development-wallet verification warning applies to its historical APK, not proof about the new release certificate. See `docs/RELEASE_SIGNING.md`.
5. Independent security/dependency review before production funds. Last npm audit: **0 critical, 1 high, 39 moderate**; remaining high is a build-tool `image-size` parser and remaining transitive findings are documented. This is not an audited or vulnerability-free app.
6. Optional website CAPTCHA/origin/email configuration is still required to enable waitlist. Do not silently weaken its checks.
7. Hackathon organizer acceptance of adapting the official Solana Mobile CLI template into the existing bare native shell remains unconfirmed. See `docs/SOLANA_MOBILE_TEMPLATE.md`. Public repository approval, production-signed APK link, public wallet-flow video (at most three minutes) and human-owned submission remain outstanding. Do not make the private repository public without approval.

No mainnet work, production funds, unrelated UI redesign, secret disclosure or irreversible authority changes are authorized by this handoff.
