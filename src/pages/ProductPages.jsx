import React from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Hero } from '../components/Hero.jsx';
import { Workflow } from '../components/Workflow.jsx';
import { Reveal } from '../components/Motion.jsx';
import { Cards, CodeBox, Cta, Faq, Heading, Page, PageHero, Specs, Steps } from '../components/PageKit.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { CampaignBrowser } from './MarketPages.jsx';
import { MODULES, USE_CASES } from '../data/catalog.js';
import { CONVERSIONS, INTEGRATIONS, PLATFORMS, platform } from '../data/site.js';

const Sec = ({ children, id }) => <section className="po-sec" id={id}><div className="po-wrap">{children}</div></section>;
const modCard = (m) => ({ to: `/modules/${m.slug}`, name: m.name, short: m.shortDesc, Icon: m.Icon, cta: 'See how' });
const platCard = (p) => ({ to: `/platforms/${p.slug}`, name: p.name, short: p.works, img: p.icon, cta: 'See tips' });
const convCard = (c) => ({ to: `/convert/${c.slug}`, name: c.name, short: c.short, img: c.toIcon, cta: 'See moments' });

const FlowSteps = ({ items }) => <ol className="ck-line">{items.map((s, n) => <li key={s}><Reveal delay={n * 0.06}><i>{n + 1}</i><b>{s}</b></Reveal></li>)}</ol>;
const useCard = (u) => ({ to: `/customers/${u.slug}`, name: u.title, short: u.shortDesc, Icon: u.Icon, cta: 'See how' });
const MONEY = [['How does the money reach the clipper?', 'The creator pays the clipper directly, using the details the clipper added in Settings. Clipy does not hold the money.'], ['Who counts the views?', 'The creator opens the post and enters the views it shows. The number can be updated until the clip is paid.']];

export function CampaignsPage() {
  const { user } = useAuth();
  return (
    <Page title="Open campaigns" cta={['Have videos?', 'Post a campaign.']}>
      <PageHero title="Open" chip="campaigns" stickers />
      <div className="po-wrap ck-lift ck-market"><CampaignBrowser to={(c) => (user ? `/app/campaigns/${c.id}` : '/signup?as=clipper')} /></div>
      <Sec><Heading chip="three steps">Get paid in</Heading><Steps items={[['Pick a campaign', 'Check the pay, the rules and the budget left.'], ['Cut and post', 'Post the clip on your own page.'], ['Paste the link', 'The creator checks it and pays you for the views.']]} /></Sec>
    </Page>
  );
}

export function CustomersPage() {
  return (
    <Page title="Customers">
      <PageHero title="For creators and" chip="clippers" stickers />
      <div className="po-wrap"><Cards lift cols={4} items={USE_CASES.filter((u) => u.side === 'creator').map(useCard)} /></div>
      <Sec><Heading chip="earn">For people who</Heading><Cards cols={4} items={USE_CASES.filter((u) => u.side === 'clipper').map(useCard)} /></Sec>
    </Page>
  );
}

export function CustomerPage() {
  const { slug } = useParams();
  const u = USE_CASES.find((x) => x.slug === slug);
  if (!u) return <Navigate to="/customers" replace />;
  const Icon = u.Icon;
  return (
    <Page title={u.title} cta={u.side === 'creator' ? ['More clips.', 'More views.'] : undefined}>
      <section className="ck-split">
        <div className="po-wrap">
          <div>
            <span className="ck-badge"><Icon size={17} />{u.title}</span>
            <h1 className="ck-rise">{u.headline}</h1>
            <div className="ck-rise" style={{ '--d': '100ms' }}><Cta as={u.side} /></div>
          </div>
          <Reveal className="ck-panel"><h3>Good to know</h3><Specs rows={u.presets.map((p) => [p.k, p.v])} /></Reveal>
        </div>
      </section>
      <Sec><Heading chip="works">How it</Heading><FlowSteps items={u.steps} /></Sec>
      <Sec><Heading chip="get">What you</Heading><Cards cols={4} items={u.relatedModules.map((s) => MODULES.find((m) => m.slug === s)).filter(Boolean).map(modCard)} /></Sec>
      <Sec><Heading>Questions</Heading><Faq items={MONEY} /></Sec>
    </Page>
  );
}

export function PlatformsPage() {
  return (
    <Page title="Apps">
      <PageHero title="Post clips" chip="anywhere." stickers />
      <div className="po-wrap"><Cards lift items={PLATFORMS.map(platCard)} /></div>
      <Sec><Heading chip="clip">What to</Heading><Cards items={CONVERSIONS.map(convCard)} /></Sec>
    </Page>
  );
}

