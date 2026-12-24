import React, { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ArrowRight, Check, Copy, Download, House, RotateCcw, Search, X } from 'lucide-react';
import { Cta, Heading, LightHero, Page, PageHero, Sec, Tabs } from '../components/PageKit.jsx';
import { Reveal } from '../components/Motion.jsx';
import { MoneyFlow } from '../components/Scenes.jsx';
import { Art, Icon } from '../components/Rich.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { site } from '../editable/site.js';
import { CHANGES, TEMPLATES, TOPICS, TRUST, WORDS } from '../data/company.js';
import { SITE_PAGES } from '../data/pages.js';
import { CampaignCard, useApi } from './MarketPages.jsx';
import { Article } from './DocsPages.jsx';
import { Ask } from './ResourcePages.jsx';

function useCopy() {
  const [done, setDone] = useState('');
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = (text, id = 'x') => navigator.clipboard?.writeText(text).then(() => { setDone(id); clearTimeout(timer.current); timer.current = setTimeout(() => setDone(''), 1800); }, () => {});
  return [done, copy];
}

/* ---------------- Safety ---------------- */
export function TrustPage() {
  return (
    <Page title="Safety" cta={null}>
      <LightHero title="Fair, safe and" chip="paid." />
      <div className="po-wrap tr">{TRUST.map((x, i) => <Reveal key={x.slug} delay={(i % 3) * 0.05} className={i === 0 ? 'big' : ''}><Link to={`/trust/${x.slug}`}><Art name={x.art} /><span><Icon name={x.icon} /><b>{x.title}</b></span></Link></Reveal>)}</div>
      <Sec tone><Heading chip="five rules">The short version:</Heading><div className="wc-signs tr-five">{['The budget is paid before a campaign opens', 'A no always has a reason', 'Earned money cannot be taken back', 'Real views only', 'Payment details stay private'].map((t, i) => <b key={t}><i>{i + 1}</i>{t}</b>)}</div></Sec>
    </Page>
  );
}
export function TrustDetailPage() {
  const { slug } = useParams();
  const i = TRUST.findIndex((x) => x.slug === slug);
  if (i < 0) return <Navigate to="/trust" replace />;
  return <Article key={slug} doc={TRUST[i]} groups={[['Safety', TRUST]]} base="/trust" home={['/trust', 'Safety']} prev={TRUST[i - 1]} next={TRUST[i + 1]} />;
}

/* ---------------- Topics ---------------- */
export function TopicsPage() {
  return (
    <Page title="Topics" cta={['Pick one topic.', 'Get good at it.']}>
      <PageHero title="What do you like to" chip="watch?" />
      <div className="po-wrap ck-lift tc">{TOPICS.map((x, i) => <Reveal key={x.slug} delay={(i % 4) * 0.04}><Link to={`/topics/${x.slug}`}><Art name={x.art} /><b>{x.title}</b><small>{x.length}</small></Link></Reveal>)}</div>
      <div className="ck-gap" />
    </Page>
  );
}
export function TopicPage() {
  const { slug } = useParams();
  const { user } = useAuth();
  const { data } = useApi('/api/campaigns');
  const x = TOPICS.find((t) => t.slug === slug);
  if (!x) return <Navigate to="/topics" replace />;
  const open = (data?.campaigns || []).filter((c) => c.category === x.name).slice(0, 6);
  return (
    <Page title={x.title}>
      <section className="cs-top"><div className="po-wrap"><div><span className="ck-badge"><Icon name={x.icon} size={17} />{x.name}</span><h1 className="ck-rise">{x.title}</h1><dl className="tc-facts"><div><dt>Good apps</dt><dd>{x.best}</dd></div><div><dt>Good length</dt><dd>{x.length}</dd></div></dl></div><Art name={x.art} className="big" /></div></section>
      <Sec><Heading chip="now">Open</Heading>
        {open.length ? <div className="ck-market"><div className="mk-grid">{open.map((c) => <CampaignCard key={c.id} c={c} to={user ? `/app/campaigns/${c.id}` : '/signup?as=clipper'} />)}</div></div>
          : <div className="tc-none"><p>{data ? `No ${x.name === 'Other' ? 'other' : x.name.toLowerCase()} campaign is open right now.` : 'Looking for campaigns...'}</p><div><Link className="ck-start" to="/campaigns">See all campaigns</Link><Link to={user ? '/app/campaigns/new' : '/signup?as=creator'}>Post the first one<ArrowRight size={16} /></Link></div></div>}
      </Sec>
      <Sec tone><Heading chip="worth clipping">Moments</Heading><div className="tc-moments">{x.moments.map(([b, t]) => <div key={b}><b>{b}</b><span>{t}</span></div>)}</div></Sec>
      <Sec><div className="cs-two"><div><h2>Titles creators can use</h2><ul className="cs-list">{x.titles.map((s) => <li key={s}><Check size={18} />{s}</li>)}</ul></div><div><h2>What to leave out</h2><ul className="cs-list no">{x.avoid.map((s) => <li key={s}><X size={18} />{s}</li>)}</ul></div></div></Sec>
      <div className="po-wrap tp-more"><b>More topics</b>{TOPICS.filter((o) => o !== x).map((o) => <Link key={o.slug} to={`/topics/${o.slug}`}><Icon name={o.icon} size={18} />{o.name}</Link>)}</div>
    </Page>
  );
}

