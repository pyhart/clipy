import React, { useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, ChevronDown, Clock3, Search } from 'lucide-react';
import { Page, PageHero } from '../components/PageKit.jsx';
import { Reveal } from '../components/Motion.jsx';
import { Art, Icon, Rich, Sections, anchor, inline } from '../components/Rich.jsx';
import { DOCS, DOC_GROUPS, LESSONS } from '../data/docs.js';
import { TRUST } from '../data/company.js';

/* ---------------- Guides ---------------- */
const words = (d) => `${d.title} ${JSON.stringify(d.sections)}`.toLowerCase();
export function DocsPage() {
  const [q, setQ] = useState('');
  const term = q.trim().toLowerCase();
  const hits = term && [...DOCS, ...TRUST.map((t) => ({ ...t, group: 'Safety', to: `/trust/${t.slug}` }))].filter((d) => words(d).includes(term)).sort((a, b) => b.title.toLowerCase().includes(term) - a.title.toLowerCase().includes(term));
  return (
    <Page title="Guides" cta={null}>
      <PageHero title="Clipy, step by" chip="step"><label className="ck-search"><Search size={20} /><input type="search" placeholder="Search the guides" aria-label="Search the guides" value={q} onChange={(e) => setQ(e.target.value)} /></label></PageHero>
      <div className="po-wrap ck-lift dx-home" aria-live="polite">
        {term ? (
          <section className="dx-hits">{hits.length ? hits.map((d) => <Link key={d.slug} to={d.to || `/docs/${d.slug}`}><span className="dx-ico"><Icon name={d.icon} /></span><span><b>{d.title}</b><small>{d.group}</small></span><ArrowRight size={18} /></Link>) : <p>No guide matches "{q}". <Link to="/help#ask">Ask us</Link></p>}</section>
        ) : DOC_GROUPS.map(([group, list], i) => (
          <Reveal key={group} delay={(i % 2) * 0.05} className="dx-group"><header><h2>{group}</h2><Art name={['handshake', 'clip', 'campaign', 'shapes', 'shield', 'code'][i]} /></header>
            <ul>{list.map((d) => <li key={d.slug}><Link to={`/docs/${d.slug}`}><Icon name={d.icon} size={19} />{d.title}</Link></li>)}</ul></Reveal>
        ))}
      </div>
      <div className="ck-gap" />
    </Page>
  );
}

/* One reading page for guides and safety pages: all pages on the left, the text, and what is on this page. */
export function Article({ doc, groups, base, home, next, prev }) {
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [doc]);
  return (
    <Page title={doc.title} cta={null}>
      <div className="po-wrap dx">
        <nav className={`dx-side${open ? ' on' : ''}`} aria-label={home[1]}>
          <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>{home[1]}<ChevronDown size={18} /></button>
          <div>{groups.map(([g, list]) => <section key={g}><b>{g}</b>{list.map((d) => <Link key={d.slug} to={`${base}/${d.slug}`} aria-current={d.slug === doc.slug ? 'page' : undefined}>{d.title}</Link>)}</section>)}</div>
        </nav>
        <article className="dx-text">
          <div className="dx-top"><div><Link to={home[0]}>{home[1]}</Link><h1 className="ck-rise">{doc.title}</h1></div><Art name={doc.art} /></div>
          <Sections items={doc.sections} />
          <div className="dx-next">{prev ? <Link to={`${base}/${prev.slug}`}><ArrowLeft size={18} /><span><small>Before</small><b>{prev.title}</b></span></Link> : <i />}{next && <Link to={`${base}/${next.slug}`}><span><small>Next</small><b>{next.title}</b></span><ArrowRight size={18} /></Link>}</div>
          <p className="dx-ask">Did this not help? <Link to="/help#ask">Write to us</Link></p>
        </article>
        <aside className="dx-toc"><b>On this page</b>{doc.sections.map(([h]) => <a key={h} href={`#${anchor(h)}`}>{h}</a>)}</aside>
      </div>
    </Page>
  );
}
export function DocPage() {
  const { slug } = useParams();
  const i = DOCS.findIndex((d) => d.slug === slug);
  if (i < 0) return <Navigate to="/docs" replace />;
  return <Article key={slug} doc={DOCS[i]} groups={DOC_GROUPS} base="/docs" home={['/docs', 'Guides']} prev={DOCS[i - 1]} next={DOCS[i + 1]} />;
}

