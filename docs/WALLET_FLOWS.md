# Wallet and payment flows

## 12 December 2026 update

- The biometric entry point offers protected accounts saved on this installation,
  plus the system's saved-passkey chooser. Unlocking a device account authenticates
  and verifies the selected address. Restoring a passkey looks up its exact
  credential ID, decrypts its encrypted backup, and verifies the derived address
  before activating that wallet. Other protected accounts remain saved separately.
- Reinstalling removes device wallet data. A synced passkey can restore its wallet
  only when its encrypted online backup is available. Seeing a credential in the
  system chooser does not establish that the encrypted wallet backup was uploaded.
  A missing backup offers phrase/private-key import and never opens another wallet.
- Setup retains a PRF-encrypted device copy before upload and marks online recovery
  verified only after successful upload and decrypted readback. Failed upload is
  explicitly shown as device-only, with retry using the same credential. Device-only
  copies do not survive uninstall; keep the recovery phrase.
- Each active wallet has a stable account QR. Scanning one opens amount and asset
  entry with a fresh payment reference. Timed payment requests retain their strict
  amount, token, expiry and network checks. Camera permission recovery and manual
  paste are available on the dedicated scanner screen.

Automated tests cover both selected passkeys after empty local storage, missing and
mismatched backup rejection, upload retry/offline ciphertext recovery, preservation
of multiple protected accounts, QR parsing, duplicate camera frames and denied
camera permission. These checks do not establish that the user's two existing
credentials have hosted backups or that native provider PRF works on their phone.

### Scanner startup fix (Android 1.0.2)

VisionCamera 4.7.3 initializes CameraX asynchronously but can export an empty
device list before initialization completes. The version-checked postinstall patch
in `scripts/patch-vision-camera.js` publishes readiness and exposes an awaited
fresh-device query. The scanner uses that query after permission is granted,
shows startup progress, prefers a simple rear camera, and falls back to an
available front/external camera. Retry and return from Settings rediscover devices
and remount failed sessions. Camera discovery has a ten-second native timeout.
Regression tests cover late discovery, denied permission, retry, front-only devices,
return from Settings and duplicate scan frames. Physical-camera acceptance remains
pending when no Android device is connected.

Updated 11 December 2026. This supersedes the earlier MWA-only recovery scope.
The user explicitly requested native wallet creation/import and backed-up passkey
recovery. Devnet-only restrictions and the original screen styling are preserved.

## Implemented behavior

| Flow | Behavior and verification |
| --- | --- |
| Create | Generate 24 English BIP39 words, acknowledge phrase backup, confirm derived address, store with authenticated native Keychain. Pure derivation and authenticated-storage tests pass. |
| Import | Valid English BIP39, optional BIP39 passphrase, hardened Solana derivation path, 64-byte base58 or JSON Solana keypair. Phantom account-1 fixture matches exactly. Preview the address before import. An Ethereum raw private key cannot restore an Ethereum account on Solana. |
| Login/logout | Embedded wallets start locked. Native biometric/device-lock authentication unlocks the same account. Logout preserves protected keys and account/cluster-encrypted history. Account changes reset navigation. Tests cover logout/login and signing cancellation. |
| Username | Debounced exact database lookup, wallet-signed atomic claim with cooldown checks, exact-address reverse lookup and stale-search cancellation. A lookup never promises that a racing claim will succeed. |
| Device biometrics | Recovery settings opens Android enrollment. Supported fingerprint/face or device screen lock protects native key access. TapPay never receives fingerprint templates. |
| Recovery backup | Discoverable passkey, required user verification, 32-byte PRF output, HKDF-SHA256, AES-256-GCM. AAD binds exact wallet, credential, cluster and stable domain. Confirm retrieval and durable encrypted upload before showing linked. Provider without PRF fails closed. |
| Recover | Retrieve the same passkey from its provider, decrypt the backup and validate the derived address. Same-account recovery can replace an invalidated local key atomically. Unrelated wallets cannot be overwritten implicitly. |
| Pay | NFC/QR/username/address use the existing verified Anchor program, explicit recipient/amount/fee review, native key authentication or MWA approval, deadline recheck and preflight. Physical NFC is still unverified. |
| Receipt | Sent/received follows the viewing wallet. Show both parties, full addresses/hash, available usernames, request reference, method and cluster-correct Explorer link. Fresh confirmations trigger tick animation, sound and optional offline speech; opening an old receipt does not announce a new payment. UI tests cover incoming direction and celebration. |
| History | Keep encrypted history across logout. Recover verified program receipts and ordinary successful SOL/SPL/Token-2022 transfers, including deposits to discovered token accounts. Deduplicate by transaction, exact amount, asset, direction and counterparty. Manual refresh progresses backfill. |

