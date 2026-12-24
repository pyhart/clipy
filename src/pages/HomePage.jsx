import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { BadgeCheck, Check, PiggyBank, ShieldCheck, Wallet } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout.jsx';
import { Reveal, ShineButton } from '../components/Motion.jsx';
import { Hero } from '../components/Hero.jsx';
import { Workflow } from '../components/Workflow.jsx';
import { SmartVideo } from '../components/Media.jsx';
import { Faq, Steps, useTitle } from '../components/PageKit.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { PLATFORMS, feeText } from '../data/site.js';
import { money, views } from '../lib/format.js';
import { site } from '../editable/site.js';
import { CampaignCard, useApi } from './MarketPages.jsx';
import { Avatar } from '../components/Avatar.jsx';

const ROTATING_AUDIENCE = ['podcasters.', 'streamers.', 'clippers.'];
const SIDES = {
  clipper: [['Pick a campaign', 'See what each creator pays for 1,000 views.'], ['Cut and post', 'Post the best moment on your own page.'], ['Get paid', 'Paste the link. Earn when the creator says yes.']],
  creator: [['Post a campaign', 'Add your videos, your rules and your budget.'], ['Get clips', 'Clippers cut your videos and post them.'], ['Pay for views', 'Approve the clips you like. Clipy pays the clippers.']]
};
const MADE_FOR = [
  { to: '/customers/podcasters', title: 'Every episode has ten clips in it.', name: 'Podcasters', text: 'Let clippers find the stories and jokes ', bold: 'while you record the next one.' },
  { to: '/customers/streamers', title: 'You stream. They catch the moments.', name: 'Streamers', text: 'Wins, fails and funny chat, ', bold: 'posted on more pages than yours.' },
  { to: '/customers/new-clippers', title: 'No followers? Start anyway.', name: 'Clippers', text: 'You are paid for views on the clip, ', bold: 'not for followers.' }
];
const FEATURES = [
  ['budget', PiggyBank, 'The budget is a hard stop', 'Creators pay it to Clipy first, so the money is there. It never goes over.'],
  ['earnings', Wallet, 'See what every clip made', 'Views, your balance and your payouts, all in one place.'],
  ['review', BadgeCheck, 'Creators check each clip', 'If it is a no, the clipper sees the reason.'],
  ['fair-play', ShieldCheck, 'The pay cannot drop', 'Once clips come in, a creator can only make the deal better.']
];
const FAQS = [
  ['What is clipping?', 'Clipping means cutting a short, exciting part out of a long video and posting it on apps like TikTok, Instagram and YouTube.'],
  ['How do clippers earn money?', 'Creators pay a set price for every 1,000 views. If the price is $3 and your clip gets 50,000 views, you earn $150.'],
  ['What do creators get?', 'More people see them. Many clippers post their videos on many pages, and creators pay only for clips they approve.'],
  ['Do I need followers to start?', 'No. You are paid for views on the clip, not for followers.'],
  ['How does the money reach clippers?', 'Creators pay Clipy before a campaign opens. When a clip is approved, the money goes to the balance of the clipper, and Clipy pays it out.'],
  ['Who counts the views?', 'The creator opens the post and enters the views it shows. If the clip keeps growing, the creator can raise the number.']
];

/* This rotates on a timer. Keeping the state here stops the whole page from re-rendering, which phones feel. */
function AudienceRotator() {
  const [audIdx, setAudIdx] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setAudIdx((i) => (i + 1) % ROTATING_AUDIENCE.length), 2800);
    return () => clearInterval(id);
  }, []);
  return (
    <span className="po-rot-slot">
      {ROTATING_AUDIENCE.map((word, i) => (
        <span key={word} className={`po-rot-word${i === audIdx ? ' on' : i === (audIdx + ROTATING_AUDIENCE.length - 1) % ROTATING_AUDIENCE.length ? ' out' : ''}`}>{word}</span>
      ))}
    </span>
  );
}

