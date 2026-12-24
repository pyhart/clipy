import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Check, Copy, Plus } from 'lucide-react';
import { PublicLayout, LinkIcon } from './PublicLayout.jsx';
import { Reveal, ShineButton } from './Motion.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { withBrand } from '../editable/site.js';

export function useTitle(title) {
  useEffect(() => {
    document.title = withBrand(title ? `${title} | Clipy` : 'Clipy | Get paid to clip videos');
  }, [title]);
}

const STICKERS = [['instagram', 'l', '15%', 96, 6], ['tiktok', 'l', '23%', 34, -7], ['youtube', 'l', '27%', 130, 8], ['x', 'r', '15%', 90, 8], ['linkedin', 'r', '23%', 136, -6], ['bluesky', 'r', '26%', 30, 6]];

/* Blue page header. chip is the highlighted word. */
export function PageHero({ title, chip, after, children, crumbs, stickers }) {
  return (
    <section className={`ck-ph${stickers ? ' has-st' : ''}`}>
      {stickers && STICKERS.map(([icon, side, x, y, r], i) => (
        <motion.img key={icon} className={`ck-ph-st ck-${side}`} src={`/icons/social/${icon}.svg`} alt="" style={{ '--x': x, top: y }} initial={{ opacity: 0, scale: 0.3, y: 40, rotate: 0 }} animate={{ opacity: 1, scale: 1, y: 0, rotate: r }} transition={{ duration: 0.7, delay: 0.1 + i * 0.05, ease: [0.22, 1, 0.36, 1] }} />
      ))}
      <div className="po-wrap">
        {crumbs && <nav className="ck-crumbs" aria-label="Breadcrumb"><Link to="/">Home</Link>{crumbs.map(([to, name]) => <React.Fragment key={to}><span>/</span><Link to={to}>{name}</Link></React.Fragment>)}</nav>}
        <h1 className="ck-rise">{title} {chip && <span className="ck-glass">{chip}</span>} {after}</h1>
        {children && <div className="ck-ph-kids ck-rise" style={{ '--d': '120ms' }}>{children}</div>}
      </div>
    </section>
  );
}

/* White page header for pages that are read, not browsed. */
export function LightHero({ title, chip, children, wide, crumbs }) {
  return (
    <section className={`lh${wide ? ' lh-wide' : ''}`}><div className="po-wrap">
      {crumbs && <nav className="ck-crumbs" aria-label="Breadcrumb">{crumbs.map(([to, name]) => <Link key={to} to={to}>{name}</Link>)}</nav>}
      <h1 className="ck-rise">{title} {chip && <span className="accent">{chip}</span>}</h1>
      {children && <div className="ck-rise lh-kids" style={{ '--d': '100ms' }}>{children}</div>}
    </div></section>
  );
}
export const Sec = ({ children, id, tone }) => <section className={`po-sec${tone ? ' tone' : ''}`} id={id}><div className="po-wrap">{children}</div></section>;

export function Tabs({ options, value, set, label }) {
  return (
    <div className="tb" role="group" aria-label={label}>
      {options.map(([k, name, img]) => <button key={k} type="button" aria-pressed={value === k} className={value === k ? 'on' : ''} onClick={() => set(k)}>{img && <img src={img} alt="" />}{name}</button>)}
    </div>
  );
}

export const Heading = ({ children, chip, after }) => (
  <Reveal><h2 className="po-sec-h">{children} {chip && <span className="accent">{chip}</span>}{after ? ` ${after}` : ''}</h2></Reveal>
);

export function Cta({ text, to, as = 'clipper' }) {
  const { user } = useAuth();
  return <ShineButton to={to || (user ? '/app' : `/signup?as=${as}`)} variant="blue" primaryText={user && !to ? 'Open my dashboard' : text || (as === 'creator' ? 'Post a campaign' : 'Start earning')} hoverText="It is free to join" />;
}

export function Page({ title, children, cta = ['Clip videos.', 'Get paid.'] }) {
  const { user } = useAuth();
  useTitle(title);
  return (
    <PublicLayout>
      {children}
      {cta && (
        <div className="po-wrap">
          <Reveal className="po-final-cta">
            <h2>{cta[0]} <span className="ck-glass">{cta[1]}</span></h2>
            <ShineButton to={user ? '/app' : '/signup'} variant="white" primaryText={user ? 'Open my dashboard' : 'Start free'} hoverText="It is free to join" />
          </Reveal>
        </div>
      )}
    </PublicLayout>
  );
}

export function Cards({ items, cols = 3, lift }) {
  return (
    <div className={`ck-cards ck-cols-${cols}${lift ? ' ck-lift' : ''}`}>
      {items.map((it, i) => (
        <Reveal key={it.to || it.name} delay={(i % cols) * 0.06} className={it.wide ? 'ck-wide' : ''}>
          <Link className="ck-card" to={it.to}>
            {it.photo ? <span className="ck-card-photo" style={{ backgroundImage: `url(${it.photo})` }}>{it.tag && <small>{it.tag}</small>}</span> : <LinkIcon {...it} size={24} />}
            <b>{it.name}</b>
            {it.short && <span>{it.short}</span>}
            <strong>{it.cta || 'Open'} <ArrowRight size={16} /></strong>
          </Link>
        </Reveal>
      ))}
    </div>
  );
}

export function Steps({ items }) {
  return (
    <div className="ck-steps">
      {items.map(([name, text], i) => (
        <Reveal key={name} delay={i * 0.08} className="ck-step"><i>STEP 0{i + 1}</i><b>{name}</b><span>{text}</span></Reveal>
      ))}
    </div>
  );
}

export function Faq({ items, first = 0 }) {
  const [open, setOpen] = useState(first);
  return (
    <div className="po-faq-list">
      {items.map(([q, a], i) => (
        <div className={`po-faq-item${open === i ? ' open' : ''}`} key={q}>
          <button type="button" className="po-faq-btn" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}><span>{q}</span><Plus size={20} className="po-faq-plus" /></button>
          <div className="po-faq-body"><div><p>{a}</p></div></div>
        </div>
      ))}
    </div>
  );
}

export function Specs({ rows }) {
  return <dl className="ck-specs">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>;
}

export function CodeBox({ name, code }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setDone(true);
      setTimeout(() => setDone(false), 1800);
    } catch { /* Clipboard needs HTTPS or localhost. */ }
  };
  return (
    <div className="ck-code"><div><span>{name}</span><button type="button" onClick={copy}>{done ? <Check size={14} /> : <Copy size={14} />}{done ? 'Copied' : 'Copy'}</button></div><pre>{code}</pre></div>
  );
}