/* ---------------- Templates ---------------- */
export function TemplatesPage() {
  const [side, setSide] = useState('Creators');
  return (
    <Page title="Templates" cta={null}>
      <LightHero title="Fill in, copy," chip="done."><Tabs label="Who is it for?" value={side} set={setSide} options={[['Creators', 'For creators'], ['Clippers', 'For clippers']]} /></LightHero>
      <div className="po-wrap tm" key={side}>{TEMPLATES.filter((x) => x.side === side).map((x) => <Link key={x.slug} to={`/templates/${x.slug}`}><pre aria-hidden="true">{x.fields.reduce((t, [k, , ex]) => t.replaceAll(`{{${k}}}`, ex), x.text)}</pre><span><Icon name={x.icon} size={22} /><b>{x.title}</b><small>{x.use}</small></span></Link>)}</div>
    </Page>
  );
}
export function TemplatePage() {
  const { slug } = useParams();
  const x = TEMPLATES.find((t) => t.slug === slug);
  return x ? <Template key={slug} x={x} /> : <Navigate to="/templates" replace />;
}
function Template({ x }) {
  const [v, setV] = useState({});
  const [done, copy] = useCopy();
  const value = ([k, , ex]) => v[k]?.trim() || ex;
  const text = x.fields.reduce((t, f) => t.replaceAll(`{{${f[0]}}}`, () => value(f)), x.text);
  return (
    <Page title={x.title} cta={null}>
      <LightHero wide title={x.title} crumbs={[['/templates', 'Templates']]} />
      <div className="po-wrap te">
        <form className="ck-panel" onSubmit={(e) => e.preventDefault()}><h2>Your words</h2>
          {x.fields.map(([k, label, ex]) => <div className="field" key={k}><label htmlFor={`t-${k}`}>{label}</label><input id={`t-${k}`} className="input" maxLength={120} placeholder={ex} value={v[k] || ''} onChange={(e) => setV({ ...v, [k]: e.target.value })} /></div>)}
          <ul className="cs-list">{x.tips.map((t) => <li key={t}><Check size={18} />{t}</li>)}</ul>
        </form>
        <section className="ck-panel te-out"><h2>Your text</h2>
          <p aria-live="polite">{x.text.split(/(\{\{\w+\}\})/).map((s, i) => { const f = s.startsWith('{{') && x.fields.find(([k]) => `{{${k}}}` === s); return f ? <mark key={i}>{value(f)}</mark> : <React.Fragment key={i}>{s}</React.Fragment>; })}</p>
          <button type="button" className="ck-start" onClick={() => copy(text)}>{done ? <Check size={17} /> : <Copy size={17} />}{done ? 'Copied' : 'Copy text'}</button>
        </section>
      </div>
      <div className="po-wrap tp-more"><b>More templates</b>{TEMPLATES.filter((o) => o !== x).map((o) => <Link key={o.slug} to={`/templates/${o.slug}`}><Icon name={o.icon} size={18} />{o.title}</Link>)}</div>
    </Page>
  );
}

/* ---------------- Company ---------------- */
export function AboutPage() {
  return (
    <Page title="About" cta={['Which side', 'are you on?']}>
      <section className="cs-top ab-top"><div className="po-wrap"><div><h1 className="ck-rise">Good videos deserve more people.</h1><div className="ck-rise ab-go" style={{ '--d': '100ms' }}><Cta /><Link to="/how-it-works">See how it works<ArrowRight size={16} /></Link></div></div><Art name="team" className="big" /></div></section>
      <Sec><div className="ab-why">{[['The problem', 'Creators spend days on one long video, and most of it is never seen. At the same time, thousands of people know how to find the ten seconds everyone wants to share.'], ['What we do', 'We bring the two together. A creator says what a view is worth. A clipper finds the moment, posts it and is paid for the people who watch.'], ['Why we hold the money', 'Work between strangers often fails at the payment. So the creator pays before the campaign opens, and we pay the clipper after the clip is approved.']].map(([b, t], i) => <Reveal key={b} delay={i * 0.06}><i>{i + 1}</i><h2>{b}</h2><p>{t}</p></Reveal>)}</div></Sec>
      <Sec tone><Heading chip="the money goes">Where</Heading><Reveal><MoneyFlow /></Reveal></Sec>
      <Sec><Heading chip="believe">What we</Heading><div className="tc-moments">{[['Say it simply', 'If a rule needs a lawyer to read it, we write it again.'], ['Pay for results', 'Hours do not matter to the person who watches. Views do.'], ['Both sides count', 'A rule that is good for creators and bad for clippers is a bad rule.'], ['Every no has a reason', 'People get better when you tell them why.']].map(([b, t]) => <div key={b}><b>{b}</b><span>{t}</span></div>)}</div></Sec>
    </Page>
  );
}