/* ---------------- Course ---------------- */
/* What is done stays in the browser, so nobody needs an account to learn. */
const KEY = 'clipy-course';
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
function useDone() {
  const [done, setDone] = useState(read);
  const toggle = (slug) => setDone((d) => { const n = d.includes(slug) ? d.filter((x) => x !== slug) : [...d, slug]; try { localStorage.setItem(KEY, JSON.stringify(n)); } catch { /* Private mode: kept until the page closes. */ } return n; });
  return [done, toggle];
}
export function LearnPage() {
  const [done] = useDone();
  const count = LESSONS.filter((x) => done.includes(x.slug)).length;
  const next = LESSONS.find((x) => !done.includes(x.slug)) || LESSONS[0];
  return (
    <Page title="Learn to clip" cta={['Ready?', 'Clip for real.']}>
      <PageHero title="Learn to clip in" chip="ten lessons"><Link className="lr-go" to={`/learn/${next.slug}`}>{count ? (count === LESSONS.length ? 'Start again' : 'Carry on') : 'Start lesson 1'}<ArrowRight size={18} /></Link></PageHero>
      <div className="po-wrap ck-lift lr">
        <div className="lr-bar" role="progressbar" aria-label="Lessons done" aria-valuemin={0} aria-valuemax={LESSONS.length} aria-valuenow={count}><span><i style={{ width: `${(count / LESSONS.length) * 100}%` }} /></span><b>{count} of {LESSONS.length} done</b></div>
        <ol>{LESSONS.map((x, i) => <li key={x.slug} className={done.includes(x.slug) ? 'done' : ''}><Reveal><Link to={`/learn/${x.slug}`}><i>{done.includes(x.slug) ? <Check size={20} aria-label="Done" /> : i + 1}</i><Art name={x.art} /><span><b>{x.title}</b><small>{x.goal}</small></span><em><Clock3 size={15} />{x.mins} min</em></Link></Reveal></li>)}</ol>
      </div>
    </Page>
  );
}
export function LessonPage() {
  const { slug } = useParams();
  const [done, toggle] = useDone();
  const i = LESSONS.findIndex((x) => x.slug === slug);
  if (i < 0) return <Navigate to="/learn" replace />;
  const x = LESSONS[i];
  const next = LESSONS[i + 1];
  const ok = done.includes(slug);
  return (
    <Page title={x.title} cta={next ? null : ['You did it.', 'Start earning.']}>
      <section className="ls-top"><div className="po-wrap"><div><nav className="ls-dots" aria-label="Lessons">{LESSONS.map((l, n) => <Link key={l.slug} to={`/learn/${l.slug}`} aria-label={`Lesson ${n + 1}: ${l.title}`} aria-current={l === x ? 'page' : undefined} className={done.includes(l.slug) ? 'done' : ''} />)}</nav><small>Lesson {i + 1} of {LESSONS.length}</small><h1 className="ck-rise">{x.title}</h1></div><Art name={x.art} /></div></section>
      <div className="po-wrap ls dx-text" key={slug}>
        {x.sections.map(([h, ...parts], n) => <section key={h}><i>{n + 1}</i><div><h2>{h}</h2><Rich parts={parts} /></div></section>)}
        <div className={`ls-task${ok ? ' ok' : ''}`}><div><b>Now you</b><p>{inline(x.task)}</p></div><button type="button" aria-pressed={ok} onClick={() => toggle(slug)}><Check size={18} />{ok ? 'Done' : 'Mark as done'}</button></div>
        <div className="dx-next">{i ? <Link to={`/learn/${LESSONS[i - 1].slug}`}><ArrowLeft size={18} /><span><small>Before</small><b>{LESSONS[i - 1].title}</b></span></Link> : <Link to="/learn"><ArrowLeft size={18} /><span><small>Back to</small><b>All lessons</b></span></Link>}
          <Link to={next ? `/learn/${next.slug}` : '/campaigns'}><span><small>Next</small><b>{next ? next.title : 'Find a campaign'}</b></span><ArrowRight size={18} /></Link></div>
      </div>
    </Page>
  );
}
