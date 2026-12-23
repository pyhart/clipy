import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useInView } from 'framer-motion';

/* Scroll-reveal wrapper: opacity 0->1, translateY 20->0, 500ms cubic-bezier(0.22, 1, 0.36, 1) */
export function Reveal({ children, delay = 0, className = '', style }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
      style={style}
    >
      {children}
    </motion.div>
  );
}

/* KPI CountUp on scroll-in using easeOutExpo over 1.2s with tabular numerals */
export function CountUp({ target, suffix = '', prefix = '', decimals = 0, duration = 1200 }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.3 });
  const [val, setVal] = useState(0);

  useEffect(() => {
    if (!inView) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setVal(target);
      return;
    }
    const start = performance.now();
    let raf = 0;
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
      setVal(target * eased);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, target, duration]);

  const formatted = decimals > 0
    ? val.toFixed(decimals)
    : Math.round(val).toLocaleString();

  return (
    <span ref={ref} style={{ fontVariantNumeric: 'tabular-nums' }}>
      {prefix}{formatted}{suffix}
    </span>
  );
}

/* Border-beam rotating shine button with vertical hover text swap */
export function ShineButton({
  to,
  href,
  onClick,
  variant = 'white',
  primaryText = 'Start free trial',
  hoverText = 'Set up in 3 minutes, no card',
  className = ''
}) {
  const inner = (
    <span className={`po-shine-face po-shine-${variant}`}>
      <span className="po-swap-box">
        <span className="po-swap-label po-swap-default">{primaryText}</span>
        <span className="po-swap-label po-swap-hover">{hoverText}</span>
      </span>
    </span>
  );

  const wrapClass = `po-shine-wrap po-shine-wrap-${variant} ${className}`.trim();

  if (to) {
    return (
      <Link to={to} className={wrapClass} onClick={onClick}>
        {inner}
      </Link>
    );
  }
  if (href) {
    return (
      <a href={href} className={wrapClass} onClick={onClick}>
        {inner}
      </a>
    );
  }
  return (
    <button type="button" className={wrapClass} onClick={onClick}>
      {inner}
    </button>
  );
}
