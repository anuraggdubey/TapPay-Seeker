> Planning snapshot from before implementation. Current architecture and verified status are in README.md and checklist.md; old-chain references below describe the migration baseline.

# Requirements

Status of this repo against the Seeker track, what to add, remove, and change, and the API notes the port needs. The step order is [BUILD_PLAN.md](BUILD_PLAN.md). Rules are [hackathon.md](hackathon.md). The product is [IDEA.md](IDEA.md).

Checked against the tree as copied from Tap-Pay `main` (`d948708`, 1 Dec 2026) plus the landing-page copy and these docs. Android, Rust, Solidity, and Supabase **source were not edited**.

## What this repo actually is

There is a native Android app. It is not a website in a WebView.

| Piece | Stack | Role |
| --- | --- | --- |
| `android/`, `src/`, `App.tsx` | React Native **0.87.1** bare workflow, React 19, TypeScript. NFC in Kotlin and Java (`HostApduService`, a custom reader module) | The product. On-device EVM wallet today |
| `ios/` | Same React Native app, Swift app delegate | Present. Host card emulation is not available to third parties on iOS. Not the hackathon target |
| `contracts/`, `hardhat.config.js` | Solidity 0.8.24, Hardhat, OpenZeppelin | Pass-through payment ledgers for the earlier chain |
| `backend/` | Rust, Axum, Tokio | WebSocket indexer, username cache, optional permit relayer |
| `supabase/` | SQL migrations and Edge Functions | `@username`, waitlist, passkey blob |
| `web/` | Vite 5, React 18, React Router | Landing page only. No wallet, no payments, no CoinGecko client |

`package.json` dependencies that matter: `ethers` 6, `react-native-hce`, `react-native-nfc-manager`, `react-native-keychain`, `react-native-passkey`, `@supabase/supabase-js`. There is no `wagmi`, `viem`, `@solana/web3.js`, or wallet-adapter in the phone or the site.

