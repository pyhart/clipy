import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ChevronDown } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const SHORTCUTS = [
  { key: 'Space', action: 'Play or pause video inside active clip range' },
  { key: 'I', action: 'Set clip In point at current playhead position' },
  { key: 'O', action: 'Set clip Out point at current playhead position' },
  { key: 'Arrow Left / Right', action: 'Seek backward or forward by 1 second' },
  { key: 'Ctrl + K', action: 'Open quick workspace navigation palette' }
];

const FAQS = [
  {
    q: 'Does video rendering freeze the browser?',
    a: 'No. Every render runs as a background FFmpeg process managed by the server queue. Live progress streams back over Server-Sent Events while you continue editing other clips.'
  },
  {
    q: 'Do I need native build tools for SQLite?',
    a: 'No. Clipy uses the built-in node:sqlite module available in Node.js 22.5 and newer, configured in WAL mode for fast concurrent reads and writes.'
  },
  {
    q: 'Can I download multiple clips at once?',
    a: 'Yes. Select any completed clips in the Clips library and click Download ZIP to stream a single archive directly to your device.'
  }
];

export function HowItWorksPage() {
  const { user } = useAuth();
  const [openFaq, setOpenFaq] = useState(0);

  return (
    <PublicLayout>
      <section className="s-page-hero">
        <div className="s-wrap">
          <h1>How it works</h1>
        </div>
      </section>

      <section className="s-sec" style={{ paddingTop: 28 }}>
        <div className="s-wrap">
          <div className="pipe-row">
            <div className="pipe-copy">
              <div className="pipe-num">STEP 01</div>
              <h2>Upload or generate a source video</h2>
              <p>Drop MP4, MOV, WebM, or MKV files into your workspace. Clipy runs FFprobe immediately and extracts a preview frame.</p>
              <ul className="pipe-points">
                <li><Check size={16} style={{ color: 'var(--ok)' }} />Automatic duration, resolution, and codec probe</li>
                <li><Check size={16} style={{ color: 'var(--ok)' }} />One-click sample video generator for quick testing</li>
              </ul>
            </div>
            <div className="pipe-visual">
              <div className="pipe-meta-row"><span className="muted">File</span><strong>keynote-recording.mp4</strong></div>
              <div className="pipe-meta-row"><span className="muted">Resolution</span><strong>1920 x 1080</strong></div>
              <div className="pipe-meta-row"><span className="muted">Frame rate</span><strong>30 fps</strong></div>
              <div className="pipe-meta-row"><span className="muted">Video codec</span><strong>h264</strong></div>
              <div className="pipe-meta-row"><span className="muted">Audio track</span><strong>aac 44.1 kHz</strong></div>
            </div>
          </div>

          <div className="pipe-row flip">
            <div className="pipe-copy">
              <div className="pipe-num">STEP 02</div>
              <h2>Scrub the timeline and set bounds</h2>
              <p>Drag the start and end handles directly on the ruler, type exact seconds, or press I and O while watching the video preview.</p>
              <ul className="pipe-points">
                <li><Check size={16} style={{ color: 'var(--ok)' }} />Byte-range seeking for instant scrubbing</li>
                <li><Check size={16} style={{ color: 'var(--ok)' }} />Adjustable speed, fade in/out, and audio mute</li>
              </ul>
            </div>
            <div className="pipe-visual">
              <div className="timeline-ruler">
                <span>00:00.0</span><span>00:30.0</span><span>01:00.0</span><span>01:30.0</span>
              </div>
              <div className="timeline-track" style={{ pointerEvents: 'none' }}>
                <div className="timeline-selection" style={{ left: '22%', width: '44%' }}>
                  <div className="timeline-handle start" />
                  <div className="timeline-handle end" />
                </div>
                <div className="timeline-playhead" style={{ left: '41%' }} />
              </div>
              <div className="row-between" style={{ marginTop: 12, fontSize: 13 }}>
                <span className="muted">In: <strong style={{ color: 'var(--ink)' }}>00:19.8</strong></span>
                <span className="muted">Length: <strong style={{ color: 'var(--ink)' }}>39.6s</strong></span>
                <span className="muted">Out: <strong style={{ color: 'var(--ink)' }}>00:59.4</strong></span>
              </div>
            </div>
          </div>

          <div className="pipe-row">
            <div className="pipe-copy">
              <div className="pipe-num">STEP 03</div>
              <h2>Render in the background queue</h2>
              <p>Pick your aspect ratio and output format, then queue the clip. FFmpeg encodes in parallel workers while updating progress live.</p>
              <ul className="pipe-points">
                <li><Check size={16} style={{ color: 'var(--ok)' }} />H.264 MP4, VP9 WebM, and GIF support</li>
                <li><Check size={16} style={{ color: 'var(--ok)' }} />Real-time Server-Sent Events progress</li>
              </ul>
            </div>
            <div className="pipe-visual stack" style={{ gap: 14 }}>
              <div>
                <div className="row-between" style={{ fontSize: 13.5 }}>
                  <strong>Intro Highlight (9:16 MP4)</strong>
                  <span style={{ color: 'var(--ok)' }}>100%</span>
                </div>
                <div className="progress-bar" style={{ width: '100%' }}><span style={{ width: '100%' }} /></div>
              </div>
              <div>
                <div className="row-between" style={{ fontSize: 13.5 }}>
                  <strong>Product Demo Cut (16:9 MP4)</strong>
                  <span style={{ color: 'var(--link)' }}>68%</span>
                </div>
                <div className="progress-bar" style={{ width: '100%' }}><span style={{ width: '68%' }} /></div>
              </div>
              <div>
                <div className="row-between" style={{ fontSize: 13.5 }}>
                  <strong>Reaction Loop (GIF)</strong>
                  <span className="muted">Queued</span>
                </div>
                <div className="progress-bar" style={{ width: '100%' }}><span style={{ width: '6%' }} /></div>
              </div>
            </div>
          </div>

          <div className="pipe-row flip">
            <div className="pipe-copy">
              <div className="pipe-num">STEP 04</div>
              <h2>Select and export clips together</h2>
              <p>Review every completed clip in your library, preview inline, download individually, or package multiple exports into one ZIP archive.</p>
              <ul className="pipe-points">
                <li><Check size={16} style={{ color: 'var(--ok)' }} />Streaming ZIP download for zero memory spikes</li>
                <li><Check size={16} style={{ color: 'var(--ok)' }} />Search, sort, and full render history audit log</li>
              </ul>
            </div>
            <div className="pipe-visual">
              <div className="pipe-meta-row"><strong>clipy-clips-batch.zip</strong><span className="muted">3 files</span></div>
              <div className="pipe-meta-row"><span className="muted">intro-highlight.mp4</span><span>4.2 MB</span></div>
              <div className="pipe-meta-row"><span className="muted">product-demo-cut.mp4</span><span>11.8 MB</span></div>
              <div className="pipe-meta-row"><span className="muted">reaction-loop.gif</span><span>2.6 MB</span></div>
            </div>
          </div>
        </div>
      </section>

      <section className="s-sec" style={{ borderTop: '1px solid var(--line)' }}>
        <div className="s-wrap">
          <h2 style={{ margin: '0 0 24px', fontSize: 'clamp(28px, 3.6vw, 42px)', letterSpacing: '-0.03em', color: 'var(--ink)' }}>
            Keyboard shortcuts
          </h2>
          <table className="cmp-table">
            <thead>
              <tr>
                <th style={{ width: 220 }}>Key</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {SHORTCUTS.map((s) => (
                <tr key={s.key}>
                  <td><strong>{s.key}</strong></td>
                  <td className="muted">{s.action}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="s-sec" style={{ borderTop: '1px solid var(--line)' }}>
        <div className="s-wrap" style={{ maxWidth: 820 }}>
          <h2 style={{ margin: '0 0 24px', fontSize: 'clamp(28px, 3.6vw, 42px)', letterSpacing: '-0.03em', color: 'var(--ink)' }}>
            Frequently asked
          </h2>
          <div className="faq-list">
            {FAQS.map((item, idx) => (
              <div className="faq-item" key={item.q}>
                <button
                  type="button"
                  className="faq-q"
                  aria-expanded={openFaq === idx}
                  onClick={() => setOpenFaq(openFaq === idx ? -1 : idx)}
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    size={18}
                    style={{
                      transform: openFaq === idx ? 'rotate(180deg)' : 'none',
                      transition: 'transform 0.2s ease'
                    }}
                  />
                </button>
                {openFaq === idx && <p className="faq-a">{item.a}</p>}
              </div>
            ))}
          </div>
          <div style={{ marginTop: 32 }}>
            <Link className="s-btn s-btn-lg" to={user ? '/app/studio' : '/signup'}>
              {user ? 'Open studio' : 'Start clipping'}
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
