import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BriefcaseBusiness, Check, Clapperboard, Gamepad2, GraduationCap, Mic, Music, Scissors, Trophy } from 'lucide-react';
import { SmartVideo } from './Media.jsx';

/* Examples only. Earned is always views divided by 1,000, times the pay. */
const RATE = 3;
const T = (id, label, Icon, clip, file, meta, outs) => ({ id, label, Icon, clip, file, meta, outs });
const TABS = [
  T('podcasts', 'Podcasts', Mic, 1, 'My podcast, episode 42', '1 hour 14 minutes', [['Instagram', 'instagram', 48], ['TikTok', 'tiktok', 120], ['Facebook', 'facebook', 26]]),
  T('streams', 'Streams', Gamepad2, 2, 'Friday night stream', '3 hours 20 minutes', [['YouTube', 'youtube', 64], ['TikTok', 'tiktok', 210], ['X', 'x', 18]]),
  T('music', 'Music', Music, 3, 'New song, live version', '4 minutes', [['TikTok', 'tiktok', 95], ['Instagram', 'instagram', 52], ['YouTube', 'youtube', 31]]),
  T('youtube', 'YouTube', Clapperboard, 1, 'My longest travel video', '42 minutes', [['TikTok', 'tiktok', 76], ['Instagram', 'instagram', 33], ['Facebook', 'facebook', 40]]),
  T('business', 'Business', BriefcaseBusiness, 2, 'How I started my shop', '52 minutes', [['LinkedIn', 'linkedin', 14], ['YouTube', 'youtube', 45], ['X', 'x', 22]]),
  T('sports', 'Sports', Trophy, 3, 'Sunday match, full game', '1 hour 40 minutes', [['TikTok', 'tiktok', 180], ['Instagram', 'instagram', 88], ['Threads', 'threads', 12]]),
  T('lessons', 'Lessons', GraduationCap, 1, 'Cooking class, part 3', '1 hour 5 minutes', [['Pinterest', 'pinterest', 36], ['Facebook', 'facebook', 58], ['TikTok', 'tiktok', 70]])
];
const ease = [0.22, 1, 0.36, 1];

export function Workflow() {
  const [active, setActive] = useState(0);
  const tab = TABS[active];
  const strip = useRef(null);

  useEffect(() => {
    const el = strip.current;
    const btn = el?.children[active];
    if (btn && el.scrollWidth > el.clientWidth) {
      el.scrollTo({ left: btn.offsetLeft - (el.clientWidth - btn.offsetWidth) / 2, behavior: 'smooth' });
    }
  }, [active]);

  return (
    <div className="ck-flow-frame">
      <section className="ck-flow" aria-label="Example campaign">
        <div className="ck-tabs" ref={strip} data-lenis-prevent-touch>
          {TABS.map(({ id, label, Icon }, i) => (
            <button key={id} type="button" aria-pressed={i === active} className={i === active ? 'on' : ''} onClick={() => setActive(i)}>
              {i === active && <motion.span layoutId="flowTab" className="ck-tab-bg" transition={{ type: 'spring', stiffness: 380, damping: 30 }} />}
              <Icon size={16} /><span>{label}</span>
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={tab.id} className="ck-stage" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.22, ease }}>
            <motion.div className="ck-src" initial={{ rotate: 0, scale: 0.96 }} animate={{ rotate: -3, scale: 1 }} transition={{ duration: 0.5, ease }}>
              <div className="ck-src-vid"><SmartVideo n={tab.clip} /><span className="ck-range"><i /></span></div>
              <b>{tab.file}</b><small>{tab.meta}</small>
            </motion.div>

            <div className="ck-hub" aria-hidden="true">
              <svg className="ck-wires-w" viewBox="0 0 360 300" preserveAspectRatio="none">
                <path d="M0 150 H180" /><path d="M180 150 C270 150 260 40 360 40" /><path d="M180 150 H360" /><path d="M180 150 C270 150 260 260 360 260" />
              </svg>
              <svg className="ck-wires-m" viewBox="0 0 300 170" preserveAspectRatio="none">
                <path d="M150 0 V170" /><path d="M150 110 C150 138 50 116 50 170" /><path d="M150 110 C150 138 250 116 250 170" />
              </svg>
              <span className="ck-hub-mark"><Scissors size={30} strokeWidth={2.2} /></span>
            </div>

            <div className="ck-outs">
              {tab.outs.map(([name, icon, k], i) => (
                <motion.div key={name} className="ck-out" initial={{ opacity: 0, scale: 0.8, y: 14 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ duration: 0.45, delay: 0.12 + i * 0.09, ease }}>
                  <span className="ck-out-tag"><img src={`/icons/social/${icon}.svg`} alt="" />{name}</span>
                  <span className="ck-out-img" style={{ backgroundImage: `url(/videos/clip-${tab.clip}.jpg)` }}><em>{k}K views</em></span>
                  <span className="ck-out-meta">${k * RATE}</span>
                  <motion.span className="ck-ok" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 420, damping: 20, delay: 0.5 + i * 0.14 }}><Check size={13} strokeWidth={3} />Paid</motion.span>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </AnimatePresence>
        <p className="ck-flow-note">Example at ${RATE} for every 1,000 views</p>
      </section>
    </div>
  );
}
