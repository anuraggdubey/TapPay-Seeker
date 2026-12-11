# Solana RPC and privacy

TapPay uses one configured Solana RPC for account queries, simulation, confirmation and transfer verification. The connected wallet broadcasts through its own configured RPC when using MWA sign-and-send. Both providers can observe the public addresses, amounts and references they query or transmit, plus the caller network address. Private keys remain in the wallet.

The default build uses the public devnet RPC. A custom endpoint must use HTTPS without embedded username/password or fragments; query parameters may contain a provider API key and are stored on this device. They are not a secret from the APK or the device owner. TapPay verifies the expected genesis hash before accepting a connection. A genesis hash check detects wrong networks; it does not make an untrusted RPC truthful.

Receipts use confirmed commitment and verify transaction instructions, mint, owner, amount, reference and recipient net credit. There is no multi-provider receipt quorum. A dishonest RPC can misrepresent chain data. Use a trusted provider and understand that confirmed is weaker than finalized. Requests and history are scoped to the build cluster. The app does not silently switch networks or RPCs.

Price requests go through the configured market gateway. Provider API keys stay there. Identity requests go through Supabase. Rate limits store salted hashes rather than raw client IPs in application tables; hosting infrastructure may retain network logs. TapPay history is device-local encrypted storage. After reinstall the app can recover bounded, independently verified payments from this program's public receipts, but local metadata and older direct-transfer history can be lost.
