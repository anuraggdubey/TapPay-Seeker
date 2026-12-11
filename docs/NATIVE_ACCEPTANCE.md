# Native acceptance record

Updated 11 December 2026. This record distinguishes observed packaged-app behavior
from automated tests, CLI transactions and physical-device acceptance.

## Artifact and environment

- Source: PR #2 merge `ca3a038d2ab7a9c7aefa79f24e2a8bac47572211` plus the
  Android Buffer correction in `src/services/paymentProgram.ts`.
- Verified source SHA-256: `1e2ef3353075fd6c871f0c7585601c2e528209857ea24b2f5f43ea2cfcbb8d8a`.
- Local review APK: `.scratchpad/tappay-devnet-review-fixed.apk`.
- SHA-256: `0848bd5f3cd3d76785a6e994ffa70d3c6485c56de262041edc979bd955ae3217`.
- Release-mode APK with the public development certificate; production signing
  acceptance remains separate. `FLAG_SECURE` remains enabled.
- Android API 36 x86_64 emulator, `emulator-5580`, official Fake Wallet.
- Devnet program: `8XC7SEseRBVien2uGqvW8sEGLBW6FW5n3iQdqGTLNfwD`.
- Only the emulator is available. No physical NFC or production-wallet result
  may be inferred from these checks.

## Packaged walkthrough

| Check | Required evidence | Result |
| --- | --- | --- |
| Install exact review artifact | APK hash, successful installation, original native hierarchy | Passed |
| MWA program payment | Explicit review, actual devnet broadcast, successful program instruction/CPI and permanent receipt | Passed, two 0.001 SOL payments |
| Hosted INR request | Native INR input, fresh hosted quote, exact Circle devnet USDC amount and attribution | Passed, INR 100 → 1.082955 USDC |
| Receipt persistence | Same verified receipt after force-stop/relaunch | Passed, first payment |
| Fresh-install recovery | Uninstall TapPay, reinstall identical APK, reconnect same wallet, recover exact verified program payment | Passed, seeded test account and second payment |

## Observed evidence

The initial APK failed before wallet approval with `undefined is not a function`
in `programPaymentInstruction`: a discriminator subarray lacked Buffer's `copy`.
Both receipt discriminator comparisons also assumed Buffer methods on subarrays.
The fix explicitly wraps these slices as Buffers. Two regression tests exercise
the npm Buffer package with Hermes subarray behavior, covering SOL/SPL encoding,
receipt decoding/verification and forged discriminators. The corrected source
passed `program:verify` (17 compiled Anchor, 19 protocol, 44 Jest tests,
TypeScript, Clippy, IDL, chain/secrets and production JS); release/JVM build
completed successfully and ESLint reported zero errors. The ELF is unchanged.

- First native payment: [3cB4WB…b2Syn](https://explorer.solana.com/tx/3cB4WBjXcAGazUS4ZpnugkScz7dwuTyrLSBRnNELXDqAWZjetWtGdQh3ZHLwjnbinpzEvKjbXq2h2aKumpJb2Syn?cluster=devnet),
  payer `FRjeBeKVBdUNcsfRRWzE64EyHDVjXv2v6tXehrNku5Qz`.
  After force-stop/relaunch, History reopened the matching successful receipt.
- Stable-account payment: [3MwcZD…ptHiH](https://explorer.solana.com/tx/3MwcZDCCq4mX3hrVp6XT31TmgXPBHytJGGN6uu3BpDmkj46LbQWhDxMPuhh9bfZCHGHpkewZxNYSqbP3tAoptHiH?cluster=devnet),
  payer `43WGVuL7Gxp4fjLjs5oj3gv8NXfypmiDtuuN7GAwJdUS`.
  After a full uninstall/reinstall and fresh MWA authorization to that same
  account, History recovered exactly this 0.001 SOL payment and reopened the
  matching signature, recipient and amount without restoring local app data.
- Both transactions independently passed RPC receipt/CPI/net-credit checks and
  replay-rejection simulation via `scripts/program-live-check.ts`. Exact
  references and receipt PDAs are in `onchain/deployments/live-checks.json`.
- The native INR editor displayed `Requesting 1.082955 USDC (INR 100)` and
  `Price data provided by CoinGecko`. At `2026-12-11T11:04:24.671Z` the hosted
  gateway returned fresh, non-stale USDC/INR `92.34`, timestamp
  `1796987053000`; upward six-decimal conversion matches the native request.
  Its QR modal opened. This proves request generation, not USDC settlement,
  physical camera decoding or NFC transmission.

Fake Wallet defaults to **ephemeral accounts per new connection**. A first
reinstall correctly connected a different address and showed no old payments.
For the meaningful same-account recovery test, its built-in Generate seed mode
was used with derivation `m/44'/501'/0'/0'`. The seed stays in the isolated test
wallet; no seed/private key is included in this record. Use only devnet funds.

One wallet broadcast was rejected with `Blockhash not found`; the app displayed
an error, kept an unconfirmed record and later showed it expired. A new request
and new review succeeded. No rejected attempt was counted as a payment.

The old `.scratchpad/android-ui.py` helper can read stale XML when `uiautomator`
prints an idle-state error while exiting successfully. Do not use that output as
new evidence. A local, separately installed instrumentation probe reads the
current accessibility root without waiting for continuous UI animations to stop.
It does not modify TapPay or bypass screenshot protection. Probe/build files and
raw captures are ignored under `.scratchpad/`.

## Physical-device matrix

Record phone model, Android version, wallet/version, APK hash, certificate
fingerprint, UTC timestamp, expected/actual result and devnet transaction links
for every row. Use isolated devnet accounts and test funds.

| Scenario | Expected behavior | Status |
| --- | --- | --- |
| Receiver HCE / payer NFC reader; reverse phone roles | Complete request read, exact review and one verified program payment | Needs two phones |
| Full-size NDEF request and short-APDU chunking | Complete request without truncation or duplicate submission | Needs two phones |
| Phones separated after request read | Internet settlement continues; NFC is no longer required | Needs two phones |
| NFC disabled/unsupported; reconnect/restart | Clear fallback to QR; clean transport ownership and no stale session | Needs phones |
| Camera QR, denied permission, malformed/expired/wrong-network QR | Valid request opens once; invalid request cannot sign | Needs camera test |
| Production MWA wallet / Seeker account | Correct account and devnet chain, explicit amount/recipient/fee/rent review | Needs production wallet |
| Reject authorization/signature; switch/revoke account | No silent account change or payment; clear reconnect/review path | Needs production wallet |
| Background receiver or expire request | HCE lease ends; old request cannot be newly approved after expiry | Needs phones |
| Kill payer during wallet handoff / lose broadcast response | Pending intent reconciles; retry cannot duplicate payer/reference | Needs production wallet |
| Protected signed install and identity association | Expected certificate, domain association and wallet verification | Needs signing/domain setup |

## Open release dependencies

The private repository's current GitHub plan rejected required-reviewer
environment protection (HTTP 422). No production key or signing secrets have
been provisioned. See [RELEASE_SIGNING.md](RELEASE_SIGNING.md).

An external reviewer must independently assess payment, identity, storage,
Android and dependency boundaries. See [SECURITY_REVIEW.md](SECURITY_REVIEW.md).
Passing this walkthrough does not close that gate.
