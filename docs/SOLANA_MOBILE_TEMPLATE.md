# Solana Mobile scaffold provenance

Generated on 11 December 2026 with the official CLI:

```sh
npx --yes solana-mobile@latest create solana-mobile-baseline --template expo-web3js-minimal --skip-install --skip-git --skip-init
```

The generated reference manifests, polyfill entry, and upstream Apache license are retained in `docs/solana-mobile-template/`. The complete generated workspace is local in ignored `.scratchpad/solana-mobile-baseline`.

The template uses Expo 58, React Native 0.88 and Wallet UI 4.4.1. TapPay retains its existing bare React Native 0.87 native Android shell and HCE/reader implementation. Its single-network provider, web3.js v1/MWA connection and explicit wallet approval architecture follow the generated baseline, adapted in `src/context/WalletContext.tsx` and `src/services/wallet.ts`. TapPay uses MWA directly to preserve encrypted authorization and exact account checks. It does not ship Expo Router or the template sample UI.

This is an adaptation into an existing native project, not an unchanged template deployment. Confirm with the track organizer that this satisfies the mandatory scaffold rule before submission. Do not represent scaffold generation alone as proof that the judged APK was built from the Expo template.
