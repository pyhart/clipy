import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useMotionValue, useScroll, useSpring, useTransform } from 'framer-motion';
import {
  Archive,
  Check,
  Copy,
  Film,
  FolderKanban,
  Plus,
  RotateCcw,
  Scissors,
  Smartphone,
  Upload,
  Webhook
} from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout.jsx';
import { CountUp, Reveal, ShineButton } from '../components/Motion.jsx';
import { useLenis } from '../components/SmoothScroll.jsx';
import { MODULES } from '../data/catalog.js';
import { useAuth } from '../context/AuthContext.jsx';

const WORKFLOW_TABS = [
  {
    id: 'reels',
    label: 'Reels',
    source: { title: 'episode-42-master.mp4', meta: '1920x1080 / 01:14:22' },
    dests: [
      { title: 'Hook cut (9:16 MP4)', meta: '00:34.2 / 1080x1920' },
      { title: 'Key takeaway (9:16 MP4)', meta: '00:48.5 / 1080x1920' },
      { title: 'Teaser loop (GIF)', meta: '00:08.0 / 640w 12fps' }
    ]
  },
  {
    id: 'shorts',
    label: 'Shorts',
    source: { title: 'stream-vod-friday.mkv', meta: '1920x1080 / 03:20:10' },
    dests: [
      { title: 'Play #1 (9:16 MP4)', meta: '00:26.0 / High CRF 19' },
      { title: 'Reaction clip (4:5 MP4)', meta: '00:19.4 / 1080x1350' },
      { title: 'End screen (1:1 MP4)', meta: '00:15.0 / 1080x1080' }
    ]
  },
  {
    id: 'podcasts',
    label: 'Podcasts',
    source: { title: 'founder-chat-cam-a.mov', meta: '3840x2160 / 00:52:18' },
    dests: [
      { title: 'Clip 01: Opening', meta: '00:42.0 / fade 0.4s' },
      { title: 'Clip 02: Growth story', meta: '00:55.0 / fade 0.4s' },
      { title: 'Clip 03: Advice', meta: '00:38.2 / fade 0.4s' }
    ]
  },
  {
    id: 'streams',
    label: 'Streams',
    source: { title: 'launch-livestream.mp4', meta: '1280x720 / 02:05:44' },
    dests: [
      { title: 'Reveal moment', meta: '00:31.5 / MP4' },
      { title: 'Live Q&A answer', meta: '00:44.0 / WebM' },
      { title: 'Crowd clip', meta: '00:12.0 / GIF loop' }
    ]
  },
  {
    id: 'long',
    label: 'Long videos',
    source: { title: 'course-module-03.mp4', meta: '1920x1080 / 01:40:00' },
    dests: [
      { title: 'Chapter 1: Setup', meta: '06:15.0 / 16:9 MP4' },
      { title: 'Chapter 2: Workflow', meta: '08:40.0 / 16:9 MP4' },
      { title: 'Chapter 3: Export', meta: '05:10.0 / 16:9 MP4' }
    ]
  },
  {
    id: 'gif',
    label: 'GIF loops',
    source: { title: 'ui-walkthrough.webm', meta: '1440x900 / 00:09:12' },
    dests: [
      { title: 'Hover animation', meta: '00:04.2 / 12 fps GIF' },
      { title: 'Timeline scrub', meta: '00:05.8 / 12 fps GIF' },
      { title: 'Bulk ZIP demo', meta: '00:06.5 / 12 fps GIF' }
    ]
  },
  {
    id: 'bulk',
    label: 'Bulk ZIP',
    source: { title: 'campaign-batch (6 clips)', meta: 'Selected in Clips Library' },
    dests: [
      { title: 'clipy-clips-batch.zip', meta: 'All MP4 + WebM + GIF' },
      { title: 'Deduplicated names', meta: 'Safe filenames inside ZIP' },
      { title: 'Streamed response', meta: 'Zero server temp bloat' }
    ]
  }
];

const CHART_DATA = [
  { m: 'Jan', v: 18400 },
  { m: 'Feb', v: 36200 },
  { m: 'Mar', v: 58900 },
  { m: 'Apr', v: 84100 },
  { m: 'May', v: 117424 },
  { m: 'Jun', v: 146800 },
  { m: 'Jul', v: 174200 },
  { m: 'Aug', v: 205900 },
  { m: 'Sep', v: 234500 },
  { m: 'Oct', v: 263100 },
  { m: 'Nov', v: 291400 },
  { m: 'Dec', v: 319840 }
];

const CODE_SNIPPETS = {
  API: `POST /api/clips\n{\n  "sourceId": "src_b58da107",\n  "title": "Vertical Hook",\n  "startTime": 12.4,\n  "endTime": 46.2,\n  "aspectRatio": "9:16",\n  "outputFormat": "mp4",\n  "quality": "high",\n  "renderNow": true\n}`,
  FFmpeg: `ffmpeg -ss 12.400 -t 33.800 -i source.mp4\n  -vf "scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920"\n  -c:v libx264 -preset fast -crf 19\n  -pix_fmt yuv420p -movflags +faststart\n  -c:a aac -b:a 128k output.mp4`,
  Bulk: `POST /api/clips/bulk-download\n{\n  "ids": [\n    "clip_1970ce31",\n    "clip_f803c05e",\n    "clip_74a112bc"\n  ]\n}\n// -> application/zip (streaming)`
};

