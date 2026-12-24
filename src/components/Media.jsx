import React, { useEffect, useRef, useState } from 'react';
import { EDITING, media } from '../editable/site.js';

/* Plays only while on screen and serves a lighter file to phones. */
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
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setSrc(small && !changed ? `/videos/clip-${n}-sm.mp4` : own);
        el.play().catch(() => {});
      } else {
        el.pause();
      }
    }, { rootMargin: '120px 0px' });
    io.observe(el);
    return () => io.disconnect();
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