const TOPICS_TO_ASK = [['get-paid', 'Money and payouts', 'coins'], ['clip-status', 'A clip that waits', 'review'], ['change-your-login', 'Login problems', 'key'], ['report-a-problem', 'Report something', 'flag', '/trust/']];
export function ContactPage() {
  return (
    <Page title="Contact" cta={null}>
      <LightHero title="Talk to" chip="a person" />
      <div className="po-wrap ct"><div className="ct-first"><h2>This may be faster</h2>{TOPICS_TO_ASK.map(([slug, name, art, base = '/docs/']) => <Link key={slug} to={`${base}${slug}`}><Art name={art} /><b>{name}</b><ArrowRight size={18} /></Link>)}</div><Ask /></div>
    </Page>
  );
}

const COLORS = [['Clipy blue', '#007BFF', '#fff'], ['Deep blue', '#0A4EA8', '#fff'], ['Sky', '#DCEFFF', '#0A4EA8'], ['Sun', '#FFC928', '#15191F'], ['Ink', '#15191F', '#fff'], ['White', '#FFFFFF', '#15191F']];
export function BrandPage() {
  const [done, copy] = useCopy();
  const own = Boolean(site.logo);
  const mark = site.logo || '/favicon.svg';
  return (
    <Page title="Logo and colors" cta={null}>
      <LightHero title="Logo and" chip="colors" />
      <div className="po-wrap br">
        <div className="br-logos">{[['light', mark], ['blue', own ? mark : '/brand/clipy-mark-white.svg'], ['dark', mark]].map(([k, src]) => <div key={k} className={k}><img src={src} alt="" /><b>{site.brand}</b></div>)}</div>
        {!own && <div className="br-files">{[['clipy-mark.svg', 'Logo, any size'], ['clipy-mark-white.svg', 'White, for photos'], ['clipy-mark-black.svg', 'Black, for print'], ['clipy-512.png', 'Picture, 512 by 512']].map(([f, t]) => <a key={f} href={`/brand/${f}`} download><Download size={19} /><span><b>{f}</b><small>{t}</small></span></a>)}</div>}
        <h2>Colors</h2>
        <div className="br-colors">{COLORS.map(([name, hex, ink]) => <button key={hex} type="button" style={{ background: hex, color: ink }} onClick={() => copy(hex, hex)}><b>{name}</b><span>{done === hex ? 'Copied' : hex}</span>{done === hex ? <Check size={18} /> : <Copy size={18} />}</button>)}</div>
        <div className="cs-two"><div><h2>Please do</h2><ul className="cs-list">{['Leave space around the logo, at least half its size', 'Use the white logo on photos', 'Write the name with one big letter'].map((t) => <li key={t}><Check size={18} />{t}</li>)}</ul></div><div><h2>Please do not</h2><ul className="cs-list no">{['Turn it, stretch it or change its color', 'Use it as the picture of your own page', 'Make it look like we pay for or approve your post'].map((t) => <li key={t}><X size={18} />{t}</li>)}</ul></div></div>
      </div>
    </Page>
  );
}

