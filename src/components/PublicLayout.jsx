import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Archive,
  ChevronDown,
  Clock,
  Film,
  FolderKanban,
  Gauge,
  Menu,
  Plus,
  Scissors,
  SlidersHorizontal,
  Smartphone,
  Upload,
  Webhook,
  X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { USE_CASES } from '../data/catalog.js';
import { ChatWidget } from './ChatWidget.jsx';

function getTimeLeft(targetMs) {
  const diff = Math.max(0, targetMs - Date.now());
  const d = Math.floor(diff / (1000 * 60 * 60 * 24));
  const h = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const m = Math.floor((diff / (1000 * 60)) % 60);
  const s = Math.floor((diff / 1000) % 60);
  return {
    d: String(d).padStart(2, '0'),
    h: String(h).padStart(2, '0'),
    m: String(m).padStart(2, '0'),
    s: String(s).padStart(2, '0')
  };
}

export function PublicLayout({ children }) {
  const { user } = useAuth();
  const location = useLocation();
  const [openMenu, setOpenMenu] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const closeTimer = useRef(null);
  const navRef = useRef(null);
  const targetRef = useRef(Date.now() + 3 * 24 * 60 * 60 * 1000 + 6 * 60 * 60 * 1000);
  const [timeLeft, setTimeLeft] = useState(() => getTimeLeft(targetRef.current));

  useEffect(() => {
    const id = setInterval(() => setTimeLeft(getTimeLeft(targetRef.current)), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    setOpenMenu(null);
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onDoc = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) setOpenMenu(null);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  const enterMenu = (name) => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setOpenMenu(name);
  };
  const leaveMenu = () => {
    closeTimer.current = setTimeout(() => setOpenMenu(null), 150);
  };

  return (
    <div className="po-page">
      <div className="po-promo">
        <span className="po-promo-badge">Offer</span>
        <span>3 months free on yearly plans</span>
        <span className="po-countdown" aria-label="Countdown timer">
          <span className="po-cd-box">{timeLeft.d}</span>:
          <span className="po-cd-box">{timeLeft.h}</span>:
          <span className="po-cd-box">{timeLeft.m}</span>:
          <span className="po-cd-box po-cd-tick" key={timeLeft.s}>{timeLeft.s}</span>
        </span>
        <Link className="po-promo-cta" to="/pricing">Claim it <span className="po-arrow">&rarr;</span></Link>
      </div>

      <div className="po-nav-wrap" ref={navRef} onMouseLeave={leaveMenu}>
        <header className="po-nav-pill">
          <Link to="/" className="po-brand" aria-label="Clipy home">
            <span className="po-brand-mark" aria-hidden="true">
              <Scissors size={16} strokeWidth={2.3} />
            </span>
            <span>Clipy</span>
          </Link>

          <nav className="po-nav-links" aria-label="Main">
            <button
              type="button"
              className={`po-nav-item${openMenu === 'modules' ? ' open' : ''}`}
              onMouseEnter={() => enterMenu('modules')}
              onClick={() => setOpenMenu(openMenu === 'modules' ? null : 'modules')}
            >
              Modules <ChevronDown size={14} className="po-chev" />
            </button>
            <button
              type="button"
              className={`po-nav-item${openMenu === 'usecases' ? ' open' : ''}`}
              onMouseEnter={() => enterMenu('usecases')}
              onClick={() => setOpenMenu(openMenu === 'usecases' ? null : 'usecases')}
            >
              Use cases <ChevronDown size={14} className="po-chev" />
            </button>
            <button
              type="button"
              className={`po-nav-item${openMenu === 'resources' ? ' open' : ''}`}
              onMouseEnter={() => enterMenu('resources')}
              onClick={() => setOpenMenu(openMenu === 'resources' ? null : 'resources')}
            >
              Resources <ChevronDown size={14} className="po-chev" />
            </button>
            <Link to="/pricing" className="po-nav-item">Pricing</Link>
          </nav>

          <div className="po-nav-actions">
            {user ? (
              <Link to="/app" className="po-btn-blue">Open studio</Link>
            ) : (
              <>
                <Link to="/login" className="po-login-link">Log in &rarr;</Link>
                <Link to="/signup" className="po-btn-blue">
                  <Plus size={15} strokeWidth={2.4} /> Start free
                </Link>
              </>
            )}
            <button
              type="button"
              className="po-burger"
              aria-label="Toggle menu"
              onClick={() => setMobileOpen((v) => !v)}
            >
              {mobileOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>

          {openMenu === 'modules' && (
            <div className="po-mega" onMouseEnter={() => enterMenu('modules')}>
              <div className="po-mega-grid-3">
                <div>
                  <p className="po-mega-label">Capture & Edit</p>
                  <Link className="po-mega-link" to="/modules/upload"><span className="po-mega-ico"><Upload size={15} /></span><span><b>Upload</b><small>Video intake & FFprobe</small></span></Link>
                  <Link className="po-mega-link" to="/modules/timeline"><span className="po-mega-ico"><SlidersHorizontal size={15} /></span><span><b>Timeline</b><small>Handles & byte-range seek</small></span></Link>
                  <Link className="po-mega-link" to="/modules/trim"><span className="po-mega-ico"><Scissors size={15} /></span><span><b>Trim</b><small>Speed, fades, and mute</small></span></Link>
                </div>
                <div>
                  <p className="po-mega-label">Render & Export</p>
                  <Link className="po-mega-link" to="/modules/aspect-presets"><span className="po-mega-ico"><Smartphone size={15} /></span><span><b>Aspect Presets</b><small>9:16, 4:5, 1:1, 16:9</small></span></Link>
                  <Link className="po-mega-link" to="/modules/render-queue"><span className="po-mega-ico"><Gauge size={15} /></span><span><b>Render Queue</b><small>Background FFmpeg jobs</small></span></Link>
                  <Link className="po-mega-link" to="/modules/formats"><span className="po-mega-ico"><Film size={15} /></span><span><b>Formats</b><small>MP4, WebM, and GIF</small></span></Link>
                </div>
                <div>
                  <p className="po-mega-label">Manage</p>
                  <Link className="po-mega-link" to="/modules/bulk-export"><span className="po-mega-ico"><Archive size={15} /></span><span><b>Bulk Export</b><small>Download batch as ZIP</small></span></Link>
                  <Link className="po-mega-link" to="/modules/clip-history"><span className="po-mega-ico"><Clock size={15} /></span><span><b>Clip History</b><small>Search, filter & preview</small></span></Link>
                  <Link className="po-mega-link" to="/modules/workspaces"><span className="po-mega-ico"><FolderKanban size={15} /></span><span><b>Workspaces</b><small>Shows & client isolation</small></span></Link>
                </div>
              </div>
              <div className="po-mega-foot">
                <Link to="/modules">See all modules &rarr;</Link>
              </div>
            </div>
          )}

          {openMenu === 'usecases' && (
            <div className="po-mega" onMouseEnter={() => enterMenu('usecases')}>
              <div className="po-mega-grid-2">
                {USE_CASES.map(({ slug, title, shortDesc, Icon }) => (
                  <Link key={slug} className="po-mega-link" to={`/use-cases/${slug}`}>
                    <span className="po-mega-ico"><Icon size={15} /></span>
                    <span>
                      <b>{title}</b>
                      <small>{shortDesc}</small>
                    </span>
                  </Link>
                ))}
              </div>
              <div className="po-mega-foot">
                <Link to="/use-cases">All use cases &rarr;</Link>
              </div>
            </div>
          )}

          {openMenu === 'resources' && (
            <div className="po-mega" style={{ width: 520 }} onMouseEnter={() => enterMenu('resources')}>
              <div className="po-mega-grid-2">
                <div>
                  <p className="po-mega-label">Workflow</p>
                  <Link className="po-mega-link" to="/how-it-works"><span className="po-mega-ico"><Gauge size={15} /></span><span><b>How it works</b><small>4-step clipping pipeline</small></span></Link>
                  <Link className="po-mega-link" to="/modules/integrations"><span className="po-mega-ico"><Webhook size={15} /></span><span><b>Integrations</b><small>Webhooks & optional WhatsApp</small></span></Link>
                </div>
                <div>
                  <p className="po-mega-label">App Portal</p>
                  <Link className="po-mega-link" to="/app/studio"><span className="po-mega-ico"><Scissors size={15} /></span><span><b>Clip Studio</b><small>Open editor workspace</small></span></Link>
                  <Link className="po-mega-link" to="/app/clips"><span className="po-mega-ico"><Archive size={15} /></span><span><b>Clips Library</b><small>History & bulk ZIP export</small></span></Link>
                </div>
              </div>
            </div>
          )}
        </header>

        {mobileOpen && (
          <div style={{ pointerEvents: 'auto', maxWidth: 420, margin: '10px auto 0', padding: 14, borderRadius: 20, background: '#fff', boxShadow: '0 20px 50px rgba(0,0,0,0.14)', display: 'flex', flexDirection: 'column', gap: 6 }}>
            <Link className="po-mega-link" to="/modules"><b>Modules</b></Link>
            <Link className="po-mega-link" to="/use-cases"><b>Use cases</b></Link>
            <Link className="po-mega-link" to="/how-it-works"><b>How it works</b></Link>
            <Link className="po-mega-link" to="/pricing"><b>Pricing</b></Link>
            <Link className="po-mega-link" to="/login"><b>Log in</b></Link>
          </div>
        )}
      </div>

      <main id="main">{children}</main>

      <footer className="po-footer">
        <div className="po-wrap">
          <div className="po-foot-grid">
            <div>
              <Link to="/" className="po-brand">
                <span className="po-brand-mark"><Scissors size={16} strokeWidth={2.3} /></span>
                <span>Clipy</span>
              </Link>
              <p style={{ margin: '14px 0 0', fontSize: 13.5, color: 'var(--po-muted)', maxWidth: 260, lineHeight: 1.55 }}>
                Clip once, render in the background with FFmpeg, and export single clips or bulk ZIP archives.
              </p>
            </div>
            <div className="po-foot-col">
              <h4>Modules</h4>
              <Link to="/modules/upload">Upload</Link>
              <Link to="/modules/timeline">Timeline</Link>
              <Link to="/modules/trim">Trim</Link>
              <Link to="/modules/aspect-presets">Aspect Presets</Link>
              <Link to="/modules/render-queue">Render Queue</Link>
            </div>
            <div className="po-foot-col">
              <h4>Export</h4>
              <Link to="/modules/formats">Formats</Link>
              <Link to="/modules/bulk-export">Bulk Export</Link>
              <Link to="/modules/clip-history">Clip History</Link>
              <Link to="/modules/workspaces">Workspaces</Link>
              <Link to="/modules/integrations">Integrations</Link>
            </div>
            <div className="po-foot-col">
              <h4>Use cases</h4>
              <Link to="/use-cases/podcasts">Podcasts</Link>
              <Link to="/use-cases/live-streams">Live streams</Link>
              <Link to="/use-cases/short-form-creators">Short-form</Link>
              <Link to="/use-cases/product-demos">Product demos</Link>
              <Link to="/use-cases/agencies-teams">Agencies</Link>
            </div>
            <div className="po-foot-col">
              <h4>Account</h4>
              <Link to="/pricing">Pricing</Link>
              <Link to="/how-it-works">How it works</Link>
              <Link to="/login">Log in</Link>
              <Link to="/signup">Start free</Link>
              <Link to="/app/studio">Clip Studio</Link>
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, paddingTop: 18, borderTop: '1px solid var(--po-border)', fontSize: 12.5, color: 'var(--po-muted)' }}>
            <span>&copy; 2026 Clipy. All rights reserved.</span>
            <span><span className="po-live-dot" />Live FFmpeg Engine</span>
          </div>
        </div>
        <div className="po-watermark" aria-hidden="true">Clipy</div>
      </footer>
      <ChatWidget />
    </div>
  );
}
