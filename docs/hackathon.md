# Long Tail hackathon

Source pages, read for this doc:

- https://superteam.fun/earn/hackathon/long-tail
- https://superteam.fun/earn/listing/long-tail-seeker-mobile-apps-with-coingecko-data
- Track listings for the other four slugs, captured with the hackathon API on 11 Dec 2026 ~04:02 IST
- https://faint-thicket-5vqq.here.now/ (Long Tail Builder Kit)

This file is the working copy of the rules. If a listing changes, the live page wins.

## Overview

**Long Tail** is a two-week Solana hackathon by CoinGecko API and Superteam. The line on the page: from Bitcoin to tokenized stocks, build on Solana with data that covers the long tail (21,000+ coins, 51M+ tokens).

Hackathon id `d38cd38a-f0b8-44eb-a071-81ab909499c2`, slug `long-tail`.

Organizer on the listing: sponsor **CoinGecko** (Gecko Labs Pte. Ltd., Singapore), industry Infrastructure, https://www.coingecko.com/, https://x.com/coingecko. Superteam runs the event on Superteam Earn. Verification info on the hackathon record: Superteam USA, lead Nicky Scannella, funding source USDC.

Builder Kit (reference builds, not something to reskin): https://faint-thicket-5vqq.here.now/

Source of the kit: https://github.com/cg-growth/content/tree/main/hackathon-kits/long-tail-builder-kit

Help: builders Telegram https://t.me/+uEoXo_kXpe84NjM9. CoinGecko API questions: https://docs.coingecko.com/ or support@coingecko.com. Solana Mobile questions: https://discord.gg/solanamobile.

## Prize pool

Worth **$125,000+**.

Cash and non-cash, as stated on the hackathon page: **$31,250 in USDC**, CoinGecko API plans worth **$90,432**, and **8 Seeker phones**, across **five tracks** and **25 winners** (5 per track).

The `rewardAmount` on each track is the **total value** of that track's five places, not a pile of USDC. USDC is only 1st–3rd. Plans and phones are not cash.

## Key dates

Asia/Calcutta is IST, UTC+5:30, no daylight saving.

| Event | UTC | IST |
| --- | --- | --- |
| Build window opens | 1 Dec 2026, 00:00:00 | 1 Dec 2026, 05:30:00 |
| Page label "Build window" | 1–15 Dec | same calendar window |
| Claim Analyst key (access form) | 12 Dec 2026, 23:59 | 13 Dec 2026, 05:29 |
| Submission deadline | 15 Dec 2026, 23:59:59 | **16 Dec 2026, 05:29:59** |
| Results / commitment | 22 Dec 2026, 12:00:00 | 22 Dec 2026, 17:30:00 |
| Complimentary Analyst access ends | 31 Dec 2026 (listing gives the date, not a clock time) | treat as end of 31 Dec UTC, which is 1 Jan 2027, 05:29 IST, unless the email says otherwise |
| Winners send the CoinGecko account email | within 14 days of the 22 Dec announcement | by 5 Jan 2027 |
| Prize plans applied by | 15 Jan 2027 | the listing says the date, not a clock time |

Access form: https://tally.so/r/4arjxO. Join on Superteam Earn first. The form asks for the Earn profile. The Builder Kit says Analyst access, normally $129 a month, is free for registered builders until 31 Dec.

## Eligibility