/* Asks the server right now. Nothing here is written by hand. */
const CHECKS = [['Website', '/api/site', () => true], ['Campaigns and accounts', '/api/campaigns', (d) => Array.isArray(d.campaigns)], ['Clip editor', '/api/health', (d) => Boolean(d.ffmpeg && d.ffprobe)]];
export function StatusPage() {
  const [rows, setRows] = useState([]);
  const [at, setAt] = useState(null);
  const run = async () => {
    setRows([]);
    const list = await Promise.all(CHECKS.map(async ([name, url, good]) => {
      const start = performance.now();
      try { const res = await fetch(url, { cache: 'no-store' }); return { name, ok: res.ok && good(await res.json()), ms: Math.round(performance.now() - start) }; } catch { return { name, ok: false }; }
    }));
    setRows(list); setAt(new Date());
  };
  useEffect(() => { run(); }, []);
  const bad = rows.filter((r) => !r.ok).length;
  return (
    <Page title="Is Clipy up?" cta={null}>
      <LightHero title={!rows.length ? 'Checking' : bad ? 'Something is' : 'Clipy is'} chip={!rows.length ? 'now' : bad ? 'down' : 'up'} />
      <div className="po-wrap su" aria-live="polite">
        <ul>{CHECKS.map(([name], i) => { const r = rows[i]; return <li key={name}><i className={r ? (r.ok ? 'ok' : 'no') : ''}>{r && (r.ok ? <Check size={18} /> : <X size={18} />)}</i><b>{name}</b><span>{r ? (r.ok ? `Works, ${r.ms} ms` : 'Does not answer') : 'Checking'}</span></li>; })}</ul>
        <div><button type="button" className="ck-start" onClick={run} disabled={!rows.length}><RotateCcw size={16} />Check again</button>{at && <span>Checked at {at.toLocaleTimeString()}</span>}</div>
        <p>All fine here but not for you? Load the page again, or try another network. Then <Link to="/contact">write to us</Link>.</p>
      </div>
    </Page>
  );
}

export function NewsPage() {
  return (
    <Page title="What's new" cta={null}>
      <LightHero title="What's" chip="new" />
      <ol className="po-wrap wn">{CHANGES.map(([when, title, list], i) => <li key={title}><small>{when}</small><Reveal className="ck-panel"><Art name={['book', 'devices', 'shield', 'handshake', 'clip'][i] || 'gift'} /><div><h2>{title}</h2><ul className="cs-list">{list.map((t) => <li key={t}><Check size={18} />{t}</li>)}</ul></div></Reveal></li>)}</ol>
    </Page>
  );
}

const EASY = [['With a keyboard', 'keyboard', ['Every button and link works with Tab and Enter', 'Esc closes menus and windows', 'The clip editor has its own keys']], ['With your eyes', 'views', ['Zoom in as far as you like, the page still fits', 'The dashboard has a dark look', 'Colors never carry a meaning alone']], ['With a screen reader', 'sound', ['Buttons and fields have names', 'Messages are read out when they appear', 'Drawings that only decorate stay silent']], ['If movement bothers you', 'pause', ['Turn on less movement in your phone or computer', 'We then stop the large animations', 'Every page still does the same things']]];
export function AccessPage() {
  return (
    <Page title="Clipy for everyone" cta={null}>
      <LightHero title="Clipy for" chip="everyone" />
      <div className="po-wrap ac">{EASY.map(([h, art, list]) => <section key={h}><Art name={art} /><div><h2>{h}</h2><ul className="cs-list">{list.map((t) => <li key={t}><Check size={18} />{t}</li>)}</ul></div></section>)}
        <section className="ac-gap"><div><h2>What is not good enough yet</h2><p>Dragging the start and end of a clip is hard with a screen reader. Type the seconds in the two fields next to it, which does the same. Videos that people upload may have no captions.</p><p>Something in your way? <Link to="/contact">Tell us</Link> which page and what you use, and we will look at it.</p></div></section></div>
    </Page>
  );
}

export function WordsPage() {
  const [q, setQ] = useState('');
  const term = q.trim().toLowerCase();
  const list = WORDS.filter((w) => !term || w.join(' ').toLowerCase().includes(term));
  return (
    <Page title="Word list" cta={null}>
      <PageHero title="Clipping words," chip="explained"><label className="ck-search"><Search size={20} /><input type="search" placeholder="Search a word" aria-label="Search a word" value={q} onChange={(e) => setQ(e.target.value)} /></label></PageHero>
      <div className="po-wrap ck-lift"><dl className="wd" aria-live="polite">{list.map(([w, t]) => <div key={w}><dt>{w}</dt><dd>{t}</dd></div>)}</dl>{!list.length && <p className="ck-none">No word matches "{q}".</p>}</div>
      <div className="ck-gap" />
    </Page>
  );
}

export function AllPagesPage() {
  return (
    <Page title="All pages" cta={null}>
      <LightHero title="All" chip="pages" />
      <div className="po-wrap al">{SITE_PAGES.map(([g, list]) => <section key={g}><h2>{g}</h2>{list.map(([to, name]) => <Link key={to} to={to}>{name}</Link>)}</section>)}</div>
    </Page>
  );
}

export function NotFoundPage() {
  return (
    <Page title="Page not found" cta={null}>
      <div className="po-wrap nf"><Art name="lost" className="big" /><h1>This page was cut out.</h1><div><Link className="ck-start" to="/"><House size={17} />Go home</Link>{[['/campaigns', 'Open campaigns'], ['/docs', 'Guides'], ['/all-pages', 'All pages']].map(([to, n]) => <Link key={to} to={to}>{n}</Link>)}</div></div>
    </Page>
  );
}
