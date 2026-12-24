import React from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Hero } from '../components/Hero.jsx';
import { Workflow } from '../components/Workflow.jsx';
import { Reveal } from '../components/Motion.jsx';
import { Cards, CodeBox, CropPreview, Cta, Faq, Heading, Page, PageHero, Specs, Steps } from '../components/PageKit.jsx';
import { MODULES, USE_CASES } from '../data/catalog.js';
import { CONVERSIONS, INTEGRATIONS, PLATFORMS, platform } from '../data/site.js';

const Sec = ({ children, id }) => <section className="po-sec" id={id}><div className="po-wrap">{children}</div></section>;
const modCard = (m) => ({ to: `/modules/${m.slug}`, name: m.name, short: m.shortDesc, Icon: m.Icon, cta: 'See feature' });
const platCard = (p) => ({ to: `/platforms/${p.slug}`, name: p.name, short: `${p.ratio}, ${p.length}`, img: p.icon, cta: 'See the preset' });
const convCard = (c) => ({ to: `/convert/${c.slug}`, name: c.name, short: c.short, img: c.toIcon, cta: 'See the route' });

export function CustomersPage() {
  return (
    <Page title="Customers">
      <PageHero title="Built for people who" chip="clip" stickers />
      <div className="po-wrap"><Cards lift cols={4} items={USE_CASES.map((u) => ({ to: `/customers/${u.slug}`, name: u.title, short: u.shortDesc, Icon: u.Icon, cta: 'See the workflow' }))} /></div>
      <Sec><Heading chip="post it">Pick where you</Heading><Cards items={PLATFORMS.map(platCard)} /></Sec>
    </Page>
  );
}

export function CustomerPage() {
  const { slug } = useParams();
  const i = USE_CASES.findIndex((u) => u.slug === slug);
  if (i < 0) return <Navigate to="/customers" replace />;
  const u = USE_CASES[i];
  const Icon = u.Icon;
  return (
    <Page title={u.title}>
      <section className="ck-split">
        <div className="po-wrap">
          <div>
            <span className="ck-badge"><Icon size={17} />{u.title}</span>
            <h1 className="ck-rise">{u.headline}</h1>
            <div className="ck-rise" style={{ '--d': '100ms' }}><Cta /></div>
          </div>
          <Reveal className="ck-panel"><h3>Recommended preset</h3><Specs rows={u.presets.map((p) => [p.k, p.v])} /></Reveal>
        </div>
      </section>
      <Sec><Heading chip="workflow">The</Heading>
        <ol className="ck-line">{u.steps.map((s, n) => <li key={s}><Reveal delay={n * 0.06}><i>{n + 1}</i><b>{s}</b></Reveal></li>)}</ol>
      </Sec>
      <Sec><Heading chip="use">Features you will</Heading><Cards cols={4} items={u.relatedModules.map((s) => MODULES.find((m) => m.slug === s)).filter(Boolean).map(modCard)} /></Sec>
    </Page>
  );
}

export function PlatformsPage() {
  return (
    <Page title="Platforms">
      <PageHero title="One video." chip="Every platform." stickers />
      <div className="po-wrap"><Cards lift items={PLATFORMS.map(platCard)} /></div>
      <Sec><Heading chip="routes">Popular</Heading><Cards items={CONVERSIONS.map(convCard)} /></Sec>
    </Page>
  );
}

export function PlatformPage() {
  const { slug } = useParams();
  const p = platform(slug);
  if (!p) return <Navigate to="/platforms" replace />;
  const clip = (PLATFORMS.indexOf(p) % 3) + 1;
  const [w, h] = p.ratio.split(':');
  return (
    <Page title={`Clips for ${p.name}`} cta={['Make your next', `${p.name} clip.`]}>
      <Hero line1="Long videos" line2="become" chip={`${p.name} clips.`} more="See the preset" target="#preset" />
      <div className="po-wrap"><Workflow /></div>
      <Sec id="preset">
        <Heading chip={`${p.name} preset`}>The</Heading>
        <div className="ck-preset">
          <Reveal className="ck-phone"><div style={{ aspectRatio: `${w} / ${h}`, backgroundImage: `url(/videos/clip-${clip}.jpg)` }}><img src={p.icon} alt="" /></div></Reveal>
          <Reveal className="ck-panel" delay={0.08}>
            <Specs rows={[['Aspect ratio', p.ratio], ['Export size', p.size], ['Format', p.format], ['Good length', p.length]]} />
            <p className="ck-tip">{p.tip}</p>
            <Cta text={`Clip for ${p.name}`} />
          </Reveal>
        </div>
      </Sec>
      <Sec><Heading chip={p.name}>How to clip for</Heading><Steps items={[['Upload the video', 'Any MP4, MOV, WebM, MKV or AVI file.'], ['Mark the moment', 'Press I to start and O to end.'], [`Export ${p.ratio}`, `Download the MP4 and post it to ${p.name}.`]]} /></Sec>
      <Sec><Heading>Questions</Heading><Faq items={[
        [`Does Clipy post to ${p.name} for me?`, `No. Clipy cuts and exports the file. You upload it to ${p.name} yourself.`],
        ['Will the crop cut people off?', 'The crop is centered. If someone stands near the edge, choose Original or a wider ratio.'],
        ['Can I export for other apps at the same time?', 'Yes. Save the same range with another ratio, then download everything in one ZIP.'],
        [`Is there a watermark on my ${p.noun}?`, 'No. The file contains only your video.']
      ]} /></Sec>
    </Page>
  );
}

