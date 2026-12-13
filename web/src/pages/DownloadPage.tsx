import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Download } from 'lucide-react';
import { APK_DOWNLOAD_PATH, APK_RELEASE } from '../config';
import { PlayBentoGrid } from '../components/PlayBentoGrid';
import { runWaitlistPageMotion } from '../motion/initScrollAnimations';
import '../styles/waitlist.css';


export default function DownloadPage() {
  useEffect(() => runWaitlistPageMotion(), []);

  return (
    <div className="waitlist-page">
      <div className="waitlist-shell">
        <header className="waitlist-topbar">
          <Link to="/" className="waitlist-logo">
            <svg width="28" height="30" viewBox="0 0 100 100" fill="currentColor" aria-hidden><path d="M4 8H96L84.4 33H15.6ZM40.8 39H66V68L48.6 87H31.2L40.8 68Z" /></svg>
            tappay
          </Link>
          <Link to="/" className="waitlist-back">← Back to site</Link>
        </header>

        <h1 className="waitlist-headline" style={{ marginBottom: 20 }}>
          <em>TapPay.</em>
          In your pocket.
        </h1>
        <p className="waitlist-lede" style={{ marginBottom: 32 }}>
          Get the native Android app for Seeker. Pay by NFC, QR or username, with prices from CoinGecko and settlement on Solana devnet.
        </p>

        <div className="download-split-bar">
          <div className="download-split-left">
            <img src="/tappay-icon.svg" width="32" height="32" alt="TapPay logo" />
            <div>
              <div className="download-split-label">TapPay {APK_RELEASE.version} · Solana devnet</div>
              <div className="download-split-value">Android {APK_RELEASE.minAndroid}+ · {(APK_RELEASE.sizeBytes / 1_000_000).toFixed(1)} MB</div>
            </div>
          </div>
          <div className="download-split-divider" aria-hidden />
          <a
            href={APK_DOWNLOAD_PATH}
            download="TapPay.apk"
            className="download-split-right"
            style={{ textDecoration: 'none' }}
          >
            <span>Download TapPay.apk</span>
            <Download size={18} />
          </a>
        </div>

        <section className="download-install" aria-labelledby="install-title">
          <h2 id="install-title">Install. Connect. Make your first payment.</h2>
          <ol>
            <li>Open TapPay.apk and allow this browser to install apps when Android asks.</li>
            <li>Look for TapPay and its T logo in the installer. Open the app and create or import a wallet, or connect an Android wallet through Mobile Wallet Adapter.</li>
            <li>Use devnet SOL for fees. Receive a request by QR, username or NFC, review the recipient and amount, then approve.</li>
          </ol>
          <p>NFC needs two compatible phones. QR and username payments work without NFC. Passkeys need a compatible credential provider. This build uses test funds on devnet.</p>
          <p>Updating an existing installation? Keep your recovery phrase before uninstalling an older build that Android cannot update.</p>
          <details>
            <summary>Verify this download</summary>
            <p>SHA-256</p>
            <code>{APK_RELEASE.sha256}</code>
            <p><a href={APK_RELEASE.sourceUrl}>GitHub release download</a> · <a href="/download/release.json">Release details</a></p>
          </details>
        </section>

        <div style={{ marginTop: 48, marginBottom: 24 }}>
          <PlayBentoGrid variant="download" />
        </div>
      </div>
    </div>
  );
}
