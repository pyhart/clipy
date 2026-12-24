import React, { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ArrowRight, Check, Clock3, Copy, Link2, Send, X } from 'lucide-react';
import { LinkIcon } from '../components/PublicLayout.jsx';
import { SmartVideo } from '../components/Media.jsx';
import { Reveal } from '../components/Motion.jsx';
import { MODULE_SCENE, Scene } from '../components/Scenes.jsx';
import { CodeBox, Cta, Faq, Heading, LightHero, Page, PageHero, Sec, Specs, Tabs } from '../components/PageKit.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { CampaignBrowser } from './MarketPages.jsx';
import { MODULES, USE_CASES } from '../data/catalog.js';
import { CONVERSIONS, INTEGRATIONS, PLATFORMS, platform } from '../data/site.js';
import { money, views } from '../lib/format.js';

/* ---------------- Campaigns ---------------- */
export function CampaignsPage() {
  const { user } = useAuth();
  return (
    <Page title="Open campaigns" cta={['Have videos?', 'Post a campaign.']}>
      <PageHero title="Open" chip="campaigns" stickers />
      <div className="po-wrap ck-lift ck-market"><CampaignBrowser to={(c) => (user ? `/app/campaigns/${c.id}` : '/signup?as=clipper')} /></div>
      <Sec><div className="ca-check"><div><h2>Check these before you cut</h2><Link to="/blog/how-clipping-pays">How the money works<ArrowRight size={16} /></Link></div>
        <ul>{[['The bar', 'It shows how much budget is left. A nearly full bar means little money for new clips.'], ['The fewest views', 'Some campaigns pay only after a clip reaches a number of views.'], ['The apps', 'A link from an app that is not on the list is turned away.'], ['The rules', 'Most clips that get a no missed one line in the rules.']].map(([b, t]) => <li key={b}><b>{b}</b><span>{t}</span></li>)}</ul></div></Sec>
    </Page>
  );
}

/* ---------------- Customers ---------------- */
export function CustomersPage() {
  return (
    <Page title="Customers">
      <LightHero title="Two sides." chip="One clip." />
      <div className="po-wrap cu">{[['creator', 'You make videos', 1], ['clipper', 'You cut clips', 2]].map(([side, name, clip]) => (
        <section key={side} className={`cu-${side}`}><div className="cu-vid"><SmartVideo n={clip} className="ck-fill" /><h2>{name}</h2></div>
          {USE_CASES.filter((u) => u.side === side).map(({ slug, title, shortDesc, Icon }) => <Link key={slug} to={`/customers/${slug}`}><LinkIcon Icon={Icon} size={22} /><span><b>{title}</b><small>{shortDesc}</small></span><ArrowRight size={18} /></Link>)}
        </section>))}</div>
      <Sec><Heading chip="each side gets">What</Heading>
        <div className="ck-table"><table><thead><tr><th /><th>Creators</th><th>Clippers</th></tr></thead><tbody>{[['You bring', 'Long videos', 'Your time and your page'], ['You get', 'New people who know you', 'Money for views'], ['You pay', 'Only for clips you approve', 'Nothing'], ['Your work', 'A few minutes a day', 'As much as you like']].map(([k, a, b]) => <tr key={k}><th scope="row">{k}</th><td>{a}</td><td>{b}</td></tr>)}</tbody></table></div></Sec>
    </Page>
  );
}