export function ConversionsPage() {
  return (
    <Page title="Clip routes">
      <PageHero title="From long video to" chip="short clip" stickers />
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
  return (
    <Page title={c.name}>
      <PageHero title={`${c.from} to`} chip={c.to} crumbs={[['/convert', 'Routes']]}><Cta /></PageHero>
      <Sec>
        <div className="ck-route">
          <Reveal className="ck-panel"><h3>{c.fromIcon && <img src={c.fromIcon} alt="" />}{c.from} {c.fromRatio}</h3><CropPreview ratio={c.toRatio} from={c.fromRatio} clip={(i % 3) + 1} /></Reveal>
          <span className="ck-route-arrow"><ArrowRight size={24} /></span>
          <Reveal className="ck-panel" delay={0.1}><h3><img src={c.toIcon} alt="" />{c.to} {c.toRatio}</h3><div className="ck-route-out" style={{ aspectRatio: c.toRatio.replace(':', ' / '), backgroundImage: `url(/videos/clip-${(i % 3) + 1}.jpg)` }} /></Reveal>
        </div>
      </Sec>
      <Sec><Heading chip="worth clipping">Moments</Heading><ol className="ck-line">{c.moments.map((m, n) => <li key={m}><Reveal delay={n * 0.06}><i>{n + 1}</i><b>{m}</b></Reveal></li>)}</ol></Sec>
      <Sec><Heading chip="three steps">Done in</Heading><Steps items={[[`Get the ${c.from} file`, 'Use a recording that you own or have permission to clip.'], [`Pick ${c.toRatio}`, `Mark the range and choose the ${c.toRatio} preset.`], ['Render and post', `Download the MP4 and upload it to ${c.to}.`]]} /></Sec>
      <Sec><Heading chip="routes">More</Heading><Cards items={CONVERSIONS.filter((x) => x !== c).slice(0, 3).map(convCard)} /></Sec>
    </Page>
  );
}

export function ModulesPage() {
  const groups = [...new Set(MODULES.map((m) => m.category))];
  return (
    <Page title="Features">
      <PageHero title="Everything between upload and" chip="export" />
      <div className="po-wrap"><Cards lift items={MODULES.map((m, i) => ({ ...modCard(m), wide: i === 0 || i === 9 }))} /></div>
      <Sec><Heading chip={`${groups.length} stages.`}>One pipeline,</Heading><div className="ck-pipe">{groups.map((g) => <Reveal key={g}><b>{g}</b>{MODULES.filter((m) => m.category === g).map((m) => <Link key={m.slug} to={`/modules/${m.slug}`}><m.Icon size={16} />{m.name}</Link>)}</Reveal>)}</div></Sec>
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
            <div className="ck-rise" style={{ '--d': '100ms' }}><Cta /></div>
          </div>
          <Reveal className="ck-panel"><h3>At a glance</h3><Specs rows={m.specs.map((s) => [s.k, s.v])} /></Reveal>
        </div>
      </section>
      <Sec><Heading chip="does">What it</Heading><div className="po-bento-2">{m.highlights.map((h, n) => <Reveal key={h.title} delay={(n % 2) * 0.06} className="po-card ck-hl"><b>{h.title}</b><span>{h.desc}</span></Reveal>)}</div></Sec>
      <Sec><Heading chip="hood">Under the</Heading><Reveal><CodeBox name="Reference" code={m.snippet} /></Reveal></Sec>
      <Sec><Heading chip="next">Works well</Heading><Cards items={[1, 2, 3].map((n) => modCard(MODULES[(i + n) % MODULES.length]))} /></Sec>
    </Page>
  );
}

const intCard = (x) => ({ to: `/integrations/${x.slug}`, name: x.name, short: x.short, img: x.img, Icon: x.Icon, cta: 'Set it up' });
export function IntegrationsPage() {
  return (
    <Page title="Integrations">
      <PageHero title="Works with your" chip="tools." crumbs={[['/integrations', 'Integrations']]} />
      <div className="po-wrap"><Cards lift cols={4} items={INTEGRATIONS.map(intCard)} /></div>
      <Sec><Heading chip="your code.">Clip from</Heading><Reveal><CodeBox name={INTEGRATIONS[2].file} code={INTEGRATIONS[2].code} /></Reveal></Sec>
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
      <Sec><Heading chip="connect">Also</Heading><Cards items={INTEGRATIONS.filter((n) => n !== x).map(intCard)} /></Sec>
    </Page>
  );
}
