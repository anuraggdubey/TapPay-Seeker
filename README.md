<img src="web/public/tappay-wordmark.svg" alt="TapPay" width="185" />

# TapPay Seeker

Native Android payments on Solana. Create or import a protected wallet, pay by NFC, QR, username or address, and review the recipient, amount and fee before approving a payment.

**Current Android build: 1.0.3 · Solana devnet.** Recent updates include a compact monochrome UI, multiple saved wallets, recovery for the selected passkey, personal payment QRs and a native Android QR scanner. Physical camera, native passkey-provider and two-phone NFC acceptance remain pending. This is not a production release.

## UI previews

The supplied design references for the refreshed UI appear below at compact sizes. These are design previews, not captures of the 1.0.2 APK. Select an image to view it larger.

| Welcome | Import wallet | Home | Send options |
| :---: | :---: | :---: | :---: |
| <a href="docs/screenshots/ui/welcome.png"><img src="docs/screenshots/ui/welcome.png" alt="Welcome and biometric entry" width="160" /></a> | <a href="docs/screenshots/ui/import-wallet.png"><img src="docs/screenshots/ui/import-wallet.png" alt="Wallet import options" width="160" /></a> | <a href="docs/screenshots/ui/home.png"><img src="docs/screenshots/ui/home.png" alt="Balance and frequent recipients" width="160" /></a> | <a href="docs/screenshots/ui/send-options.png"><img src="docs/screenshots/ui/send-options.png" alt="NFC, username, address and QR send options" width="160" /></a> |

| Payment assets | Receipt | History | About |
| :---: | :---: | :---: | :---: |
| <a href="docs/screenshots/ui/payment-assets.png"><img src="docs/screenshots/ui/payment-assets.png" alt="Payment asset selection design" width="160" /></a> | <a href="docs/screenshots/ui/receipt.png"><img src="docs/screenshots/ui/receipt.png" alt="Transaction receipt design" width="160" /></a> | <a href="docs/screenshots/ui/history.png"><img src="docs/screenshots/ui/history.png" alt="Transaction history design" width="160" /></a> | <a href="docs/screenshots/ui/about.png"><img src="docs/screenshots/ui/about.png" alt="About TapPay design" width="160" /></a> |

The Swiss T mark stays unboxed in the app and website. Brand reference:

<a href="docs/screenshots/tappay-branding.png"><img src="docs/screenshots/tappay-branding.png" alt="TapPay Swiss T logo reference sheet" width="240" /></a>

The previews illustrate the design direction. The devnet app currently enables SOL and Circle devnet USDC; other assets remain unavailable until configured.

## Wallets and recovery

- Create a 24-word Solana wallet or import an English BIP39 phrase / 64-byte Solana secret key. Compare the derived address before import. External Android wallets can connect through Mobile Wallet Adapter.
- Biometric or device-lock authentication opens the selected protected account. Saved wallet choices show the current @username alongside the address, with an address-only fallback when no name is available. Logout preserves saved wallets and account-specific encrypted history.
- Newly created wallets are prompted to create a username only after a successful lookup confirms they have none. Existing usernames suppress the prompt; an unavailable lookup is never interpreted as a missing username. Choose Later to dismiss the prompt and use Account Info when ready.
- A passkey restores its matching wallet only when its encrypted backup is available. A credential visible in the system chooser does not prove that the wallet backup was uploaded. A missing backup requires the recovery phrase or private key.
- Online backup is marked verified only after upload and decrypted readback. Device-only backup does not survive uninstall. Keep your recovery phrase and access to your synced passkey provider.
- Each account has its own payment QR. Timed requests retain their amount, asset, network and expiry checks. Payments require review and approval.

The Android scanner uses a dedicated CameraX activity with a bundled ML Kit QR reader. Preview and analysis share the activity lifecycle; closing the scanner releases its camera outputs. Camera contention is reported only for actual camera-busy errors. Other startup failures retain their own diagnostic codes. iOS retains its separate camera implementation.

## Run locally

Requires Node 24+, npm, JDK 17, Android SDK 36 and NDK 27.1.12297006. Rust is needed only for the optional gateway or on-chain tooling.

```sh
npm ci
cp .env.example .env
npm start
# In another terminal:
npm run android
```

