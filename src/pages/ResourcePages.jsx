import React, { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ArrowRight, Check, Lightbulb, Mail, Minus, Scissors, Search } from 'lucide-react';
import { Reveal } from '../components/Motion.jsx';
import { Cta, Faq, Heading, LightHero, Page, PageHero, Sec, Tabs } from '../components/PageKit.jsx';
import { TOOL_VIEWS } from './ToolViews.jsx';
import { COMPARISONS, HELP, MATRIX, POSTS, QUIZ, TOOLS } from '../data/site.js';
import { useAuth } from '../context/AuthContext.jsx';
import { site } from '../editable/site.js';
import { apiRequest } from '../lib/api.js';
import { useForm } from './AccountPages.jsx';

/* ---------------- Blog ---------------- */
const TAGS = ['All', ...new Set(POSTS.map((p) => p.tag))];
const PostRow = ({ p }) => (
  <Link className="bl-row" to={`/blog/${p.slug}`}><span style={{ backgroundImage: `url(${p.img})` }} /><div><small>{p.tag}, {p.mins} min</small><h3>{p.title}</h3><p>{p.intro}</p></div></Link>
);
export function BlogPage() {
  const [tag, setTag] = useState('All');
  const [first, ...rest] = POSTS.filter((p) => tag === 'All' || p.tag === tag);
  return (
    <Page title="Blog" cta={['Read less.', 'Clip more.']}>
      <LightHero wide title="Short reads for" chip="better clips"><Tabs label="Topic" value={tag} set={setTag} options={TAGS.map((t) => [t, t])} /></LightHero>
      <div className="po-wrap bl" key={tag}>
        <Link className="bl-top" to={`/blog/${first.slug}`} style={{ backgroundImage: `url(${first.img})` }}><div><small>{first.tag}, {first.mins} min</small><h2>{first.title}</h2><p>{first.intro}</p></div></Link>
        <div className="bl-list">{rest.map((p) => <PostRow key={p.slug} p={p} />)}</div>
      </div>
    </Page>
  );
}

/* Moves with the page through a transform, so scrolling stays smooth on phones. */
function ReadBar() {
  const bar = useRef(null);
  useEffect(() => {
    let raf = 0;
    const draw = () => {
      raf = 0;
      const end = document.documentElement.scrollHeight - window.innerHeight;
      if (bar.current) bar.current.style.transform = `scaleX(${end > 0 ? Math.min(1, window.scrollY / end) : 0})`;
    };
    const on = () => { raf ||= requestAnimationFrame(draw); };
    window.addEventListener('scroll', on, { passive: true });
    return () => { window.removeEventListener('scroll', on); cancelAnimationFrame(raf); };
  }, []);
  return <span className="rb" aria-hidden="true"><i ref={bar} /></span>;
}
const anchor = (h) => h.toLowerCase().replace(/[^a-z0-9]+/g, '-');
export function PostPage() {
  const { slug } = useParams();
  const i = POSTS.findIndex((x) => x.slug === slug);
  if (i < 0) return <Navigate to="/blog" replace />;
  const p = POSTS[i];
  const next = [1, 2].map((n) => POSTS[(i + n) % POSTS.length]);
  return (
    <Page title={p.title} cta={p.tag === 'Creators' ? ['Ready to post', 'a campaign?'] : ['Try it on', 'a real clip.']}>
      <ReadBar />
      <article className="pt"><div className="po-wrap">
        <header><div className="ck-post-top"><Link to="/blog">Blog</Link><span>{p.tag}</span><span>{p.mins} min read</span></div><h1 className="ck-rise">{p.title}</h1><p>{p.intro}</p></header>
        <aside><nav aria-label="In this post"><b>In this post</b>{p.body.map(([h]) => <a key={h} href={`#${anchor(h)}`}>{h}</a>)}</nav></aside>
        <div className="pt-body">
          <div className="pt-img" style={{ backgroundImage: `url(${p.img})` }} />
          {p.body.map(([h, t]) => <section key={h} id={anchor(h)}><h2>{h}</h2>{Array.isArray(t) ? <ul>{t.map((x) => <li key={x}><Check size={19} />{x}</li>)}</ul> : <p>{t}</p>}</section>)}
          <div className="pt-take"><Lightbulb size={24} /><p>{p.take}</p></div>
        </div>
      </div></article>
      <Sec><Heading chip="next">Read</Heading><div className="bl-list bl-two">{next.map((x) => <PostRow key={x.slug} p={x} />)}</div></Sec>
    </Page>
  );
}

