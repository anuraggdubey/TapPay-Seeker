> Planning snapshot from before implementation. Current architecture and verified status are in README.md and checklist.md; old-chain references below describe the migration baseline.

# Idea

TapPay is already a phone-to-phone payment app: NFC tap, `@username`, a confirm sheet, a receipt. TapPay Seeker keeps that and moves the money onto Solana, with CoinGecko as the price.

Related docs: [hackathon.md](hackathon.md), [BUILD_PLAN.md](BUILD_PLAN.md), [REQUIREMENTS.md](REQUIREMENTS.md).

## What the current app does

Read from the phone source, not from the landing page.

A person creates or restores one wallet on the device. The key is stored with `react-native-keychain` and unlocked by fingerprint, face, or screen lock. A 12-word phrase is the backup. An optional passkey can wrap that backup.

Home shows a balance and recent activity. Send offers three paths, from `SendMethodSheet`: NFC tap, `@username`, or an address. Receive turns the phone into an NFC card (host card emulation) that broadcasts `tappay://tap/` plus the address, an optional session nonce, an optional amount, and an expiry. The sender reads that over NFC, shows a confirm sheet, and only then signs.

Payments go through pass-through Solidity ledgers (`TapPayLedger` for the native coin, `MultiTokenLedger` for ERC-20, including permit). A session id is logged so the same tap cannot be replayed. The Rust gateway can stream `PaymentLogged` and, if explicitly enabled, do a capped optimistic push. Usernames live in Supabase, proved by a signed message. History is on device. Settings can point at a custom RPC. Fiat display in `src/services/crossBorder/currencyConverter.ts` uses a hardcoded table (default INR) and says a live price API would replace it. The native coin is not converted.

There is no QR payment, no swap, and no price API. Ethereum and Base are listed in `src/config/chains.ts` but their TapPay ledgers are off. Stellar and NEAR appear on the old landing copy only.

## The same idea on Solana

Merchant sets **₹500** (or EUR, or any fiat on CoinGecko's list). The app asks CoinGecko what that is in the customer's token.

- If they pay USDC, the token amount is the INR amount divided by the USDC/INR rate, and the transfer is USDC.
- If they pay SOL or another SPL token, CoinGecko prices that mint and checks the pool. On devnet, transfer that token directly (Jupiter does not route devnet). On mainnet, swap to USDC so the merchant's balance is one stablecoin. If the pool is thin, or mint or freeze authority is still live, the confirm sheet says so and the pay button stays disabled.

The receiver's phone still speaks NFC. The payload becomes a Solana Pay transfer request (recipient, amount, mint, memo) instead of a 20-byte address. QR encodes the same URL when NFC is missing.

The signer is the customer's wallet app (Mobile Wallet Adapter or Seeker Connect), not a key TapPay generated. That is what the Seeker judges install the APK to test. The old on-device key can stay as a recovery story for the earlier build. It is not the hackathon payment path.

`@username` stays. The row stores a Solana address. Registration is a message signed by the connected wallet, checked on the server.

## CoinGecko's job

CoinGecko is the price and the safety check, not a logo in the footer.

1. `GET /simple/price?ids=solana,usd-coin&vs_currencies=inr,usd` for SOL and USDC.
2. `GET /onchain/simple/networks/solana/token_price/{mint}` for any other mint. That response is USD. Multiply by the USDC/INR rate from step 1 so the sheet can show rupees. INR is on the fiat list (`inr` under India).
3. `GET /onchain/networks/solana/tokens/{mint}/info` for name, symbol, decimals, `mint_authority`, `freeze_authority`, holder concentration, GT score. Metadata that is not GT-verified is unvetted.
4. That token's pools, read `reserve_in_usd`, before offering a swap into USDC.

Show "Price data by CoinGecko" on the confirm sheet and "On-chain data provided by GeckoTerminal" next to the token check. The key stays on the server.

## How this maps to judging

| Criterion | What the judge should see |
| --- | --- |
| Usefulness | A merchant who prices in INR and a customer who pays with the token they hold. Two phones, one tap. Someone can use it next week at a counter. |
| CoinGecko at work | The INR figure on the confirm sheet is a CoinGecko number. An unknown mint is accepted only after the info and pool calls. Remove the API and the screen has no price and no check. |
| Execution | Install the APK. Fake Wallet connects and signs. A devnet transfer lands. README setup matches. |
| Solana | Mobile Wallet Adapter session, a signed transfer or Solana Pay request, USDC or SOL moving. Not a screenshot of a wallet. |
| Design and demo | The existing confirm sheet, NFC radar, and receipt, with INR and attribution. Three minutes: price, tap, sign, receipt. |

Seeker lens: NFC host-card emulation does not exist in a browser tab. The wallet flow has to work on the installed APK.

Bonus, only if time remains after the payment works: read whether the connected wallet holds a Seeker Genesis Token, and sign the APK the way the dApp Store guide describes. Do not block the submission on either.

## What not to claim

The landing page describes this product. The phone code does not do it yet. Do not write "uses Mobile Wallet Adapter" or "uses CoinGecko" in the submission until those calls are in the app and the demo shows them. A template with a new skin is rejected. The earlier ledgers are not the Solana design. Do not port the Solidity contracts line for line. A pass-through ledger becomes an SPL transfer plus a memo.