## Recovery service and domain

Project `uedgoapztnatmathfzbf` has migration
`20261211112522_solana_passkey_recovery.sql` and hosted `passkey-recovery` v1.
Direct client table access is denied. Upload/deletion require an exact, expiring,
single-use Ed25519 ownership proof. Reads use opaque credential IDs and return
ciphertext only. Server-side rate limits and expired challenge cleanup apply.

All 41 Edge Function tests and the rolled-back SQL recovery checks passed. A live
HTTPS test generated an isolated ephemeral wallet and synthetic PRF, tested signed
upload, tampered/replayed proof rejection, exact encrypted readback and deletion.
This verifies service/cryptography behavior, **not** native provider PRF support.

Stable RP: `tappay-seeker.vercel.app`. The owner-approved local release certificate
is live in its Digital Asset Links JSON (HTTP 200, JSON, no redirect). See
[release signing](RELEASE_SIGNING.md) for fingerprint and backup requirements.
Keep access to the domain, provider account, synced passkey and a phrase backup.
Biometric enrollment alone cannot recover a wallet on another device.

## History coverage

RPC sync queries the wallet plus classic/Token-2022 accounts, retaining accounts
discovered before closure. Each pass scans the wallet and up to four rotating token
accounts, 25 signatures per page; subsequent passes catch up new pages and backfill
older pages. Missing transactions or failed writes do not advance that cursor.
The automatic throttle is 60 seconds; manual refresh can force another pass.

This is progressive transfer indexing, not a full archival indexer. RPC pruning,
rate limits, unsupported instructions, and token accounts closed before ever being
discovered can limit recovered history. Net token activity is labeled with actual
mint/known owner; unknown tokens are never called USDC. Multiple/unknown counterparties
are labeled honestly. A current reverse-resolved username is labeled as current,
because a database cannot prove the historical owner of a handle. On-chain payments
remain authoritative. Imported activity cannot settle a TapPay invoice.

## Native acceptance and remaining gates

The API 36 emulator completed creation, native fingerprint protection/unlock/signing,
taken/available username checks and signed registration, real SOL/SPL deposit history,
username payment, sender and receiver receipts, logout/history persistence, JSON-key
import and phrase import after full uninstall/reinstall. Resetting the whole navigation
container fixed a reproduced stale Settings screen after logout. The final delivery
APK also executed a real address payment and displayed its registered counterparty
while retaining the Wallet address method. Public RPC throttling preserved cached
rows; history now shows a plain retry message rather than raw RPC JSON.

Final APK `.scratchpad/tappay-devnet-wallet.apk` SHA-256:
`bcacbf488f24a25f8ee7459414fcc9d181fe0d726beb864d363935071cf20cbb`.
Earlier walkthrough APK hashes, exact payment/deposit signatures, verified receipt
PDAs, final source/ELF hashes and explicit limits are in
`onchain/deployments/wallet-flow-acceptance.json`. Native speech is optional and
audible playback was not verified on the no-audio emulator. The isolated acceptance
wallet is public devnet test data and must never receive production funds.

Final checks: 17 Anchor, 28 protocol, 55 Jest, 41 Deno and 42 Android JVM tests;
TypeScript, Clippy/IDL, chain/secrets, production JS, release build/signature verification
and ESLint (zero errors) pass. The original 12 screen styling definitions are unchanged.

Still open:
- Real native passkey provider PRF creation and recovery; unit/service tests alone
  cannot establish this. Android's provider sheet offered creation on another device;
  setup remained Not set up. A compatible provider/account is needed to finish it.
- Two physical NFC phones, production MWA/Seeker behavior, owner-controlled portable
  signing-key backup and an independent security review before production funds.

The older MWA walkthrough in NATIVE_ACCEPTANCE.md applies to its recorded APK;
it does not establish acceptance for these newer embedded-wallet changes.
