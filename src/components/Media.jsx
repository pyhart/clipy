import React, { useEffect, useRef, useState } from 'react';
import { EDITING, media } from '../editable/site.js';

/* Resolves when nothing has scrolled for a moment. Starting a video takes work, and doing that in the middle of a scroll makes it stutter. */
let lastScroll = 0;
window.addEventListener('scroll', () => { lastScroll = performance.now(); }, { passive: true });
function whenStill(run) {
  let id;
  const check = () => {
    const left = 260 - (performance.now() - lastScroll);
    if (lastScroll && left > 0) id = setTimeout(check, left);
    else run();
  };
  id = setTimeout(check, 60);
  return () => clearTimeout(id);
}

/* Plays only while on screen and serves a lighter file to phones. The poster is the first frame of the video, so the start cannot be seen. */
export function SmartVideo({ n, className = '' }) {
  const ref = useRef(null);
  const [src, setSrc] = useState('');
  const file = `/videos/clip-${n}.mp4`;
  const poster = `/videos/clip-${n}.jpg`;
  const own = media(file);
  const changed = own !== file;

  useEffect(() => {
    const el = ref.current;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!el || calm) return undefined;
    const small = window.matchMedia('(max-width: 860px)').matches;
    let cancel = () => {};
    const io = new IntersectionObserver(([entry]) => {
      cancel();
      if (entry.isIntersecting) {
        cancel = whenStill(() => {
          setSrc(small && !changed ? `/videos/clip-${n}-sm.mp4` : own);
          if (el.src) el.play().catch(() => {});
        });
      } else {
        el.pause();
      }
    }, { rootMargin: '120px 0px' });
    io.observe(el);
    return () => { cancel(); io.disconnect(); };
  }, [n, own, changed]);

  return (
    <video
      ref={ref}
      className={className}
      src={src || undefined}
      poster={changed && media(poster) === poster ? undefined : media(poster)}
      data-ed={EDITING ? JSON.stringify({ m: file, video: true }) : undefined}
      autoPlay={Boolean(src)}
      loop
      muted
      playsInline
      preload="none"
      aria-hidden="true"
    />
  );
}
