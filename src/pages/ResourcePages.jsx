import React, { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { Check, Minus, Scissors, Search } from 'lucide-react';
import { Reveal } from '../components/Motion.jsx';
import { Cards, Cta, Faq, Heading, Page, PageHero } from '../components/PageKit.jsx';
import { TOOL_VIEWS } from './ToolViews.jsx';
import { COMPARISONS, HELP, POSTS, TOOLS, compareLink } from '../data/site.js';

const Sec = ({ children }) => <section className="po-sec"><div className="po-wrap">{children}</div></section>;
const postCard = (p) => ({ to: `/blog/${p.slug}`, name: p.title, short: `${p.mins} min read`, photo: p.img, tag: p.tag, cta: 'Read' });
const toolCard = (t) => ({ to: `/tools/${t.slug}`, ...t });

export function BlogPage() {
  return (
    <Page title="Blog">
      <PageHero title="Tips for" chip="clippers" />
      <div className="po-wrap"><Cards lift cols={2} items={POSTS.map(postCard)} /></div>
      <div className="ck-gap" />
    </Page>
  );
}

export function PostPage() {
  const { slug } = useParams();
  const p = POSTS.find((x) => x.slug === slug);
  if (!p) return <Navigate to="/blog" replace />;
  return (
    <Page title={p.title}>
      <article className="ck-post">
        <div className="ck-post-top"><Link to="/blog">Blog</Link><span>{p.tag}</span><span>{p.mins} min read</span></div>
        <h1 className="ck-rise">{p.title}</h1>
        <div className="ck-post-img" style={{ backgroundImage: `url(${p.img})` }} />
        {p.body.map(([h, t]) => <Reveal key={h}><h2>{h}</h2><p>{t}</p></Reveal>)}
      </article>
      <Sec><Heading chip="next">Read</Heading><Cards items={POSTS.filter((x) => x !== p).map(postCard)} /></Sec>
    </Page>
  );
}

export function ToolsPage() {
  return (
    <Page title="Free tools">
      <PageHero title="Free" chip="tools" stickers />
      <div className="po-wrap"><Cards lift items={TOOLS.map(toolCard)} /></div>
      <div className="ck-gap" />
    </Page>
  );
}

export function ToolPage() {
  const { slug } = useParams();
  const i = TOOLS.findIndex((x) => x.slug === slug);
  if (i < 0) return <Navigate to="/tools" replace />;
  const View = TOOL_VIEWS[slug];
  const words = TOOLS[i].name.split(' ');
  return (
    <Page title={TOOLS[i].name}>
      <PageHero title={words.slice(0, -1).join(' ')} chip={words.at(-1)} crumbs={[['/tools', 'Free tools']]} />
      <div className="po-wrap ck-lift"><div className="ck-panel ck-tool"><View /></div></div>
      <Sec><Heading chip="tools">More</Heading><Cards items={[1, 2, 3].map((n) => ({ ...toolCard(TOOLS[(i + n) % TOOLS.length]), wide: false }))} /></Sec>
    </Page>
  );
}

export function HelpPage() {
  const [q, setQ] = useState('');
  const term = q.trim().toLowerCase();
  const groups = HELP.map((g) => ({ ...g, items: g.items.filter((it) => !term || it.join(' ').toLowerCase().includes(term)) })).filter((g) => g.items.length);
  return (
    <Page title="Help center">
      <PageHero title="How can we" chip="help?"><label className="ck-search"><Search size={20} /><input type="search" placeholder="Search answers" aria-label="Search answers" value={q} onChange={(e) => setQ(e.target.value)} /></label></PageHero>
      <section className="po-sec"><div className="po-wrap ck-help" aria-live="polite">
        {groups.map((g) => <div key={g.group}><h2>{g.group}</h2><Faq key={term} first={term ? 0 : -1} items={g.items} /></div>)}
        {!groups.length && <p className="ck-none">No answers match "{q}".</p>}
      </div></section>
    </Page>
  );
}

const Mark = ({ v }) => (v === true ? <Check size={20} className="yes" aria-label="Yes" /> : v === false ? <Minus size={20} className="no" aria-label="No" /> : v);
export function ComparePage() {
  return (
    <Page title="Compare">
      <PageHero title="Is Clipy right for" chip="you?" />
      <div className="po-wrap"><Cards lift items={COMPARISONS.map((c) => ({ ...compareLink(c), short: c.kind, cta: 'Compare' }))} /></div>
      <div className="ck-gap" />
    </Page>
  );
}

export function CompareDetailPage() {
  const { slug } = useParams();
  const c = COMPARISONS.find((x) => x.slug === slug);
  if (!c) return <Navigate to="/compare" replace />;
  return (
    <Page title={`${c.name} or Clipy`}>
      <section className="ck-split">
        <div className="po-wrap">
          <div><h1 className="ck-rise"><span className="accent">{c.name}</span> or Clipy</h1><div className="ck-rise" style={{ '--d': '100ms' }}><Cta as="creator" /></div></div>
          <Reveal className="ck-panel ck-vs"><div><span>{c.name[0]}</span><b>{c.name}</b><small>{c.kind}</small></div><i>or</i><div><span className="us"><Scissors size={30} /></span><b>Clipy</b><small>Many clippers, paid by views</small></div></Reveal>
        </div>
      </section>
      <Sec><Heading chip="side">Side by</Heading>
        <Reveal className="ck-table"><table><thead><tr><th /><th>{c.name}</th><th>Clipy</th></tr></thead><tbody>{c.rows.map(([k, a, b]) => <tr key={k}><th scope="row">{k}</th><td><Mark v={a} /></td><td><Mark v={b} /></td></tr>)}</tbody></table></Reveal>
      </Sec>
      <Sec><Heading chip="choose">Which to</Heading>
        <div className="po-bento-2">{[[c.name, c.them], ['Clipy', c.us]].map(([name, list]) => <Reveal key={name} className={`po-card ck-pick${name === 'Clipy' ? ' us' : ''}`}><b>{name === 'Clipy' ? 'Pick Clipy if' : `${name} is better if`}</b><ul>{list.map((l) => <li key={l}><Check size={18} />{l}</li>)}</ul></Reveal>)}</div>
      </Sec>
      <Sec><Heading chip="compare">Also</Heading><Cards cols={2} items={COMPARISONS.filter((x) => x !== c).map((x) => ({ ...compareLink(x), short: x.kind, cta: 'Compare' }))} /></Sec>
    </Page>
  );
}
