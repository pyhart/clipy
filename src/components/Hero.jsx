import React, { useEffect, useRef } from 'react';
import { motion, useMotionValue, useScroll, useSpring, useTransform } from 'framer-motion';
import { ArrowDown, CircleCheck } from 'lucide-react';
import { ShineButton } from './Motion.jsx';
import { useLenis } from './SmoothScroll.jsx';
import { useAuth } from '../context/AuthContext.jsx';

/* x and y place a piece on wide screens, mx and my on phones. side is the edge x is measured from. */
const PIECES = [
  { icon: 'bluesky', side: 'l', x: '27%', y: 150, mx: '6%', my: 96, size: 42, r: -6, depth: 34 },
  { icon: 'tiktok', side: 'l', x: '22%', y: 218, mx: '29%', my: 112, size: 62, r: 8, depth: 28 },
  { icon: 'instagram', side: 'l', x: '17.5%', y: 326, mx: '3%', my: 214, size: 58, r: 7, depth: 40 },
  { icon: 'twitch', side: 'l', x: '15%', y: 446, mx: '5%', my: 282, size: 48, r: -5, depth: 22 },
  { icon: 'facebook', side: 'l', x: '21%', y: 548, mx: '5%', my: 590, size: 58, r: 4, depth: 30 },
  { icon: 'youtube', side: 'r', x: '29%', y: 140, mx: '30%', my: 98, size: 46, r: 4, depth: 34 },
  { icon: 'x', side: 'r', x: '21%', y: 210, mx: '7%', my: 114, size: 54, r: 9, depth: 28 },
  { icon: 'linkedin', side: 'r', x: '16%', y: 318, mx: '3%', my: 216, size: 52, r: -7, depth: 40 },
  { icon: 'threads', side: 'r', x: '23%', y: 432, mx: '5%', my: 284, size: 50, r: 7, depth: 22 },
  { icon: 'pinterest', side: 'r', x: '20%', y: 556, mx: '5%', my: 592, size: 58, r: -5, depth: 30 }
];
const CARDS = [
  { label: 'Vertical', value: '9:16', note: 'Reels, Shorts, TikTok', side: 'l', x: '-1%', y: 130, r: 9, line: 'M0 30 C40 22 70 36 110 28 S170 30 200 24' },
  { label: 'Feed', value: '4:5', note: 'Instagram, LinkedIn', side: 'l', x: '-1.5%', y: 474, r: -9, line: 'M0 38 C40 36 60 26 100 28 S160 10 200 4' },
  { label: 'Square', value: '1:1', note: 'X and slides', side: 'r', x: '-1%', y: 130, r: -9, line: 'M0 38 C50 34 80 24 120 22 S170 10 200 6' },
  { label: 'Loops', value: 'GIF', note: 'Docs and chat', side: 'r', x: '-1.5%', y: 474, r: 9, line: 'M0 32 C40 34 80 22 120 26 S170 18 200 14' }
];

function Piece({ p, i, nx, ny, scrollY, children, className }) {
  const x = useTransform(nx, (v) => v * (p.depth || 16));
  const y = useTransform(ny, (v) => v * (p.depth || 16) * 0.8);
  const drift = useTransform(scrollY, [0, 1], [0, i % 2 ? -110 : -56]);
  const vars = { '--x': p.x, '--y': `${p.y}px`, '--mx': p.mx, '--my': `${p.my}px`, '--size': `${p.size}px` };
  return (
    <motion.div className={`ck-piece ck-${p.side} ${className}`} style={{ ...vars, y: drift }}>
      <motion.div style={{ x, y }}>
        <motion.div
          initial={{ opacity: 0, scale: 0.25, x: p.side === 'l' ? 180 : -180, y: 60, rotate: 0 }}
          animate={{ opacity: 1, scale: 1, x: 0, y: 0, rotate: p.r }}
          transition={{ duration: 0.8, delay: 0.12 + i * 0.045, ease: [0.22, 1, 0.36, 1] }}
        >
          {children}
        </motion.div>
      </motion.div>
    </motion.div>
  );
}

export function Hero({ line1, line2, chip, cta = 'Start free trial', more = 'See how it works', target = '#how-it-works' }) {
  const { user } = useAuth();
  const lenis = useLenis();
  const ref = useRef(null);
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const nx = useSpring(rawX, { stiffness: 120, damping: 20, mass: 0.5 });
  const ny = useSpring(rawY, { stiffness: 120, damping: 20, mass: 0.5 });
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const midY = useTransform(scrollYProgress, [0, 1], [0, 44]);

  /* Phones have no cursor, so tilting the device moves the icons instead. */
  useEffect(() => {
    if (!window.matchMedia('(pointer: coarse)').matches || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    let base = null;
    const clamp = (v) => Math.max(-0.5, Math.min(0.5, v));
    const onTilt = (e) => {
      if (e.gamma == null || e.beta == null) return;
      if (!base) base = { g: e.gamma, b: e.beta };
      rawX.set(clamp((e.gamma - base.g) / 40));
      rawY.set(clamp((e.beta - base.b) / 40));
    };
    window.addEventListener('deviceorientation', onTilt);
    return () => window.removeEventListener('deviceorientation', onTilt);
  }, [rawX, rawY]);

  const onMove = (e) => {
    rawX.set(e.clientX / window.innerWidth - 0.5);
    rawY.set(e.clientY / window.innerHeight - 0.5);
  };
  const onLeave = () => { rawX.set(0); rawY.set(0); };
  const go = (e) => {
    const el = document.querySelector(target);
    if (!el) return;
    e.preventDefault();
    if (lenis) lenis.scrollTo(el, { duration: 1.2, offset: -90 });
    else el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section ref={ref} className="ck-hero" onPointerMove={onMove} onPointerLeave={onLeave}>
      <div className="ck-pieces" aria-hidden="true">
        {CARDS.map((c, i) => (
          <Piece key={c.label} p={c} i={i} nx={nx} ny={ny} scrollY={scrollYProgress} className="ck-stat">
            <div className="ck-stat-in">
              <small>{c.label}</small><b>{c.value}</b><small>{c.note}</small>
              <svg viewBox="0 0 200 44" preserveAspectRatio="none"><path d={c.line} /></svg>
            </div>
          </Piece>
        ))}
        {PIECES.map((p, i) => (
          <Piece key={p.icon} p={p} i={i} nx={nx} ny={ny} scrollY={scrollYProgress} className="ck-sticker">
            <img src={`/icons/social/${p.icon}.svg`} alt="" />
          </Piece>
        ))}
      </div>

      <motion.div className="ck-hero-mid" style={{ y: midY }}>
        <h1>
          <span className="ck-rise" style={{ '--d': '60ms' }}>{line1}</span>
          <span className="ck-rise" style={{ '--d': '130ms' }}>{line2} <span className="ck-glass">{chip}</span></span>
        </h1>
        <div className="ck-ctas ck-rise" style={{ '--d': '220ms' }}>
          <ShineButton to={user ? '/app/studio' : '/signup'} variant="white" primaryText={user ? 'Open studio' : cta} hoverText="Set up in 3 minutes" />
          <a className="ck-btn-deep" href={target} onClick={go}>{more} <ArrowDown size={18} /></a>
        </div>
        <div className="ck-micro ck-rise" style={{ '--d': '300ms' }}>
          <span><CircleCheck size={20} />No card required</span>
          <span><CircleCheck size={20} />Your files stay with you</span>
        </div>
      </motion.div>
    </section>
  );
}
