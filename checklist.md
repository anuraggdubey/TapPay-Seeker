# Solana / CoinGecko migration

Only verified work is checked. Source implementation, automated verification, deployment and physical-device acceptance are separate gates.

- [x] Audit existing payment, identity, history, native NFC and release architecture.
- [x] Read REQUIREMENTS.md and hackathon.md before implementation.
- [ ] Remove active Monad/EVM code, contracts, tooling and dependencies.
- [ ] Generate the official Solana Mobile baseline and document integration provenance.
- [ ] Install compatible pinned Solana, MWA, token, price-math and native QR dependencies.
- [ ] Connect, reauthorize, sign messages/payments and disconnect through MWA.
- [ ] Validate RPC cluster, balances, token program, decimals, fees and ATA creation.
- [ ] Implement canonical NFC / Solana Pay QR requests with unique references and expiry.
- [ ] Implement confirm-before-sign, simulation, transaction verification and reconciliation.
- [ ] Implement server-side CoinGecko prices, freshness, caching and token checks.
- [ ] Implement supported mainnet token-to-USDC atomic swap/payment flow.
- [ ] Migrate username proofs, exact lookup, cooldown and database permissions.
- [ ] Preserve encrypted, case-sensitive account/cluster history and late confirmation handling.
- [ ] Wire all mobile screens, native Android modules, QR camera and navigation.
- [ ] Correct website/docs and preserve unrelated waitlist functionality.
- [ ] Create ignored local .env files and complete .env.example files.
- [ ] Update CI, secret checks and release build configuration.
- [ ] Pass protocol/payment/security tests, mobile type checks, lint and website build.
- [ ] Pass Rust fmt/clippy/tests and database/Edge Function checks.
- [ ] Build Android APK and run native JVM tests.
- [ ] Generate isolated devnet test wallet and verify funded transaction on-chain.

## External release gates

- [ ] Configure real CoinGecko API key and verify authenticated upstream calls.
- [ ] Configure and migrate the intended Supabase project; deploy Edge Functions.
- [ ] Deploy HTTPS gateway and configure its public URL in the APK.
- [ ] Test MWA connect/sign with Fake Wallet or a real wallet on Android.
- [ ] Test NFC on two physical Android devices and QR camera fallback.
- [ ] Verify mainnet swap with configured provider and deliberately funded test accounts.
- [ ] Supply protected release signing key; install and verify signed release APK.
- [ ] Capture 2–4 current app screenshots and a public demo video of at most 3 minutes.
- [ ] Publish approved APK/repository links and complete human-owned hackathon submission.