function SampleCampaign({ s }) {
  const [done, setDone] = useState(false);
  const copy = () => navigator.clipboard?.writeText(`${s.title}\n\n${s.brief.join('\n')}`).then(() => { setDone(true); setTimeout(() => setDone(false), 1800); }, () => {});
  return (
    <div className="cs-sample ck-panel"><small>Example campaign</small><h3>{s.title}</h3><div><span><b>{money(s.rate)}</b> for 1,000 views</span><span><b>{money(s.budget)}</b> budget</span><span><b>{views(Math.floor(s.budget / s.rate) * 1000)}</b> views at most</span></div>
      <ul>{s.brief.map((b) => <li key={b}><Check size={17} />{b}</li>)}</ul><button type="button" className="btn btn-secondary" onClick={copy}>{done ? <Check size={16} /> : <Copy size={16} />}{done ? 'Copied' : 'Copy these rules'}</button></div>
  );
}
export function CustomerPage() {
  const { slug } = useParams();
  const u = USE_CASES.find((x) => x.slug === slug);
  if (!u) return <Navigate to="/customers" replace />;
  const Icon = u.Icon;
  const creator = u.side === 'creator';
  const others = USE_CASES.filter((x) => x.side === u.side && x !== u);
  return (
    <Page title={u.title} cta={creator ? ['More clips.', 'More views.'] : undefined}>
      <section className="cs-top"><div className="po-wrap">
        <div><span className="ck-badge"><Icon size={17} />{u.title}</span><h1 className="ck-rise">{u.headline}</h1><div className="ck-rise" style={{ '--d': '100ms' }}><Cta as={u.side} /></div></div>
        <div className="cs-vid"><SmartVideo n={u.clip} className="ck-fill" /><dl>{u.presets.map((p) => <div key={p.k}><dt>{p.k}</dt><dd>{p.v}</dd></div>)}</dl></div>
      </div></section>
      {creator ? <>
        <Sec><div className="cs-two"><div><h2>Start with this campaign</h2><ol>{u.steps.map((s) => <li key={s}>{s}</li>)}</ol></div><SampleCampaign s={u.sample} /></div></Sec>
        <Sec tone><Heading chip="worth clipping">Moments</Heading><div className="cs-moments">{u.moments.map(([b, t]) => <div key={b}><b>{b}</b><span>{t}</span></div>)}</div></Sec>
      </> : <>
        <Sec><Heading chip="first week">Your</Heading><ol className="cs-week">{u.week.map(([d, t]) => <li key={t}><small>{d}</small><b>{t}</b></li>)}</ol></Sec>
        <Sec tone><div className="cs-two"><div><h2>What helps</h2><ul className="cs-list">{u.steps.map((s) => <li key={s}><Check size={18} />{s}</li>)}</ul></div><div><h2>What to skip</h2><ul className="cs-list no">{u.avoid.map((s) => <li key={s}><X size={18} />{s}</li>)}</ul></div></div></Sec>
      </>}
      <div className="po-wrap tp-more"><b>Also for</b>{others.map(({ slug: k, title, Icon: I }) => <Link key={k} to={`/customers/${k}`}><I size={18} />{title}</Link>)}</div>
    </Page>
  );
}

/* ---------------- Apps ---------------- */
const Phone = ({ p }) => (
  <div className="ap-phone"><div style={{ backgroundImage: `url(/videos/clip-${(PLATFORMS.indexOf(p) % 3) + 1}.jpg)` }}><span className="ap-safe">Keep faces and words here</span><span className="ap-r">Buttons</span><span className="ap-b">Name and caption</span><img src={p.icon} alt="" /></div></div>
);
export function PlatformsPage() {
  const [slug, setSlug] = useState('tiktok');
  const p = platform(slug);
  return (
    <Page title="Apps" cta={['Pick an app.', 'Post a clip.']}>
      <LightHero title="Post clips" chip="anywhere."><Tabs label="App" value={slug} set={setSlug} options={PLATFORMS.map((x) => [x.slug, x.name, x.icon])} /></LightHero>
      <div className="po-wrap ap" key={slug}><Phone p={p} /><div><h2>{p.name}</h2><Specs rows={[['Good length', p.length], ['What people like', p.works], ['Link to send', p.link]]} /><p className="ck-tip">{p.tip}</p><Link className="ap-more" to={`/platforms/${slug}`}>All {p.name} tips<ArrowRight size={16} /></Link></div></div>
      <Sec><Heading chip="at a glance">Every app</Heading>
        <div className="ap-list">{PLATFORMS.map((x) => <Link key={x.slug} to={`/platforms/${x.slug}`}><img src={x.icon} alt="" /><b>{x.name}</b><span>{x.length}</span><span>{x.works}</span><ArrowRight size={18} /></Link>)}</div></Sec>
    </Page>
  );
}

export function PlatformPage() {
  const { slug } = useParams();
  const p = platform(slug);
  if (!p) return <Navigate to="/platforms" replace />;
  const ideas = CONVERSIONS.filter((c) => c.to === p.name);
  return (
    <Page title={`Get paid for ${p.name} clips`} cta={[`Post on ${p.name}.`, 'Get paid.']}>
      <section className="cs-top ap-top"><div className="po-wrap"><div><span className="ck-badge"><img src={p.icon} alt="" />{p.name}</span><h1 className="ck-rise">Get paid for {p.name} clips</h1><div className="ap-facts"><span><Clock3 size={18} />{p.length}</span><span><Link2 size={18} />{p.link}</span></div><Cta /></div><Phone p={p} /></div></section>
      <Sec><div className="cs-two"><div className="ck-panel"><h2>Do this</h2><ul className="cs-list">{p.good.map((s) => <li key={s}><Check size={18} />{s}</li>)}</ul></div><div className="ck-panel"><h2>Skip this</h2><ul className="cs-list no">{p.bad.map((s) => <li key={s}><X size={18} />{s}</li>)}</ul></div></div></Sec>
      <Sec tone><div className="ap-link"><Send size={30} /><div><h2>Send the right link</h2><p>{p.copy}</p><code>{p.link}</code></div></div></Sec>
      {ideas.length > 0 && <Sec><Heading chip="to clip">What</Heading><div className="cs-moments">{ideas.flatMap((c) => c.moments).slice(0, 6).map(([b, t]) => <div key={b}><b>{b}</b><span>{t}</span></div>)}</div></Sec>}
      <Sec><Heading>Questions</Heading><Faq items={[
        [`Does Clipy post to ${p.name} for me?`, `No. You post the clip on your own ${p.name} page, then send us the link.`],
        ['Who counts the views?', `The creator opens your ${p.name} post and enters the views it shows. If it grows, the number can go up.`],
        ['Can I post the same clip on other apps?', 'Yes, if the campaign allows those apps. Send the link to each post.'],
        ['What if I delete the post?', 'Keep it up until you are paid. A creator cannot check a post that is gone.']
      ]} /></Sec>
    </Page>
  );
}

