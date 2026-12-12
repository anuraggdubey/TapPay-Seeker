import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Smartphone } from 'lucide-react';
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
          <em>Coming soon</em>
          Seeker APK.
        </h1>
        <p className="waitlist-lede" style={{ marginBottom: 32 }}>
          The Seeker APK is coming soon. Tap two Android phones to pay on Solana, with the amount priced by CoinGecko.
        </p>

        <div className="download-split-bar">
          <div className="download-split-left">
            <Smartphone size={20} />
            <div>
              <div className="download-split-label">Android APK</div>
              <div className="download-split-value">Seeker APK — coming soon</div>
            </div>
          </div>
          <div className="download-split-divider" aria-hidden />
          <a
            href="https://x.com/tapxpay"
            target="_blank"
            rel="noopener noreferrer"
            className="download-split-right"
            style={{ textDecoration: 'none' }}
          >
            <span>Follow @tapxpay for launch</span>
            <ArrowUpRight size={18} />
          </a>
        </div>

        <div style={{ marginTop: 48, marginBottom: 24 }}>
          <PlayBentoGrid variant="download" />
        </div>
      </div>
    </div>
  );
}
