import React from 'react';
import { Link } from 'react-router-dom';
import {
  BadgeCheck, Bell, Bot, Braces, BriefcaseBusiness, Calculator, Captions, CircleDot, CirclePause, Code2, Compass, Copyright, CreditCard, Crop, Download, Eye, Film, Fingerprint, Flag, Gamepad2, Gauge,
  GraduationCap, KeyRound, Keyboard, Landmark, Laugh, Lightbulb, Link2, ListChecks, Megaphone, MessageCircleQuestion, MessageSquareX, Mic, MonitorSmartphone, Music, PenLine, PiggyBank, Rocket, Scale, Scissors, Search,
  Share2, ShieldAlert, ShieldCheck, Sparkles, Trophy, Undo2, Upload, UserPlus, UserRound, Wallet
} from 'lucide-react';
import { CodeBox } from './PageKit.jsx';
import { feeText } from '../data/site.js';
import { site } from '../editable/site.js';

const ICONS = {
  BadgeCheck, Bell, Bot, Braces, BriefcaseBusiness, Calculator, Captions, CircleDot, CirclePause, Code2, Compass, Copyright, CreditCard, Crop, Download, Eye, Film, Fingerprint, Flag, Gamepad2, Gauge,
  GraduationCap, KeyRound, Keyboard, Landmark, Laugh, Link2, ListChecks, Megaphone, MessageCircleQuestion, MessageSquareX, Mic, MonitorSmartphone, Music, PenLine, PiggyBank, Rocket, Scale, Scissors, Search,
  Share2, ShieldAlert, ShieldCheck, Sparkles, Trophy, Undo2, Upload, UserPlus, UserRound, Wallet
};
export const Icon = ({ name, size = 20 }) => { const I = ICONS[name] || Sparkles; return <I size={size} strokeWidth={1.9} aria-hidden="true" />; };
export const Art = ({ name, className = '' }) => <img className={`dx-art ${className}`} src={`/art/${name}.svg`} alt="" width="320" height="200" loading="lazy" />;
export const anchor = (h) => h.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/* Numbers from the admin panel, **bold** and [links](/address). */
const fill = (t) => t.replace('{fee}', feeText).replace('{payout}', site.minPayout).replace('{budget}', site.minBudget);
export const inline = (t) => fill(t).split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/).filter(Boolean).map((x, i) => {
  if (x.startsWith('**')) return <b key={i}>{x.slice(2, -2)}</b>;
  const link = x.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
  return link ? <Link key={i} to={link[2]}>{link[1]}</Link> : <React.Fragment key={i}>{x}</React.Fragment>;
});

function Part({ x }) {
  if (typeof x === 'string') return <p>{inline(x)}</p>;
  if (x.ol) return <ol>{x.ol.map((t) => <li key={t}><span>{inline(t)}</span></li>)}</ol>;
  if (x.ul) return <ul>{x.ul.map((t) => <li key={t}><span>{inline(t)}</span></li>)}</ul>;
  if (x.tip) return <div className="dx-tip"><Lightbulb size={22} /><p>{inline(x.tip)}</p></div>;
  if (x.code) return <CodeBox name="Terminal" code={x.code} />;
  const [head, ...rows] = x.t;
  return (
    <div className="dx-table" tabIndex={0} role="region" aria-label="Table"><table>
      {head.some(Boolean) && <thead><tr>{head.map((h, i) => <th key={i}>{h}</th>)}</tr></thead>}
      <tbody>{rows.map((r) => <tr key={r[0]}>{r.map((v, i) => (i ? <td key={i} data-h={head[i] || undefined}>{inline(v)}</td> : <th key={i} scope="row">{inline(v)}</th>))}</tr>)}</tbody>
    </table></div>
  );
}
export const Rich = ({ parts }) => parts.map((x, i) => <Part key={i} x={x} />);
export const Sections = ({ items }) => items.map(([h, ...parts]) => <section key={h} id={anchor(h)}><h2>{h}</h2><Rich parts={parts} /></section>);