- Anyone, individual or team, worldwide, subject to Superteam Earn's terms and CoinGecko's [excluded countries](https://support.coingecko.com/hc/en-us/articles/51759637961881-Excluded-Countries-List).
- A real person owns the entry and receives the prize. AI tools may help build.
- **New work only.** Build from 1 Dec 2026. An existing project may enter only with a new, clearly separate feature built from 1 Dec, and the README must say what that is.
- **One project, one track.** A team may enter several tracks with different projects and win once per track. The same project cannot go in two tracks. A mobile app enters Seeker **or** Consumer, not both.
- CoinGecko API data must be a core part of the product. Other APIs are welcome.
- The project must use Solana: on-chain data, or a user connects a Solana wallet, signs, pays, or uses a Solana program. On the Seeker track that means Mobile Wallet Adapter or Seeker Connect.
- **Never commit API keys.** Leaked keys or fabricated results take an entry out of the running.
- Human-only submissions (`agentAccess` on the listings is `HUMAN_ONLY`).

## Submission form fields

From the hackathon record. All required except the last.

| Order | Type | Required | Field |
| --- | --- | --- | --- |
| 1 | link | yes | Public GitHub repository |
| 2 | link | yes | Demo video, up to 3 minutes (YouTube, Loom, or X), viewable by anyone with the link |
| 3 | text | yes | Project name and one-line pitch |
| 4 | text | yes | What role does CoinGecko API play in your project? |
| 5 | text | yes | How does your project use Solana? |
| 6 | text | yes | Team members' X handles |
| 7 | text | no | Any feedback on building with CoinGecko API? |

Suggested answers for this entry are in the checklist at the bottom.

## What every track must submit

- A link to the live app or demo. If there is no UI, link the repo. The Seeker track instead wants an **installable APK** linked from the README (a GitHub release is fine) and does not ask for a website.
- A public GitHub repo.
- A demo video of up to 3 minutes. On the Seeker track it must show the wallet flow on a Seeker, an Android device, or an emulator with the Fake Wallet.
- A README with setup steps and an `.env.example` (no real keys), a short "How CoinGecko API is used" section, a "How Solana is used" section (Seeker track: **"How Solana Mobile is used"**), two to four screenshots or GIFs, and, for an existing project, what was built from 1 Dec onwards.
- CoinGecko data attributed wherever it is shown: https://brand.coingecko.com/resources/attribution-guide

Anything else (docs, a deck) goes in the repo.

## Judging (all tracks)

- **Usefulness:** a real problem for a specific user. Would someone use it next week?
- **CoinGecko data at work:** the data drives the product, and it is used well.
- **Execution:** it works end to end. On Seeker, judges install the APK and run connect and sign themselves.
- **Solana integration:** meaningful use of Solana. On Seeker that is Mobile Wallet Adapter or Seeker Connect: wallets, payments, programs, or on-chain data.
- **Design and demo:** clear UX and a clear 3-minute story. On Seeker, clear mobile UX.

Not considered:

- Slides, mock-ups, or a concept video without a working build.
- Projects that mention CoinGecko but do not use the API in a meaningful way.
- A template, starter, or Builder Kit recipe with a new skin and little else. Starting from the Solana Mobile template is required on the Seeker track. Stopping there is not enough.
- Leaked API keys, fabricated results, or one project entered in several tracks.
- Seeker track only: web apps, PWAs, or wrapped web apps (including Bubblewrap and the Solana Mobile webshell). Apps whose wallet flow does not work when judges install the APK. Claimed integrations that are not in the code.

Places can go unawarded. Each project can win one prize.

## Tracks

Submission counts below are what the listing pages showed on 11 Dec 2026 ~04:02 IST. They will have moved.

Shared prize note for Analytics, AI Agents, Consumer, and Trading: the page total is USDC plus a one-year CoinGecko API plan. USDC is 1st–3rd only ($3,000, $2,000, $1,250). 4th and 5th are plans, not cash.

| Place | Those four tracks |
| --- | --- |
| 1st | $3,000 USDC + 1-year Lite plan (worth $5,988). Page total $8,988 |
| 2nd | $2,000 USDC + 1-year Lite ($5,988). Page total $7,988 |
| 3rd | $1,250 USDC + 1-year Lite ($5,988). Page total $7,238 |
| 4th | 1-year Analyst plan (worth $1,548). Not cash |
| 5th | 1-year Analyst plan (worth $1,548). Not cash |

Track page total value shown as `rewardAmount`: **27,310** each. Deadline and results match the table above. Region Global. Status was OPEN.

Plan prizes are subscriptions on the winner's own CoinGecko account. Not transferable as cash or crypto. Activation: email the account within 14 days of 22 Dec, applied by 15 Jan 2027, 12 months from that day. Already paying? Use a new CoinGecko account. No pause, transfer, or cash-out. Fair use under the API terms. Abuse, key sharing, or resale can end the plan.

### 1. Analytics, Data & Media

https://superteam.fun/earn/listing/long-tail-analytics-data-and-media-with-coingecko-data

About 342 submissions when captured. Skills: Frontend, Design, Other, Content.

Turn market data into something people read, watch, and share. Lens: is the insight original and accurate, and would people share it? A one-off article does not count. Submit the tool that makes the report. A static site that calls the API, with caching, is fine. Builder Kit recipe: Tokenized stocks on Solana.

### 2. AI Agents

https://superteam.fun/earn/listing/long-tail-ai-agents-with-coingecko-data

About 411 submissions. Skills: Backend, Blockchain, Other.

Agents that do real work with live data. Lens: does it act reliably on its own, and are its answers grounded in data? It does not have to trade. It may move funds. Builder Kit recipe: 24/7 market agent. CoinGecko MCP, Docs MCP, and the Agent Skill are the intended tool path.

### 3. Consumer Apps

https://superteam.fun/earn/listing/long-tail-consumer-apps-with-coingecko-data

About 260 submissions. Skills: Frontend, Mobile, Design, Blockchain.

Everyday products: wallets, payments, extensions, Blinks. Lens: could someone new to crypto use it without help? Native Android apps go to Seeker instead. Web, extensions, bots, Blinks, and widgets count here. No users required before submit. One listed idea is exactly this product's payment shape: pay with any token, merchant priced in local fiat, settle in USDC, using on-chain token prices, simple price across fiat, and pool liquidity. Builder Kit recipe: wallet interface.

### 4. Trading & Financial Markets

https://superteam.fun/earn/listing/long-tail-trading-and-financial-markets-with-coingecko-data

About 300 submissions. Skills: Backend, Frontend, Blockchain.

Tools for traders, LPs, and treasuries. Lens: are the numbers right, and is the risk handled? Mainnet, devnet, or paper trading. No need to show profits. Builder Kit recipe: screener with a decision log.

### 5. Seeker Mobile Apps — this entry

https://superteam.fun/earn/listing/long-tail-seeker-mobile-apps-with-coingecko-data

About 100 submissions when captured. Skills: Mobile, Blockchain, Design. Page `rewardAmount` **16,442**.

Eight Seeker devices (counted at $500), **$6,250 USDC**, and CoinGecko Analyst plans. USDC and Seekers come from Solana Mobile. Winners complete KYC with Solana Mobile before payout. Devices ship after 22 Dec, subject to shipping in the winner's country. Plans follow the same activation and fair-use terms as the other tracks.

| Place | What you get | Page total |
| --- | --- | --- |
| 1st | $3,000 USDC + 3 Seekers + 1-year Analyst ($1,548) | $6,048 |
| 2nd | $2,000 USDC + 2 Seekers + 1-year Analyst ($1,548) | $4,548 |
| 3rd | $1,250 USDC + 1 Seeker + 1-year Analyst ($1,548) | $3,298 |
| 4th | 1 Seeker + 6-month Analyst ($774). Not cash | $1,274 |
| 5th | 1 Seeker + 6-month Analyst ($774). Not cash | $1,274 |

Check: 3+2+1+1+1 = 8 phones. 3000+2000+1250 = $6,250 USDC. Place totals sum to 16,442.

**Lens:** does it only make sense on a phone, and does the wallet flow work when a judge installs the APK?

**Bonus:** SKR (Seeker Genesis Token) and a project ready to submit to the dApp Store.

**Requirements specific to this track:**

- Scaffold with `npx solana-mobile@latest create` and a template from https://templates.solanamobile.com. Templates already wire Mobile Wallet Adapter.
- Native Android: Expo, React Native, or Kotlin, matching the templates. Wrapped web apps are rejected, including PWAs packaged with Bubblewrap or the Solana Mobile webshell.
- Working wallet flow through Mobile Wallet Adapter or Seeker Connect.
- CoinGecko at the core, attributed wherever shown.
- **Key out of the APK.** Call CoinGecko through a proxy or backend you control. Never commit a key.
- Works against devnet or mainnet.
- A Seeker device is not required. Any Android device or emulator plus the Fake Wallet (https://github.com/solana-mobile/mobile-wallet-adapter/releases) is enough to build and to film the demo. A Seeker is how you show SKR and Seeker Connect.
- Installable APK linked from the README.

FAQ on the track: if the main thing you built is a mobile app, enter this track, not Consumer. Devnet or mainnet. Native app, yes.

Listed starter idea that matches TapPay: **Tap to pay with any token.** NFC or QR, merchant prices in local fiat, customer pays with whatever they hold, settle in USDC. Data: simple price across fiat, on-chain token prices, pool liquidity.

## Why this entry is the Seeker track

The product is a native Android NFC app. The track FAQ says: if it is a native Android app, enter Seeker Mobile Apps. A mobile app does not also enter Consumer. The payment idea is one of the Seeker prompts, and NFC host-card emulation cannot be done in a browser tab, which is the track's "only makes sense on a phone" test. The landing page in `web/` is the site, not the submission.

## Complimentary Analyst key

- For this hackathon project. Do not share, sell, publish, or resell the data.
- No abuse: do not request several keys or work around rate limits.
- CoinGecko can revoke access if the terms break.
- Access ends 31 Dec 2026.
- The other tracks' listings describe the key as Analyst plan, 500k calls, 500 RPM, REST and WebSocket, including on-chain megafilter. That figure is from those listings, not from a public pricing table fetched separately. Confirm the email when the key arrives.
- Webhooks are not included. Email support@coingecko.com with subject `[Hackathon] Webhook access` if needed.

## Developer resources named on the listings

Solana Mobile: https://docs.solanamobile.com, https://templates.solanamobile.com, https://github.com/solana-mobile/solana-mobile-skills, React Native quickstart, Kotlin quickstart, Mobile Wallet Adapter, Seeker Connect and its quickstart, Fake Wallet releases, dApp Store guide, YouTube developer playlist.

CoinGecko: docs home, endpoint overview, querying on-chain data (Solana network id is `solana`), REST and WebSocket, Build with AI, TypeScript and Python SDKs, attribution guide, Builder Kit.

Quick setup the Seeker listing prints for Claude Code:

```bash
npx skills add solana-mobile/solana-mobile-skills -g -y
npx skills add coingecko/skills -g -y
claude mcp add --transport http coingecko https://mcp.pro-api.coingecko.com/mcp
claude mcp add --transport http coingecko-docs https://docs.coingecko.com/mcp
```

The Builder Kit also adds the Solana skill and `https://mcp.solana.com/mcp`.

## Submission checklist

Do this before 16 Dec 2026, 05:29 IST. Aim to submit on 15 Dec evening IST so the last hours are only a buffer.

- [ ] Analyst key claimed (form by 12 Dec 2026, 23:59 UTC / 13 Dec 2026, 05:29 IST).
- [ ] App scaffolded with `npx solana-mobile@latest create`, not a wrapped site.
- [ ] Connect and sign works on an emulator with the Fake Wallet.
- [ ] CoinGecko is called only from the backend. No key in the APK or in git.
- [ ] Prices show INR. Attribution is on screen: "Price data by CoinGecko" and, for pool data, GeckoTerminal.
- [ ] A payment signs on Solana (devnet is enough): SOL or USDC at minimum. Any-token to USDC if it is actually in the build.
- [ ] NFC or QR is in the build, not only in the README.
- [ ] README has setup, `.env.example`, How CoinGecko API is used, How Solana Mobile is used, 2–4 screenshots, and what is new since 1 Dec 2026.
- [ ] Installable APK linked from the README (GitHub release).
- [ ] Demo video ≤ 3 minutes, public link, shows the wallet flow. Put the link in the form. Do not commit the video file with a key in frame.
- [ ] Repo is **public**. This repo is private until you change that yourself. Do not enter the same project in Consumer.
- [ ] Form: name and one-line pitch, CoinGecko role, Solana role, X handles.

Pitch to paste: "TapPay Seeker: tap two phones to pay on Solana, priced in INR by CoinGecko, settled in USDC."

CoinGecko role to paste: "CoinGecko sets the INR price of SOL and of any SPL mint, and the token-info and pool calls decide whether that mint is safe to accept. The merchant always receives USDC."

Solana role to paste: "The customer connects with Mobile Wallet Adapter or Seeker Connect and signs a Solana Pay transfer. NFC carries the request between phones."

X handles: @anuraggdubeyy, @AdityaNishad987, @Misbahtwts, and @tapxpay for the product.