/* ---------------- What to clip ---------------- */
const FROM = [...new Set(CONVERSIONS.map((c) => c.from))];
export function ConversionsPage() {
  const [from, setFrom] = useState(FROM[0]);
  const list = CONVERSIONS.filter((c) => c.from === from);
  return (
    <Page title="What to clip" cta={['Found one?', 'Cut it.']}>
      <LightHero title="Find the moment in a" chip="long video"><Tabs label="Long video" value={from} set={setFrom} options={FROM.map((f) => [f, f, CONVERSIONS.find((c) => c.from === f).fromIcon])} /></LightHero>
      <div className="po-wrap wc" key={from}>{list.map((c) => (
        <section key={c.slug}><header><img src={c.toIcon} alt="" /><h2>For {c.to}</h2><span>{c.length}</span></header><ol>{c.moments.map(([b, t]) => <li key={b}><b>{b}</b><span>{t}</span></li>)}</ol><Link to={`/convert/${c.slug}`}>See it step by step<ArrowRight size={16} /></Link></section>
      ))}</div>
      <Sec tone><Heading chip="good clip">Signs of a</Heading><div className="wc-signs">{['You laughed', 'You went back to hear it again', 'You wanted to tell someone', 'It makes sense without the rest'].map((t, i) => <b key={t}><i>{i + 1}</i>{t}</b>)}</div></Sec>
    </Page>
  );
}

export function ConversionPage() {
  const { slug } = useParams();
  const i = CONVERSIONS.findIndex((c) => c.slug === slug);
  if (i < 0) return <Navigate to="/convert" replace />;
  const c = CONVERSIONS[i];
  const img = `url(/videos/clip-${(i % 3) + 1}.jpg)`;
  return (
    <Page title={c.name}>
      <PageHero title={`${c.from} to`} chip={c.to} crumbs={[['/convert', 'What to clip']]} />
      <div className="po-wrap ck-lift"><div className="ck-panel cv"><div className="cv-long"><small>The long video</small><div className="cv-track">{Array.from({ length: 12 }, (_, n) => <span key={n} style={{ backgroundImage: `url(/videos/clip-${(n % 3) + 1}.jpg)` }} />)}<i /><i /><i /></div></div>
        <div className="cv-outs">{c.moments.map(([b, t], n) => <div key={b}><div style={{ backgroundImage: img }}><img src={c.toIcon} alt="" /><small>{c.length}</small></div><h2>{b}</h2><p>{t}</p><em>Clip {n + 1}</em></div>)}</div></div></div>
      <Sec><div className="cs-two"><div><h2>Before you cut</h2><ul className="cs-list"><li><Check size={18} />Join a campaign first. Only clip videos a creator has opened up.</li><li><Check size={18} />Read the rules once more.</li><li><Check size={18} />Watch the whole part, not only the moment.</li></ul></div><div><h2>After you post</h2><ul className="cs-list"><li><Check size={18} />Check that the post is public.</li><li><Check size={18} />Copy the link to the clip, not to your page.</li><li><Check size={18} />Paste it in the campaign the same day.</li></ul></div></div><div className="ck-center"><Cta /></div></Sec>
      <div className="po-wrap tp-more"><b>More ideas</b>{CONVERSIONS.filter((x) => x !== c).map((x) => <Link key={x.slug} to={`/convert/${x.slug}`}><img src={x.toIcon} alt="" />{x.name}</Link>)}</div>
    </Page>
  );
}

/* ---------------- Features ---------------- */
export function ModulesPage() {
  return (
    <Page title="Features">
      <PageHero title="Everything you need to" chip="get paid" />
      <div className="po-wrap ck-lift fe">{MODULES.map((m, i) => <Reveal key={m.slug} delay={(i % 2) * 0.06} className={[0, 3, 4, 7].includes(i) ? 'wide' : ''}><Link to={`/modules/${m.slug}`}><div><small>{m.category}</small><h2>{m.name}</h2><p>{m.shortDesc}</p></div><Scene name={MODULE_SCENE[m.slug]} /></Link></Reveal>)}</div>
      <div className="ck-gap" />
    </Page>
  );
}

