# Supabase deployment

Fresh project **TapPay-Seeker**, region Mumbai (`ap-south-1`), ref `uedgoapztnatmathfzbf`, created with user approval at the quoted $0/month plan. Do not apply these fresh migrations over a populated legacy database. Migrations 001-005 were applied to this new project.

## Deployed functions

- `register-username`: wallet ownership proof authentication, JWT gateway verification off because Ed25519 verification is performed in the handler.
- `passkey-recovery`: encrypted Solana backup lookup plus wallet-signed upload/deletion; JWT gateway verification off because it verifies its own single-use Ed25519 proofs. Migration `20261211112522_solana_passkey_recovery.sql` is applied. Tables have RLS, no client policies/grants, service-role-only mutation and expiring challenge cleanup. Backups contain PRF-encrypted ciphertext, never plaintext keys or PRF output. `supabase/tests/recovery.sql` verifies permissions and single-use mutation in a rolled-back transaction.
- `market-gateway`: fixed CoinGecko pricing, token acceptance and mainnet Jupiter route building. JWT verification on. App URL: `https://uedgoapztnatmathfzbf.supabase.co/functions/v1/market-gateway`.
- `waitlist-signup`, `waitlist-confirm`: preserved CAPTCHA/rate-limited waitlist flows, JWT verification on. They fail closed until their external configuration is supplied.

Root and web ignored `.env` files contain the actual project URL and public anon JWT. Provider secrets and service-role keys are absent from the client. Public example files contain placeholders.

Provisioning migration history uses server-assigned versions. The recovery SQL file
`20261211112522_solana_passkey_recovery.sql` is recorded on the hosted project as
version `20261211114030`, name `solana_passkey_recovery`; the SQL permissions and
single-use proof tests were run against that live schema. Earlier files 001-005 also
have server-assigned hosted timestamps. Do not blindly reapply these migrations to
this populated project or run a CLI push without first comparing its migration
history and reconciling version mappings. No data/history repair is needed for the
working deployed service merely because local and hosted version labels differ.

## Add provider secrets

In the Supabase dashboard, Edge Functions > Secrets, set `COINGECKO_API_KEY` and `COINGECKO_API_PLAN=pro` (or `demo` matching the key). For mainnet swap checkout also set `JUPITER_API_KEY` and `SOLANA_CLUSTER=mainnet-beta`; the Android build must use the same cluster. Devnet is the default. Platform-injected SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are already available to hosted functions.

For the website waitlist configure `ALLOWED_ORIGINS`, `TURNSTILE_SECRET_KEY`, a random `WAITLIST_IP_SALT` of at least 32 characters, and optional complete email-provider settings from `supabase/.env.example`. Set the matching public Turnstile site key in `web/.env`. Do not invent CAPTCHA or email credentials. Native identity/market requests have no browser Origin; browser requests require an exact allowed origin.

The connected provisioning tools deploy functions and SQL but do not expose a secret-setting operation. These provider values require dashboard/CLI access or a configured Supabase CLI access token.

## Permissions and checks

Live tests passed valid signatures, invalid signatures, replay protection, exact lookup, case preservation, cluster separation, enumeration denial and release. `supabase/tests/identity.sql` ran successfully in a rolled-back transaction on the project. The two exact lookup RPCs intentionally use SECURITY DEFINER with an empty search_path and narrowly scoped results. Advisor warnings for their public execution are expected; changing them to SECURITY INVOKER would require exposing identity tables. RLS without policies intentionally denies direct client access. New-project unused-index notices are informational.

`pg_cron` cleanup jobs remove expired challenge and rate-limit state. Hosted market health reports configuration readiness without exposing keys. Before a key is configured `/v1/prices` returns 503, and INR checkout is disabled. The Rust gateway offers the same API for separate hosting; its configuration lives only in `backend/.env`.