const AI_DEMOS = [
  {
    prompt: 'Trim 12.4s to 46.2s in 9:16 MP4',
    reply: 'Queued FFmpeg render job. Progress streaming over SSE. Done: 1080x1920 MP4 (1.5 MB) ready to download.'
  },
  {
    prompt: 'Export all completed clips from this week as ZIP',
    reply: 'Bundled 6 clips into clipy-clips-batch.zip with unique filenames. Streaming download started.'
  }
];

const ROTATING_AUDIENCE = ['agencies.', 'small businesses.', 'creators.'];

const FAQS = [
  { q: 'Does video rendering block the browser?', a: 'No. FFmpeg executes inside an asynchronous background queue and streams live percentage progress back to the interface via Server-Sent Events.' },
  { q: 'Which video formats can I upload and export?', a: 'Upload MP4, MOV, WebM, MKV, or AVI files. Export finished clips as H.264 MP4, VP9 WebM, or looping Lanczos-scaled GIF files.' },
  { q: 'Can I download multiple completed clips together?', a: 'Yes. Select any completed clips in the library and click Download ZIP to stream them together into a single archive with unique filenames.' },
  { q: 'How are aspect ratios handled?', a: 'Choose original, 9:16 vertical (1080x1920), 4:5 portrait (1080x1350), 1:1 square (1080x1080), or 16:9 landscape (1280x720) directly from Studio.' },
  { q: 'Do I need native build tools to run Clipy locally?', a: 'No. Clipy uses Node 22 built-in node:sqlite in WAL mode, so npm install and npm run dev work smoothly on Windows, Linux, macOS, and Termux.' },
  { q: 'Is WhatsApp automation required?', a: 'No. The Baileys/Cloud API WhatsApp integration is completely optional, modular, and disabled by default.' }
];

/* Nested scroll-parallax (outer) + cursor-parallax (inner) item so transforms never collide */
function ParallaxItem({ style, depth = 24, tilt = 0, scrollYOffset, nx, ny, children, className }) {
  const x = useTransform(nx, (v) => v * depth);
  const y = useTransform(ny, (v) => v * depth * 0.8);

  return (
    <motion.div className="po-float-layer" style={{ ...style, y: scrollYOffset }}>
      <motion.div className={`po-float-inner ${className}`} style={{ x, y, rotate: tilt }}>
        {children}
      </motion.div>
    </motion.div>
  );
}

