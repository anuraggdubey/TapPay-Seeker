> Planning snapshot from before implementation. Current architecture and verified status are in README.md and checklist.md; old-chain references below describe the migration baseline.

# Build plan

Port the phone app from the earlier EVM wallet to Solana, add CoinGecko, and ship a Seeker APK before **16 Dec 2026, 05:29 IST** (15 Dec 2026, 23:59:59 UTC).

Do the steps in order. Check them off. Do not start a feature until Fake Wallet can connect and sign. Rules and prizes: [hackathon.md](hackathon.md). What exists today: [REQUIREMENTS.md](REQUIREMENTS.md). Product: [IDEA.md](IDEA.md).

The landing page in `web/` is already copy for this product. Do not put the payment flow on the website. Judges install an APK.

## Day by day

Today in this plan is the morning of **11 Dec 2026 IST**. The key form closes **13 Dec 2026, 05:29 IST**. The submission closes **16 Dec 2026, 05:29 IST**.

### 11 Dec — key, template, Fake Wallet

- [ ] Submit https://tally.so/r/4arjxO if it is not already in. Earn profile first.
- [ ] Install JDK 17, Android SDK 34, Node 22.
- [ ] `npx solana-mobile@latest create tappay-seeker --template expo-kit-minimal` in a new directory (or `kotlin-compose-minimal` if you prefer Kotlin). Do not wrap `web/`.
- [ ] Install the Fake Wallet APK from https://github.com/solana-mobile/mobile-wallet-adapter/releases on an emulator.
- [ ] Run the template. `transact` → `authorize({ chain: 'solana:devnet' })` → `signAndSendTransactions` of a 0-lamport or tiny SOL transfer. Stop until this works.
- [ ] Read the inventory below and tick the files you will touch.

### 12 Dec — CoinGecko proxy

- [ ] Add server routes. Key only in the server env. See the endpoint section.
- [ ] Phone calls `PRICE_PROXY_URL`, never `pro-api.coingecko.com`.
- [ ] Confirm sheet can show SOL and USDC in INR with "Price data by CoinGecko" and a link to https://www.coingecko.com/.
- [ ] Cache 20–30 seconds. On 429, show the last good price and the time, not a made-up number.

### 13 Dec — balances and a signed USDC transfer