/* ---------------- Tools ---------------- */
export function ToolsPage() {
  const [slug, setSlug] = useState(TOOLS[0].slug);
  const t = TOOLS.find((x) => x.slug === slug);
  const View = TOOL_VIEWS[slug];
  return (
    <Page title="Free tools" cta={['Done with', 'the math?']}>
      <PageHero title="Free tools. No" chip="sign up." />
      <div className="po-wrap ck-lift tl">
        <div className="tl-side" role="group" aria-label="Pick a tool">{TOOLS.map(({ slug: k, name, Icon }) => <button key={k} type="button" aria-pressed={k === slug} className={k === slug ? 'on' : ''} onClick={() => setSlug(k)}><Icon size={19} /><span>{name}</span></button>)}</div>
        <div className="ck-panel" key={slug}><div className="tl-head"><h2>{t.name}</h2><Link to={`/tools/${slug}`}>Open full page<ArrowRight size={16} /></Link></div><div className="ck-tool"><View /></div></div>
      </div>
      <Sec><Heading chip="for what?">Which tool</Heading>
        <div className="tl-use">{[['Before you join a campaign', 'clip-earnings-calculator', 'See if the pay is worth your evening.'], ['Before you post a campaign', 'campaign-budget-calculator', 'See how far your money goes.'], ['While you watch a long video', 'clip-planner', 'Get a list of start and end times.'], ['While you edit', 'time-converter', 'Move between time, seconds and frames.'], ['Before you post', 'caption-counter', 'Make sure no app cuts your text.'], ['While you write the post', 'hashtag-formatter', 'Turn words into tags people can read.']].map(([when, to, text]) => <Link key={to} to={`/tools/${to}`}><small>{when}</small><b>{TOOLS.find((x) => x.slug === to).name}</b><span>{text}</span></Link>)}</div>
      </Sec>
    </Page>
  );
}

export function ToolPage() {
  const { slug } = useParams();
  const t = TOOLS.find((x) => x.slug === slug);
  if (!t) return <Navigate to="/tools" replace />;
  const View = TOOL_VIEWS[slug];
  return (
    <Page title={t.name} cta={null}>
      <LightHero wide title={t.name} crumbs={[['/tools', 'Free tools']]} />
      <div className="po-wrap tp">
        <div className="ck-panel ck-tool"><View /></div>
        <aside><h2>How to use it</h2><ol>{t.how.map((h, n) => <li key={h}><i>{n + 1}</i>{h}</li>)}</ol><div className="tp-ex"><small>Example</small><b>{t.example}</b></div><p>{t.note}</p></aside>
      </div>
      <div className="po-wrap tp-more"><b>More tools</b>{TOOLS.filter((x) => x !== t).map(({ slug: k, name, Icon }) => <Link key={k} to={`/tools/${k}`}><Icon size={18} />{name}</Link>)}</div>
    </Page>
  );
}

/* ---------------- Help ---------------- */
export function Ask() {
  const { user } = useAuth();
  const f = useForm((d) => apiRequest('/api/support', { method: 'POST', body: Object.fromEntries(d) }));
  /* The page opens without this part, so a link to #ask has to scroll after it is drawn. */
  useEffect(() => { if (window.location.hash === '#ask') document.getElementById('ask').scrollIntoView(); }, []);
  return (
    <div className="hp-ask" id="ask">
      <h2>Still stuck?</h2>
      {f.done ? <p role="status">We got your message. The answer comes to your email.</p> : (
        <form onSubmit={f.submit} key={user?.id}>
          {f.error && <div className="auth-error" role="alert">{f.error}</div>}
          <div className="field"><label htmlFor="ask-name">Name</label><input id="ask-name" name="name" className="input" autoComplete="name" maxLength={80} required defaultValue={user?.name} /></div>
          <div className="field"><label htmlFor="ask-email">Email</label><input id="ask-email" name="email" type="email" className="input" autoComplete="email" required defaultValue={user?.email} /></div>
          <div className="field hp-wide"><label htmlFor="ask-text">What happened?</label><textarea id="ask-text" name="message" className="textarea" rows={5} minLength={5} maxLength={3000} required placeholder="Tell us which campaign or clip it is about" /></div>
          <input className="hp-trap" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
          <div className="hp-send"><button className="ck-start" disabled={f.busy}><Mail size={17} />{f.busy ? 'Sending...' : 'Send message'}</button>{site.supportEmail && <a href={`mailto:${site.supportEmail}`}>{site.supportEmail}</a>}</div>
        </form>
      )}
    </div>
  );
}