export function HomePage() {
  const { user } = useAuth();
  const lenis = useLenis();
  const heroRef = useRef(null);
  const rulerRef = useRef(null);

  const [activeTab, setActiveTab] = useState(WORKFLOW_TABS[0].id);
  const [hoverIdx, setHoverIdx] = useState(4);
  const [audIdx, setAudIdx] = useState(0);
  const [aiIdx, setAiIdx] = useState(0);
  const [codeTab, setCodeTab] = useState('API');
  const [copied, setCopied] = useState(false);
  const [yearly, setYearly] = useState(true);
  const [openFaq, setOpenFaq] = useState(0);

  // Cursor-driven spring parallax (ONLY moves when mouse moves, rests when stopped)
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const nx = useSpring(rawX, { stiffness: 120, damping: 20, mass: 0.5 });
  const ny = useSpring(rawY, { stiffness: 120, damping: 20, mass: 0.5 });

  // Scroll-driven parallax
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start']
  });
  const heroMidY = useTransform(scrollYProgress, [0, 1], [0, 44]);
  const heroMidOp = useTransform(scrollYProgress, [0, 0.85], [1, 0.35]);
  const flankSlow = useTransform(scrollYProgress, [0, 1], [0, -34]);
  const flankFast = useTransform(scrollYProgress, [0, 1], [0, -72]);

  // Smooth spring needle for horizontal ruler scrubber
  const rawRuler = useMotionValue(38);
  const rulerSpring = useSpring(rawRuler, { stiffness: 260, damping: 28, mass: 0.4 });
  const [rulerSec, setRulerSec] = useState(11.4);

  const tab = useMemo(
    () => WORKFLOW_TABS.find((t) => t.id === activeTab) || WORKFLOW_TABS[0],
    [activeTab]
  );

  // Audience rotator (2.8s slot machine)
  useEffect(() => {
    const id = setInterval(() => {
      setAudIdx((i) => (i + 1) % ROTATING_AUDIENCE.length);
    }, 2800);
    return () => clearInterval(id);
  }, []);

  // AI prompt simulator loop (4.5s)
  useEffect(() => {
    const id = setInterval(() => {
      setAiIdx((i) => (i + 1) % AI_DEMOS.length);
    }, 4500);
    return () => clearInterval(id);
  }, []);

  const handleHeroMove = (e) => {
    rawX.set(e.clientX / window.innerWidth - 0.5);
    rawY.set(e.clientY / window.innerHeight - 0.5);
  };
  const handleHeroLeave = () => {
    rawX.set(0);
    rawY.set(0);
  };

  // Build SVG area chart geometry
  const W = 960;
  const H = 220;
  const padX = 28;
  const padY = 20;
  const maxVal = 340000;
  const pts = CHART_DATA.map((d, i) => ({
    ...d,
    x: padX + (i / (CHART_DATA.length - 1)) * (W - padX * 2),
    y: H - padY - (d.v / maxVal) * (H - padY * 2)
  }));
  const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${H - padY} L ${pts[0].x.toFixed(1)} ${H - padY} Z`;
  const activePt = pts[hoverIdx] || pts[pts.length - 1];

  const handleChartMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    setHoverIdx(Math.round(relX * (CHART_DATA.length - 1)));
  };

  const handleRulerMove = (e) => {
    const rect = rulerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    rawRuler.set(pct * 100);
    setRulerSec(pct * 30);
  };

  const rulerLeft = useTransform(rulerSpring, (v) => `${v}%`);

  const copySnippet = async () => {
    try {
      await navigator.clipboard.writeText(CODE_SNIPPETS[codeTab]);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  const scrollToHow = (e) => {
    if (lenis) {
      e.preventDefault();
      lenis.scrollTo('#how-it-works', { duration: 1.2 });
    }
  };

  const demo = AI_DEMOS[aiIdx];

  return (
    <PublicLayout>
      {/* Hero with Cursor Parallax + Scroll Parallax + Border-Beam Shine CTA */}
      <section
        ref={heroRef}
        className="po-hero"
        onMouseMove={handleHeroMove}
        onMouseLeave={handleHeroLeave}
      >
        <div className="po-hero-glow" aria-hidden="true" />

        <div className="po-flank" aria-hidden="true">
          <ParallaxItem style={{ top: '18%', left: '5%' }} depth={18} tilt={-4} scrollYOffset={flankSlow} nx={nx} ny={ny} className="po-callout">
            <small>Instagram views</small>
            <b>0 &rarr; 60K</b>
          </ParallaxItem>
          <ParallaxItem style={{ top: '34%', left: '12%' }} depth={34} tilt={-10} scrollYOffset={flankFast} nx={nx} ny={ny} className="po-float-badge po-social-badge">
            <img src="/icons/social/bluesky.svg" alt="" width="30" height="30" />
          </ParallaxItem>
          <ParallaxItem style={{ top: '48%', left: '6%' }} depth={28} tilt={8} scrollYOffset={flankSlow} nx={nx} ny={ny} className="po-float-badge po-social-badge">
            <img src="/icons/social/tiktok.svg" alt="" width="30" height="30" />
          </ParallaxItem>
          <ParallaxItem style={{ top: '57%', left: '14%' }} depth={38} tilt={-6} scrollYOffset={flankFast} nx={nx} ny={ny} className="po-float-badge po-social-badge">
            <img src="/icons/social/instagram.svg" alt="" width="32" height="32" />
          </ParallaxItem>
          <ParallaxItem style={{ top: '69%', left: '5%' }} depth={22} tilt={10} scrollYOffset={flankSlow} nx={nx} ny={ny} className="po-float-badge po-social-badge">
            <img src="/icons/social/facebook.svg" alt="" width="30" height="30" />
          </ParallaxItem>

          <ParallaxItem style={{ top: '18%', right: '5%' }} depth={18} tilt={4} scrollYOffset={flankSlow} nx={nx} ny={ny} className="po-callout">
            <small>YouTube subscribers</small>
            <b>0 &rarr; 1,800+</b>
          </ParallaxItem>
          <ParallaxItem style={{ top: '33%', right: '13%' }} depth={34} tilt={11} scrollYOffset={flankFast} nx={nx} ny={ny} className="po-float-badge po-social-badge">
            <img src="/icons/social/x.svg" alt="" width="28" height="28" />
          </ParallaxItem>
          <ParallaxItem style={{ top: '46%', right: '5%' }} depth={26} tilt={-8} scrollYOffset={flankSlow} nx={nx} ny={ny} className="po-float-badge po-social-badge">
            <img src="/icons/social/linkedin.svg" alt="" width="30" height="30" />
          </ParallaxItem>
          <ParallaxItem style={{ top: '56%', right: '14%' }} depth={36} tilt={7} scrollYOffset={flankFast} nx={nx} ny={ny} className="po-float-badge po-social-badge">
            <img src="/icons/social/youtube.svg" alt="" width="32" height="32" />
          </ParallaxItem>
          <ParallaxItem style={{ top: '66%', right: '6%' }} depth={24} tilt={-9} scrollYOffset={flankSlow} nx={nx} ny={ny} className="po-float-badge po-social-badge">
            <img src="/icons/social/threads.svg" alt="" width="28" height="28" />
          </ParallaxItem>
          <ParallaxItem style={{ top: '76%', right: '15%' }} depth={30} tilt={6} scrollYOffset={flankFast} nx={nx} ny={ny} className="po-float-badge po-social-badge">
            <img src="/icons/social/pinterest.svg" alt="" width="30" height="30" />
          </ParallaxItem>
        </div>

        <motion.div className="po-hero-inner" style={{ y: heroMidY, opacity: heroMidOp }}>
          <div className="po-trust-pill">
            <span className="po-avatars" aria-hidden="true">
              <img src="/img/pfp-1.jpg" alt="" />
              <img src="/icons/social/instagram.svg" alt="" style={{ padding: 2, background: '#fff' }} />
              <img src="/icons/social/youtube.svg" alt="" style={{ padding: 3, background: '#fff' }} />
            </span>
            <span>Trusted by creators and video teams</span>
          </div>

          <h1>
            Clip once.<br />
            Export to <span className="po-hero-chip">every</span> ratio.
          </h1>

          <p className="po-hero-sub">
            Upload your source video, trim with frame-accurate handles, render in the background with FFmpeg, and download clips together.
          </p>

          <div className="po-hero-ctas">
            <ShineButton
              to={user ? '/app/studio' : '/signup'}
              variant="white"
              primaryText={user ? 'Open studio' : 'Start free trial'}
              hoverText="Set up in 3 minutes, no card"
            />
            <a className="po-btn-glass" href="#how-it-works" onClick={scrollToHow}>
              See how it works &darr;
            </a>
          </div>

          <div className="po-hero-micro">
            <span><Check size={13} style={{ display: 'inline', verticalAlign: '-2px', marginRight: 4 }} />No card required</span>
            <span><RotateCcw size={13} style={{ display: 'inline', verticalAlign: '-2px', marginRight: 4 }} />Local FFmpeg engine</span>
          </div>
        </motion.div>
      </section>

      {/* Overlapping 7-Tab Workflow Showcase with layoutId spring pill */}
      <div className="po-wrap">
        <section className="po-workflow-card" aria-label="Workflow preview">
          <div className="po-wf-tabs" role="tablist">
            {WORKFLOW_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={activeTab === t.id}
                className={`po-wf-tab${activeTab === t.id ? ' active' : ''}`}
                style={{ background: 'transparent', borderColor: 'transparent' }}
                onClick={() => setActiveTab(t.id)}
              >
                {activeTab === t.id && (
                  <motion.span
                    layoutId="workflowActiveTab"
                    className="po-wf-tab-bg"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  />
                )}
                {t.label}
              </button>
            ))}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={tab.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="po-wf-stage"
            >
              <div className="po-node-card">
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                  <span className="po-mega-ico"><Upload size={16} /></span>
                  <span>
                    <b>{tab.source.title}</b>
                    <small>{tab.source.meta}</small>
                  </span>
                </div>
                <div style={{ height: 8, borderRadius: 999, background: '#e2e8f0', overflow: 'hidden' }}>
                  <motion.div
                    initial={{ width: '0%' }}
                    animate={{ width: '68%' }}
                    transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                    style={{ height: '100%', background: '#0066ff' }}
                  />
                </div>
              </div>

              <div className="po-hub-col" aria-hidden="true">
                <svg className="po-hub-svg" viewBox="0 0 120 180" preserveAspectRatio="none">
                  <path className="po-flow-line" d="M 0 90 C 30 90, 30 90, 60 90" />
                  <path className="po-flow-line" d="M 60 90 C 90 90, 90 30, 120 30" />
                  <path className="po-flow-line" d="M 60 90 C 90 90, 90 90, 120 90" />
                  <path className="po-flow-line" d="M 60 90 C 90 90, 90 150, 120 150" />
                </svg>
                <div className="po-hub-box">
                  <Scissors size={26} strokeWidth={2.2} />
                </div>
              </div>

              <div className="po-dest-stack">
                {tab.dests.map((d, idx) => (
                  <motion.div
                    key={d.title}
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.28, delay: idx * 0.06, ease: [0.22, 1, 0.36, 1] }}
                    whileHover={{ y: -2 }}
                    className="po-dest-row"
                  >
                    <div>
                      <b style={{ display: 'block', color: 'var(--po-ink)', fontSize: 13.5 }}>{d.title}</b>
                      <small style={{ color: 'var(--po-muted)', fontSize: 12 }}>{d.meta}</small>
                    </div>
                    <span className="po-done-chip"><Check size={12} strokeWidth={2.6} /> Done</span>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          </AnimatePresence>
        </section>

        <div className="po-wf-strip">
          {MODULES.map(({ slug, name, Icon }) => (
            <Link key={slug} to={`/modules/${slug}`}>
              <Icon size={13} />
              <span>{name}</span>
            </Link>
          ))}
        </div>
      </div>

      {/* Constrained Infinite Brand Logo Marquee Strip */}
      <div className="po-partners-wrap" aria-label="Supported platforms and creators">
        <div className="po-partners-track">
          {[
            { name: 'OpenArt', icon: '/icons/social/instagram.svg' },
            { name: 'StreamDeck', icon: '/icons/social/twitch.svg' },
            { name: 'PodStudio', icon: '/icons/social/youtube.svg' },
            { name: 'CreatorLab', icon: '/icons/social/tiktok.svg' },
            { name: 'MediaKit', icon: '/icons/social/discord.svg' },
            { name: 'FrameFlow', icon: '/icons/social/reddit.svg' },
            { name: 'OpenArt', icon: '/icons/social/instagram.svg' },
            { name: 'StreamDeck', icon: '/icons/social/twitch.svg' },
            { name: 'PodStudio', icon: '/icons/social/youtube.svg' },
            { name: 'CreatorLab', icon: '/icons/social/tiktok.svg' },
            { name: 'MediaKit', icon: '/icons/social/discord.svg' },
            { name: 'FrameFlow', icon: '/icons/social/reddit.svg' }
          ].map((b, i) => (
            <span className="po-partner-item" key={`${b.name}-${i}`}>
              <img src={b.icon} alt="" width="20" height="20" />
              <span>{b.name}</span>
            </span>
          ))}
        </div>
      </div>

      {/* Live Metrics & Interactive Scroll-Drawn Area Chart */}
      <section className="po-sec">
        <div className="po-wrap">
          <Reveal>
            <h2 className="po-sec-h">Clipping every day. <span className="accent">for real.</span></h2>
            <p className="po-sec-sub">Background FFmpeg workers keep every export fast, predictable, and tracked in real time.</p>
          </Reveal>

          <div className="po-bento-3" style={{ marginBottom: 16 }}>
            <Reveal className="po-card" delay={0}>
              <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--po-muted)' }}>Clips rendered</div>
              <div className="po-kpi-big" style={{ marginTop: 8 }}><CountUp target={319000} suffix="+" /></div>
            </Reveal>
            <Reveal className="po-card" delay={0.08}>
              <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--po-muted)' }}>Workspaces active</div>
              <div className="po-kpi-big" style={{ marginTop: 8 }}><CountUp target={12000} suffix="+" /></div>
            </Reveal>
            <Reveal className="po-card" delay={0.16}>
              <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--po-muted)' }}>Median render time</div>
              <div className="po-kpi-big" style={{ marginTop: 8 }}><CountUp target={18} prefix="~" suffix=" sec" /></div>
            </Reveal>
          </div>

          <Reveal className="po-card" style={{ marginBottom: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <div>
                <b style={{ color: 'var(--po-ink)', fontSize: 16 }}>Total clips rendered</b>
                <div style={{ fontSize: 12.5, color: 'var(--po-muted)' }}>Hover across months to inspect totals</div>
              </div>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '5px 12px', borderRadius: 9999, background: 'var(--po-blue)', color: '#fff', fontSize: 12.5, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                <span className="po-live-dot" style={{ marginRight: 0, background: '#86efac' }} />
                319,840 so far
              </span>
            </div>

            <div className="po-chart-wrap" onMouseMove={handleChartMove}>
              <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
                <defs>
                  <linearGradient id="poArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="rgba(0,102,255,0.22)" />
                    <stop offset="100%" stopColor="rgba(0,102,255,0)" />
                  </linearGradient>
                </defs>
                <motion.path
                  d={areaPath}
                  fill="url(#poArea)"
                  initial={{ opacity: 0 }}
                  whileInView={{ opacity: 1 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.8, delay: 0.25 }}
                />
                <motion.path
                  d={linePath}
                  fill="none"
                  stroke="#0066ff"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0 }}
                  whileInView={{ pathLength: 1 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
                />
                <line x1={activePt.x} y1={padY} x2={activePt.x} y2={H - padY} stroke="#94a3b8" strokeDasharray="4 4" strokeWidth="1.5" />
                <circle cx={activePt.x} cy={activePt.y} r="7" fill="#fff" stroke="#0066ff" strokeWidth="3" />
                {pts.map((p) => (
                  <text key={p.m} x={p.x} y={H - 2} textAnchor="middle" fontSize="11" fill="#64748b">
                    {p.m}
                  </text>
                ))}
              </svg>
              <div
                className="po-chart-tooltip"
                style={{
                  left: `${Math.min(90, Math.max(10, (activePt.x / W) * 100))}%`,
                  transition: 'left 80ms ease-out',
                  fontVariantNumeric: 'tabular-nums'
                }}
              >
                {activePt.m}: {activePt.v.toLocaleString()} clips
              </div>
            </div>
          </Reveal>

          <div className="po-bento-3">
            <Reveal className="po-card" delay={0}>
              <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--po-muted)' }}>Clips last 30 days</div>
              <div className="po-kpi-big" style={{ marginTop: 6 }}><CountUp target={64000} suffix="+" /></div>
              <div className="po-fan">
                <div className="po-fan-card">9:16</div>
                <div className="po-fan-card">MP4</div>
                <div className="po-fan-card">GIF</div>
              </div>
            </Reveal>
            <Reveal className="po-card" delay={0.08} style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center' }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--po-muted)' }}>Views powered</div>
              <div className="po-kpi-big po-kpi-blue" style={{ fontSize: 48, margin: '8px 0' }}><CountUp target={134.1} decimals={1} suffix="M" /></div>
              <div style={{ fontSize: 12, color: 'var(--po-muted)' }}>Live counter preview</div>
            </Reveal>
            <Reveal className="po-card" delay={0.16}>
              <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--po-muted)' }}>Export presets</div>
              <div className="po-app-grid">
                {['9:16', '4:5', '1:1', '16:9', 'MP4', 'WebM', 'GIF', 'ZIP', '0.5x', '1x', '1.5x', '2x'].map((label) => (
                  <motion.div whileHover={{ scale: 1.08 }} transition={{ duration: 0.14 }} className="po-app-tile" key={label}>
                    {label}
                  </motion.div>
                ))}
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Set up once + Spring-Tracked Horizontal Ruler Scrubber */}
      <section className="po-sec" id="how-it-works" style={{ paddingTop: 20 }}>
        <div className="po-wrap">
          <Reveal><h2 className="po-sec-h">Set up <span className="accent">once.</span></h2></Reveal>
          <div className="po-bento-3" style={{ marginTop: 32 }}>
            <Reveal delay={0}>
              <Link to="/modules/upload" className="po-card" style={{ display: 'flex', flexDirection: 'column', gap: 12, height: '100%' }}>
                <span style={{ alignSelf: 'flex-start', padding: '4px 10px', borderRadius: 9999, background: 'var(--po-blue-soft)', color: 'var(--po-blue)', fontSize: 11, fontWeight: 700 }}>STEP 01</span>
                <b style={{ fontSize: 18, color: 'var(--po-ink)' }}>Upload your video</b>
                <span style={{ fontSize: 14, color: 'var(--po-muted)' }}>FFprobe reads duration, resolution, frame rate, and codec instantly.</span>
              </Link>
            </Reveal>
            <Reveal delay={0.1}>
              <Link to="/modules/timeline" className="po-card" style={{ display: 'flex', flexDirection: 'column', gap: 12, height: '100%' }}>
                <span style={{ alignSelf: 'flex-start', padding: '4px 10px', borderRadius: 9999, background: 'var(--po-blue-soft)', color: 'var(--po-blue)', fontSize: 11, fontWeight: 700 }}>STEP 02</span>
                <b style={{ fontSize: 18, color: 'var(--po-ink)' }}>Mark your range</b>
                <span style={{ fontSize: 14, color: 'var(--po-muted)' }}>Drag handles on the timeline or press I and O while watching.</span>
              </Link>
            </Reveal>
            <Reveal delay={0.2}>
              <Link to="/modules/bulk-export" className="po-card" style={{ display: 'flex', flexDirection: 'column', gap: 12, height: '100%' }}>
                <span style={{ alignSelf: 'flex-start', padding: '4px 10px', borderRadius: 9999, background: 'var(--po-blue-soft)', color: 'var(--po-blue)', fontSize: 11, fontWeight: 700 }}>STEP 03</span>
                <b style={{ fontSize: 18, color: 'var(--po-ink)' }}>Render and export</b>
                <span style={{ fontSize: 14, color: 'var(--po-muted)' }}>Download individually or stream selected clips together as one ZIP.</span>
              </Link>
            </Reveal>
          </div>

          <Reveal className="po-ruler-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <b style={{ color: 'var(--po-ink)', fontSize: 15 }}>Interactive timeline ruler</b>
              <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--po-blue)', fontVariantNumeric: 'tabular-nums' }}>
                {rulerSec.toFixed(1)}s / 30.0s
              </span>
            </div>
            <div className="po-ruler" ref={rulerRef} onMouseMove={handleRulerMove}>
              <div className="po-ruler-ticks" aria-hidden="true">
                {Array.from({ length: 61 }).map((_, i) => (
                  <i key={i} style={{ height: i % 10 === 0 ? 30 : i % 5 === 0 ? 20 : 11 }} />
                ))}
              </div>
              <motion.div className="po-ruler-needle" style={{ left: rulerLeft }} />
              <div className="po-ruler-labels">
                <span>0:00</span><span>0:05</span><span>0:10</span><span>0:15</span><span>0:20</span><span>0:25</span><span>0:30</span>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Rotating Headline Social Proof */}
      <section className="po-sec">
        <div className="po-wrap">
          <Reveal>
            <h2 className="po-sec-h">
              <span className="po-rot-line">
                <span>Loved by</span>
                <span className="po-rot-slot">
                  {ROTATING_AUDIENCE.map((word, i) => (
                    <span
                      key={word}
                      className={`po-rot-word${i === audIdx ? ' on' : i === (audIdx + ROTATING_AUDIENCE.length - 1) % ROTATING_AUDIENCE.length ? ' out' : ''}`}
                    >
                      {word}
                    </span>
                  ))}
                </span>
              </span>
            </h2>
          </Reveal>

          <div className="po-bento-3" style={{ marginTop: 36 }}>
            {[
              { tag: 'REEL', src: '/videos/clip-1.mp4', title: 'Six clips cut before lunch.', quote: 'Drop a full episode in, press I and O, and export ', bold: 'one clean ZIP', after: ' for the whole week.', author: 'Amira Rahman / Podcast Producer' },
              { tag: 'SHORT', src: '/videos/clip-2.mp4', title: 'Zero browser lag while rendering.', quote: 'Every encode runs in the ', bold: 'background queue', after: ' with live progress so editing never stops.', author: 'Daniel Kim / Video Editor' },
              { tag: 'CLIP', src: '/videos/clip-3.mp4', title: 'Client libraries stay isolated.', quote: 'Separate ', bold: 'workspaces', after: ' keep every client source video, preset, and render log clean.', author: 'Samira Nassar / Media Lead' }
            ].map((item, idx) => (
              <Reveal delay={idx * 0.08} key={item.tag}>
                <motion.div whileHover={{ y: -4 }} transition={{ duration: 0.2 }} className="po-test-card">
                  <div className="po-test-vid" style={{ position: 'relative', padding: 0, overflow: 'hidden' }}>
                    <video
                      src={item.src}
                      autoPlay
                      loop
                      muted
                      playsInline
                      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                    <div style={{ position: 'relative', zIndex: 2, padding: 18, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: 'linear-gradient(180deg, rgba(0,0,0,0.28) 0%, rgba(0,0,0,0) 40%, rgba(0,0,0,0.68) 100%)' }}>
                      <span style={{ alignSelf: 'flex-start', padding: '4px 10px', borderRadius: 9999, background: 'rgba(0,0,0,0.45)', fontSize: 11, fontWeight: 700, letterSpacing: '0.06em' }}>{item.tag}</span>
                      <div style={{ fontSize: 19, fontWeight: 800, lineHeight: 1.2 }}>{item.title}</div>
                    </div>
                  </div>
                  <div className="po-test-body">
                    <p>{item.quote}<b>{item.bold}</b>{item.after}</p>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <img src="/img/pfp-1.jpg" alt="" width="24" height="24" style={{ borderRadius: '50%', objectFit: 'cover' }} />
                      <small style={{ color: 'var(--po-muted)' }}>{item.author}</small>
                    </div>
                  </div>
                </motion.div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Bento Feature Grid */}
      <section className="po-sec" style={{ paddingTop: 20 }}>
        <div className="po-wrap">
          <Reveal><h2 className="po-sec-h"><span className="accent">Simple.</span> And it does a lot.</h2></Reveal>
          <div className="po-bento-2" style={{ marginTop: 32 }}>
            <Reveal delay={0}>
              <Link to="/modules/trim" className="po-card" style={{ display: 'block', height: '100%' }}>
                <div className="po-mega-ico" style={{ marginBottom: 12 }}><Scissors size={18} /></div>
                <b style={{ display: 'block', fontSize: 19, color: 'var(--po-ink)', marginBottom: 6 }}>Trim, speed, and fades</b>
                <span style={{ fontSize: 14.5, color: 'var(--po-muted)' }}>Frame-accurate start and end times, 0.5x to 2x speed, smooth fades, and one-click mute.</span>
              </Link>
            </Reveal>
            <Reveal delay={0.08}>
              <Link to="/modules/aspect-presets" className="po-card" style={{ display: 'block', height: '100%' }}>
                <div className="po-mega-ico" style={{ marginBottom: 12 }}><Smartphone size={18} /></div>
                <b style={{ display: 'block', fontSize: 19, color: 'var(--po-ink)', marginBottom: 6 }}>Every social ratio built in</b>
                <span style={{ fontSize: 14.5, color: 'var(--po-muted)' }}>Switch cleanly between original, 9:16 vertical, 4:5 portrait, 1:1 square, and 16:9.</span>
              </Link>
            </Reveal>
            <Reveal delay={0.14}>
              <Link to="/modules/workspaces" className="po-card" style={{ display: 'block', height: '100%' }}>
                <div className="po-mega-ico" style={{ marginBottom: 12 }}><FolderKanban size={18} /></div>
                <b style={{ display: 'block', fontSize: 19, color: 'var(--po-ink)', marginBottom: 6 }}>Multi-workspace storage</b>
                <span style={{ fontSize: 14.5, color: 'var(--po-muted)' }}>Keep shows, channels, and client deliverables cleanly separated inside SQLite WAL.</span>
              </Link>
            </Reveal>
            <Reveal delay={0.2}>
              <Link to="/modules/integrations" className="po-card" style={{ display: 'block', height: '100%' }}>
                <div className="po-mega-ico" style={{ marginBottom: 12 }}><Webhook size={18} /></div>
                <b style={{ display: 'block', fontSize: 19, color: 'var(--po-ink)', marginBottom: 6 }}>Optional automation hooks</b>
                <span style={{ fontSize: 14.5, color: 'var(--po-muted)' }}>Modular webhook and optional WhatsApp adapter interface ready when you need it.</span>
              </Link>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Automated Looping AI Chat Simulator + Code Terminal */}
      <section className="po-sec">
        <div className="po-wrap">
          <Reveal><h2 className="po-sec-h">Clip from the studio. <span className="accent">Or your code.</span></h2></Reveal>
          <Reveal className="po-dev-card" style={{ marginTop: 32 }}>
            <div className="po-dev-left">
              <AnimatePresence mode="wait">
                <motion.div
                  key={aiIdx}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.3 }}
                  style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
                >
                  <div className="po-prompt-bubble">{demo.prompt}</div>
                  <div className="po-reply-bubble">{demo.reply}</div>
                </motion.div>
              </AnimatePresence>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <Link to="/modules/render-queue" className="po-wf-tab active">SSE Queue</Link>
                <Link to="/modules/bulk-export" className="po-wf-tab" style={{ borderColor: 'var(--po-border)' }}>Streaming ZIP</Link>
              </div>
            </div>
            <div className="po-dev-right">
              <div className="po-code-tabs">
                <div style={{ display: 'flex', gap: 4 }}>
                  {Object.keys(CODE_SNIPPETS).map((k) => (
                    <button
                      key={k}
                      type="button"
                      className={`po-code-tab${codeTab === k ? ' active' : ''}`}
                      onClick={() => setCodeTab(k)}
                    >
                      {k}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  className="po-code-tab active"
                  onClick={copySnippet}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
                >
                  <Copy size={13} /> {copied ? 'Copied!' : 'Copy'}
                </button>
              </div>
              <AnimatePresence mode="wait">
                <motion.pre
                  key={codeTab}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.15 }}
                  className="po-dev-pre"
                >
                  {CODE_SNIPPETS[codeTab]}
                </motion.pre>
              </AnimatePresence>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Pricing with layoutId Billing Pill + Shine CTA */}
      <section className="po-sec" style={{ textAlign: 'center' }}>
        <div className="po-wrap">
          <Reveal><h2 className="po-sec-h">Unlimited <span className="accent">clips.</span></h2></Reveal>
          <div className="po-bill-toggle" role="group">
            <button
              type="button"
              className={yearly ? 'active' : ''}
              style={{ position: 'relative', background: 'transparent', color: yearly ? '#fff' : 'var(--po-text)' }}
              onClick={() => setYearly(true)}
            >
              {yearly && (
                <motion.span
                  layoutId="billingToggle"
                  style={{ position: 'absolute', inset: 0, borderRadius: 9999, background: 'var(--po-blue)', zIndex: 0 }}
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                />
              )}
              <span style={{ position: 'relative', zIndex: 1 }}>Yearly (3 months free)</span>
            </button>
            <button
              type="button"
              className={!yearly ? 'active' : ''}
              style={{ position: 'relative', background: 'transparent', color: !yearly ? '#fff' : 'var(--po-text)' }}
              onClick={() => setYearly(false)}
            >
              {!yearly && (
                <motion.span
                  layoutId="billingToggle"
                  style={{ position: 'absolute', inset: 0, borderRadius: 9999, background: 'var(--po-blue)', zIndex: 0 }}
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                />
              )}
              <span style={{ position: 'relative', zIndex: 1 }}>Monthly</span>
            </button>
          </div>

          <div className="po-bento-3" style={{ textAlign: 'left' }}>
            <motion.div whileHover={{ y: -4 }} transition={{ duration: 0.2 }} className="po-price-card">
              <b style={{ color: 'var(--po-ink)', fontSize: 18 }}>Personal</b>
              <div className="po-kpi-big">$0</div>
              <span style={{ fontSize: 13.5, color: 'var(--po-muted)' }}>Self-hosted forever</span>
              <Link to={user ? '/app/studio' : '/signup'} className="btn btn-secondary" style={{ width: '100%' }}>Start free</Link>
            </motion.div>
            <motion.div whileHover={{ y: -4 }} transition={{ duration: 0.2 }} className="po-price-card pop">
              <span className="po-pop-tag">Most popular</span>
              <b style={{ color: 'var(--po-ink)', fontSize: 18 }}>Creator</b>
              <div className="po-kpi-big po-kpi-blue">{yearly ? '$15' : '$19'}<span style={{ fontSize: 15, fontWeight: 500, color: 'var(--po-muted)' }}>/mo</span></div>
              <span style={{ fontSize: 13.5, color: 'var(--po-muted)' }}>Unlimited workspaces & parallel queue</span>
              <ShineButton
                to={user ? '/app/studio' : '/signup'}
                variant="blue"
                primaryText="Start free trial"
                hoverText="Set up in 3 minutes, no card"
              />
            </motion.div>
            <motion.div whileHover={{ y: -4 }} transition={{ duration: 0.2 }} className="po-price-card">
              <b style={{ color: 'var(--po-ink)', fontSize: 18 }}>Team</b>
              <div className="po-kpi-big">{yearly ? '$39' : '$49'}<span style={{ fontSize: 15, fontWeight: 500, color: 'var(--po-muted)' }}>/mo</span></div>
              <span style={{ fontSize: 13.5, color: 'var(--po-muted)' }}>Client workspaces & optional hooks</span>
              <Link to="/pricing" className="btn btn-secondary" style={{ width: '100%' }}>Compare plans</Link>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Smooth CSS grid-template-rows FAQ Accordion */}
      <section className="po-sec">
        <div className="po-wrap">
          <Reveal><h2 className="po-sec-h" style={{ marginBottom: 32 }}>Questions</h2></Reveal>
          <div className="po-faq-list">
            {FAQS.map((f, i) => (
              <div className={`po-faq-item${openFaq === i ? ' open' : ''}`} key={f.q}>
                <button
                  type="button"
                  className="po-faq-btn"
                  aria-expanded={openFaq === i}
                  onClick={() => setOpenFaq(openFaq === i ? -1 : i)}
                >
                  <span>{f.q}</span>
                  <Plus size={18} className="po-faq-plus" />
                </button>
                <div className="po-faq-body">
                  <div><p>{f.a}</p></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final Blue CTA Banner */}
      <div className="po-wrap">
        <Reveal className="po-final-cta">
          <h2 style={{ margin: '0 0 12px', fontSize: 'clamp(30px, 4.4vw, 48px)', letterSpacing: '-0.04em', fontWeight: 800 }}>
            Clip once. We will handle the rest.
          </h2>
          <p style={{ margin: '0 auto 28px', maxWidth: 460, fontSize: 17, color: 'rgba(255,255,255,0.86)' }}>
            Open the studio, upload your first video, and export finished clips in minutes.
          </p>
          <ShineButton
            to={user ? '/app/studio' : '/signup'}
            variant="white"
            primaryText={user ? 'Open studio' : 'Start free trial'}
            hoverText="Set up in 3 minutes, no card"
          />
        </Reveal>
      </div>
    </PublicLayout>
  );
}
