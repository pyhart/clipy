import React, { useEffect, useRef, useState } from 'react';

/* Plays only while on screen and serves a lighter file to phones. */
export function SmartVideo({ n, className = '' }) {
  const ref = useRef(null);
  const [src, setSrc] = useState('');

  useEffect(() => {
    const el = ref.current;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!el || calm) return undefined;
    const small = window.matchMedia('(max-width: 860px)').matches;
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setSrc(`/videos/clip-${n}${small ? '-sm' : ''}.mp4`);
        el.play().catch(() => {});
      } else {
        el.pause();
      }
    }, { rootMargin: '120px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [n]);

  return (
    <video
      ref={ref}
      className={className}
      src={src || undefined}
      poster={`/videos/clip-${n}.jpg`}
      autoPlay={Boolean(src)}
      loop
      muted
      playsInline
      preload="none"
      aria-hidden="true"
    />
  );
}