export function HelpPage() {
  const [q, setQ] = useState('');
  const term = q.trim().toLowerCase();
  const groups = HELP.map((g) => ({ ...g, items: g.items.filter((it) => !term || it.join(' ').toLowerCase().includes(term)) })).filter((g) => g.items.length);
  return (
    <Page title="Help center" cta={null}>
      <PageHero title="How can we" chip="help?"><label className="ck-search"><Search size={20} /><input type="search" placeholder="Search answers" aria-label="Search answers" value={q} onChange={(e) => setQ(e.target.value)} /></label></PageHero>
      <div className="po-wrap ck-lift hp-top">{HELP.map(({ id, group, Icon, items }) => <a key={id} href={`#${id}`} onClick={() => setQ('')}><Icon size={22} /><b>{group}</b><small>{items.length} answers</small></a>)}</div>
      <div className="po-wrap hp" aria-live="polite">
        {groups.map((g) => <section key={g.group} id={g.id}><h2>{g.group}</h2><Faq key={term} first={term ? 0 : -1} items={g.items} /></section>)}
        {!groups.length && <p className="ck-none">No answers match "{q}".</p>}
        <Ask />
      </div>
    </Page>
  );
}

/* ---------------- Compare ---------------- */
const Mark = ({ v }) => (v === true ? <Check size={20} className="yes" aria-label="Yes" /> : v === false ? <Minus size={20} className="no" aria-label="No" /> : v);
export function ComparePage() {
  const [pick, setPick] = useState(QUIZ[0][0]);
  const other = COMPARISONS.find((c) => c.slug === QUIZ.find(([k]) => k === pick)[1]);
  return (
    <Page title="Compare" cta={['Start small.', 'See for yourself.']}>
      <LightHero title="Four ways to get" chip="seen" />
      <div className="po-wrap cp">
        <div className="cp-quiz"><h2>What matters most to you?</h2>{QUIZ.map(([k]) => <button key={k} type="button" aria-pressed={k === pick} className={k === pick ? 'on' : ''} onClick={() => setPick(k)}><i />{k}</button>)}</div>
        <div className="cp-ans" key={pick} aria-live="polite"><small>Your best start</small><b>{other ? other.name : 'Clipy'}</b><p>{other ? other.truth : 'Many clippers can post your videos on many pages, and you pay only for the views on clips you approve.'}</p>{other ? <Link to={`/compare/${other.slug}`}>See both side by side<ArrowRight size={16} /></Link> : <Link to="/how-it-works">See how it works<ArrowRight size={16} /></Link>}</div>
      </div>
      <Sec><Heading chip="one table">All four in</Heading>
        <div className="ck-table cp-table" tabIndex={0} role="region" aria-label="Comparison table"><table><thead><tr><th />{['Clipy', 'An editor', 'Paid ads', 'Yourself'].map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{MATRIX.map(([k, ...v]) => <tr key={k}><th scope="row">{k}</th>{v.map((x, i) => <td key={i}><Mark v={x} /></td>)}</tr>)}</tbody></table></div>
        <div className="cp-links">{COMPARISONS.map((c) => <Link key={c.slug} to={`/compare/${c.slug}`}><span><b>{c.name}</b> or Clipy</span><ArrowRight size={18} /></Link>)}</div>
      </Sec>
    </Page>
  );
}

export function CompareDetailPage() {
  const { slug } = useParams();
  const c = COMPARISONS.find((x) => x.slug === slug);
  if (!c) return <Navigate to="/compare" replace />;
  return (
    <Page title={`${c.name} or Clipy`}>
      <section className="cd-top"><div className="po-wrap"><h1 className="ck-rise"><span>{c.name}</span><i>or</i><span className="us"><Scissors size={34} />Clipy</span></h1><p className="ck-rise" style={{ '--d': '90ms' }}>{c.truth}</p></div></section>
      <div className="po-wrap cd-pick">{[[c.name, c.them], ['Clipy', c.us]].map(([name, list]) => <Reveal key={name} className={`po-card ck-pick${name === 'Clipy' ? ' us' : ''}`}><b>{name === 'Clipy' ? 'Pick Clipy if' : `${name} is better if`}</b><ul>{list.map((l) => <li key={l}><Check size={18} />{l}</li>)}</ul></Reveal>)}</div>
      <Sec><Heading chip="side">Side by</Heading>
        <Reveal className="ck-table"><table><thead><tr><th /><th>{c.name}</th><th>Clipy</th></tr></thead><tbody>{c.rows.map(([k, a, b]) => <tr key={k}><th scope="row">{k}</th><td><Mark v={a} /></td><td><Mark v={b} /></td></tr>)}</tbody></table></Reveal>
        <div className="ck-center"><Cta as="creator" /></div>
        <div className="cp-links">{COMPARISONS.filter((x) => x !== c).map((x) => <Link key={x.slug} to={`/compare/${x.slug}`}><span><b>{x.name}</b> or Clipy</span><ArrowRight size={18} /></Link>)}</div>
      </Sec>
    </Page>
  );
}
