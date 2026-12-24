/* Every piece of JSX passes through here (see vite.config.js), so the admin can change any text, link, picture or video on the public site.
   Edits are stored by the original value: "Start free" -> "Join now". The dashboard is left alone, apart from the brand name. */
import { Link, NavLink } from 'react-router-dom';
import { EDITING, media, site, withBrand } from './site.js';

const MOTION = Symbol.for('motionComponentSymbol');
const SKIP = new Set(['style', 'script', 'title', 'textarea']);
const BG = /url\((["']?)(\/[^)"']+)\1\)/;
const LABELS = ['placeholder', 'aria-label', 'title', 'alt'];
const names = new WeakMap();
const isText = (k) => typeof k === 'string' && k.trim().length > 1 && /[\p{L}\p{N}]/u.test(k);
const swap = (k) => { const t = k.trim(); const v = site.edits.text[t]; return withBrand(v === undefined ? k : k.replace(t, () => v)); };

function nameOf(kids) {
  for (const k of Array.isArray(kids) ? kids : [kids]) {
    const n = Array.isArray(k) ? nameOf(k) : typeof k === 'string' ? k.trim() : (k && typeof k === 'object' && names.get(k)) || '';
    if (n) return n;
  }
  return '';
}

export function edit(type, props) {
  const link = type === Link || type === NavLink || type === 'a';
  if (!props || !(typeof type === 'string' || link || type?.[MOTION]) || SKIP.has(type)) return props;
  const open = !window.location.pathname.startsWith('/app');
  const next = { ...props };
  const info = {};
  const kids = props.children;
  if (Array.isArray(kids) ? kids.some(isText) : isText(kids)) {
    const fn = open ? swap : withBrand;
    next.children = Array.isArray(kids) ? kids.map((k) => (isText(k) ? fn(k) : k)) : fn(kids);
    info.t = (Array.isArray(kids) ? kids.filter(isText) : [kids]).map((k) => k.trim());
  }
  for (const k of LABELS) if (typeof props[k] === 'string') next[k] = withBrand(props[k]);
  if (!open) return next;
  const at = type === 'a' ? 'href' : 'to';
  if (link && typeof props[at] === 'string') {
    info.l = `${props[at]}|${nameOf(kids)}`;
    next[at] = site.edits.link[info.l] || props[at];
  }
  const src = (type === 'img' || type === 'video') && typeof props.src === 'string' ? props.src : props.style?.backgroundImage?.match?.(BG)?.[2];
  if (src) {
    info.m = src;
    if (props.src) next.src = media(src);
    else next.style = { ...props.style, backgroundImage: props.style.backgroundImage.replace(BG, `url(${media(src)})`) };
  }
  if (EDITING && Object.keys(info).length) next['data-ed'] = JSON.stringify(info);
  return next;
}
export function named(el, props) {
  const n = nameOf(props?.children);
  if (n) names.set(el, n);
  return el;
}