/* Drag the needle to see what a clip would pay. */
function EarningsRuler() {
  const ref = useRef(null);
  const [v, setV] = useState(250000);
  const [rate, setRate] = useState(3);
  const raw = useMotionValue(25);
  const needle = useSpring(raw, { stiffness: 260, damping: 28, mass: 0.4 });
  const left = useTransform(needle, (x) => `${x}%`);
  const put = (n) => { const x = Math.max(0, Math.min(1000000, n)); raw.set(x / 10000); setV(x); };
  const move = (e) => {
    const r = ref.current.getBoundingClientRect();
    put(Math.round(((e.clientX - r.left) / r.width) * 200) * 5000);
  };
  const key = (e) => {
    const step = { ArrowRight: 5000, ArrowUp: 5000, ArrowLeft: -5000, ArrowDown: -5000 }[e.key];
    if (step) { e.preventDefault(); put(v + step); }
  };
  return (
    <Reveal className="po-ruler-card ck-earn">
      <div className="ck-earn-top">
        <div><small>If one clip gets</small><b>{views(v)} views</b></div>
        <div className="ck-earn-pay"><small>Pay per 1,000 views</small><div className="ck-seg" role="group" aria-label="Pay per 1,000 views">{[1, 3, 5].map((r) => <button key={r} type="button" aria-pressed={r === rate} className={r === rate ? 'on' : ''} onClick={() => setRate(r)}>${r}</button>)}</div></div>
        <div><small>You earn</small><b className="po-kpi-blue">{money((v / 1000) * rate)}</b></div>
      </div>
      <div className="po-ruler" ref={ref} role="slider" tabIndex={0} aria-label="Views on one clip" aria-valuemin={0} aria-valuemax={1000000} aria-valuenow={v} aria-valuetext={`${views(v)} views`} onPointerDown={move} onPointerMove={move} onKeyDown={key}>
        <div className="po-ruler-ticks" aria-hidden="true">{Array.from({ length: 61 }, (_, i) => <i key={i} style={{ height: i % 10 === 0 ? 30 : i % 5 === 0 ? 20 : 11 }} />)}</div>
        <motion.div className="po-ruler-needle" style={{ left }} />
        <div className="po-ruler-labels"><span>0</span><span>250K</span><span>500K</span><span>750K</span><span>1M</span></div>
      </div>
    </Reveal>
  );
}

/* Shows real open campaigns, and nothing at all while there are none. */
function LiveCampaigns({ user }) {
  const { data } = useApi('/api/campaigns');
  const list = data?.campaigns || [];
  if (!list.length) return null;
  return (
    <section className="po-sec"><div className="po-wrap ck-market">
      <h2 className="po-sec-h">Creators paying <span className="accent">right now</span></h2>
      <div className="mk-grid" style={{ marginTop: 32 }}>{list.slice(0, 3).map((c) => <CampaignCard key={c.id} c={c} to={user ? `/app/campaigns/${c.id}` : '/signup?as=clipper'} />)}</div>
      <p style={{ textAlign: 'center', marginTop: 24 }}><Link className="btn btn-secondary" to="/campaigns">See all campaigns</Link></p>
    </div></section>
  );
}

const Switch = ({ value, set, options, id }) => (
  <div className="po-bill-toggle" role="group">
    {options.map(([k, label]) => (
      <button key={k} type="button" aria-pressed={value === k} className={value === k ? 'active' : ''} style={{ position: 'relative', background: 'transparent', color: value === k ? '#fff' : 'var(--po-text)' }} onClick={() => set(k)}>
        {value === k && <motion.span layoutId={id} style={{ position: 'absolute', inset: 0, borderRadius: 9999, background: 'var(--po-blue)', zIndex: 0 }} transition={{ type: 'spring', stiffness: 380, damping: 30 }} />}
        <span style={{ position: 'relative', zIndex: 1 }}>{label}</span>
      </button>
    ))}
  </div>
);

const SHOW_COLORS = ['#0a6bef', '#8b5cf6', '#ec4899', '#f59e0b', '#14b8a6', '#ef4444'];
const LIFE_STEPS = [
  ['Set up your campaign', 'Add your videos, a few rules and a budget. You pay once, up front.'],
  ['Clippers join', 'Many clippers pick it up and post on their own accounts.'],
  ['Posts go live', 'Your best moments reach feeds far past your own.'],
  ['Pay for real views', 'You only pay for the verified views the clips bring.']
];
/* Used until the saved example loads, and if an admin empties it. */
const SHOW_FALLBACK = {
  heading: 'See a campaign', headingAccent: 'come to life',
  steps: LIFE_STEPS.map(([title, text]) => ({ title, text })),
  title: 'Clip my podcast', budget: 5000, rate: 3, postsLive: 128, spent: 3480, payouts: 2900,
  joiners: [{ name: 'Daily Clips', handle: '@dailyclips', followers: '1.2M' }, { name: 'Cut Master', handle: '@cutmaster', followers: '860K' }, { name: 'Viral Bits', handle: '@viralbits', followers: '540K' }, { name: 'Night Owl', handle: '@nightowl', followers: '2.4M' }],
  apps: [{ app: 'tiktok', views: 1180000 }, { app: 'youtube', views: 760000 }, { app: 'instagram', views: 460000 }]
};

