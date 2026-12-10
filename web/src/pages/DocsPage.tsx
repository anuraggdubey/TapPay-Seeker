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
            <span className="docs-code">@username</span>, or pay a wallet address directly — secured by your phone's fingerprint, face or screen lock,
            on-device signing, and fast settlement across supported chains.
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
                <strong style={{ color: 'var(--text-dark)' }}>Solana, for Seeker</strong>. Your wallet key is created on your phone, stays in Android secure
                storage, and every payment needs your fingerprint, face or screen lock. You back up a 12-word recovery phrase once.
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
                      <td>Sender advertises payment data over HCE; receiver reads it; sender signs and settles on-chain.</td>
                    </tr>
                    <tr>
                      <td><strong>Username pay</strong></td>
                      <td>Remote / no tap</td>
                      <td>Search <span className="docs-code">@username</span> → resolved to wallet → send SOL, USDC, or another SPL token.</td>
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
                  <li><strong>Android 10+</strong> (target API 34). TapPay is Android-only.</li>
                  <li><strong>NFC hardware</strong> enabled in system settings.</li>
                  <li><strong>Two NFC-capable Android phones</strong> to test tap-to-pay end-to-end (sender + receiver).</li>
                  <li>iOS does not allow third-party Host Card Emulation — Apple Pay owns card emulation on iPhone.</li>
                </ul>
              </div>
              <div className="docs-card">
                <h3 style={{ marginTop: 0 }}>Account setup</h3>
                <ul>
                  <li>Create a wallet on your phone, protected by your <strong>fingerprint, face or screen lock</strong>, and write down your 12-word recovery phrase.</li>
                  <li>Optionally <strong>claim a username</strong> (e.g. <span className="docs-code">@anurag</span>) linked to your Solana address.</li>
                  <li>Keep a little <strong>SOL</strong> for fees, and USDC or another SPL token for the payment. CoinGecko prices it in INR.</li>
                  <li>Grant <strong>NFC</strong> and notification permissions when prompted.</li>
                </ul>
              </div>
              <div className="docs-card docs-card--lavender">
                <h3 style={{ marginTop: 0 }}>Network</h3>
                <ul>
                  <li>The phone app runs on <strong>Solana</strong> and is meant for <strong>Seeker</strong>.</li>
                  <li>Transactions confirm in about <strong>one second</strong> under normal conditions.</li>
                </ul>
              </div>
            </section>

            <section id="tap-pay" className="docs-section">
              <h2>Tap Pay (NFC)</h2>
              <p>
                Tap Pay uses <strong>Host Card Emulation (HCE)</strong> on the sender&apos;s phone and NFC reader mode on the
                receiver&apos;s phone. Payment details travel over a short-range NFC session; signing and broadcast always happen
                on-device — never on a TapPay server.
              </p>
              <h3>Sender flow</h3>
              <ol className="docs-steps">
                <li>Open TapPay and choose <strong>Send</strong> (or Tap Pay from home).</li>
                <li>Enter the amount and token (SOL, USDC, or another SPL token).</li>
                <li>When you see <strong>Ready to tap</strong>, your phone begins advertising the session over HCE.</li>
                <li>Hold your phone back-to-back with the receiver&apos;s phone (~4&nbsp;cm).</li>
                <li>After the receiver accepts, your phone <strong>signs locally</strong> and submits via <span className="docs-code">TapPayLedger</span> or <span className="docs-code">MultiTokenLedger</span>.</li>
                <li>Wait for the receipt — explorer link appears once the transaction is mined.</li>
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
              <p>Receiving is the NFC <strong>reader</strong> role — your wallet address is what the sender needs to complete payment.</p>
              <ol className="docs-steps">
                <li>Open TapPay and tap <strong>Receive</strong> (or follow the in-app prompt when a tap session is detected).</li>
                <li>Hold your phone near the sender&apos;s device when they are on the tap screen.</li>
                <li>Review amount, token, and sender details on the confirmation sheet.</li>
                <li>Tap <strong>Accept</strong> so the sender can finish signing and broadcasting.</li>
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
                <li>Registration is an on-chain transaction — your public address is bound to that name.</li>
              </ul>
              <h3>Pay someone by username</h3>
              <ol className="docs-steps">
                <li>Tap <strong>Pay</strong> and search for <span className="docs-code">@username</span>.</li>
                <li>Confirm the resolved wallet (truncated address shown for safety).</li>
                <li>Select SOL, USDC, or another SPL token. CoinGecko shows the INR value.</li>
                <li>Enter amount on the keypad and confirm with biometrics.</li>
                <li>The wallet signs a Solana transfer. Merchants receive USDC.</li>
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
                <li>The app validates checksum/format before you continue.</li>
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
              <p>TapPay supports native tokens and major stablecoins across supported chains for username and address sends. NFC tap flows use the same token picker before tapping.</p>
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
                      <td><strong>Any SPL token</strong></td>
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
                <li><strong>Non-custodial</strong> — TapPay never holds your funds; smart contracts forward payments atomically.</li>
                <li><strong>Keys on device</strong> — private material is stored with Android Keystore / Keychain wrappers, not plaintext.</li>
                <li><strong>Phone authentication</strong> — every payment requires your fingerprint, face or screen lock; one wallet per device, with a recovery phrase backup.</li>
                <li><strong>Session IDs</strong> — NFC payments use session hashing on <span className="docs-code">TapPayLedger</span> to reduce replay risk.</li>
                <li><strong>Verify before accept</strong> — on receive-tap, always confirm amount and sender on screen before accepting.</li>
              </ul>
              <p>
                Export or view sensitive material only from Account settings when you intentionally authenticate — treat secret
                keys like cash.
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
              <p>Solana settlement for the Seeker app (the phone app still to be ported; this site is the landing page):</p>
              <div className="docs-table-wrap">
                <table className="docs-table">
                  <thead>
                    <tr>
                      <th>Contract</th>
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
                      <td>Any SPL token</td>
                      <td>CoinGecko INR price, USDC to the merchant</td>
                      <td>
                        <a href="https://docs.solanamobile.com/get-started/mobile-wallet-adapter" target="_blank" rel="noopener noreferrer">
                          SPL tokens
                        </a>
                      </td>
                    </tr>
                    <tr>
                      <td>@username</td>
                      <td>@username to a Solana address</td>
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
                The Seeker APK is coming soon. Follow progress on the{' '}
                <Link to="/download">APK page</Link> — no developer setup required once it launches.
              </p>
              <ul>
                <li>Download and install the APK on any Android phone (Android 10+).</li>
                <li>After installing, turn on <strong>NFC</strong> on both phones and allow TapPay to use it.</li>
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
                  <li>Check spelling; usernames are unique on-chain.</li>
                  <li>Ensure the recipient registered a username on the selected chain.</li>
                </ul>
              </div>
              <div className="docs-card">
                <h3 style={{ marginTop: 0 }}>Transaction failed</h3>
                <ul>
                  <li>Not enough SOL for the fee, or not enough of the token you are sending.</li>
                  <li>Retry, then open the signature on a Solana explorer from the receipt.</li>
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
