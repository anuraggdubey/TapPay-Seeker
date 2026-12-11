import React from 'react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import '../styles/docs.css';
const sections = [
  [
    'Connect your wallet',
    'TapPay is a native Android app. Install a Solana wallet supporting Mobile Wallet Adapter. Connect the account for the network shown in the app. TapPay never imports a recovery phrase or private key.',
  ],
  [
    'Receive with NFC or QR',
    'The recipient enters an INR, USDC or SOL amount and creates a two-minute request. INR is converted to USDC using fresh server-side CoinGecko prices. The recipient advertises the request through Android HCE and displays the same Solana Pay link as a QR.',
  ],
  [
    'Approve a payment',
    'The payer starts the NFC reader or scans the QR, then reviews the exact recipient, token amount, network, fee and account rent. Simulation must pass before wallet approval. On mainnet, eligible tokens may be swapped with an exact input amount and the merchant paid USDC in one transaction. Devnet uses direct SOL or USDC transfers.',
  ],
  [
    'Payment status',
    'Wallet approval is followed by on-chain verification of the transfer, reference, amount, mint and recipient. If the wallet response is interrupted, check History before attempting another payment. Pending requests survive app restart. Confirmed means confirmed by the configured Solana RPC, not irreversible finality.',
  ],
  [
    'Your username',
    'A wallet-signed, expiring Ed25519 challenge authorizes registration and release. The database exposes exact lookups rather than directory browsing. Addresses retain base58 case. A released handle is reserved for its previous owner for 60 days. Always inspect the resolved address.',
  ],
  [
    'Privacy and pricing',
    'History is encrypted on this device with a key protected by Android Keystore. Wallet authorization is stored in Keychain. Your RPC can observe account and transaction queries. CoinGecko and Jupiter keys stay on the hosted market gateway or the standalone Rust server. Stale prices cannot create an INR checkout.',
  ],
  [
    'Android requirements',
    'An Android device with an MWA wallet is required. NFC and HCE require supported hardware on both phones; QR camera scanning is the fallback. Keep the recipient screen foregrounded. Physical NFC and real wallet acceptance remain release gates; see checklist.md in the repository.',
  ],
  [
    'Contracts and networks',
    'Payments use the existing Solana System, SPL Token, Associated Token Account and Memo programs. Mainnet swaps use Jupiter. TapPay does not require a custom custody contract. Fees and account creation rent require SOL. Devnet funds have no monetary value.',
  ],
];
export default function DocsPage() {
  return (
    <div className="docs-page">
      <Navbar />
      <main style={{ maxWidth: 900, margin: '130px auto 80px', padding: 24 }}>
        <h1>TapPay on Solana</h1>
        <p>
          Implementation guide. Distribution and live acceptance status are
          tracked in the repository checklist.
        </p>
        {sections.map(([title, body]) => (
          <section key={title} style={{ margin: '40px 0' }}>
            <h2>{title}</h2>
            <p style={{ lineHeight: 1.8 }}>{body}</p>
          </section>
        ))}
        <p>
          Price data provided by{' '}
          <a href="https://www.coingecko.com/en/api">CoinGecko</a>. Token market
          data provided by GeckoTerminal.
        </p>
      </main>
      <Footer />
    </div>
  );
}