export function ModuleDetailPage() {
  const { slug } = useParams();
  const i = MODULES.findIndex((m) => m.slug === slug);
  if (i < 0) return <Navigate to="/modules" replace />;
  const m = MODULES[i];
  const Icon = m.Icon;
  return (
    <Page title={m.name}>
      <section className="cs-top fd-top"><div className="po-wrap"><div><span className="ck-badge"><Icon size={17} />{m.name}</span><h1 className="ck-rise">{m.headline}</h1><Cta as={m.category === 'For creators' ? 'creator' : 'clipper'} /></div><div className="fd-scene"><Scene name={MODULE_SCENE[slug]} /></div></div></section>
      <Sec><div className="fd"><div className="fd-list">{m.highlights.map((h) => <div key={h.title}><h2>{h.title}</h2><p>{h.desc}</p></div>)}</div><aside className="ck-panel"><h3>Good to know</h3><Specs rows={m.specs.map((s) => [s.k, s.v])} /></aside></div></Sec>
      <div className="po-wrap tp-more"><b>More features</b>{MODULES.filter((x) => x !== m).map(({ slug: k, name, Icon: I }) => <Link key={k} to={`/modules/${k}`}><I size={18} />{name}</Link>)}</div>
    </Page>
  );
}

/* ---------------- Integrations ---------------- */
const Chat = ({ ask, reply }) => <div className="in-chat"><p className="me">{ask}</p><p>{reply}</p></div>;
export function IntegrationsPage() {
  return (
    <Page title="Integrations" cta={null}>
      <section className="cs-top in-top"><div className="po-wrap"><div><h1 className="ck-rise">Clip by <span className="accent">asking.</span></h1><div className="in-links">{INTEGRATIONS.map((x) => <Link key={x.slug} to={`/integrations/${x.slug}`}><LinkIcon img={x.img} Icon={x.Icon} size={22} /><span><b>{x.name}</b><small>{x.short}</small></span><ArrowRight size={18} /></Link>)}</div></div>
        <div className="ck-panel in-demo"><Chat ask="Which campaigns pay more than $2?" reply="Two are open. Clip my podcast stories pays $3 and has $190 left. Tips from my talks pays $5 and has $95 left." /><Chat ask="Cut 41:06 to 41:38 from my last video, tall." reply="Done. Your clip is 32 seconds long and ready to download." /></div></div></section>
      <Sec tone><Heading chip="it can do">What</Heading><div className="wc-signs">{['Find open campaigns', 'Cut clips from your videos', 'Send in your links', 'Show what you earned'].map((t, i) => <b key={t}><i>{i + 1}</i>{t}</b>)}</div></Sec>
      <Sec><Heading>Questions</Heading><Faq items={[['Does it post for me?', 'No. You post the clip on your own page and give it the link.'], ['Can it move my money?', 'It can show your earnings. Payouts are sent by a person on the Clipy team.'], ['Is my login safe?', 'The token stays on your computer. Treat it like a password and never paste it in a chat.']]} /></Sec>
    </Page>
  );
}

export function IntegrationPage() {
  const { slug } = useParams();
  const x = INTEGRATIONS.find((n) => n.slug === slug);
  if (!x) return <Navigate to="/integrations" replace />;
  return (
    <Page title={x.name} cta={null}>
      <LightHero wide title={x.lead} chip={x.chip} crumbs={[['/integrations', 'Integrations']]}><div className="ap-facts"><span><Clock3 size={18} />{x.time}</span><span><Check size={18} />{x.need}</span></div></LightHero>
      <div className="po-wrap in-set"><ol>{x.steps.map(([b, t], n) => <li key={b}><i>{n + 1}</i><div><h2>{b}</h2><p>{t}</p></div></li>)}</ol><CodeBox name={x.file} code={x.code} /></div>
      <Sec tone>{x.ask ? <><Heading chip="asking">Try</Heading><div className="in-ask">{x.ask.map((q) => <p key={q}>{q}</p>)}</div></> : <><Heading chip="need">The calls you</Heading><div className="in-calls">{x.calls.map(([v, path, t]) => <div key={path}><b>{v}</b><code>{path}</code><span>{t}</span></div>)}</div></>}</Sec>
      <div className="po-wrap tp-more"><b>Also connect</b>{INTEGRATIONS.filter((n) => n !== x).map((n) => <Link key={n.slug} to={`/integrations/${n.slug}`}><LinkIcon img={n.img} Icon={n.Icon} size={16} />{n.name}</Link>)}</div>
    </Page>
  );
}
