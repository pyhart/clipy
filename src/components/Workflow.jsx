import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Archive, Check, Clapperboard, Film, Mic, Radio, Repeat, Scissors, Smartphone } from 'lucide-react';
import { SmartVideo } from './Media.jsx';

const T = (id, label, Icon, clip, file, meta, outs) => ({ id, label, Icon, clip, file, meta, outs });
const TABS = [
  T('reels', 'Reels', Smartphone, 1, 'episode-42-master.mp4', '1920x1080 / 01:14:22', [['Instagram', 'instagram', '9:16', '00:34'], ['TikTok', 'tiktok', '9:16', '00:48'], ['Facebook', 'facebook', '9:16', '00:26']]),
  T('shorts', 'Shorts', Clapperboard, 2, 'stream-vod-friday.mkv', '1920x1080 / 03:20:10', [['YouTube', 'youtube', '9:16', '00:26'], ['TikTok', 'tiktok', '9:16', '00:19'], ['X', 'x', '1:1', '00:15']]),
  T('podcasts', 'Podcasts', Mic, 3, 'founder-chat-cam-a.mov', '3840x2160 / 00:52:18', [['LinkedIn', 'linkedin', '4:5', '00:42'], ['Instagram', 'instagram', '4:5', '00:55'], ['YouTube', 'youtube', '9:16', '00:38']]),
  T('streams', 'Streams', Radio, 1, 'launch-livestream.mp4', '1280x720 / 02:05:44', [['Twitch', 'twitch', '16:9', '00:31'], ['YouTube', 'youtube', '9:16', '00:44'], ['Discord', 'discord', 'GIF', '00:12']]),
  T('long', 'Long videos', Film, 2, 'course-module-03.mp4', '1920x1080 / 01:40:00', [['YouTube', 'youtube', '16:9', '06:15'], ['LinkedIn', 'linkedin', '1:1', '01:10'], ['Facebook', 'facebook', '4:5', '00:50']]),
  T('gif', 'GIF loops', Repeat, 3, 'ui-walkthrough.webm', '1440x900 / 00:09:12', [['Discord', 'discord', 'GIF', '00:04'], ['Reddit', 'reddit', 'GIF', '00:05'], ['X', 'x', 'GIF', '00:06']]),
  T('bulk', 'Bulk ZIP', Archive, 1, 'campaign-batch.zip', '3 clips selected', [['TikTok', 'tiktok', '9:16', 'MP4'], ['Instagram', 'instagram', '4:5', 'MP4'], ['Pinterest', 'pinterest', '9:16', 'MP4']])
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
      <section className="ck-flow" aria-label="Workflow preview">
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
              {tab.outs.map(([name, icon, ratio, len], i) => (
                <motion.div key={name} className="ck-out" initial={{ opacity: 0, scale: 0.8, y: 14 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ duration: 0.45, delay: 0.12 + i * 0.09, ease }}>
                  <span className="ck-out-tag"><img src={`/icons/social/${icon}.svg`} alt="" />{name}</span>
                  <span className="ck-out-img" style={{ backgroundImage: `url(/videos/clip-${tab.clip}.jpg)` }}><em>{ratio}</em></span>
                  <span className="ck-out-meta">{len}</span>
                  <motion.span className="ck-ok" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 420, damping: 20, delay: 0.5 + i * 0.14 }}><Check size={13} strokeWidth={3} />Done</motion.span>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </AnimatePresence>
      </section>
    </div>
  );
}
