# Payment security boundaries and review status

Updated 11 December 2026. This is an implementation review record, not an independent audit or a guarantee of vulnerability-free software.

## On-chain architecture

The custom TapPay Anchor program is now deployed on **devnet only**. Its source, generated IDL, exact deployed-byte comparison and live transfer/replay evidence are linked in [ANCHOR_PROGRAM.md](ANCHOR_PROGRAM.md). It invokes the System/Token programs directly and creates permanent payer/reference receipts. It has no custody, withdrawal, receipt-close or reset instruction. Canonical ATA, mint, source-owner, signer, amount, reference and Clock-sysvar expiry constraints are enforced on chain. Username identity remains in Supabase with wallet-signature authorization; it is not an on-chain username registry.

The user subsequently authorized an embedded Solana wallet. TapPay now creates/imports keys and signs on the device, with native authenticated secure storage. This materially expands the security scope beyond MWA: review key derivation/import, authenticated storage, signing, phrase exposure and passkey backup independently before production use. Optional MWA keeps external-wallet custody. Solana Mobile's official Fake Wallet is only an isolated devnet test app and must never hold production funds.

## Implemented controls and evidence

| Boundary | Controls | Evidence |
| --- | --- | --- |
| Wallet authorization | Expected-account reauthorization, securely stored authorization, serialized storage writes, disconnect generation guards | Wallet unit tests and live Android MWA connection/restoration |
| Identity | Exact challenge text, domain/action/address/cluster/expiry binding, real Ed25519 verification, atomic single-use consumption, deny direct table access, rate limits | Edge Function tests, SQL tests, live registration/tamper/replay/release checks, Android-signed registration |
| Untrusted NFC/QR/deep links | Strict fields and duplicate rejection, exact base58 addresses, cluster and expiry checks; receiving assets restricted to SOL/configured Circle USDC so an arbitrary mint cannot be labeled USDC | Protocol and native transport tests; decoded native QR used for real incoming payment |
| Amounts and pricing | Decimal-to-u64 atomic math, precision limits, fresh server-side CoinGecko quotes, upward INR conversion, explicit fee/rent review | SDK fixture tests, real Analyst API calls, live fee and balance verification |
| On-chain payment rules | Permanent payer/reference PDA, no close/reset path, positive u64, signer and account ownership, canonical recipient ATA, classic token ID, execution expiry | 17 compiled LiteSVM tests, live SOL/SPL settlement, live replay-rejection simulations, exact deployed ELF and canonical IDL comparison |
| Payment signing | Mandatory simulation, balance/fee/rent checks, complete genesis-hash binding, bounded review lifetime rechecked after authorization, wallet preflight | Preflight/submission tests and real devnet sends |
| Receipt integrity | Successful transaction plus actual transfer, payer/authority, exact amount/mint/decimals, reference attached to transfer, expected ATA and recipient net credit | Adversarial SOL/SPL fixtures and live direct/receive/SPL settlement |
| Lost responses | Persist before wallet invocation, active-reference duplicate block, reference-based reconciliation, blockhash expiry, monotonic confirmed status | Durable submission/history tests and an interrupted emulator wallet handoff |
| Device storage | AES-GCM history authenticated to exact account/cluster, Keystore-protected key, fail closed on corruption | Ciphertext/isolation/tamper tests; runtime restart checks |
| Provider secrets | Public client configuration allowlist, ignored env/keypair files, provider keys read only server-side, committed-secret check | Build configuration and secret/ignore checks |
| Mainnet route | Eligible-token authority/reserve checks, classic Token program only, fixed Jupiter program, signer/setup/cleanup restrictions, exact input metadata and merchant minimum, no tips/arbitrary additional instructions, simulation | Route tests only; real Jupiter execution remains pending |

## Explicit limits and production gates

