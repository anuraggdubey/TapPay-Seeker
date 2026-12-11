# TapPay repository audit and Solana migration plan

Reviewed 11 December 2026 against commit `b749b3e`.

This is a source audit and implementation proposal. No payment code, deployed service, database, contract, wallet, or funds were changed. Source inspection establishes the intended behavior of the checked-in code; it does not establish what is deployed or prove device behavior.

## 1. What the repository actually contains

TapPay is a native phone-to-phone payment application, with username and direct-address payments as additional entry points. NFC transports the recipient's payment request. The payer authorizes moving money on the blockchain. The recipient verifies settlement independently.

The README and newer product documents describe the future Seeker product. The executable mobile payment stack remains Monad/EVM. There are no Solana wallet, transaction, SPL, QR payment, Jupiter, or CoinGecko implementations in the inspected payment code or direct dependency manifests.

The repository has 412 tracked files at the reviewed commit. A targeted search for Monad, ethers, Hardhat, EIP-191, EIP-2612 and EVM payment RPC methods found 113 files, excluding lockfiles. This is an architectural migration, not a network URL replacement.

| Subsystem | Current implementation | Actual responsibility |
| --- | --- | --- |
| Mobile | React Native 0.87.1, React 19.2.3, TypeScript | Onboarding, home, tap, pay, receipt, history, account, network, settings |
| Android | Kotlin/Java custom reader and vendored HCE implementation | NFC Forum Type 4 NDEF exchange over ISO-DEP |
| Wallet | ethers v6, Keychain, device authentication | Generates/imports EVM secret; signs locally |
| Payments | TapPayLedger and MultiTokenLedger | Native MON or allowlisted ERC-20 transfers and session events |
| Rust gateway | Axum/Tokio, reqwest, WebSockets, optional Redis | EVM event indexing, push hints, username cache, optional relay infrastructure |
| Supabase | Postgres migrations 001–011 and Deno Edge Functions | Username ownership, exact lookup, cooldown, proofs, rate limits, encrypted recovery blobs, marketing waitlist |
| History | Local encrypted JSON, Keychain-held AES key | App-recorded transactions; not a full indexed wallet history |
| Website | Vite, React 18, GSAP, Lenis | Marketing, simulated product interactions, docs, download placeholder, waitlist confirmation |
| Delivery | GitHub Actions, Gradle, separate signing job, Dockerfile | Tests, unsigned Android build, protected release signing, Rust container build definition |

`src/config/chains.ts` lists Ethereum and Base, but the actual wallet provider and transfers remain bound to Monad configuration. The network screen describes those chains as upcoming/read-only. The registry is not proof that operational multichain routing exists.

## 2. Current user and payment flows

### Onboarding and account

`App.tsx` mounts ThemeProvider and WalletProvider and calls the mainnet-only network guard. Navigation gates entry on an initialized wallet and verified recovery backup.

`WalletSetupScreen.tsx`, `WalletContext.tsx`, `wallet.ts` and `utils/recovery.ts` implement wallet creation, 12-word phrase backup and verification, phrase restore, advanced raw-key import, locked-wallet handling, and optional username registration. One local wallet is allowed. Reads of signing secrets use phone authentication; secure storage requests hardware backing.

Home shows MON and AUSD, recent locally recorded payments, NFC availability, and send/receive entry points. WalletContext refreshes MON/AUSD balances on a timer while active. Account displays address, username claiming, and a temporarily revealed recovery phrase. Settings includes reset, optional passkey backup, network/RPC, theme, and sounds.

### NFC: receiver is the card; payer is the reader

This is the implementation in `hce.ts`, `nfcReader.ts`, `tapPayment.ts`, `ReceiveTapScreen.tsx`, and `SendTapScreen.tsx`:

1. Receiver opens Receive and optionally requests a specific token amount.
2. Receiver creates a random session nonce and expiry, snapshots the chain head, and starts an owned HCE lease.
3. HCE advertises `tappay://tap/<EVM-address>?s=<nonce>&amt=<amount>&tok=<symbol>&exp=<seconds>`; amount/token are optional.
4. Payer reads the NDEF request through the native reader, with a JS ISO-DEP fallback.
5. App validates address, rejects self-payment and expired sessions, and displays the recipient, amount, token, and fee.
6. Only after confirmation does the payer authenticate/sign and broadcast.
7. Native MON tap uses `wallet.sendPayment` through TapPayLedger. Token requests use `tokenTransfer.ts` and MultiTokenLedger.
8. The session nonce is hashed into the ledger event. Receiver matches session, recipient and, when requested, amount/token.
9. Receiver checks the actual receipt/log and corroborates it with another configured endpoint. A balance change or gateway notification is not settlement evidence.
10. Both sides record local history and open the receipt screen.