export function PlatformPage() {
  const { slug } = useParams();
  const p = platform(slug);
  if (!p) return <Navigate to="/platforms" replace />;
  const clip = (PLATFORMS.indexOf(p) % 3) + 1;
  return (
    <Page title={`Get paid for ${p.name} clips`} cta={[`Post on ${p.name}.`, 'Get paid.']}>
      <Hero line1={`Clip for ${p.name}.`} line2="Get paid" chip="per view." />
      <div className="po-wrap"><Workflow /></div>
      <Sec>
        <Heading chip={p.name}>What works on</Heading>
        <div className="ck-preset">
          <Reveal className="ck-phone"><div style={{ aspectRatio: '9 / 16', backgroundImage: `url(/videos/clip-${clip}.jpg)` }}><img src={p.icon} alt="" /></div></Reveal>
          <Reveal className="ck-panel" delay={0.08}>
            <Specs rows={[['Good length', p.length], ['What people like', p.works], ['Link to send', p.link]]} />
            <p className="ck-tip">{p.tip}</p>
            <Cta />
          </Reveal>
        </div>
      </Sec>
      <Sec><Heading chip="paid">How you get</Heading><Steps items={[[`Find a ${p.name} campaign`, `Choose one that takes ${p.name} clips.`], ['Cut and post', `Post it on your own ${p.name} page.`], ['Paste the link', 'When the creator says yes, you earn for the views.']]} /></Sec>
      <Sec><Heading>Questions</Heading><Faq items={[
        [`Does Clipy post to ${p.name} for me?`, `No. You post the clip on your own ${p.name} page, then send us the link.`],
        ['Do I need followers?', 'No. You are paid for views on the clip, not for followers.'],
        ['Can I post the same clip on other apps?', 'Yes, if the campaign allows those apps. Send the link to each post.'],
        ...MONEY
      ]} /></Sec>
    </Page>
  );
}

export function ConversionsPage() {
  return (
    <Page title="What to clip">
      <PageHero title="What to" chip="clip" stickers />
      <div className="po-wrap"><Cards lift items={CONVERSIONS.map(convCard)} /></div>
      <div className="ck-gap" />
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
      <PageHero title={`${c.from} to`} chip={c.to} crumbs={[['/convert', 'What to clip']]}><Cta /></PageHero>
      <Sec>
        <div className="ck-route">
          <Reveal className="ck-panel"><h3>{c.fromIcon && <img src={c.fromIcon} alt="" />}The long video</h3><div className="ck-crop" style={{ aspectRatio: '16 / 9', backgroundImage: img }} /></Reveal>
          <span className="ck-route-arrow"><ArrowRight size={24} /></span>
          <Reveal className="ck-panel" delay={0.1}><h3><img src={c.toIcon} alt="" />Your clip</h3><div className="ck-route-out" style={{ aspectRatio: '9 / 16', backgroundImage: img }} /></Reveal>
        </div>
      </Sec>
      <Sec><Heading chip="clipping">Moments worth</Heading><FlowSteps items={c.moments} /></Sec>
      <Sec><Heading chip="three steps">Get paid in</Heading><Steps items={[['Join a campaign', 'Only clip videos a creator has opened up for clipping.'], ['Cut the moment', `Keep it short and post it on ${c.to}.`], ['Send the link', 'Get paid for the views when the creator approves.']]} /></Sec>
      <Sec><Heading chip="ideas">More</Heading><Cards items={CONVERSIONS.filter((x) => x !== c).slice(0, 3).map(convCard)} /></Sec>
    </Page>
  );
}

export function ModulesPage() {
  return (
    <Page title="Features">
      <PageHero title="Everything you need to" chip="get paid" />
      <div className="po-wrap"><Cards lift cols={4} items={MODULES.filter((m) => m.category === 'For clippers').map(modCard)} /></div>
      <Sec><Heading chip="creators">And for</Heading><Cards cols={4} items={MODULES.filter((m) => m.category !== 'For clippers').map(modCard)} /></Sec>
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
      <section className="ck-split">
        <div className="po-wrap">
          <div>
            <span className="ck-badge"><Icon size={17} />{m.name}</span>
            <h1 className="ck-rise">{m.headline}</h1>
            <div className="ck-rise" style={{ '--d': '100ms' }}><Cta as={m.category === 'For creators' ? 'creator' : 'clipper'} /></div>
          </div>
          <Reveal className="ck-panel"><h3>Good to know</h3><Specs rows={m.specs.map((s) => [s.k, s.v])} /></Reveal>
        </div>
      </section>
      <Sec><Heading chip="works">How it</Heading><div className="po-bento-2">{m.highlights.map((h, n) => <Reveal key={h.title} delay={(n % 2) * 0.06} className="po-card ck-hl"><b>{h.title}</b><span>{h.desc}</span></Reveal>)}</div></Sec>
      <Sec><Heading chip="too">See these</Heading><Cards items={[1, 2, 3].map((n) => modCard(MODULES[(i + n) % MODULES.length]))} /></Sec>
    </Page>
  );
}

const intCard = (x) => ({ to: `/integrations/${x.slug}`, name: x.name, short: x.short, img: x.img, Icon: x.Icon, cta: 'Set it up' });
export function IntegrationsPage() {
  return (
    <Page title="Integrations">
      <PageHero title="Works with your" chip="tools." crumbs={[['/integrations', 'Integrations']]} />
      <div className="po-wrap"><Cards lift items={INTEGRATIONS.map(intCard)} /></div>
      <Sec><Heading chip="your code.">Or use</Heading><Reveal><CodeBox name={INTEGRATIONS[2].file} code={INTEGRATIONS[2].code} /></Reveal></Sec>
    </Page>
  );
}

export function IntegrationPage() {
  const { slug } = useParams();
  const x = INTEGRATIONS.find((n) => n.slug === slug);
  if (!x) return <Navigate to="/integrations" replace />;
  return (
    <Page title={x.name}>
      <PageHero title={x.lead} chip={x.chip} crumbs={[['/integrations', 'Integrations']]} />
      <div className="po-wrap ck-lift"><Reveal><CodeBox name={x.file} code={x.code} /></Reveal></div>
      <Sec><Heading chip="Set up">{''}</Heading><Steps items={x.steps} /></Sec>
      <Sec><Heading chip="connect">Also</Heading><Cards cols={2} items={INTEGRATIONS.filter((n) => n !== x).map(intCard)} /></Sec>
    </Page>
  );
}