/* A made-up campaign shown as an example, so brands can see the whole thing at a glance. Admins edit it in Settings. */
function Showcase() {
  const d = site.showcase && typeof site.showcase === 'object' && site.showcase.title !== undefined ? site.showcase : SHOW_FALLBACK;
  const picked = (d.apps || []).filter((a) => PLATFORMS.some((p) => p.slug === a.app));
  const apps = picked.length ? picked : SHOW_FALLBACK.apps;
  const joiners = (d.joiners || []).length ? d.joiners : SHOW_FALLBACK.joiners;
  const steps = (d.steps || []).length ? d.steps : SHOW_FALLBACK.steps;
  const totalViews = apps.reduce((n, a) => n + a.views, 0);
  const maxView = Math.max(1, ...apps.map((a) => a.views));
  return (
    <section className="po-sec"><div className="po-wrap">
      <Reveal><h2 className="po-sec-h">{d.heading || SHOW_FALLBACK.heading}{d.headingAccent ? <> <span className="accent">{d.headingAccent}</span></> : null}</h2></Reveal>
      <div className="sh-grid">
        <Reveal className="sh-card">
          <span className="sh-tag">1. Set it up</span>
          <h3 className="sh-h">New campaign</h3>
          <div className="sh-field"><span>Campaign</span><b>{d.title}</b></div>
          <div className="sh-two"><div className="sh-field"><span>Budget</span><b>{money(d.budget)}</b></div><div className="sh-field"><span>Per 1,000 views</span><b>{money(d.rate)}</b></div></div>
          <div className="sh-chips">{apps.map((a) => { const pf = PLATFORMS.find((p) => p.slug === a.app); return <span key={a.app} className="sh-chip"><img src={pf.icon} alt="" width="16" height="16" />{pf.name}</span>; })}</div>
          <span className="sh-launch">Launch campaign</span>
        </Reveal>
        <Reveal className="sh-card" delay={0.08}>
          <span className="sh-tag">2. Clippers join</span>
          <ul className="sh-join">{joiners.map((j, i) => (
            <li key={j.handle || j.name}><Avatar name={j.name} color={SHOW_COLORS[i % SHOW_COLORS.length]} size={38} /><span className="sh-who"><b>{j.name}</b><small>{j.handle}{j.followers ? ` \u00b7 ${j.followers} followers` : ''}</small></span><em>Joined</em></li>
          ))}</ul>
        </Reveal>
        <Reveal className="sh-card sh-live" delay={0.16}>
          <span className="sh-tag">3. Watch it work</span>
          <div className="sh-big"><small>Verified views</small><b>{views(totalViews)}</b></div>
          <div className="sh-kpis"><div><small>Posts live</small><b>{views(d.postsLive)}</b></div><div><small>Spent</small><b>{money(d.spent)}</b></div><div><small>Payouts sent</small><b>{money(d.payouts)}</b></div></div>
          <div className="sh-bars">{apps.map((a) => { const pf = PLATFORMS.find((p) => p.slug === a.app); return (
            <div className="vba-row" key={a.app}><span className="vba-app"><img src={pf.icon} alt="" />{pf.name}</span><span className="vba-bar"><i style={{ width: `${Math.round((a.views / maxView) * 100)}%` }} /></span><b className="vba-n">{views(a.views)}</b></div>
          ); })}</div>
        </Reveal>
      </div>
      <Reveal><ol className="sh-steps">{steps.map((st, i) => (
        <li key={i}><i>{i + 1}</i><b>{st.title}</b><span>{st.text}</span></li>
      ))}</ol></Reveal>
    </div></section>
  );
}

