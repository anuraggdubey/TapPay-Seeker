# Payment security boundaries and review status

Updated 11 December 2026. This is an implementation review record, not an independent audit or a guarantee of vulnerability-free software.

## On-chain architecture

There is **no custom TapPay program or new custody contract** and no TapPay program deployment to claim. SOL uses the existing System Program. Classic SPL payments use the Token and Associated Token Account programs, with a reference attached to the actual transfer instruction and a Memo for discoverability. These programs already exist on Solana devnet and mainnet. Mainnet checkout optionally composes Jupiter instructions and the merchant's USDC transfer atomically. Username identity lives in Supabase and is authorized with wallet signatures; it is not an on-chain username registry.

The app never imports a seed/private key or holds customer funds. Solana Mobile's official Fake Wallet is used only on the isolated development emulator. Live tests select its actual broadcast-to-cluster action, not simulated submission. It must never hold production funds.

## Implemented controls and evidence

| Boundary | Controls | Evidence |
| --- | --- | --- |
| Wallet authorization | Expected-account reauthorization, securely stored authorization, serialized storage writes, disconnect generation guards | Wallet unit tests and live Android MWA connection/restoration |
| Identity | Exact challenge text, domain/action/address/cluster/expiry binding, real Ed25519 verification, atomic single-use consumption, deny direct table access, rate limits | Edge Function tests, SQL tests, live registration/tamper/replay/release checks, Android-signed registration |
| Untrusted NFC/QR/deep links | Strict fields and duplicate rejection, exact base58 addresses, cluster and expiry checks; receiving assets restricted to SOL/configured Circle USDC so an arbitrary mint cannot be labeled USDC | Protocol and native transport tests; decoded native QR used for real incoming payment |
| Amounts and pricing | Decimal-to-u64 atomic math, precision limits, fresh server-side CoinGecko quotes, upward INR conversion, explicit fee/rent review | SDK fixture tests, real Analyst API calls, live fee and balance verification |
| Payment signing | Mandatory simulation, balance/fee/rent checks, complete genesis-hash binding, bounded review lifetime rechecked after authorization, wallet preflight | Preflight/submission tests and real devnet sends |
| Receipt integrity | Successful transaction plus actual transfer, payer/authority, exact amount/mint/decimals, reference attached to transfer, expected ATA and recipient net credit | Adversarial SOL/SPL fixtures and live direct/receive/SPL settlement |
| Lost responses | Persist before wallet invocation, active-reference duplicate block, reference-based reconciliation, blockhash expiry, monotonic confirmed status | Durable submission/history tests and an interrupted emulator wallet handoff |
| Device storage | AES-GCM history authenticated to exact account/cluster, Keystore-protected key, fail closed on corruption | Ciphertext/isolation/tamper tests; runtime restart checks |
| Provider secrets | Public client configuration allowlist, ignored env/keypair files, provider keys read only server-side, committed-secret check | Build configuration and secret/ignore checks |
| Mainnet route | Eligible-token authority/reserve checks, classic Token program only, fixed Jupiter program, signer/setup/cleanup restrictions, exact input metadata and merchant minimum, no tips/arbitrary additional instructions, simulation | Route tests only; real Jupiter execution remains pending |

## Explicit limits and production gates

- **Mainnet swaps are not live-accepted.** Jupiter key, funded mainnet acceptance and an independent route/security review remain required. A provider quote and metadata are not an independent proof of arbitrary route safety. Jupiter/provider/RPC trust remains part of this architecture.
- **No global on-chain exactly-once receipt program exists.** Local duplicate guards and references prevent/reconcile app submissions; a reference alone does not prohibit another externally constructed transaction. A merchant needing on-chain invoice uniqueness or escrow needs a separately specified, reviewed program.
- Request expiry prevents new app approval; it is not an on-chain cancellation primitive. A previously signed transaction may land within its blockhash validity window. Check History before retrying uncertain payments.
- Confirmed commitment can still be affected by network behavior; it is not a claim of finalized irreversibility. The configured RPC can observe queries and is trusted for chain data. A malicious or unavailable RPC is not solved by local encryption.
- History records TapPay activity on this installation. It is not a complete wallet indexer, cloud backup or multi-device receipt service.
- Basic authority/reserve filters do not guarantee token safety or protect against every market manipulation. Token-2022 extensions and arbitrary receiving mints are not enabled.
- Android secure storage reduces exposure; it does not make a rooted or compromised device trustworthy. Wallet authentication behavior belongs to the selected wallet.
- Physical two-phone NFC, native camera scanning, production-wallet cancellation/account switching/interruption, protected release signing and final hosted provider configuration remain acceptance gates.
- The optional waitlist remains closed until its CAPTCHA/email/origin configuration is supplied.

## Before production funds

Review transaction construction and executable route bounds independently, test adversarial backend/RPC responses and wallet lifecycle failures, perform dependency and Android release review, verify hosted settings and signing provenance, and complete the physical-device matrix in `checklist.md`. No production-readiness or external-audit claim should be made before that evidence exists.