The NFC link need only survive the request read. Phones need internet for settlement. This is not offline money transfer or general acceptance at existing bank-card terminals.

The native implementation uses the standard NDEF application AID `D2760000850101`, CC file E103, and NDEF file E104. It has a 0x7FFF-byte data buffer and chunked reads. A payload above 255 bytes loses the single-read fast path; it is not automatically too large for this implementation. Test full encoded NDEF records and physical devices before deciding on a smaller request format.

Keep the HCE ownership leases, serialized native operations, cancellation guards, expiry cleanup, chunk bounds, error feedback, sounds, haptics, and confirm-before-sign behavior.

### Username and address payments

The Pay tab and send sheet route to `SendPaymentScreen.tsx`; `UsernamePayScreen.tsx` exists but is not registered in the inspected navigator.

The unified screen resolves an exact username through Supabase or accepts an EVM address, accepts a token amount, shows confirmation, and calls `crossBorder/transferService.ts` → `tokens/tokenTransfer.ts` → MultiTokenLedger. Permit support attempts a one-transaction EIP-2612 path; otherwise exact allowance approval/reset and payment are used. A direct-transfer fallback exists when MultiTokenLedger is absent.

"Cross-border" currently means an ordinary blockchain token transfer. It does not implement fiat payout, a bank integration, a bridge, an FX execution venue, or a swap.

`handleTrust.ts` warns about newly registered handles and handles now pointing at a different wallet. Keep those protections.

### Receipts and history

History is app-generated encrypted local storage, not a Supabase transactions table. Incoming tap payments are recorded while the receive session monitors them. Ordinary deposits or payments received while the app is closed are not generally reconstructed into a complete activity feed.

`history.ts` supports pending/confirmed/failed/dropped/cancelled, EVM nonces, replacement hashes, and cancellation hashes. `txReconcile.ts` looks up receipts and sender nonces. `wallet.ts` supports speed-up and cancel with same-nonce EVM replacements. Receipt timeout remains pending, which is a useful invariant to preserve.

`secureHistoryStore.ts` uses AES-GCM, random nonces, Keychain-held encryption key, wallet-bound associated data, serialized writes, and migration from older unscoped/plaintext storage. `walletHistory.ts` and related tests protect against cross-wallet late-read/write leakage.

## 3. Backend and database behavior

### Rust gateway

Routes in `backend/src/routes.rs`:

- `GET /health`, `GET /metrics`
- `GET /ws`
- `GET /v1/username/:handle`, `GET /v1/address/:address`
- `POST /v1/tx/optimistic`
- `POST /v1/relay/permit`

`indexer.rs` decodes PaymentLogged from both ledgers, uses `eth_subscribe` when configured, and HTTP `eth_getLogs` catch-up/polling otherwise. It handles subscription acknowledgements, disconnects, removed logs, bounded event deduplication, and 100-block query windows. Its scan cursor is process memory, not durable database persistence.

`hub.rs` routes per-recipient broadcast channels. `cache.rs` provides username hit/miss caching and rate limiting, using Redis or memory. `metrics.rs` exposes counters. Payment push is optional on mobile; the inspected client defaults to no configured stream URL. The mobile registry normally queries Supabase directly.

Optimistic push is disabled by default, verifies EVM transaction fields and ledger calldata, and sends a non-final hint. It must not be presented as payment success.

The permit relayer is also disabled by default. A worker function and signer abstraction exist, but `main.rs` does not start a submission worker loop. The default signer refuses signing. The existing contract charges `msg.sender`, so ordinary third-party gasless relay is explicitly rejected. Do not carry this subsystem into the Solana app or claim it works today.

### Supabase migrations

| Migration | Function | Migration implication |
| --- | --- | --- |
| 001 | Username table, uniques, indexes, chain 143 restriction | Replace active identity namespace and chain restriction |
| 002 | Username/waitlist format constraints, hardened writes, rate limits | EVM wallet-address regex must change |
| 003 | Waitlist limiter purge and optional pg_cron setup | Chain independent; preserve |
| 004 | Signed-function-only username writes | Preserve authorization boundary |
| 005 | Encrypted passkey recovery blobs and limiter | Legacy EVM backup, not an external Solana wallet backup |
| 006 | Single-use username proofs | Preserve with new canonical signature encoding/challenges |
| 007 | Username rate limiting | Preserve and namespace correctly |
| 008 | Exact forward/reverse lookup; revokes public table SELECT | Rewrite lookup predicates and address comparison |
| 009 | Waitlist double opt-in and subscriber view | Chain independent; preserve |
| 010 | Single-use passkey put/delete proofs | Preserve only for retained legacy recovery service |
| 011 | Released-handle cooldown and lookup with registration time | Change address constraints, lowercasing and triggers too |