- [ ] Devnet RPC from env. Default `https://api.devnet.solana.com`.
- [ ] Airdrop SOL. Create or use a devnet USDC mint (confirm the current devnet mint on Circle's USDC address list before hardcoding; mainnet USDC is `EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v`).
- [ ] Read SOL and the USDC associated token account.
- [ ] Build a transfer, sign with Mobile Wallet Adapter, wait for confirmation, show a receipt and an explorer link.
- [ ] Solana Pay URL for that transfer, rendered as a QR on Receive.

### 14 Dec — NFC payload and any-token

- [ ] Change the NFC URI from a 20-byte address to the Solana Pay URL (base58 is longer; test that the NDEF record still fits, and fall back to QR if it does not).
- [ ] Sender parses the URL, shows INR from CoinGecko, then signs.
- [ ] Unknown mint: call token info + pools. Block pay if mint authority or freeze authority is set, or if `reserve_in_usd` is under the threshold you print on the sheet.
- [ ] Devnet: transfer the chosen token directly. Mainnet: Jupiter quote to USDC only when `SOLANA_CLUSTER=mainnet-beta` and the quote succeeds. If Jupiter fails, say so. Do not fake a fill.
- [ ] `@username` resolves to a base58 address. Registration message is signed by the connected wallet.

### 15 Dec — screens, APK, video, submit

- [ ] Home, confirm, receive, receipt use the new amounts. Light and dark.
- [ ] Four screenshots into `docs/screenshots/` and the README.
- [ ] Release APK. Link it from the README. See [RELEASE_SIGNING.md](RELEASE_SIGNING.md). Use a keystore that is not the Play key and not `android/app/debug.keystore`.
- [ ] Film ≤ 3 minutes: open APK, Fake Wallet authorize, INR price, tap or QR, sign, receipt. Public YouTube, Loom, or X link.
- [ ] Make the GitHub repo public yourself. Submit on the Seeker listing. Target 15 Dec, 22:00 IST.

### 16 Dec, 00:00–05:29 IST

Buffer only. No new features. If something is broken, fix the wallet flow or pull the claim out of the README.

## Scaffold and wallet

Docs: https://docs.solanamobile.com/cli/create, https://docs.solanamobile.com/get-started/react-native/mobile-wallet-adapter, https://docs.solanamobile.com/solana-mobile-stack/seeker-connect.

```bash
npx solana-mobile@latest create tappay-seeker --template expo-kit-minimal
```

`expo-kit-minimal` is the template the Seeker Connect page names for Expo. `kotlin-compose-minimal` is the Kotlin one. List them with `npx solana-mobile@latest create --list-templates`.

New apps should use `@solana/kit` plus:

- `@solana-mobile/mobile-wallet-adapter-protocol`
- `@solana-mobile/mobile-wallet-adapter-protocol-kit`

If a piece of code is faster to write with web3.js, the other wrapper is `@solana-mobile/mobile-wallet-adapter-protocol-web3js` and `@solana/web3.js@1`. Do not mix both in one transaction.

```ts
import { transact } from '@solana-mobile/mobile-wallet-adapter-protocol-kit';

await transact(async (wallet) => {
  const auth = await wallet.authorize({
    chain: 'solana:devnet',
    identity: { name: 'TapPay', uri: 'https://tappay.app', icon: 'favicon.ico' },
  });
  return wallet.signAndSendTransactions({ transactions: [tx] });
});
```

`authorize` accepts `solana:mainnet`, `solana:devnet`, `solana:testnet`, and the legacy cluster names. Store `auth_token` and pass it back for a silent reauthorize. Deauthorize on disconnect.

Seeker Connect (`@solana-mobile/seeker-connect-react-native`) is a branded path on a certified device, built on the same adapter. Use it when `Platform.constants.Model === 'Seeker'`. That check is spoofable. A real Seeker proof is Sign-in-with-Solana plus `@solana-mobile/skr-genesis-token` on a backend. That is bonus. Do it after payments work. https://docs.solanamobile.com/recipes/general/detecting-seeker-users

Fake Wallet does not need a Seeker. The hackathon says devnet or mainnet.

APK: https://docs.solanamobile.com/dapp-store/build-and-sign-an-apk. For Expo, an EAS profile with `android.buildType: apk`, then `eas build --platform android --profile dapp-store`. For the existing Gradle app, `./gradlew assembleRelease` with a release signing config. `apksigner verify --print-certs`. The dApp Store wants a different key than Google Play. Hackathon submission only needs a downloadable APK, not a store listing.

## CoinGecko

Auth, read 10 Dec 2026 from https://docs.coingecko.com/reference/authentication and https://docs.coingecko.com/demo/reference/authentication:

| Plan | Root | Header | Query alternative (do not use in production) |
| --- | --- | --- | --- |
| Pro, including Analyst | `https://pro-api.coingecko.com/api/v3/` | `x-cg-pro-api-key` | `x_cg_pro_api_key` |
| Demo | `https://api.coingecko.com/api/v3/` | `x-cg-demo-api-key` | `x_cg_demo_api_key` |

A Pro key on the Demo host returns error `10010`. A Demo key on the Pro host returns `10011`. Missing key is `10002`. Wrong plan for an endpoint is `10005`. HTTP 429 counts toward the per-minute limit even though failed calls do not spend monthly credits. Demo is 100 calls/min. Paid limits depend on the plan. Docs: https://docs.coingecko.com/docs/errors-and-rate-limits.

The hackathon listings describe the complimentary key as Analyst, 500k calls, 500 RPM, until 31 Dec 2026. Confirm the email.

Env on the server only:

```bash
COINGECKO_API_KEY=
COINGECKO_API_PLAN=pro
```

`pro` selects the Pro host and header. `demo` selects the other pair. The phone env is:

```bash
PRICE_PROXY_URL=https://your-host.example
SOLANA_CLUSTER=devnet
SOLANA_RPC_URL=https://api.devnet.solana.com
```

Proxy routes to add:

- `GET /v1/prices?ids=solana,usd-coin&vs=inr,usd` → `/simple/price` with `include_24hr_change=true` and `include_last_updated_at=true`. https://docs.coingecko.com/reference/simple-price
- `GET /v1/tokens/:mint` → on-chain price, token info, and top pools. Network id is `solana`, not the asset-platform id. https://docs.coingecko.com/docs/querying-onchain-data
- Response includes `attribution` and `attributionUrl`.

INR is on the all-endpoints fiat list: https://docs.coingecko.com/docs/fiat-currencies-support (`inr`, Indian Rupee). Also call `GET /simple/supported_vs_currencies` once at startup if you want the full set.

On-chain simple price returns **USD** and ignores unknown addresses. Analyst and above: up to 100 addresses. https://docs.coingecko.com/reference/onchain-simple-price

```bash
curl "https://pro-api.coingecko.com/api/v3/onchain/simple/networks/solana/token_price/So11111111111111111111111111111111111111112?include_24hr_price_change=true" \
  -H "x-cg-pro-api-key: $COINGECKO_API_KEY"
```

Token info (security fields for Solana include `mint_authority`, `freeze_authority`, holders, `gt_score`): https://docs.coingecko.com/reference/token-info-contract-address

```bash
curl "https://pro-api.coingecko.com/api/v3/onchain/networks/solana/tokens/MINT/info" \
  -H "x-cg-pro-api-key: $COINGECKO_API_KEY"
```

Pools and `reserve_in_usd`: `GET /onchain/networks/solana/tokens/{address}/pools`. Megafilter (`GET /onchain/pools/megafilter`) is Analyst and above. `checks=no_honeypot` is **not supported for Solana**. Do not rely on it. https://docs.coingecko.com/reference/pools-megafilter

WebSocket (optional, not required for the demo): paid plans, Analyst has 10 connections and 100 subscriptions, channel `OnchainSimpleTokenPrice` (G1) and `OnchainOHLCV` (G3). 0.1 credit per message. Beta, excluded from the SLA. https://docs.coingecko.com/websocket. Run it on the server if you want a live ticker. The phone can poll the proxy.

SDK, if the server is TypeScript: `npm install @coingecko/coingecko-typescript`, `new Coingecko({ proAPIKey, environment: 'pro' })`. https://docs.coingecko.com/docs/sdk-typescript. Python SDK is documented beside it. The MCP server (`https://mcp.pro-api.coingecko.com/mcp`) is for your coding agent, not for the APK.

Attribution next to every number: https://brand.coingecko.com/resources/attribution-guide.

## Solana Pay and swaps

`docs.solanapay.com` did not resolve on 10 Dec 2026, and `github.com/solana-foundation/solana-pay/blob/master/SPEC.md` redirected to `solana-foundation/pay`, which does not contain that file. Use the published `@solana/pay` package (`encodeURL`, `parseURL`, `createQR`). The transfer request the existing NFC code should carry is:

`solana:<recipient>?amount=<ui-amount>&spl-token=<mint>&label=TapPay&message=<memo>&memo=<session>`

Omit `spl-token` for native SOL. A transaction request is `solana:<https-link>` whose GET returns a serialized transaction. Use that only for the mainnet Jupiter path, where the server builds the swap transaction and the phone asks the wallet to sign it.

Jupiter's Metis Swap V1 quote (`/swap/v1/quote` on the docs at https://developers.jup.ag/docs/swap/v1/get-quote) is marked no longer actively maintained and superseded by Swap V2 (https://developers.jup.ag/docs/swap). Read V2 before coding the swap. It is mainnet liquidity. On devnet, skip it and transfer the token the customer picked. Say that on the confirm sheet ("Devnet: merchant receives this token. Mainnet: merchant receives USDC.").

Memo program for the session id: `MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr`.

## What to keep

These are the product. Move the UI, do not rewrite it from zero.

- Screens: `src/screens/HomeScreen.tsx`, `SendTapScreen.tsx`, `ReceiveTapScreen.tsx`, `SendPaymentScreen.tsx`, `UsernamePayScreen.tsx`, `TransactionStatusScreen.tsx`, `TransactionHistoryScreen.tsx`, `SettingsScreen.tsx`, `AccountInfoScreen.tsx`, `WalletSetupScreen.tsx` (becomes "connect wallet", not "generate key"), `AboutScreen.tsx`. `NetworkScreen.tsx` becomes cluster + RPC, not chain id 143.
- NFC: `src/services/hce.ts`, `nfcReader.ts`, `tapNfcNative.ts`, `src/utils/apdu.ts`, `src/utils/type4Nfc.ts`, `android/app/src/main/java/com/reactnativehce/**`, `android/app/src/main/java/com/tappay/nfc/**`, `AndroidManifest.xml` NFC service. Keep HCE. Change only the bytes in the NDEF record.
- UI kit: `src/components/**`, `src/theme/**`, sounds, haptics.
- Username UX: `src/services/registry.ts`, `usernameAuth.ts`, `handleTrust.ts`, Supabase functions. Change the address format and the signature check.
- History, receipts, limits: `src/services/history.ts`, `secureHistoryStore.ts`, `src/utils/validation.ts`.

## Every EVM-specific spot

The phone code was not modified for this doc. Each line is what it does now and what replaces it.

### Config

| File | Now | Replace with |
| --- | --- | --- |
| `src/config/monad.ts` | Chain id 143, native MON, three RPCs, explorer, ledger addresses, gas and poll constants | `src/config/solana.ts`: cluster, RPC, USDC mint, explorer `https://explorer.solana.com`, commitment `confirmed` |
| `src/config/chains.ts` | `monad`, `ethereum`, `base`. Default is 143. Ethereum and Base have `tapPayLedgerSupported: false` | One cluster switch, devnet default. Delete the EVM registry |
| `src/config/tokens.ts` | AUSD, USDC, USDT, MON as ERC-20 / native, plus `ERC20_ABI` | SOL (native), USDC mint, and a user-supplied mint. Decimals from the mint account or from CoinGecko token info |
| `src/config/networkGuard.ts` | Throws unless chain id is 143 and RPCs are not testnet | Allow `devnet` or `mainnet-beta` from env. Do not force mainnet. The hackathon allows either |
| `src/config/agora.ts` | AUSD contract and Agora HTTP API | Delete. USDC replaces AUSD |

### Wallet and payments

| File | Now | Replace with |
| --- | --- | --- |
| `src/services/wallet.ts` | `ethers` wallet, BIP-39, keychain private key, `eth_sendRawTransaction`, gas, nonce, chain id 143 checks, ledger limits | Stop signing with a local key. `authorize` + `signAndSendTransactions`. Keep keychain only if you still offer the old backup, and do not use it for the judged flow |
| `src/services/fanoutProvider.ts` | Subclass of `ethers.JsonRpcProvider` that broadcasts to many RPCs | One Solana `Connection`, or two RPCs compared for confirmation. There is no raw-tx fanout |
| `src/services/nonceManager.ts` | EVM nonce queue | Solana blockhash. Fetch a fresh one inside `transact` |
| `src/services/tapPayment.ts` | Reads NFC, builds `payWithLog` / ERC-20 ledger calls, scans `PaymentLogged` logs | Read Solana Pay URL, build an SPL or SOL transfer, sign with the wallet, confirm the signature |
| `src/services/tokens/tokenTransfer.ts` | ERC-20 `transfer` | `@solana/spl-token` transfer, create the recipient ATA if missing |
| `src/services/tokens/tokenBalance.ts` | `balanceOf` and native balance | `getBalance` and `getTokenAccountBalance` |
| `src/services/multiTokenLedger.ts` | ABI, `payERC20WithLog`, EIP-2612 permit | Delete. No ledger contract for the hackathon |
| `src/services/preflightCache.ts` | Fee data and permit nonces | Cache the latest blockhash briefly and the CoinGecko quote |
| `src/services/txReconcile.ts` | Pending EVM tx, speed-up, cancel | Pending signature. Poll `getSignatureStatuses`. No replace-by-fee |
| `src/services/paymentStream.ts` | WebSocket of EVM logs, chain id must be 143 | Optional account subscribe, or poll signatures for the merchant address |
| `src/services/crossBorder/currencyConverter.ts` | Hardcoded FX, stablecoins treated as $1, native coin not priced | Delete the table. Call the proxy |
| `src/services/crossBorder/transferService.ts` | Cross-border send on top of the EVM transfer | Same screen, Solana transfer, INR from CoinGecko |
| `src/utils/apdu.ts` | `tappay://tap/` plus `0x` address, amount parsed with `ethers.parseUnits` | Same prefix or a Solana Pay URL. Validate base58, not `0x` + 40 hex |
| `src/utils/paymentSession.ts` | Session hash for the ledger | Memo string on the Solana transaction |
| `src/utils/recovery.ts` | BIP-39 | Not the payment path. Leave it or hide it |
| `src/services/passkeyRecovery/**` | Encrypts the EVM phrase | Leave it. Do not block on it. Seeker users recover in their wallet app |
| `src/services/rpcSettings.ts` | Custom HTTPS RPC that must report chain id 143 | Custom Solana HTTPS RPC. Check with `getVersion` or `getSlot`, not `eth_chainId` |

### Contracts, scripts, tests

| File | Now | Replace with |
| --- | --- | --- |
| `contracts/TapPayLedger.sol` | Pass-through native payments, session replay | Do not deploy. SPL transfer + memo |
| `contracts/UsernameRegistry.sol` | `mapping` of name to address | Keep Supabase. Optional later: an Anchor program. Not in the critical path |
| `contracts/AgoraBounty/MultiTokenLedger.sol` and mocks | ERC-20 rail, permit | Delete from the Seeker build |
| `hardhat.config.js` | `monad_testnet` 10143, `monad_mainnet` 143, sourcify URL | Do not use for the hackathon |
| `package.json` scripts `deploy:monad`, `deploy:mainnet` | Hardhat deploy | Leave until you delete Hardhat. Add `solana` scripts beside them when you are ready |
| `scripts/deploy.js`, `deploy-mainnet.js`, `deployMultiTokenLedger.js`, `mintMockTokens.js`, `checkBalance.js`, `checkMonBalance.js`, `check-mainnet.js` | Deploy and read the EVM ledgers | Replace with a devnet airdrop and a mint script, or use `solana` CLI |
| `test/*.js`, `__tests__/**` that mock `../config/monad` or `ethers` | Contract and payment tests | New tests for URL encode/decode, INR math, and "do not sign before confirm". Keep NFC unit tests that do not need a chain |

### Backend

| File | Now | Replace with |
| --- | --- | --- |
| `backend/src/config.rs` | `MONAD_RPC_URL`, `MONAD_WS_RPC_URL`, `MONAD_CHAIN_ID` default 143, EVM address check | `SOLANA_RPC_URL`, `SOLANA_CLUSTER`, `COINGECKO_API_KEY`, `COINGECKO_API_PLAN` |
| `backend/src/indexer.rs` | `eth_subscribe` logs, `spawn_monad_indexer` | `logsSubscribe` or poll `getSignaturesForAddress` on the merchant, if you still want push. Not required for the demo |
| `backend/src/relayer.rs` | EIP-2612 gasless relayer, default off | Do not port. The user pays the SOL fee in their wallet |
| `backend/src/routes.rs` | `/v1/tx/optimistic`, `/v1/relay/permit`, username routes | Add `/v1/prices` and `/v1/tokens/:mint`. Keep username routes after the address check is base58 |
| `backend/.env.example` | The variable names the Rust code reads today | When you change the code, change this file to match. Until then the example matches the binary |
| `backend/Cargo.toml` description | Names the old chain | One-line description change when you touch the crate |

### Supabase

`supabase/functions/register-username/handler.ts` recovers an EIP-191 signer and writes `chain_id` 143. Replace with ed25519 verification of a wallet-signed message. `supabase/migrations/001_usernames_mainnet_only.sql` forces chain id 143 and hex addresses. Add a migration for base58 addresses. Do not drop the table. Details of the current migrations stay in [SUPABASE_MAINNET.md](SUPABASE_MAINNET.md).

### Website

`web/` is the Vite landing page. Copy now describes Solana, Seeker, and CoinGecko. It does not call an API. Leave it that way. Vercel root directory is `web`.

### Not in the phone, do not build them for the deadline

Stellar, NEAR, Base, and Ethereum adapters. They are marketing lines, not code paths with ledgers. iOS cannot do host card emulation. Skip iOS.

## Testing

- [ ] Emulator + Fake Wallet: authorize, sign, explorer shows the signature.
- [ ] Second Android device: NFC still connects. If the Solana Pay URL is too large for the tag, QR works on that device.
- [ ] No API key inside the APK (`unzip -p app.apk assets/index.android.bundle | grep -i coingecko` should not show the key).
- [ ] `.env` is gitignored. `npm run check:secrets` still passes.
- [ ] Devnet SOL and a token transfer. Mainnet swap only if you turned the cluster over and Jupiter returned a quote.

## Submit

Follow the checklist in [hackathon.md](hackathon.md). Public repo, APK URL in the README, video link in the form, attribution on the screens you filmed.
