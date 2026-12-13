import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, BookOpen, ExternalLink } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { DocsDemoVideo } from '../components/DemoVideoSection';
import { Footer } from '../components/Footer';
import '../styles/docs.css';

const SECTIONS = [
  { id: 'overview', label: 'Overview' },
  { id: 'requirements', label: 'Requirements' },
  { id: 'tap-pay', label: 'Tap Pay (NFC)' },
  { id: 'receive-tap', label: 'Receive via tap' },
  { id: 'username-pay', label: 'Username pay' },
  { id: 'address-pay', label: 'Address pay' },
  { id: 'tokens', label: 'Tokens & amounts' },
  { id: 'security', label: 'Security' },
  { id: 'network', label: 'Network' },
  { id: 'contracts', label: 'Contracts' },
  { id: 'testing', label: 'Get the app' },
  { id: 'troubleshooting', label: 'Troubleshooting' },
  { id: 'community', label: 'Updates & X' },
] as const;

export default function DocsPage() {
  const [activeId, setActiveId] = useState<string>('overview');

  useEffect(() => {
    const ids = SECTIONS.map((s) => s.id);
    const elements = ids.map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    if (!elements.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: '-20% 0px -55% 0px', threshold: [0, 0.25, 0.5] },
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <div className="docs-page">
      <Navbar />

      <div className="phantom-container docs-main">
        <header className="docs-hero">
          <div className="docs-hero-kicker">
            <BookOpen size={14} strokeWidth={2.25} />
            Product documentation
          </div>
          <h1>Everything you need to use TapPay</h1>
          <p className="docs-hero-lede">
            TapPay Seeker is a native Android wallet for Seeker on Solana. Send money with a physical NFC tap, search{' '}
            <span className="docs-code">@username</span>, or pay a wallet address directly. Review each payment in TapPay, then approve it in your connected Solana wallet.
          </p>
          <div className="docs-hero-cta-row">
            <Link to="/#prerequisites" className="docs-btn docs-btn--primary">
              View requirements
              <ArrowUpRight size={16} />
            </Link>
            <Link to="/#watch-demo" className="docs-btn docs-btn--ghost">
              Watch product film
            </Link>
          </div>
        </header>

        <nav className="docs-mobile-nav" aria-label="Documentation sections">
          {SECTIONS.map((s) => (
            <a key={s.id} href={`#${s.id}`}>{s.label}</a>
          ))}
        </nav>

        <div className="docs-layout">
          <aside className="docs-sidebar" aria-label="On this page">
            {SECTIONS.map((s) => (
              <a
                key={s.id}
                href={`#${s.id}`}
                className={`docs-nav-link${activeId === s.id ? ' is-active' : ''}`}
              >
                {s.label}
              </a>
            ))}
          </aside>

          <main className="docs-content">
            <section id="overview" className="docs-section">
              <h2>Overview</h2>
              <p>
                TapPay combines contactless NFC with human-readable payments on{' '}
                <strong style={{ color: 'var(--text-dark)' }}>Solana, for Seeker</strong>. Connect a Solana wallet through Mobile Wallet Adapter. The wallet holds your keys and controls payment approval and recovery.
              </p>
              <DocsDemoVideo />
              <div className="docs-table-wrap">
                <table className="docs-table">
                  <thead>
                    <tr>
                      <th>Mode</th>
                      <th>Best for</th>
                      <th>What happens</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td><strong>Tap Pay (NFC)</strong></td>
                      <td>In-person, two phones</td>
                      <td>Recipient advertises a Solana Pay request over HCE; payer reads, reviews and approves it in their wallet.</td>
                    </tr>
                    <tr>
                      <td><strong>Username pay</strong></td>
                      <td>Remote / no tap</td>
                      <td>Search <span className="docs-code">@username</span> → resolved to wallet → send SOL or USDC; eligible mainnet input tokens can fund USDC settlement.</td>
                    </tr>
                    <tr>
                      <td><strong>Address pay</strong></td>
                      <td>Power users &amp; integrations</td>
                      <td>Paste or scan a Solana address, pick token, confirm send.</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>

            <section id="requirements" className="docs-section">
              <h2>Requirements</h2>
              <p>Before installing TapPay, confirm your setup matches these constraints — NFC tap pay cannot run in a browser or on iOS.</p>
              <div className="docs-card docs-card--mint">
                <h3 style={{ marginTop: 0 }}>Device &amp; OS</h3>
                <ul>
                  <li><strong>Android 10+</strong> with an MWA-compatible Solana wallet. The NFC product targets Android.</li>
                  <li><strong>NFC hardware</strong> enabled in system settings.</li>
                  <li><strong>Two NFC-capable Android phones</strong> to test tap-to-pay end-to-end (sender + receiver).</li>
                  <li>This build uses Android Host Card Emulation; the iOS project is not the submission target.</li>
                </ul>
              </div>
              <div className="docs-card">
                <h3 style={{ marginTop: 0 }}>Account setup</h3>
                <ul>
                  <li>Connect an existing MWA-compatible Solana wallet. Follow that wallet's instructions to secure and back up your account.</li>
                  <li>Optionally <strong>claim a username</strong> (e.g. <span className="docs-code">@anurag</span>) linked to your Solana address.</li>
                  <li>Keep a little <strong>SOL</strong> for fees, and USDC or another SPL token for the payment. CoinGecko prices it in INR.</li>
                  <li>Grant <strong>NFC</strong> and notification permissions when prompted.</li>
                </ul>
              </div>
              <div className="docs-card docs-card--lavender">
                <h3 style={{ marginTop: 0 }}>Network</h3>
                <ul>
                  <li>The phone app runs on <strong>Solana</strong> and is meant for <strong>Seeker</strong>.</li>
                  <li>Payment status follows verified on-chain transfers at confirmed commitment. Timing depends on the wallet, RPC and network.</li>
                </ul>
              </div>
            </section>

            <section id="tap-pay" className="docs-section">
              <h2>Tap Pay (NFC)</h2>
              <p>
                Tap Pay uses <strong>Host Card Emulation (HCE)</strong> on the recipient&apos;s phone and NFC reader mode on the
                payer&apos;s phone. Payment details travel over a short-range NFC session; the connected wallet approves, signs and broadcasts. A TapPay server never receives the private key.
              </p>
              <h3>Sender flow</h3>
              <ol className="docs-steps">
                <li>Open TapPay and choose <strong>Send</strong> (or Tap Pay from home).</li>
                <li>Enter the amount, or scan the recipient's fixed SOL / USDC request.</li>
                <li>Choose Scan Payment Request. The recipient keeps Receive open to advertise their request over HCE.</li>
                <li>Hold your phone back-to-back with the receiver&apos;s phone (~4&nbsp;cm).</li>
                <li>Review the recipient, amount, fee and account rent, then approve the transfer in your connected Solana wallet.</li>
                <li>Wait for the receipt — explorer link appears once the transfer is verified on Solana.</li>
              </ol>
              <div className="docs-card">
                <p style={{ margin: 0 }}>
                  <strong>Why native Android?</strong> Web NFC in Chrome can read/write NDEF tags but cannot emulate a payment
                  card. <span className="docs-code">HostApduService</span> is a system API only available to installed apps.
                </p>
              </div>
            </section>

            <section id="receive-tap" className="docs-section">
              <h2>Receive via tap</h2>
              <p>Receiving uses NFC <strong>HCE</strong> to advertise your wallet address, reference, network and expiry. QR shares the same request.</p>
              <ol className="docs-steps">
                <li>Open TapPay and tap <strong>Receive</strong>. Optionally set a SOL, USDC or INR amount.</li>
                <li>Hold your phone near the sender&apos;s device when they are on the tap screen.</li>
                <li>Keep Receive foregrounded while the payer reads the request and approves their payment.</li>
                <li>Use the QR option if phone-to-phone NFC is unavailable.</li>
                <li>Your activity feed updates when the on-chain payment confirms.</li>
              </ol>
            </section>

            <section id="username-pay" className="docs-section">
              <h2>Username pay</h2>
              <p>
                Username pay works like sending to a handle instead of a long account address. The handle resolves to a Solana address.
              </p>
              <h3>Claim your username</h3>
              <ul>
                <li>From <strong>Account</strong> or onboarding, pick a unique handle (stored without the <span className="docs-code">@</span> in the registry).</li>
                <li>Registration signs a fresh Ed25519 ownership challenge. Supabase binds the handle to your address and network; no payment transaction is required.</li>
              </ul>
              <h3>Pay someone by username</h3>
              <ol className="docs-steps">
                <li>Tap <strong>Pay</strong> and search for <span className="docs-code">@username</span>.</li>
                <li>Confirm the resolved wallet (truncated address shown for safety).</li>
                <li>Select SOL, USDC or INR. Fresh server-side CoinGecko prices convert INR requests to USDC.</li>
                <li>Enter the amount on the keypad and approve through your connected wallet.</li>
                <li>The wallet signs a Solana transfer. USDC checkout may use eligible mainnet input tokens through Jupiter.</li>
              </ol>
            </section>

            <section id="address-pay" className="docs-section">
              <h2>Address pay</h2>
              <p>
                When you already have a wallet address (from a friend, invoice, or another app), use <strong>Send to address</strong>{' '}
                in the Pay flow.
              </p>
              <ol className="docs-steps">
                <li>Choose <strong>Pay</strong> → enter or paste a Solana address.</li>
                <li>The app validates the exact base58 public key before you continue.</li>
                <li>Pick token and amount, then confirm — same signing pipeline as username pay.</li>
                <li>Receipts show the address and, when available, reverse username lookup.</li>
              </ol>
              <p>
                You can copy your own address from <strong>Home</strong> or <strong>Settings</strong> to receive funds from others
                without NFC.
              </p>
            </section>

            <section id="tokens" className="docs-section">
              <h2>Tokens &amp; amounts</h2>
              <p>Direct payments support SOL and USDC on the configured Solana cluster. On mainnet, a USDC checkout can use an eligible classic SPL token or SOL as exact input through Jupiter.</p>
              <div className="docs-table-wrap">
                <table className="docs-table">
                  <thead>
                    <tr>
                      <th>Token</th>
                      <th>Use</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td><strong>SOL</strong></td>
                      <td>Network fees and native transfers</td>
                    </tr>
                    <tr>
                      <td><strong>Eligible SPL tokens</strong></td>
                      <td>Priced with CoinGecko, checked for basic token safety, settled to USDC</td>
                    </tr>
                    <tr>
                      <td><strong>USDC</strong></td>
                      <td>Merchant settlement on Solana. Price data by CoinGecko.</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p>Ensure sufficient token balance and a little SOL for the network fee.</p>
            </section>

            <section id="security" className="docs-section">
              <h2>Security</h2>
              <ul>
                <li><strong>Non-custodial</strong> — the connected wallet holds your keys. Existing Solana programs execute payments.</li>
                <li><strong>Keys in your wallet</strong> — TapPay stores wallet authorization securely and encrypts local payment history with Android Keystore protection.</li>
                <li><strong>Wallet approval</strong> — each payment requires wallet signing. Authentication and account recovery follow your wallet's policies.</li>
                <li><strong>Payment references</strong> — expiring requests and durable pending records prevent duplicate app submissions. References do not create global on-chain exactly-once execution.</li>
                <li><strong>Verify before success</strong> — the receipt checks the actual transfer, amount, mint, recipient and reference before showing confirmed.</li>
              </ul>
              <p>
                Never enter your recovery phrase or private key into TapPay. Use your connected wallet for account recovery.
              </p>
            </section>

            <section id="network" className="docs-section">
              <h2>Network</h2>
              <div className="docs-table-wrap">
                <table className="docs-table">
                  <tbody>
                    <tr>
                      <th>Network</th>
                      <td>Solana on Seeker</td>
                    </tr>
                    <tr>
                      <th>Cluster</th>
                      <td><span className="docs-code">devnet</span> by default</td>
                    </tr>
                    <tr>
                      <th>Prices</th>
                      <td>CoinGecko, attributed on screen</td>
                    </tr>
                    <tr>
                      <th>Wallet</th>
                      <td>Mobile Wallet Adapter or Seeker Connect</td>
                    </tr>
                    <tr>
                      <th>Explorer</th>
                      <td>
                        <a href="https://explorer.solana.com" target="_blank" rel="noopener noreferrer">
                          explorer.solana.com <ExternalLink size={12} style={{ verticalAlign: 'middle' }} />
                        </a>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>

            <section id="contracts" className="docs-section">
              <h2>Settlement</h2>
              <p>Payments use the Solana System, SPL Token, Associated Token Account and Memo programs. Jupiter combines eligible mainnet swaps with the exact merchant USDC transfer in one transaction. No custom custody program is required.</p>
              <div className="docs-table-wrap">
                <table className="docs-table">
                  <thead>
                    <tr>
                      <th>Payment path</th>
                      <th>Role</th>
                      <th>Address</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>SOL and USDC</td>
                      <td>NFC tap, then a Solana transfer</td>
                      <td>
                        <a href="https://docs.solanamobile.com" target="_blank" rel="noopener noreferrer">
                          SOL / USDC
                        </a>
                      </td>
                    </tr>
                    <tr>
                      <td>Eligible SPL tokens</td>
                      <td>CoinGecko INR price, USDC to the merchant</td>
                      <td>
                        <a href="https://docs.solanamobile.com/get-started/mobile-wallet-adapter" target="_blank" rel="noopener noreferrer">
                          SPL tokens
                        </a>
                      </td>
                    </tr>
                    <tr>
                      <td>@username</td>
                      <td>Wallet-signed Supabase identity to a Solana address</td>
                      <td>
                        <a href="https://docs.coingecko.com" target="_blank" rel="noopener noreferrer">
                          Seeker
                        </a>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p>Price data by CoinGecko wherever a fiat amount is shown.</p>
            </section>

            <section id="testing" className="docs-section">
              <h2>Get the app</h2>
              <p>
                Install the signed TapPay devnet build from the{' '}
                <Link to="/download">APK download page</Link>. No developer setup required.
              </p>
              <ul>
                <li>Download TapPay.apk and install it on Android 7.0+. Use devnet funds for testing.</li>
                <li>For taps, turn on <strong>NFC</strong> on both compatible phones. QR and username payments work without NFC.</li>
                <li>If taps fail, disable battery saver limits for TapPay and keep phones steady, backs together.</li>
                <li>
                  No second phone handy? Use the <Link to="/#demo">NFC simulator</Link> on the home page to see how tap
                  pay feels.
                </li>
              </ul>
            </section>

            <section id="troubleshooting" className="docs-section">
              <h2>Troubleshooting</h2>
              <div className="docs-card">
                <h3 style={{ marginTop: 0 }}>Tap not detected</h3>
                <ul>
                  <li>Confirm both devices are Android with NFC on.</li>
                  <li>Keep phones steady, backs aligned, for 1–2 seconds.</li>
                  <li>Sender must stay on the &quot;Ready to tap&quot; screen until handshake completes.</li>
                </ul>
              </div>
              <div className="docs-card">
                <h3 style={{ marginTop: 0 }}>Username not found</h3>
                <ul>
                  <li>Check spelling; handles are registered in the cluster-scoped Supabase registry.</li>
                  <li>Ensure the recipient registered a username on the selected Solana cluster.</li>
                </ul>
              </div>
              <div className="docs-card">
                <h3 style={{ marginTop: 0 }}>Transaction failed</h3>
                <ul>
                  <li>Not enough SOL for the fee, or not enough of the token you are sending.</li>
                  <li>Open History and inspect the signature before retrying an interrupted payment.</li>
                </ul>
              </div>
            </section>

            <section id="community" className="docs-section">
              <h2>Updates &amp; X</h2>
              <p>Product updates, launch timing, and support threads are posted on X. Follow us for APK drops and mainnet news.</p>
              <div className="docs-x-banner">
                <div>
                  <strong>@tapxpay on X</strong>
                  <p>Announcements, demos, and community questions.</p>
                </div>
                <a href="https://x.com/tapxpay" target="_blank" rel="noopener noreferrer">
                  Follow @tapxpay
                  <ArrowUpRight size={16} />
                </a>
              </div>
              <p style={{ marginTop: 20 }}>
                Building the phone app? Start with{' '}
                <a href="https://docs.solanamobile.com" target="_blank" rel="noopener noreferrer">
                  Solana Mobile docs
                </a>
                .
              </p>
            </section>
          </main>
        </div>
      </div>

      <Footer />
    </div>
  );
}