The landing page is deployable on Vercel as a static Vite app. It is not the submission. Wrapped web apps are rejected on this track (https://docs.solanamobile.com/dapp-store/build-and-sign-an-apk describes a webshell, and the track listing rejects it).

## Audit: screens and flows

Navigation is `src/navigation/AppNavigator.tsx`.

| Surface | What it does now | Seeker status |
| --- | --- | --- |
| `WalletSetupScreen` | Create or restore an EVM key. One wallet per device | Missing. Must become connect / disconnect via Mobile Wallet Adapter |
| `HomeScreen` | Balance, activity, tap entry | Partial. UI can stay. Numbers are the old chain |
| Send sheet | NFC, `@username`, or address | Partial. NFC and username stay. Address must be base58 |
| `SendTapScreen` / `ReceiveTapScreen` | HCE and reader. Confirm before sign | Partial. Best part of the app. Payload is an EVM address |
| `SendPaymentScreen`, `UsernamePayScreen` | Keypad, token, sign | Partial. `UsernamePayScreen` exists. The tab routes address and username through `SendPayment` |
| `TransactionStatusScreen`, `TransactionHistoryScreen` | Receipt, explorer link, stuck-tx handling | Partial. Explorer and status are EVM |
| `SettingsScreen`, `NetworkScreen`, `AccountInfoScreen` | RPC, chain id 143, phrase, passkey | Partial. Network screen is hard-wired to the old chain |
| `PasskeyRecoveryScreen` | Optional backup of the device phrase | Leave. Not the judged wallet |
| `AboutScreen` | Static about | Copy already fine to retitle when you touch it |

There is no QR scanner and no Solana Pay encoder. Fiat is `convertToLocal` in `src/services/crossBorder/currencyConverter.ts`: a fixed table, default INR, stablecoins treated as one US dollar, and an explicit comment that the native coin is not priced. That is the hole CoinGecko fills.

## Audit: backend, config, env

Rust routes in `backend/src/routes.rs`: `GET /health`, `GET /metrics`, `GET /ws`, `GET /v1/username/:handle`, `GET /v1/address/:address`, `POST /v1/relay/permit`, `POST /v1/tx/optimistic`. Optimistic push and the relayer default **off**. The indexer speaks `eth_subscribe` / `eth_getLogs`. Nothing calls CoinGecko.

Env the code reads today:

| Where | Names |
| --- | --- |
| Phone, inlined at build by `scripts/babel-inline-app-config.js` | `TAPPAY_SUPABASE_URL`, `TAPPAY_SUPABASE_ANON_KEY` |
| Root `.env.example` | those two, plus `DEPLOYER_PRIVATE_KEY` |
| `backend/.env.example` | `PORT`, `RUST_LOG`, `MONAD_RPC_URL`, `MONAD_WS_RPC_URL`, `MONAD_CHAIN_ID`, ledger addresses, `INDEXER_POLL_MS`, `OPTIMISTIC_PUSH_ENABLED`, `OPTIMISTIC_MAX_AMOUNT_WEI`, `REDIS_URL`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `RATE_LIMIT_PER_MIN`, `RELAYER_SHARD_ADDRESSES` |
| `web/.env.example` | `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_TURNSTILE_SITE_KEY` |
| Release signing, not committed | `TAPPAY_KEYSTORE_FILE`, `TAPPAY_KEYSTORE_PASSWORD`, `TAPPAY_KEY_ALIAS`, `TAPPAY_KEY_PASSWORD` |

`src/config/networkGuard.ts` refuses to boot unless chain id is 143 and RPC URLs do not contain `testnet`. That guard fights a devnet demo. It has to change. See [BUILD_PLAN.md](BUILD_PLAN.md).

Supabase `register-username` checks an EIP-191 signature and writes `chain_id` 143. Migration `001` constrains the column to 143.

## Audit: incomplete or easy to misread

- Landing download buttons say the APK is coming soon. There is no published Seeker APK.
- `MONAD_CONFIG.faucetUrl` is empty, so the insufficient-balance modal has nowhere to send the user.
- Ethereum and Base token lists exist. `tapPayLedgerSupported` is false. Paying there is a plain EVM transfer, not the tap ledger.
- Stellar, NEAR, and "multi-chain" were landing copy. They are not adapters in `src/`.
- The Rust relayer rejects third-party gasless submits until a different contract entrypoint exists. Leave it off.
- `currencyConverter.ts` is not a price feed.
- `android/app/debug.keystore` is the public React Native debug key (password `android`). Fine for debug. Not the release APK.
- iOS builds are not a path to this prize.

## Hackathon requirements vs this repo

| Requirement | Status |
| --- | --- |
| Native Android, not a wrapped site | **Met** for the architecture (React Native + HCE). **Missing** the required `npx solana-mobile@latest create` template |
| Mobile Wallet Adapter or Seeker Connect | **Missing** |
| CoinGecko is core, key not in the APK, attribution on screen | **Missing** |
| Solana payment (devnet or mainnet) | **Missing** |
| Installable APK linked from the README | **Missing** |
| README sections, `.env.example`, 2–4 screenshots, what is new since 1 Dec | **Partial.** README and `.env.example` exist. Screenshots are not the Seeker flow yet |
| Public repo | **Missing.** This repo is private until you flip it |
| Demo video of the wallet flow | **Missing** |
| New work since 1 Dec called out | **Partial.** Docs and landing copy are the new work. The payment port is not in the app yet |
| One track | **Met** if you submit only Seeker |
| No committed API keys | **Met.** `.env` is gitignored. Do not put the Analyst key in `VITE_` or in the JS bundle |

## Add

Libraries, on the new Solana Mobile app (do not add them to `web/`):

- `@solana/kit` and `@solana-mobile/mobile-wallet-adapter-protocol` and `@solana-mobile/mobile-wallet-adapter-protocol-kit`
- or `@solana/web3.js@1` and `@solana-mobile/mobile-wallet-adapter-protocol-web3js` if you stay on web3.js
- `@solana/spl-token`
- `@solana/pay` for the URL and the QR
- Optional: `@solana-mobile/seeker-connect-react-native`, `@solana-mobile/skr-genesis-token`

Server:

- A proxy process. The Rust gateway is the natural place. A tiny Node server is fine if it ships sooner.
- `COINGECKO_API_KEY`, `COINGECKO_API_PLAN=pro|demo`
- Fetch only. The official SDK `@coingecko/coingecko-typescript` is optional. https://docs.coingecko.com/docs/sdk-typescript

Phone env (no secrets):

- `SOLANA_CLUSTER=devnet`
- `SOLANA_RPC_URL`
- `PRICE_PROXY_URL`
- `USDC_MINT` after you confirm devnet and mainnet mints

Android: NFC permission and HCE service are already in `AndroidManifest.xml`. Keep them when you move into the template. Internet permission stays.

APK: a release signing keystore that is not committed. Steps in [RELEASE_SIGNING.md](RELEASE_SIGNING.md) and https://docs.solanamobile.com/dapp-store/build-and-sign-an-apk.

## Remove from the Seeker app

Do not delete these from git until the new app builds. Stop shipping them in the APK.

- `ethers`, `@ethersproject/shims`, Hardhat, OpenZeppelin, Solidity sources
- `src/config/monad.ts`, `src/config/agora.ts`, the EVM entries in `src/config/chains.ts`
- Ledger call path in `multiTokenLedger.ts`, `fanoutProvider.ts`, `nonceManager.ts`
- Scripts `deploy:monad` and `deploy:mainnet`
- The gasless relayer
- Any WebView or PWA wrapper of `web/`

## Change

The file-by-file list is [BUILD_PLAN.md](BUILD_PLAN.md). The short version: NFC and the screens stay, the signer becomes the wallet app, the asset becomes SPL, the price becomes CoinGecko, the username row becomes a Solana address.

## CoinGecko reference for this app

Read from the docs on 10 Dec 2026.

### Plans and auth

https://docs.coingecko.com/reference/authentication  
https://docs.coingecko.com/demo/reference/authentication  
https://docs.coingecko.com/docs/errors-and-rate-limits  
https://docs.coingecko.com/docs/setting-up-your-api-key

| | Demo | Pro / Analyst |
| --- | --- | --- |
| Root | `https://api.coingecko.com/api/v3/` | `https://pro-api.coingecko.com/api/v3/` |
| Header | `x-cg-demo-api-key` | `x-cg-pro-api-key` |
| Rate | 100 calls/min. Keyless is shared by IP | Whatever the plan says. Hackathon listings describe Analyst as 500k calls and 500 RPM through 31 Dec 2026. Confirm the email |
| Credits | Successful HTTP 200 spends 1 credit. 4xx/5xx do not, but they still count toward the per-minute cap | Same rule on the Pro auth page |

Use the header. Query-string keys show up in logs. Docs also say to proxy so the key is not in the browser. The same applies to an APK.

On-chain paths use the same host and header, with `/onchain` in the path. Solana's GeckoTerminal network id is `solana`. Asset-platform ids are different. https://docs.coingecko.com/docs/querying-onchain-data

### Endpoints this app should call

**`GET /simple/price`** — https://docs.coingecko.com/reference/simple-price

```bash
curl "https://pro-api.coingecko.com/api/v3/simple/price?ids=solana,usd-coin&vs_currencies=inr,usd&include_24hr_change=true&include_last_updated_at=true" \
  -H "x-cg-pro-api-key: $COINGECKO_API_KEY"
```

`vs_currencies` points at `/simple/supported_vs_currencies`. INR is on the fiat list as `inr` (India, Indian Rupee), and that list applies to all endpoints that take a vs currency, including `/simple/price`. https://docs.coingecko.com/docs/fiat-currencies-support

**`GET /onchain/simple/networks/solana/token_price/{addresses}`** — https://docs.coingecko.com/reference/onchain-simple-price

USD only. Up to 100 mints on Analyst and above. Unknown mints are omitted. Use `include_24hr_price_change`, `include_total_reserve_in_usd`, and `include_inactive_source` when you need them. Convert USD to INR with the USDC/INR rate from `/simple/price`.

**`GET /onchain/networks/solana/tokens/{address}/info`** — https://docs.coingecko.com/reference/token-info-contract-address

Solana fields used for the check: `mint_authority`, `freeze_authority` (`no` means unset in the sample), `gt_score`, `holders`, `is_honeypot` (may be `unknown`), `is_nsfw`. Unverified metadata is unvetted unless `gt_verified` is true.

**Pools** — `GET /onchain/networks/solana/tokens/{address}/pools` and read `reserve_in_usd`. https://docs.coingecko.com/docs/querying-onchain-data

**Megafilter** — `GET /onchain/pools/megafilter?networks=solana` is Analyst and above. https://docs.coingecko.com/reference/pools-megafilter. `checks=no_honeypot` is not supported for Solana. Do not use it as the safety check.

**`GET /coins/markets`** — https://docs.coingecko.com/reference/coins-markets. Optional, for a watchlist of listed coins. It does not price an arbitrary new mint. Use the on-chain price for that.

**OHLCV** — `GET /onchain/networks/{network}/pools/{address}/ohlcv` if you show a sparkline. Not required for the payment.

**WebSocket** — https://docs.coingecko.com/websocket. Paid plans. Analyst: 10 connections, 100 subscriptions per channel, 0.1 credit per message. Channels include `CGSimplePrice` (C1) and `OnchainSimpleTokenPrice` (G1). Beta, not in the platform SLA. Server-side only.

**MCP and Agent Skill** — for the coding agent, not the APK. https://docs.coingecko.com/ai-integration/mcp-server (`https://mcp.pro-api.coingecko.com/mcp` with your key, or the keyless host). Docs MCP: `https://docs.coingecko.com/mcp`. Skill: `npx skills add coingecko/skills`.

**Attribution** — https://brand.coingecko.com/resources/attribution-guide. Text: "Price data by CoinGecko" linking to https://www.coingecko.com/. On-chain: "On-chain data provided by GeckoTerminal". Logo from the brand kit, not a screenshot of their sample. Do not say "partner", "official", or "endorsed".

## Solana and Seeker reference

| Topic | Doc |
| --- | --- |
| Create the app | https://docs.solanamobile.com/cli/create — `npx solana-mobile@latest create`, templates include `expo-kit-minimal` and `kotlin-compose-minimal` |
| Mobile Wallet Adapter 2.0 | https://docs.solanamobile.com/get-started/react-native/mobile-wallet-adapter — `transact`, `authorize`, `signAndSendTransactions`, chain `solana:devnet` |
| Seeker Connect | https://docs.solanamobile.com/solana-mobile-stack/seeker-connect — `@solana-mobile/seeker-connect-react-native`, on top of MWA |
| Seeker Genesis Token | https://docs.solanamobile.com/recipes/general/detecting-seeker-users — `Platform.constants.Model === 'Seeker'` is spoofable. Real check is SIWS plus `@solana-mobile/skr-genesis-token` |
| Fake Wallet | https://github.com/solana-mobile/mobile-wallet-adapter/releases (named on the track listing) |
| APK | https://docs.solanamobile.com/dapp-store/build-and-sign-an-apk |
| dApp Store intro | https://docs.solanamobile.com/dapp-store/intro |

Solana Pay: on 10 Dec 2026, `docs.solanapay.com` did not resolve, and the old `solana-foundation/solana-pay` SPEC path redirected to `solana-foundation/pay`, which is a different project and has no `SPEC.md`. Implement transfer requests with `@solana/pay` (`encodeURL`, `parseURL`, `createQR`). Shape to carry over NFC or QR:

`solana:<recipient>?amount=<ui amount>&spl-token=<mint>&label=TapPay&message=<note>&memo=<session>`

Leave `spl-token` off for native SOL. A transaction request (`solana:<https url>`) is only needed if mainnet Jupiter returns a swap transaction for the wallet to sign.

Jupiter: the V1 quote doc at https://developers.jup.ag/docs/swap/v1/get-quote says Metis Swap V1 is no longer actively maintained and points to Swap V2, https://developers.jup.ag/docs/swap. Read V2 on the day you code it. It is mainnet. Devnet payments are direct transfers.

USDC mainnet mint used on the landing page as the public Circle mint: `EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v`. Confirm devnet on Circle's USDC address list before freezing it in code. Wrapped SOL: `So11111111111111111111111111111111111111112`.

## Risks

- The track rejects a README that claims MWA or CoinGecko when the APK does not do those things. Ship the flow or do not claim it.
- `networkGuard.ts` blocks testnet URLs. A devnet demo will not boot until that changes.
- NFC NDEF may be too small for a long Solana Pay URL. Test on two phones. QR is the backup and still counts as phone-native.
- Jupiter on devnet will not save you. Do not block the demo on a swap.
- Honeypot filters from megafilter do not apply to Solana. Use mint authority, freeze authority, and reserve.
- On-chain token info metadata can be wrong unless `gt_verified` is true. Say that on the sheet.
- The Analyst key in the APK or in git disqualifies the entry.
- CoinGecko on-chain prices are USD. Forgetting the INR conversion makes the merchant number wrong.
- Supabase still expects `0x` and chain id 143. Username pay stays broken until that changes.
- The private repo cannot be submitted. Publishing it is a manual step.
- Deadline is 16 Dec 2026, 05:29 IST, not the end of 16 Dec.

## How to win

Judges on this track install the APK and try connect and sign. They also ask whether it only makes sense on a phone, and whether CoinGecko is doing real work.

| Criterion | Feature that scores | What most entries can skip and still look thin |
| --- | --- | --- |
| Usefulness | Merchant prices in INR. Customer pays with the token they hold. Merchant receives USDC | Another price screen with no payment |
| CoinGecko | The confirm sheet's rupee figure and the accept/reject of an unknown mint | A ticker that is not in the payment |
| Execution | Fake Wallet on a fresh install, devnet signature, README that matches | A video of a website |
| Solana | MWA session and a signed transfer or Solana Pay request | "Solana" in the footer |
| Design | The existing tap UI, INR, attribution, a three-minute story | A reskinned template |

Differentiators that are already half-built here, which a from-scratch template will not have: working host card emulation, a confirm-before-sign rule, `@username`, receipts, and a keypad. The gap every judge will notice is the chain and the price. Close that gap and do not spend the week rebuilding the NFC stack.

Seeker bonus (SKR, dApp Store) is extra. The payment is the entry.

## Vercel

The landing page only.

| Setting | Value |
| --- | --- |
| Root directory | `web` |
| Framework | Vite |
| Install | `npm ci` |
| Build | `npm run build` (`tsc -b && vite build`) |
| Output | `dist` |
| Env | `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_TURNSTILE_SITE_KEY` if the waitlist form is used |

No `COINGECKO_API_KEY` on this project. The site does not call CoinGecko. Put that key on the phone app's backend when you build the proxy. `web/vercel.json` rewrites routes to `index.html` for the client router.
