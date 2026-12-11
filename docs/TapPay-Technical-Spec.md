# TapPay Solana architecture

The Android React Native application is the payment product. The Vite site explains it and retains the waitlist. There is no WebView payment wrapper.

```mermaid
sequenceDiagram
  participant R as Recipient Android
  participant P as Payer Android
  participant W as Solana wallet (MWA)
  participant G as Market gateway
  participant S as Solana RPC
  R->>G: Fresh USDC/INR price
  R->>R: INR to exact USDC, unique reference, expiry
  R->>P: NFC HCE or QR Solana Pay URL
  P->>P: Validate cluster, reference, amount and expiry
  opt Mainnet token checkout
    P->>G: Token checks and Jupiter build route
    G-->>P: Exact input / minimum USDC route
  end
  P->>S: Build, estimate fee/rent, simulate
  P->>P: Review; persist pending intent encrypted
  P->>W: Authorize expected account, sign and send
  W->>S: Broadcast transaction
  P->>S: Confirm and verify actual transfer
  R->>S: Find reference and verify actual transfer
  P->>P: Store verified receipt
  R->>R: Store verified receipt
```

## Boundaries

`wallet.ts` stores MWA authorization in Keychain; it never stores private keys. `connection.ts` pins the RPC genesis hash to the build cluster. `solanaTransactions.ts` validates classic token accounts, builds custom-program payments and checks settlement CPI instructions and recipient net credit. `tapPayment.ts` handles intent expiry, simulation, durable submission and reference recovery. A lost wallet response remains pending until checked after the transaction validity window. The deployed Anchor program creates a permanent payer/reference receipt atomically with the transfer and any required recipient ATA. It rejects reuse by that payer across assets, amounts and recipients. This is payer-scoped replay protection, not a global invoice lock. See [ANCHOR_PROGRAM.md](ANCHOR_PROGRAM.md).

`swapPayment.ts` accepts only mainnet USDC settlement, classic SPL input, acceptable CoinGecko market data, a known Jupiter program, constrained setup/cleanup and no unrelated route instructions. Token input is exact-in; output above the merchant amount remains with the payer. The swap and merchant transfer share a transaction and roll back together. The configured quote service remains a trusted route source; real-provider mainnet acceptance is a separate release gate.

Native `TapNfcReaderModule.kt` reads ISO-DEP/Type 4 NDEF with short-APDU chunking; vendored `CardService` and `NFCTagType4` implement HCE. JS receiver leases own lifecycle cleanup. MWA opens a wallet app, so recipient HCE intentionally stops if its app backgrounds. QR uses the same encoded request.

The market gateway exists as a hosted Deno Edge Function and optional Rust/Axum process. Both keep provider keys server-side, batch/cache fixed prices, limit traffic, enforce freshness, reject unknown-risk tokens and disallow devnet swaps. Supabase stores identity/challenges/cooldowns, not payment custody or wallet recovery. Public exact lookup RPCs expose no table enumeration. Device history is AES-GCM encrypted with scope as authenticated data.

## Limits

Confirmation uses confirmed commitment; it is not finalized irreversibility. Incoming expired requests are reconciled for 24 hours while the owning account is connected. Verified program receipts support bounded on-chain history recovery after reinstall; local metadata and older direct-transfer history can still be lost. History is not a full wallet indexer. Changing RPC requires HTTPS and the expected genesis hash. This Android build rejects mainnet; the mainnet swap path shown above is deferred. Physical NFC, production-wallet behavior and a protected signed release install remain acceptance gates. See [NATIVE_ACCEPTANCE.md](NATIVE_ACCEPTANCE.md).