`register-username` reconstructs a canonical message, verifies EIP-191, checks freshness, applies IP/wallet rate limits, consumes a proof, and registers/releases a chain-143 row. This must become a wallet-signed Ed25519 proof verified against the supplied Solana public key. The current verification callback returns a recovered address; Ed25519 verification instead checks signature bytes against an explicit public key.

The waitlist uses Turnstile, restricted writes, salted IP hashing and emailed single-use confirmation tokens. Keep it independent of the payment migration. `WaitlistPage` exists but is not routed in `web/src/App.tsx`; `/confirm` is routed.

Passkey recovery encrypts an EVM phrase/key using a passkey PRF-derived key. The relying-party ID ships empty, so the feature is unavailable until configured. With MWA, TapPay does not receive the connected wallet's seed; this code cannot back up that wallet. Remove its active UI/client dependency for a complete EVM removal. Preserve any existing recovery data through a deliberate retirement/export policy.

## 4. Problems in the existing migration documents

The direction in BUILD_PLAN and REQUIREMENTS is useful, but implementation must correct these points:

1. **NFC roles:** Technical Spec and website docs reverse the actual roles in several places. Preserve receiver HCE / payer reader.
2. **Replay semantics:** A memo/reference does not recreate a ledger's used-session mapping. Re-signing a new transfer can pay an invoice twice.
3. **Old ownership:** An EVM wallet/address cannot be converted into a Solana wallet/address by a SQL update. Retaining handles needs an ownership-linking procedure.
4. **Address case:** Solana addresses, mint IDs, transaction signatures, and base64 signature encodings must retain case. Lowercasing is spread through registry, history, AEAD associated data, trust comparisons, gateway cache/hub, proofs and SQL triggers.
5. **Cluster checks:** `getVersion`/`getSlot` only establish that an RPC answers; verify the expected cluster genesis hash as well. Do not infer cluster from URL text.
6. **Fiat math:** For an arbitrary token priced in USD, derive INR/USD as `USDC_INR / USDC_USD`; multiplying directly by USDC/INR assumes USDC is exactly $1. State any peg assumption rather than silently introducing it.
7. **Swap guarantee:** CoinGecko is a market-data source, not an executable quote or settlement service. A quoted token equivalent alone cannot guarantee merchant USDC proceeds.
8. **Authority rules:** Restrict unknown tokens using explicit policy; a universal rule blocking every mint with an authority would also conflict with issuer-managed stablecoins. Use exact mint/program allowlists for known assets, with separate issuer-risk disclosure.
9. **Devnet data:** Arbitrary devnet mints are not automatically priced by CoinGecko's Solana market data. Use explicit known-asset demo mapping and label valuation indicative; do not invent prices or pass off mock USDC as Circle-issued.
10. **Solana Pay server flow:** A transaction-request GET returns label/icon metadata; POST with the payer account returns the serialized transaction. The build plan's GET-transaction description is wrong. [Protocol reference](https://solana.com/developers/docs/tools/solana-pay/specification/version1).
11. **SDK consistency:** Choose one transaction representation and compatible wallet/token packages. Do not combine kit and legacy web3 transaction objects opportunistically.
12. **SDK/API freshness:** Recheck Jupiter and Solana Pay package APIs when implementing. The live Jupiter docs expose V2 order/execute and build/submit paths. [Jupiter reference](https://developers.jup.ag/docs/swap).
13. **Build prerequisites:** Checked-in Gradle uses min SDK 24 and compile/target SDK 36, unlike SDK-34 instructions. package.json requires Node >=22.11; old requirement.txt lists obsolete versions.
14. **Wallet ownership copy:** The site still describes TapPay-generated keys, local seed backup and Solidity settlement despite Solana branding. `FeatureSlider.tsx` even says `Solana devnet · TapPayLedger.sol`.
15. **Existing UI correctness:** `AccountInfoScreen.handleClaimUsername` can save a username locally without inspecting the returned registration error. Successful server ownership verification must be required in the new flow.
16. **Existing Tap-Ready integration mismatch:** `wallet.ts` calls `arm(signer, options)` and `consume({ ... })`, while `TapReadySessionManager` declares `arm(params)` and positional `consume(address, token, amount)`. This is a source-level mismatch, not a device-tested failure. The Solana replacement should remove this signer cache and add an explicit app type-check gate; Jest's transformed/mocked paths are not sufficient evidence of API compatibility.

## 5. Proposed Solana architecture

Keep the native product and transport; replace the chain-specific services with explicit modules:

```text
Merchant Receive: fiat amount -> invoice + reference -> NFC NDEF or QR
                                                        |
Payer: read/scan -> validate invoice -> prices/route -> confirm
                                                        |
                                            MWA wallet approval
                                                        |
                                  Solana transfer or atomic swap/payment
                                                        |
Merchant: reference lookup -> transaction verification -> receipt/history

Phone -> Rust gateway -> CoinGecko (market data)
                     -> optional Jupiter transaction construction
Phone -> Supabase Edge Functions -> username ownership and exact lookup
Phone -> local encrypted history, separated by cluster and account
```

Use an official Solana Mobile scaffold as the integration baseline described by the repository's Seeker requirements. Verify wallet connect/sign and native NFC module compatibility before moving the existing screens. Scaffold in a temporary/new directory, then integrate deliberately; do not overwrite `android/` and lose its custom modules, signing setup or tests. A wholesale Kotlin rewrite is unnecessary for this product.

For new transaction code, the official Mobile Wallet Adapter reference recommends `@solana/kit` with the matching protocol wrapper. If a critical pinned dependency requires web3.js v1, a consistently web3.js-based implementation is a valid alternative. Decide after a small Android compatibility spike. Kit code should use compatible token/system instruction clients; `@solana/spl-token` and `@solana/pay` compatibility must be checked rather than assumed. [MWA reference](https://docs.solanamobile.com/get-started/react-native/mobile-wallet-adapter).

### Wallet and account state

- Connect, authorize/reauthorize, choose account, disconnect/deauthorize using MWA. Seeker Connect is an optional device integration.
- Wallet app controls keys and authorization. TapPay stores public account state and securely persisted authorization state, never the wallet's private key.
- Replace create/import/phrase/backup gating with wallet connection and error recovery. Replace reset-wallet language with disconnect.
- An MWA authorization token is not a blanket spending authorization. Remove the Tap-Ready cached signer and its promise of skipping wallet approval.
- Bind every async task to account and cluster. Clear/invalidate scoped balances, username caches, invoices and subscriptions on switches.
- Wallet approval launches another activity; preserve the pending payment intent across app lifecycle transitions without keeping the NFC reader active.
- A wallet may broadcast through its own RPC. Update custom-RPC privacy language so it does not promise control over the wallet's broadcast route.

### Assets, precision and RPC

- Asset identity: `(cluster, mint, tokenProgram)`, with a distinct native-SOL representation. Symbol is display metadata only.
- SOL uses lamports; SPL tokens use mint-specific atomic units. Read/verify decimals and token program on-chain.
- Keep raw quantities as bigint/decimal strings and fiat input as integer minor units. Use decimal arithmetic and explicit rounding rules for quotes.
- Read all relevant token accounts for an owner; do not assume every holding is in one ATA. Build supported source-account transfers deliberately.
- Include idempotent recipient ATA creation where needed. Preview SOL fee, priority fee, and ATA rent separately from the token amount.
- Scope custom RPC settings by cluster and verify genesis identity. Align transaction lifetime and preflight commitment with the selected RPC/wallet path.
- Store the returned blockhash and `lastValidBlockHeight` with the attempt. Expiration is based on chain progress, not a fixed UI timeout. [Confirmation reference](https://solana.com/developers/cookbook/transactions/confirmation).

Circle's published Solana USDC mints, checked for this audit:

- Mainnet: `EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v`
- Devnet: `4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU`

Pin cluster-specific mint configuration and verify mint/program/decimals during implementation. [Circle address list](https://developers.circle.com/stablecoins/usdc-contract-addresses).

### Invoice and NFC/QR protocol

Create one canonical payment intent used by NFC, QR, username and address entry. Suggested fields:

```text
version, invoiceId, cluster, recipient, reference,
fiatCurrency, fiatAmountMinor, settlementMint, settlementAmountAtomic,
createdAt, expiresAt, quoteId
```

An amount-based merchant request fixes the merchant's USDC requirement for a bounded quote window. A plain address receive request remains a separate open-amount flow.

Use a random 32-byte Solana Pay reference per invoice. A memo may contain a non-sensitive identifier. For direct USDC use a standard Solana Pay transfer URL carrying recipient, mint, amount and reference. A standard transfer URL alone does not express every fiat, cluster, expiry and swap rule: resolve a versioned TapPay envelope or first-party invoice URL when those are required.

The same request must have identical meaning over NFC and QR. Add actual native QR rendering and scanning, camera permission handling, paste/link fallback, strict URL parsing, duplicate-parameter rejection and bounded lengths. `createQR` implementations that expect a DOM do not automatically render in React Native.

Expiry must be checked again after wallet interaction. Request expiry and a submitted transaction's lifetime are different: a merchant must still reconcile a legitimate late confirmation after the NFC screen expires. Persist pending intents so screen teardown does not erase payment evidence.

Do not fetch arbitrary URLs supplied by a tag from the backend; constrain invoice hosts and protect any transaction-request resolver against SSRF.

### Settlement and duplicate payment handling

For the first working merchant flow, send USDC directly on devnet. Native SOL and other direct SPL transfers can be explicit P2P/demo modes; those modes must show the asset actually received.

For merchant "pay with another token, receive USDC", add an executable swap and payment route. Prefer a single atomic transaction that sends USDC to the merchant and includes the invoice reference. A swap into the payer's USDC account followed later by a transfer can leave a completed swap and unpaid invoice.

Separate market value from execution. Quote maximum input, minimum merchant USDC, slippage, price impact, all fees, expiry and route availability. Where supported, an exact-output route fits a fixed USDC invoice; otherwise enforce a minimum net output covering the invoice or reject/requote. Verify the final merchant transfer, not just swap output returned to the customer.

Jupiter's assembled order transactions are not universally modifiable. If custom transfer/reference instructions are required, evaluate the documented build path and compatible routes. MWA's mandatory sign-and-send flow differs from a service requiring a signed transaction submitted back to its execute endpoint; choose the supported landing path explicitly. [Jupiter reference](https://developers.jup.ag/docs/swap), [MWA protocol](https://solana-mobile.github.io/mobile-wallet-adapter/spec/spec.html).

Validate built transactions before requesting wallet approval, including resolved address lookup tables, spend limits, fee payer, destination, mint, token program, reference and allowed instructions. Never approve hidden authority/delegate changes as part of a payment.

For reconciliation, discover signatures by the unique reference and verify the successful transaction's actual transfer instructions, balances, mint, token-account owner, amount, reference, cluster and required commitment. An account subscription is a wake-up hint. A memo string or a reported balance increase alone is insufficient.

Duplicate control has two different scopes:

- Client/backend controls: one active signing attempt, persisted attempts, unique `(cluster, signature)` settlement records and atomic invoice state transitions. Reconcile an uncertain attempt before creating a new one. Rebroadcasting identical signed bytes is different from rebuilding and signing a new payment.
- On-chain control: plain transfers and memos cannot reject every independently signed second payment for the same invoice. If that guarantee is required, implement a small Solana program with a consumed-invoice PDA and atomic transfer/settlement. This is an optional additional scope, not a line-for-line Solidity port.

A server database can prevent duplicate fulfillment and record an overpayment; it cannot reverse or universally prevent two direct on-chain transfers. Existing EVM replay protection is also per payer, not a global one-payment-per-invoice rule.

### Confirmation and history

Replace EVM receipt/nonce/replacement code with signature status, transaction error, selected commitment, expiry and reconciliation. Remove EVM speed-up/cancel buttons. Do not rebuild/re-sign while the previous attempt can still land.

Suggested new local record fields:

```text
version, chainFamily, cluster, walletAddress, invoiceId, reference,
signature, slot, direction, counterparty,
inputMint, inputAmountAtomic, inputDecimals,
settlementMint, settlementAmountAtomic, settlementDecimals,
fiatCurrency, fiatAmountMinor, priceTimestamp, quoteId,
feeLamports, status, createdAt, confirmedAt
```

Keep pending, confirmed/finalized as explicitly supported, failed, expired and unresolved outcomes distinct. A timeout/network failure stays unresolved. Recheck on startup, foreground and refresh; add an invoice watcher/indexer if payments must reconcile while the receiver app is closed.

Retain encrypted history and wallet isolation. Introduce versioned, case-sensitive account/cluster storage and AEAD contexts. Do not change old associated data in place and make ciphertext unreadable. Preserve historical fiat quotes; do not rewrite old receipts using today's price.

## 6. CoinGecko implementation

Keep the API key only in the backend's secret environment. Reuse Rust's HTTP, cache, limiter and metrics infrastructure rather than adding another server without need.

Proposed backend surface:

| Route | Responsibility |
| --- | --- |
| `GET /v1/prices?ids=solana,usd-coin&vs=inr,usd` | Listed-asset prices, update time, attribution, stale status |
| `GET /v1/tokens/:mint` | Token metadata, USD market price, pool/risk data, availability |
| `POST /v1/invoices` | Optional durable merchant invoice, bounded quote, authenticated merchant |
| `GET /v1/invoices/:id` | Scoped invoice request/status |
| `POST /v1/payment-quotes` | Later: executable supported-token-to-USDC route |

The latter three are proposed payment infrastructure; they do not exist today. Use signed merchant/session ownership and scoped read/stream authorization where invoice data is private. Server-held invoice/payment records need RLS/service-role boundaries, unique settlement keys and transactional state changes.

Upstream data:

- `/simple/price`: use coin IDs `solana` and `usd-coin`, INR/USD, and freshness fields. [Price reference](https://docs.coingecko.com/reference/simple-price).
- `/onchain/simple/networks/solana/token_price/{mints}`: USD prices; absent mints are unavailable, not zero. [On-chain price reference](https://docs.coingecko.com/reference/onchain-simple-price).
- `/onchain/networks/solana/tokens/{mint}/info` and token pools: metadata, risk signals and reserves. Confirm authoritative mint/program properties through RPC. [Token info reference](https://docs.coingecko.com/reference/token-info-contract-address).

Pricing relationships, before explicit decimal rounding:

```text
USDC required = merchant INR / USDC_INR
INR per USD = USDC_INR / USDC_USD
token INR = token USD * INR per USD
indicative token input = merchant INR / token INR
```

The last value is an estimate; the executable swap quote determines actual spend and merchant proceeds.

Batch prices, coalesce identical concurrent requests, bound cache cardinality, cache briefly according to upstream update cadence, apply backoff/Retry-After, and expose source timestamp/fetched time. Stale data may remain visible with a label, but expired prices cannot silently authorize a new fixed-fiat payment. Use an explicit quote TTL and re-confirm changed terms.

Do not implement an unrestricted proxy that burns API credits for arbitrary endpoints. Validate mint decoding, cap batches, allowlist fiat/IDs initially, and redact keys and sensitive URL paths from logs. The existing secret checker detects Supabase/JWT patterns; it is not a general CoinGecko key detector. Extend secret and built-artifact checks accordingly.

For unknown tokens, missing risk fields mean unknown, not safe. Treat authorities, holder concentration, liquidity, transfer fees/hooks and token extensions as policy inputs. Start with exact allowlisted SOL/USDC support and explicitly reject unsupported Token-2022 behavior. Pool reserves and metadata are not a guarantee of safety or executable liquidity.

Display price attribution near fiat figures and GeckoTerminal attribution with on-chain data, following the repository's cited attribution guide. API plan entitlements and live rate limits must be checked against the actual issued key; copied hackathon quotas are not executable configuration.

## 7. Username and legacy-data migration

Two cases must be resolved from deployment facts, not guessed from this copied repository:

- **Fresh Seeker environment with no users/data:** create a Solana-only baseline and test it independently. A migration squash is appropriate only for an explicitly new database.
- **Existing users/data:** add forward migrations. Preserve historical migration files and recovery records; never relabel an EVM address as Solana or delete the username table.

For existing users, reserve the handle and link the old owner to the new Solana address through a controlled migration proving control of both wallets, or an explicitly reviewed recovery procedure. Isolate any temporary EVM verification from the final Solana app. Old balances/funds do not migrate because the software changes networks.

Proposed active username representation: normalized handle, exact Solana public key, namespace/cluster policy, registration time, proof version and optional migration metadata. Decide whether handles are global across Solana clusters or cluster-specific; implement the same choice in unique keys, lookups, caches and signatures. Mainnet payments must never resolve a devnet-only test identity accidentally.

Rewrite all of these together:

- Migration 001 chain defaults/checks and wallet indexes.
- Migration 002 EVM wallet regex.
- Migration 008 exact lookup predicates and reverse-lookup lowercasing.
- Migration 011 previous-wallet regex and lowercase operations in cooldown triggers.
- Edge Function request validation, signed message and verification implementation.
- Mobile registry, handle-trust comparisons and cached username scope.
- Rust address validation, returned values, forward/reverse cache keys and WebSocket routing if retained.

Preserve lowercase/confusable normalization for usernames only. Validate public keys by base58 decoding to the correct byte length; a length regex alone is insufficient. Never lowercase Solana public keys or signatures. Version the signed message with action, exact public key, namespace, app domain, server-issued single-use nonce and expiry. Verify exact message bytes and retain atomic replay prevention/rate limits.

Back up and audit privately before rollout; test final permissions and old/new-client behavior in staging. Deploy schema and compatible functions before enabling the new app. Do not rerun old setup scripts against the migrated active schema.

## 8. File change and removal map

| Area | Files/groups | Required action |
| --- | --- | --- |
| Root/config | `App.tsx`, `src/config/{monad,chains,tokens,networkGuard,agora}.ts` | Replace EVM startup guard/config; remove Monad/Agora and inactive EVM chains from the Solana product |
| App configuration | `.env.example`, `scripts/babel-inline-app-config.js`, `babel.config.js`, Gradle config checks, build workflow | Add public cluster/RPC/gateway/mint configuration consistently; current Babel allowlist contains only Supabase names |
| Wallet | `wallet.ts`, `WalletContext.tsx`, navigation, WalletSetup | Replace local EVM signer with MWA account lifecycle and balances |
| Transfers | `tapPayment.ts`, `tokens/*`, `crossBorder/transferService.ts` | One Solana payment intent/build/verify service shared by all entry points |
| Pricing | `crossBorder/currencyConverter.ts`, confirm/home/receive UI | Replace static FX with backend price/quote data and explicit freshness |
| NFC | `hce.ts`, `nfcReader.ts`, `tapNfcNative.ts`, `utils/{apdu,type4Nfc,paymentSession}.ts` | Keep transport/lifecycle; replace request codec and chain-coupled imports |
| Android | Manifest, Type 4 classes, reader module, HCE preference bridge, MainActivity/MainApplication | Preserve vendored modules and registration; add wallet/link/QR integration and test release behavior |
| EVM-only services | `fanoutProvider.ts`, `nonceManager.ts`, `multiTokenLedger.ts`, `tapReadySession.ts` | Remove after callers migrate |
| Preflight/status | `preflightCache.ts`, `txReconcile.ts`, receipt and balance APIs | Replace gas/permit/nonces with Solana simulation/fees/lifetime/status |
| Identity | `registry.ts`, `usernameAuth.ts`, `handleTrust.ts`, matching Edge Function/SQL | Exact Solana keys, Ed25519 proofs, safe handle transition |
| History | `history.ts`, `walletHistory.ts`, `secureHistoryStore.ts` | Versioned Solana records and case-sensitive account+cluster encryption contexts |
| Recovery | `passkeyRecovery/**`, recovery utils/config/screen, setup/account/settings imports | Remove from active Solana wallet flow; preserve legacy recovery access/data as required |
| UI | All screens, ConfirmPaymentModal, InsufficientBalanceModal, WalletCardStack, token icons | SOL/USDC amounts, mint identity, INR, approval, quotes, errors, attribution, QR, accurate network labels |
| Rust | `config.rs`, `main.rs`, `routes.rs`, `indexer.rs`, `hub.rs`, `cache.rs`, `metrics.rs`, crate/env/Docker/load tests | Remove EVM relay/indexer/calldata; add pricing and optional reference-based verification/indexing; retain generic infrastructure |
| Solidity | `contracts/**`, `hardhat.config.js`, `test/**` | Remove from active project after replacements work; no Solidity deployment in Solana delivery |
| EVM scripts | deploy/deploy-mainnet/deployMultiTokenLedger, mintMockTokens, checkBalance/checkMonBalance/check-mainnet | Remove/replace with cluster-aware devnet funding and smoke tools |
| Dependencies | Root package/lock and Cargo/lock | Remove ethers/shims/Hardhat/OpenZeppelin and unused EVM crypto; add compatible pinned Solana/wallet/QR/decimal dependencies |
| Website/docs | README, docs, DocsPage, FeatureSlider, simulators, screenshots/video, download links | Correct claims and NFC roles; align with actual implemented and demonstrated behavior |
| Tests/pipeline | Jest setup/mocks/tests, Hardhat gates, Rust tests, Supabase SQL/Edge tests, Android JVM tests | Replace chain-specific tests and preserve behavioral invariants; remove obsolete deployment gates |

Removing the backend's EVM code also means updating exports in `backend/src/lib.rs`, health response fields, metrics, k6 fixtures and integration tests. Do not merely stop spawning the old indexer and leave Monad configuration in the deliverable.

Keep `react-native-keychain` for authorization state/history even after removing the signing key. Keep cryptographic randomness for references and encryption. Replace ethers UTF-8/base64/random utility use with supported explicit utilities; deleting its payment imports is not enough to uninstall it.

Historical database migrations and old encrypted user data may intentionally retain EVM identifiers during a production upgrade. Complete removal from active runtime/dependencies is different from erasing historical evidence. Deleting repository contracts also does not erase immutable deployed contracts or move funds.

## 9. CI, release and verification

Current CI runs Hardhat compile/tests, Jest, ESLint, secret checks, Deno Edge Function tests, SQL migration/permission tests on Postgres 16, rollout smoke tests, and separate Rust fmt/clippy/tests. The Android workflow duplicates contract/Jest gates, runs JVM tests and builds an unsigned release. A separate environment-protected job signs the artifact without checking out application code. Preserve that signing boundary.

The Android build currently waits for `contracts` and `jest`, not all lint/Supabase/Rust jobs. There is no dedicated website build job in the inspected workflows. The current root TypeScript config includes website and Edge Function files; add explicit app/web/server type-check targets instead of assuming one root check covers every runtime correctly.

After migration:

1. Replace Hardhat jobs and `needs` dependencies with relevant Solana tests; add compatible type checks and website build.
2. Add env validation for cluster, mint and gateway; do not inline server secrets.
3. Retain Deno/Postgres role, proof, cooldown and migration-order tests with Solana fixtures.
4. Retain Android Type 4 bounds, HCE ownership and reader tests; add wallet activity and QR lifecycle checks.
5. Keep Rust fmt/clippy/tests, test the Docker build, and add price-provider failure/cache/rate-limit tests.
6. Inspect the built JS/native resources for secrets and obsolete payment configuration. Validate the signed release on devices; a source scan alone cannot establish APK contents.
7. Publish an APK/demo link only when that artifact exists and works. No publishing or live infrastructure changes were performed by this audit.

`MainActivity.kt` sets `FLAG_SECURE` for non-debuggable builds, preventing screenshots and screen recordings of the release app. Account for this when planning submission media: use an explicitly identified development/demo capture and separately verify installation and behavior of the signed release. Do not silently weaken the existing secret-screen protection to obtain a video.

Behavioral tests must cover:

- Wallet rejection, revoked auth, no wallet installed, account/cluster changes and app background/foreground.
- Address/mint/signature case preservation, exact key decoding, decimal boundaries and integer rounding.
- Wrong cluster/mint/program/recipient/reference/amount, malformed or expired NFC/QR requests, duplicate parameters.
- No signing before confirmation and re-confirmation after quote changes.
- ATA absent/present, insufficient SOL for rent/fee, token balance errors and unsupported token extensions.
- Price 429, timeout, missing mint, stale quote, mismatched plan/endpoint and unavailable liquidity.
- Broadcast response lost, late confirmation, blockhash expiry, duplicate taps, concurrent attempts and crash/restart reconciliation.
- Receiver ignores unrelated deposits, fake push hints and memo-only transactions.
- Encrypted history isolation by exact account and cluster, including late asynchronous writes.
- Forged/replayed username proofs, conflicting claims, cooldown and old-owner migration.
- Mainnet swap output reaches the merchant atomically with the required minimum, or nothing settles.

Emulator/Fake Wallet testing exercises wallet integration. Actual NFC validation requires two physical NFC/HCE-capable Android devices. Test the release build as well as debug.

## 10. Recommended implementation sequence

| Stage | Deliverable | Exit condition |
| --- | --- | --- |
| 1 | Architecture decisions and compatibility spike | Official mobile baseline connects/signs with Fake Wallet; existing native modules can be retained |
| 2 | Solana account, cluster, assets and direct USDC payment | Devnet payment confirmed and transaction contents verified; no local EVM key needed |
| 3 | Rust CoinGecko proxy and decimal quote service | INR invoice and fresh USDC amount shown with attribution; outage behavior tested |
| 4 | Shared invoice protocol, NFC and QR | Two physical devices exchange and settle the same intent; no false receiver success |
| 5 | Identity, history and account/settings migration | Signed username flow, correct storage scope, reconnect/restart behavior and existing-data policy verified |
| 6 | Full Monad/EVM removal | Active code/dependency/config/CI scan has no unexplained old-chain references; app/site/backend checks pass |
| 7 | Broader token-to-USDC settlement | Supported executable mainnet route settles atomically; unsupported/no-route cases fail clearly |
| 8 | Release and documentation | Signed installable APK, accurate screenshots/demo/setup, real-device acceptance |

Stages 1–6 establish the replacement. Stage 7 is a distinct settlement feature required before claiming customers can pay arbitrary supported tokens while merchants always receive USDC.

Decisions to settle before implementation: whether this is a fresh or existing-data deployment; whether on-chain invoice deduplication is required; whether the first release is devnet USDC or includes mainnet swaps; and whether username scope is global or per cluster. These change schema/protocol guarantees and cannot be decided by renaming Monad variables.

## 11. Audit coverage and limits

Read the repository README, backend README, all text documents in `docs/`, all four workflow definitions and PR template; traced mobile config/wallet/payment/NFC/identity/history/recovery flows, native Type 4 reader/card implementation, Solidity payment/name contracts, Rust gateway modules, Supabase migrations and Edge Function handlers, website routes/docs/simulators/config, deployment/build scripts and relevant regression tests. Presentation styling and media were inventoried where relevant; the existing demo video was not executed as proof of the proposed Solana flow.

Local git history confirms the latest commit documents the port and retargets landing copy. The working tree was initially clean. `node scripts/check-committed-secrets.js` passed for its existing Supabase/JWT patterns. Root and website `node_modules` were absent; Jest, lint, Hardhat, web build, Rust, SQL/Deno and Android/device suites were not run as part of this source-only audit. No deployed Supabase schema, chain contract bytecode, service configuration or live payment was inspected. A passing build or end-to-end payment is not claimed.