- **The application is devnet-only.** Mainnet/Jupiter execution is deferred and not required for current devnet acceptance. Any future mainnet route needs deliberate funding and an independent route/security review. A provider quote and metadata are not an independent proof of arbitrary route safety. Jupiter/provider/RPC trust remains part of this architecture.
- **Replay protection is payer-scoped.** The deployed program rejects reuse of a settled payer/reference, even across assets and recipients. It does not implement a global merchant invoice lock, merchant-signed invoice terms or escrow. A receiver independently verifies its expected request. Another payer cannot consume someone else’s reference namespace.
- The program enforces expiry at execution using the Clock sysvar. A submitted transaction can still land before that expiry; opening or closing a UI screen is not cancellation. Check History before retrying uncertain payments.
- Confirmed commitment can still be affected by network behavior; it is not a claim of finalized irreversibility. The configured RPC can observe queries and is trusted for chain data. A malicious or unavailable RPC is not solved by local encryption.
- Encrypted local history is supplemented by verified program receipts and progressive ordinary SOL/classic SPL/Token-2022 transfer indexing. RPC pruning, unsupported instructions and token accounts closed before discovery limit coverage. Imported activity never fulfills a program-bound invoice.
- Basic authority/reserve filters do not guarantee token safety or protect against every market manipulation. Token-2022 extensions and arbitrary receiving mints are not enabled.
- Android secure storage reduces exposure; it does not make a rooted or compromised device trustworthy. Embedded keys require authenticated Keychain access; external MWA authentication belongs to that wallet. JavaScript strings cannot be reliably zeroized, so phrase/import memory remains part of the device threat model.
- Recovery uses a discoverable passkey with required user verification and a 32-byte PRF output, HKDF-SHA256 and AES-256-GCM. Backup AAD binds credential, exact wallet, cluster and stable domain. Upload/deletion additionally require single-use Ed25519 ownership proof. Credential IDs are opaque lookup keys; server access alone cannot decrypt the backup. A provider without PRF fails closed. Losing both the phrase and access to the same recovery passkey loses access; biometric enrollment alone cannot recover keys on a new device.
- The local release identity is protected with Windows user-bound DPAPI and restricted ACLs; only its public fingerprint is published in Digital Asset Links. Owner-controlled portable backup and actual provider/reinstall acceptance remain required. See RELEASE_SIGNING.md and WALLET_FLOWS.md.
- Physical two-phone NFC, native camera scanning, production-wallet cancellation/account switching/interruption, native provider PRF recovery and owner-controlled signing-key backup remain acceptance gates. Protected local signing and live domain association are provisioned; neither substitutes for those checks.
- The optional waitlist remains closed until its CAPTCHA/email/origin configuration is supplied.

## Before production funds

Review transaction construction and executable route bounds independently, test adversarial backend/RPC responses and wallet lifecycle failures, perform dependency and Android release review, verify hosted settings and signing provenance, and complete the physical-device matrix in `checklist.md`. No production-readiness or external-audit claim should be made before that evidence exists.

## Dependency review

Rechecked with `npm audit --json` on 11 December 2026 during native acceptance:
0 critical, 1 high and 39 moderate, unchanged. Raw local output is ignored at
`.scratchpad/acceptance-npm-audit.json`. This automated advisory scan is not an
independent security review.

Compatible dependency updates removed the observed critical transitive findings. The unsafe native `bigint-buffer` conversion dependency is overridden with the reviewed, pinned pure-JavaScript `@layerzerolabs/bigint-buffer-shim` 4.0.24; integer-boundary tests pass. The last npm audit still reports 39 moderate findings and one high finding (`image-size`, a build-time parser in this tree). These are recorded rather than hidden; no clean external audit is claimed. The Android build uses repository-owned static artwork, and protected signing credentials are isolated from dependency/build jobs. A full dependency review remains part of production acceptance.

## Independent review handoff

Review source: PR #2 merge `ca3a038d2ab7a9c7aefa79f24e2a8bac47572211` plus
the native Buffer fix on `codex/native-acceptance` (code commit `22a1cc8`).
Verified source hash: `1e2ef3353075fd6c871f0c7585601c2e528209857ea24b2f5f43ea2cfcbb8d8a`.
Deployed ELF hash and IDL evidence are in `onchain/deployments/` and
[ANCHOR_PROGRAM.md](ANCHOR_PROGRAM.md). Documentation added during acceptance
does not change deployed bytes. No external reviewer has been engaged or signed
off through this session.

| Review area | Sources and questions |
| --- | --- |
| Program and artifact | `onchain/programs/tappay_payments/`, IDL, deployment evidence and compiled tests: signer/owner/alias/PDA constraints, expiry, permanent rent, replay scope, CPI rollback and upgrade authority |
| Transaction and settlement | `src/services/paymentProgram.ts`, `solanaTransactions.ts`, `tapPayment.ts`: exact amount/mint/authority/recipient credit, simulation, account consolidation, durable submission, expiry and malicious RPC responses |
| Wallet and Android | `wallet.ts`, `WalletContext.tsx`, native manifest/modules, Gradle/ProGuard: authorization races, account switches, interrupted handoff, exported components, QR/NFC lifecycle and release storage behavior |
| Identity and gateway | `supabase/migrations/`, `supabase/functions/`, `backend/`: canonical signed challenges, replay/cooldown/rate limits, RLS/search paths, origin policy, provider freshness and failure behavior |
| History and recovery | `history.ts`, `secureHistoryStore.ts`, `onchainHistory.ts`, `txReconcile.ts`: encryption scope, stale writes, receipt plus transfer verification, bounded indexing and reinstall behavior |
| Supply chain and signing | Root/web/Cargo lockfiles, native dependencies and workflows: remaining advisories, lifecycle scripts, artifact provenance, key isolation and environment protection |

The reviewer should supply identity/independence, exact reviewed commit and APK
hash, scope/exclusions, reproducible findings with severity, remediation/retest
results and a dated signoff. Provide source and public evidence; no private
keypairs, provider credentials or signing passwords are needed. Production funds
remain outside scope until findings are resolved and acceptance gates are met.