export function HomePage() {
  const { user } = useAuth();
  const [side, setSide] = useState('clipper');
  useTitle();

  return (
    <PublicLayout>
      <Hero line1="Clip videos." line2="Get paid" chip="per view." />
      <div className="po-wrap"><Workflow /></div>

      <div className="po-partners-wrap" aria-label="Apps you can post on">
        <div className="po-partners-track">
          {[...PLATFORMS, ...PLATFORMS].map((p, i) => <span className="po-partner-item" key={`${p.slug}-${i}`} aria-hidden={i >= PLATFORMS.length}><img src={p.icon} alt="" width="20" height="20" /><span>{p.name}</span></span>)}
        </div>
      </div>

      <section className="po-sec"><div className="po-wrap">
        <Reveal><h2 className="po-sec-h">What could one clip <span className="accent">earn?</span></h2></Reveal>
        <EarningsRuler />
      </div></section>

      <section className="po-sec" id="how-it-works" style={{ textAlign: 'center' }}><div className="po-wrap">
        <Reveal><h2 className="po-sec-h">How it <span className="accent">works</span></h2></Reveal>
        <Switch id="side" value={side} set={setSide} options={[['clipper', 'I clip'], ['creator', 'I make videos']]} />
        <div style={{ textAlign: 'left' }}><Steps key={side} items={SIDES[side]} /></div>
      </div></section>

      <LiveCampaigns user={user} />

      {site.homeShowcase && <Showcase />}

      <section className="po-sec"><div className="po-wrap">
        <Reveal><h2 className="po-sec-h"><span className="po-rot-line"><span>Made for</span><AudienceRotator /></span></h2></Reveal>
        <div className="po-bento-3" style={{ marginTop: 36 }}>
          {MADE_FOR.map((it, idx) => (
            <Reveal delay={idx * 0.08} key={it.to}>
              <Link to={it.to} className="po-test-card">
                <div className="po-test-vid" style={{ position: 'relative', padding: 0, overflow: 'hidden' }}>
                  <SmartVideo n={idx + 1} className="ck-fill" />
                  <div style={{ position: 'relative', zIndex: 2, padding: 18, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', background: 'linear-gradient(180deg, rgba(0,0,0,0) 40%, rgba(0,0,0,0.68) 100%)' }}><div style={{ fontSize: 21, fontWeight: 800, lineHeight: 1.2 }}>{it.title}</div></div>
                </div>
                <div className="po-test-body"><p>{it.text}<b>{it.bold}</b></p><small style={{ color: 'var(--po-muted)' }}>{it.name}</small></div>
              </Link>
            </Reveal>
          ))}
        </div>
      </div></section>

      <section className="po-sec" style={{ paddingTop: 20 }}><div className="po-wrap">
        <Reveal><h2 className="po-sec-h"><span className="accent">Fair</span> for both sides.</h2></Reveal>
        <div className="po-bento-2" style={{ marginTop: 32 }}>
          {FEATURES.map(([slug, Icon, title, text], i) => (
            <Reveal delay={i * 0.06} key={slug}>
              <Link to={`/modules/${slug}`} className="po-card" style={{ display: 'block', height: '100%' }}>
                <div className="po-mega-ico" style={{ marginBottom: 12 }}><Icon size={18} /></div>
                <b style={{ display: 'block', fontSize: 20, color: 'var(--po-ink)', marginBottom: 6 }}>{title}</b>
                <span style={{ fontSize: 15, color: 'var(--po-muted)' }}>{text}</span>
              </Link>
            </Reveal>
          ))}
        </div>
      </div></section>

      <section className="po-sec"><div className="po-wrap">
        <Reveal><h2 className="po-sec-h">Free to <span className="accent">join.</span></h2></Reveal>
        <Plans user={user} />
      </div></section>

      <section className="po-sec"><div className="po-wrap">
        <Reveal><h2 className="po-sec-h" style={{ marginBottom: 32 }}>Questions</h2></Reveal>
        <Faq items={FAQS} />
      </div></section>

      <div className="po-wrap">
        <Reveal className="po-final-cta">
          <h2>Clip videos. <span className="ck-glass">Get paid.</span></h2>
          <ShineButton to={user ? '/app' : '/signup'} variant="white" primaryText={user ? 'Open my dashboard' : 'Start free'} hoverText="It is free to join" />
        </Reveal>
      </div>
    </PublicLayout>
  );
}

/* Also used by the pricing page. */
const PLANS = [
  ['clipper', 'Clippers', '$0', 'Start earning', ['Join any open campaign', 'Free clip editor', 'No watermark', 'Clipy takes nothing from your pay']],
  ['creator', 'Creators', 'You choose', 'Post a campaign', ['Set your pay per 1,000 views', 'Set a budget it cannot go over', 'Pay only for clips you approve', site.feePercent ? `Clipy keeps ${feeText}` : 'No Clipy fee right now']]
];
export function Plans({ user }) {
  return (
    <div className="po-bento-2 ck-plans">
      {PLANS.map(([id, name, price, cta, list]) => (
        <div key={id} className={`po-price-card${id === 'creator' ? ' pop' : ''}`}>
          <b style={{ color: 'var(--po-ink)', fontSize: 20 }}>{name}</b>
          <div className="po-kpi-big po-kpi-blue">{price}</div>
          <ul>{list.map((l) => <li key={l}><Check size={18} />{l}</li>)}</ul>
          <ShineButton to={user ? '/app' : `/signup?as=${id}`} variant="blue" primaryText={user ? 'Open my dashboard' : cta} hoverText="It is free to join" />
        </div>
      ))}
    </div>
  );
}