Set public client values in root `.env`: `TAPPAY_SUPABASE_URL`, `TAPPAY_SUPABASE_ANON_KEY` and an HTTPS `PRICE_PROXY_URL`. Use the configured project's legacy anon JWT for hosted gateway requests. Restart Metro with `--reset-cache` after configuration changes. Provider secrets and service-role keys belong on the server; client values are embedded in the APK.

The optional Rust pricing gateway runs with `cargo run --manifest-path backend/Cargo.toml`, using `backend/.env` based on its example. For local Android testing, `adb reverse tcp:8080 tcp:8080` connects the phone to that gateway. Release pricing requires HTTPS.

For the website:

```sh
npm ci --prefix web
npm run web:dev
npm run web:build
```

## Payments and services

SOL and classic SPL payments use the TapPay Anchor program on **devnet**. Funds transfer directly between wallets; the program records a permanent payer/reference receipt and rejects expired or repeated payments. Confirmation verifies the program receipt and the successful transfer, recipient and exact credited amount. A reference alone is not settlement evidence.

[Deployed devnet program](https://explorer.solana.com/address/8XC7SEseRBVien2uGqvW8sEGLBW6FW5n3iQdqGTLNfwD?cluster=devnet) · [Deployment evidence](onchain/deployments/live-checks.json)

CoinGecko prices are fetched server-side, cached with source timestamps and checked for freshness. INR requests convert to an explicit USDC amount for review. Supabase functions handle wallet-signed usernames and encrypted passkey backups; recovery ciphertext is bound to the exact credential, address, cluster and stable domain. Preserve `tappay-seeker.vercel.app` and its Android release signing association.

History is encrypted per account and cluster. RPC sync progressively recovers verified receipts and ordinary SOL/SPL activity; pruning, rate limits and missing token-account discovery can limit coverage. Mainnet checkout remains deferred.

## Repository layout

| Path | Purpose |
| --- | --- |
| `src/` | Native app screens, components and services |
| `android/`, `ios/` | Native platform projects |
| `web/` | Website and interactive product previews |
| `onchain/` | Solana program, canonical IDL and deployment records |
| `supabase/` | Hosted functions, migrations and database tests |
| `backend/` | Optional standalone Rust pricing gateway |
| `tests/unit/`, `tests/protocol/` | App, protocol and settlement tests |
| `scripts/` | Build, verification and local cleanup tooling |
| `docs/screenshots/` | README images and historical captures |

Private settings, `.secrets/`, `.scratchpad/`, editor files, dependencies, APKs and generated output are ignored. Working documentation stays local and ignored. Application source, native projects, tests and template license/provenance remain versioned.

```sh
npm run clean:local           # Dry run
npm run clean:local -- -Apply
```

The cleanup script checks paths and key backups and deletes only recognized generated files. Keep signing identities and wallet backups in `.secrets/`.

## Verification

```sh
npm run typecheck
npm test
npm run test:protocol
npm run lint
npm run check:chain
npm run check:secrets
npm run web:build
```

The 1.0.3 update passed 91 app tests and three focused native scanner tests. Coverage includes camera cancellation, late results, validated scan/paste, account-specific username labels, and avoiding prompts for named wallets or failed lookups. The existing 29 protocol tests pass. Automated tests do not establish physical-device acceptance or an independent security audit. Remaining release gates are tracked in [checklist.md](checklist.md).

## Release builds

Signing requires a protected keystore and `TAPPAY_KEYSTORE_FILE`, `TAPPAY_KEYSTORE_PASSWORD`, `TAPPAY_KEY_ALIAS` and `TAPPAY_KEY_PASSWORD`. CI isolates unsigned compilation from protected signing. Release builds never fall back to the public debug key. Keep a secure, owner-controlled signing-key backup.

To build unsigned output for separate signing:

```sh
cd android
./gradlew assembleRelease -PtappayUnsignedRelease
```

Unsigned output is not installable until signed. Windows maintainers with the existing protected local identity can use `scripts/sign-android-release.ps1`; preserve that identity for updates. Release builds block screen capture with Android `FLAG_SECURE`.

The native shell adapts the official Solana Mobile template; its retained [license and reference files](docs/solana-mobile-template/) document provenance. It is not the generated Expo app running unchanged.
