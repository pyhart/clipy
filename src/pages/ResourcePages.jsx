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
      <PageHero title="Notes on" chip="clipping" />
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
      <PageHero title="Free video" chip="tools" stickers />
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

const RATE = 0.3;
const PRICE = 19;
export function AffiliatePage() {
  const [people, setPeople] = useState(25);
  const month = people * PRICE * RATE;
  return (
    <Page title="Affiliate program">
      <PageHero title="Clipy affiliate" chip="program" />
      <div className="po-wrap ck-lift">
        <div className="ck-panel ck-aff">
          <label><span>Paying referrals<b>{people}</b></span><input type="range" min="1" max="200" value={people} onChange={(e) => setPeople(Number(e.target.value))} /></label>
          <div><small>Per month</small><b>${Math.round(month).toLocaleString()}</b></div>
          <div><small>Per year</small><b>${Math.round(month * 12).toLocaleString()}</b></div>
          <p>Estimate based on a planned 30% share of the $19 Creator plan. Applications are not open yet.</p>
        </div>
      </div>
      <Sec><Heading>Questions</Heading><Faq items={[['When does it open?', 'There is no date yet. The rate and terms may change before launch.'], ['Who will it be for?', 'Creators, editors and agencies who recommend tools to people who work with video.'], ['Can I use Clipy in the meantime?', 'Yes. The Personal plan is free and self hosted.']]} /></Sec>
    </Page>
  );
}

const Mark = ({ v }) => (v === true ? <Check size={20} className="yes" aria-label="Yes" /> : v === false ? <Minus size={20} className="no" aria-label="No" /> : v);
export function ComparePage() {
  return (
    <Page title="Compare">
      <PageHero title="Clipy, side by" chip="side" />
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
    <Page title={`${c.name} vs Clipy`}>
      <section className="ck-split">
        <div className="po-wrap">
          <div><h1 className="ck-rise"><span className="accent">{c.name}</span> vs Clipy</h1><div className="ck-rise" style={{ '--d': '100ms' }}><Cta /></div></div>
          <Reveal className="ck-panel ck-vs"><div><span>{c.name[0]}</span><b>{c.name}</b><small>{c.kind}</small></div><i>vs</i><div><span className="us"><Scissors size={30} /></span><b>Clipy</b><small>Self hosted clipper</small></div></Reveal>
        </div>
      </section>
      <Sec><Heading chip="compared">Features</Heading>
        <Reveal className="ck-table"><table><thead><tr><th /><th>{c.name}</th><th>Clipy</th></tr></thead><tbody>{c.rows.map(([k, a, b]) => <tr key={k}><th scope="row">{k}</th><td><Mark v={a} /></td><td><Mark v={b} /></td></tr>)}</tbody></table></Reveal>
      </Sec>
      <Sec><Heading chip="choose">Which to</Heading>
        <div className="po-bento-2">{[[c.name, c.them], ['Clipy', c.us]].map(([name, list]) => <Reveal key={name} className={`po-card ck-pick${name === 'Clipy' ? ' us' : ''}`}><b>Pick {name} if</b><ul>{list.map((l) => <li key={l}><Check size={18} />{l}</li>)}</ul></Reveal>)}</div>
      </Sec>
      <Sec><Heading chip="compare">Also</Heading><Cards cols={2} items={COMPARISONS.filter((x) => x !== c).map((x) => ({ ...compareLink(x), short: x.kind, cta: 'Compare' }))} /></Sec>
    </Page>
  );
}
