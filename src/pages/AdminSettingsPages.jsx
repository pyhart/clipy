import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Bell, Copy, CreditCard, ExternalLink, Globe, Image, Mail, Plus, Send, ShieldCheck, Trash2 } from 'lucide-react';
import { money } from '../lib/format.js';
import { Logo } from '../components/Logo.jsx';
import { PopCard, PromoBar, SOCIAL } from '../components/PublicLayout.jsx';
import { Group, Pair, Tiles } from '../components/Tiles.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { running, site } from '../editable/site.js';
import { PLATFORMS } from '../data/site.js';
import { Empty, State, useApi } from './MarketPages.jsx';
import { Field, FilePick, Panel, Toggle, Wait, useAct } from './AdminPages.jsx';

const LINK_HINT = '/campaigns or https://';

/* Loads the settings, then shows one page with them. "save" sends only the parts that page changes. */
function useSettings() {
  const { data, error, load } = useApi('/api/admin/settings');
  const [act, busy] = useAct(load);
  const save = async (body, msg) => {
    const out = await act('/api/admin/settings', 'PUT', body, msg);
    if (out) { const { payMethods, terms, privacy, ...rest } = out.settings; Object.assign(site, rest, { terms: Boolean(terms), privacy: Boolean(privacy) }); }
    return out;
  };
  return { data, error, save, busy };
}
const settingsPage = (View) => function Page() {
  const { data, error, save, busy } = useSettings();
  return data ? <View start={data.settings} locked={data.signupsLocked} save={save} busy={busy} /> : <Wait error={error} />;
};
/* The state of one form. "f" connects an input, "submit" saves the named parts. */
function useParts(start, save) {
  const [s, setS] = useState(start);
  const set = (k, v) => setS((x) => ({ ...x, [k]: v }));
  const f = (k) => ({ value: s[k], onChange: (e) => set(k, e.target.value) });
  const submit = (keys, msg = 'Saved') => (e) => { e.preventDefault(); save(Object.fromEntries(keys.map((k) => [k, s[k]])), msg); };
  return { s, set, f, submit };
}
const Save = ({ busy, children = 'Save' }) => <div><button className="btn btn-primary" disabled={busy}>{children}</button></div>;
const Pic = ({ label, pick, value, set, clear = 'Remove', note }) => (
  <div className="field"><label>{label}</label><div className="row-wrap"><FilePick label={pick} value={value} set={set} />{value && <button type="button" className="btn btn-secondary btn-sm" onClick={() => set('')}>{clear}</button>}</div>{note && <span className="mk-small">{note}</span>}</div>
);
const Preview = ({ children, title = 'How it looks' }) => <Panel title={title}><div className="panel-body stack bo-preview" style={{ gap: 18 }}>{children}</div></Panel>;
const Bar = ({ b }) => <div className={`ck has-promo bo-bar${b.on ? '' : ' off'}`} aria-hidden="true" inert><PromoBar b={b} /></div>;
const Pop = ({ p }) => <div className={`ck pu bo-pop${p.on ? '' : ' off'}`} aria-hidden="true" inert><div><PopCard p={{ ...p, title: p.title || 'Your title' }} /></div></div>;
const Note = ({ text }) => <div className="bo-note" aria-hidden="true"><span className="tile-icon"><Bell size={19} /></span><div><span>{text}</span><small>Just now</small></div></div>;

/* ---------------- Announcements ---------------- */
const shown = (x) => (!x.on ? 'Off' : running(x) ? 'On the site now' : 'The last day has passed');
export const AdminMessagesPage = settingsPage(({ start }) => (
  <Tiles label="Announcements" items={[
    { to: '/app/admin/messages/bar', info: shown(start.banner), view: <Bar b={{ ...start.banner, extra: '' }} /> },
    { to: '/app/admin/messages/popup', info: shown(start.popup), view: <Pop p={start.popup} /> },
    { to: '/app/admin/messages/send', info: 'Goes to the bell in the dashboard', view: <Note text="A new campaign is open. Have a look." /> }
  ]} />
));
export const BarPage = settingsPage(({ start, save, busy }) => {
  const { s: b, set, f } = useParts(start.banner);
  return (
    <form className="stack" style={{ gap: 20 }} onSubmit={(e) => { e.preventDefault(); save({ banner: b }, 'Top bar saved'); }}>
      <Bar b={b} />
      <Pair>
        <Panel title="Look" side={<Toggle label="Show it" on={b.on} set={(on) => set('on', on)} />}><div className="panel-body stack" style={{ gap: 16 }}>
          <Field id="b-style" label="Style"><select id="b-style" className="select" {...f('style')}><option value="christmas">Christmas</option><option value="snow">Snow</option><option value="party">Party</option><option value="plain">Plain</option></select></Field>
          <div className="field"><label htmlFor="b-color">Color</label><div className="bo-color"><input id="b-color" type="color" value={b.color || '#b92a33'} onChange={(e) => set('color', e.target.value)} />{b.color ? <button type="button" className="btn btn-secondary btn-sm" onClick={() => set('color', '')}>Use the normal color</button> : <span>Normal color</span>}</div></div>
          <Field id="b-ends" label="Last day to show it (optional)" type="date" {...f('ends')} />
        </div></Panel>
        <Panel title="Words and button"><div className="panel-body stack" style={{ gap: 16 }}>
          <div className="grid-2"><Field id="b-tag" label="Small label" maxLength={30} {...f('tag')} /><Field id="b-text" label="Text" maxLength={80} {...f('text')} /></div>
          <Field id="b-extra" label="Extra text, hidden on phones" maxLength={60} {...f('extra')} />
          <div className="grid-2"><Field id="b-button" label="Button" maxLength={30} {...f('button')} /><Field id="b-link" label="Where the button goes" placeholder={LINK_HINT} {...f('link')} /></div>
        </div></Panel>
      </Pair>
      <Save busy={busy}>Save top bar</Save>
    </form>
  );
});
export const PopupPage = settingsPage(({ start, save, busy }) => {
  const { s: p, set, f } = useParts(start.popup);
  return (
    <Pair wide="lead">
      <Panel title="Words and picture" side={<Toggle label="Show it" on={p.on} set={(on) => set('on', on)} />}><form className="panel-body stack" style={{ gap: 16 }} onSubmit={(e) => { e.preventDefault(); save({ popup: p }, 'Pop-up saved'); }}>
        <Field id="p-title" label="Title" maxLength={80} required={p.on} {...f('title')} />
        <Field id="p-text" label="Text"><textarea id="p-text" className="textarea" rows={4} maxLength={400} {...f('text')} /></Field>
        <div className="grid-2"><Field id="p-button" label="Button (optional)" maxLength={30} {...f('button')} /><Field id="p-link" label="Where the button goes" placeholder={LINK_HINT} {...f('link')} /></div>
        <div className="grid-2"><Field id="p-ends" label="Last day to show it (optional)" type="date" {...f('ends')} /><Pic label="Picture (optional)" pick="Upload picture" value={p.image} set={(v) => set('image', v)} /></div>
        <Save busy={busy}>Save pop-up</Save>
      </form></Panel>
      <Preview><Pop p={p} /></Preview>
    </Pair>
  );
});
export function SendPage() {
  const [act, busy] = useAct();
  const { push } = useToast();
  const [m, setM] = useState({ to: 'all', email: '', text: '', link: '' });
  const f = (k) => ({ value: m[k], onChange: (e) => setM({ ...m, [k]: e.target.value }) });
  const send = async (e) => {
    e.preventDefault();
    const out = await act('/api/admin/notify', 'POST', { to: m.to === 'one' ? m.email : m.to, text: m.text, link: m.link });
    if (out) { push(`Sent to ${out.sent} ${out.sent === 1 ? 'person' : 'people'}`); setM({ ...m, text: '', link: '' }); }
  };
  return (
    <Pair wide="lead">
      <Panel title="Message"><form className="panel-body stack" style={{ gap: 16 }} onSubmit={send}>
        <div className="grid-2"><Field id="m-to" label="Who gets it"><select id="m-to" className="select" {...f('to')}><option value="all">Everyone</option><option value="clipper">All clippers</option><option value="creator">All creators</option><option value="one">One person</option></select></Field>
          {m.to === 'one' && <Field id="m-email" label="Their email" type="email" required {...f('email')} />}<Field id="m-link" label="Link (optional)" placeholder={LINK_HINT} {...f('link')} /></div>
        <Field id="m-text" label="Text"><textarea id="m-text" className="textarea" rows={5} required maxLength={300} {...f('text')} /></Field>
        <div><button className="btn btn-primary" disabled={busy}><Send size={16} />Send</button></div>
      </form></Panel>
      <Preview><Note text={m.text || 'Your text shows here'} /></Preview>
    </Pair>
  );
}

/* ---------------- Fee and ways to pay ---------------- */
export const FeePage = settingsPage(({ start, save, busy }) => {
  const { s, f, submit } = useParts(start, save);
  const fee = Math.min(90, Math.max(0, Number(s.feePercent) || 0));
  return (
    <Pair>
      <Panel title="Fee and limits"><form className="panel-body stack" style={{ gap: 16 }} onSubmit={submit(['feePercent', 'minBudget', 'minPayout'])}>
        <Field id="s-fee" label="Your fee (%)" type="number" inputMode="decimal" min="0" max="90" step="0.01" required {...f('feePercent')} />
        <Field id="s-budget" label="Smallest budget a creator can pay ($)" type="number" inputMode="decimal" min="1" step="0.01" required {...f('minBudget')} />
        <Field id="s-payout" label="Smallest payout a clipper can ask for ($)" type="number" inputMode="decimal" min="0.01" step="0.01" required {...f('minPayout')} />
        <p className="mk-small">A new fee counts for new payments only.</p>
        <Save busy={busy} />
      </form></Panel>
      <Panel title="What everyone gets"><div className="panel-body mc-table"><table><thead><tr><th>Creator pays</th><th>You keep</th><th>Clippers get</th></tr></thead><tbody>{[100, 500, 1000, 5000].map((n) => { const cut = Math.round(n * fee) / 100; return <tr key={n}><th scope="row">{money(n)}</th><td>{money(cut)}</td><td>{money(n - cut)}</td></tr>; })}</tbody></table></div></Panel>
    </Pair>
  );
});

const GATE = { stripe: { name: 'Stripe' }, paypal: { name: 'PayPal' }, razorpay: { name: 'Razorpay' } };
const gateState = (g) => (g.ready ? (g.test ? 'Test mode' : 'Connected') : 'Not connected');
export const WaysPage = settingsPage(({ start }) => {
  const { data } = useApi('/api/admin/money');
  return (
    <div className="stack" style={{ gap: 26 }}>
      <Group title="Online payments"><Tiles label="Online payments" items={(data?.gateways || Object.keys(GATE).map((id) => ({ id }))).map((g) => ({ to: `/app/admin/money/ways/${g.id}`, title: GATE[g.id].name, Icon: CreditCard, info: data ? gateState(g) : '...' }))} /></Group>
      <Group title="Your own ways">
        {start.payMethods.length > 0 && <Tiles label="Your own ways" items={start.payMethods.map((w, i) => ({ to: `/app/admin/money/ways/${i + 1}`, title: w.name, Icon: CreditCard, info: w.link ? 'Payment link' : 'They send it themselves' }))} />}
        {start.payMethods.length < 10 && <Link className="bo-add" to="/app/admin/money/ways/new"><Plus size={20} />Add a way to pay</Link>}
      </Group>
    </div>
  );
});
export function WayPage() {
  const { way } = useParams();
  return GATE[way] ? <GatePage id={way} /> : <OwnWay key={way} way={way} />;
}
function Copyable({ text }) {
  const { push } = useToast();
  return <span className="bo-copy"><code>{text}</code><button type="button" className="btn btn-secondary btn-sm" onClick={() => navigator.clipboard.writeText(text).then(() => push('Copied'), () => push('Select the text and copy it', 'error'))}><Copy size={15} />Copy</button></span>;
}
function GatePage({ id }) {
  const { data, error, load } = useApi('/api/admin/money');
  const [act, busy] = useAct(load);
  const [v, setV] = useState({});
  if (!data) return <Wait error={error} />;
  const g = data.gateways.find((x) => x.id === id);
  const set = (k, val) => setV((x) => ({ ...x, [k]: val }));
  const save = async (e) => {
    e.preventDefault();
    const body = {};
    for (const f of g.fields) {
      if (f.secret) { const val = v[f.key] ?? ''; if (val.trim()) body[f.key] = val; }
      else body[f.key] = v[f.key] ?? f.value;
    }
    if (await act(`/api/admin/gateways/${id}`, 'PUT', body, 'Saved')) setV({});
  };
  const disconnect = () => window.confirm(`Disconnect ${g.name}? The saved keys are deleted.`) && act(`/api/admin/gateways/${id}`, 'DELETE', undefined, 'Disconnected');
  return (
    <Pair wide="lead">
      <Panel title={`Connect ${g.name}`} side={<State s={g.ready ? 'active' : 'ended'} words={{ active: gateState(g), ended: gateState(g) }} />}>
        <form className="panel-body stack" style={{ gap: 16 }} onSubmit={save} autoComplete="off">
          <p className="ts-text">{g.good} <a href={g.url} target="_blank" rel="noreferrer">Open {g.name} <ExternalLink size={13} /></a></p>
          {g.fields.map((f) => f.secret ? (
            <Field key={f.key} id={`g-${f.key}`} label={f.label} type="password" autoComplete="new-password" placeholder={f.set ? 'Saved. Leave blank to keep it' : f.hint} value={v[f.key] ?? ''} onChange={(e) => set(f.key, e.target.value)} />
          ) : (
            <Field key={f.key} id={`g-${f.key}`} label="Mode"><select id={`g-${f.key}`} className="input" value={v[f.key] ?? f.value} onChange={(e) => set(f.key, e.target.value)}><option value="sandbox">Test (sandbox)</option><option value="live">Live</option></select></Field>
          ))}
          <p className="mk-small"><ShieldCheck size={14} /> Keys are locked before they are saved and never shown again.</p>
          <div className="row-wrap"><button className="btn btn-primary" disabled={busy}>Save keys</button>{(g.ready && !g.fromEnv) && <button type="button" className="btn btn-danger" disabled={busy} onClick={disconnect}><Trash2 size={16} />Disconnect</button>}</div>
          {g.fromEnv && <p className="mk-small">Some keys come from the .env file on the server. Save here to use the dashboard instead.</p>}
        </form>
      </Panel>
      <Panel title="Webhook"><div className="panel-body stack" style={{ gap: 14 }}>
        <p className="ts-text">So Clipy learns when a payment is done, add this in {g.name}.</p>
        <div className="field"><label>Webhook address</label><Copyable text={g.webhook} /></div>
        <div className="field"><label>Events to send</label>{g.events.map((ev) => <Copyable key={ev} text={ev} />)}</div>
        <p className="ts-text">When a creator pays, the campaign opens by itself. You still send the payouts to clippers.</p>
      </div></Panel>
    </Pair>
  );
}
const OwnWay = settingsPage(function Own({ start, save, busy }) {
  const { way } = useParams();
  const navigate = useNavigate();
  const at = way === 'new' ? start.payMethods.length : Number(way) - 1;
  const [w, setW] = useState(start.payMethods[at] || { name: '', details: '', link: '' });
  const f = (k) => ({ value: w[k], onChange: (e) => setW({ ...w, [k]: e.target.value }) });
  if (way !== 'new' && !start.payMethods[at]) return <div className="panel"><Empty Icon={CreditCard} text="This way to pay is gone"><Link className="btn btn-primary btn-sm" to="/app/admin/money/ways">Back</Link></Empty></div>;
  const store = async (list, msg) => { if (await save({ payMethods: list }, msg)) navigate('/app/admin/money/ways'); };
  const others = start.payMethods.filter((_, i) => i !== at);
  return (
    <Pair wide="lead">
      <Panel title="Details"><form className="panel-body stack" style={{ gap: 16 }} onSubmit={(e) => { e.preventDefault(); store([...start.payMethods.slice(0, at), w, ...start.payMethods.slice(at + 1)], 'Saved'); }}>
        <div className="grid-2"><Field id="w-n" label="Name" required maxLength={60} placeholder="Bank transfer, PayPal, Wise" {...f('name')} /><Field id="w-l" label="Payment link (optional)" placeholder="https://" {...f('link')} /></div>
        <Field id="w-d" label="What the creator needs to know"><textarea id="w-d" className="textarea" rows={6} maxLength={600} placeholder="Account name and number, or the email to send to" {...f('details')} /></Field>
        <div className="row-wrap"><button className="btn btn-primary" disabled={busy}>Save</button>{way !== 'new' && <button type="button" className="btn btn-danger" disabled={busy} onClick={() => window.confirm(`Remove ${start.payMethods[at].name}?`) && store(others, 'Removed')}><Trash2 size={16} />Remove</button>}</div>
      </form></Panel>
      <Preview title="What the creator sees"><ul className="mk-ways" aria-hidden="true" inert><li><b>{w.name || 'Name'}</b><p>{w.details || 'Your details show here'}</p>{w.link && <span className="btn btn-primary btn-sm">Pay {money(500)} <ExternalLink size={14} /></span>}</li></ul></Preview>
    </Pair>
  );
});

/* ---------------- The site ---------------- */
export const BrandPage = settingsPage(({ start, save, busy }) => {
  const { s, set, f, submit } = useParts(start, save);
  return (
    <Pair wide="lead">
      <Panel title="Name and pictures"><form className="panel-body stack" style={{ gap: 20 }} onSubmit={submit(['brand', 'logo', 'icon'])}>
        <Field id="s-brand" label="Name of the site" maxLength={30} required {...f('brand')} />
        <div className="grid-2"><Pic label="Logo" pick="Upload logo" value={s.logo} set={(v) => set('logo', v)} clear="Use the normal logo" /><Pic label="Browser icon" pick="Upload icon" value={s.icon} set={(v) => set('icon', v)} clear="Use the normal icon" note="The small picture in the browser tab. Use a square one." /></div>
        <Save busy={busy} />
      </form></Panel>
      <Preview>
        <div className="bo-tab"><img src={s.icon || '/favicon.svg'} alt="" /><span>{s.brand} | {s.tagline || 'Get paid to clip videos'}</span></div>
        <div className="bo-brand">{s.logo ? <img src={s.logo} alt="" /> : <Logo />}{s.logo && <b>{s.brand}</b>}</div>
      </Preview>
    </Pair>
  );
});
export const ContactPage = settingsPage(({ start, locked, save, busy }) => {
  const { s, set, f, submit } = useParts(start, save);
  return (
    <Pair>
      <Panel title="Support email"><form className="panel-body stack" style={{ gap: 16 }} onSubmit={submit(['supportEmail'])}>
        <Field id="s-mail" label="Messages from the help page go here" type="email" {...f('supportEmail')} /><Save busy={busy} />
      </form></Panel>
      <Panel title="Sign ups"><div className="panel-body stack" style={{ gap: 16 }}>
        {locked ? <p className="ts-text">Sign ups are turned off in the server settings.</p> : <><Toggle label="New people can sign up" on={s.signups} set={async (signups) => { set('signups', signups); if (!await save({ signups }, signups ? 'Sign ups are open' : 'Sign ups are closed')) set('signups', !signups); }} /><p className="mk-small">People who already have an account can always log in.</p></>}
      </div></Panel>
    </Pair>
  );
});
/* Edits the make-believe campaign shown on the home page. */
const SHOW_APPS = PLATFORMS.map((p) => p.slug);
export const ShowcasePage = settingsPage(({ start, save, busy }) => {
  const [on, setOn] = useState(start.homeShowcase);
  const [sc, setSc] = useState(() => ({ joiners: [], apps: [], steps: [], ...start.showcase }));
  const upd = (k, v) => setSc((x) => ({ ...x, [k]: v }));
  const num = (k) => ({ type: 'number', value: sc[k], onChange: (e) => upd(k, e.target.value === '' ? '' : Number(e.target.value)) });
  const txt = (k) => ({ value: sc[k] ?? '', onChange: (e) => upd(k, e.target.value) });
  const row = (list, i, k, v) => upd(list, sc[list].map((r, n) => (n === i ? { ...r, [k]: v } : r)));
  const add = (list, blank) => upd(list, [...sc[list], blank]);
  const del = (list, i) => upd(list, sc[list].filter((_, n) => n !== i));
  const toggle = async (v) => { setOn(v); if (!await save({ homeShowcase: v }, v ? 'The example is showing' : 'The example is hidden')) setOn(!v); };
  const submit = (e) => { e.preventDefault(); save({ showcase: sc }, 'Example saved'); };
  return (
    <form onSubmit={submit} className="stack" style={{ gap: 20 }}>
      <Panel title="The campaign" side={<Toggle label="Show it on the home page" on={on} set={toggle} />}><div className="panel-body stack" style={{ gap: 16 }}>
        <p className="mk-small">A make-believe campaign on the home page, so brands can picture the whole thing. Turn it off while the site is new and has few real campaigns.</p>
        <div className="grid-2"><Field id="sc-heading" label="Heading" maxLength={80} {...txt('heading')} /><Field id="sc-haccent" label="Heading, coloured part" maxLength={80} {...txt('headingAccent')} /></div>
        <Field id="sc-title" label="Campaign name" maxLength={60} {...txt('title')} />
        <div className="grid-2"><Field id="sc-budget" label="Budget" min={0} {...num('budget')} /><Field id="sc-rate" label="Pay per 1,000 views" min={0} {...num('rate')} /></div>
      </div></Panel>
      <Panel title="Clippers who joined"><div className="panel-body stack" style={{ gap: 14 }}>
        {sc.joiners.map((j, i) => (
          <div className="grid-3 row-end" key={i}>
            <Field id={`j-name-${i}`} label="Name" maxLength={40} value={j.name} onChange={(e) => row('joiners', i, 'name', e.target.value)} />
            <Field id={`j-handle-${i}`} label="Handle" maxLength={40} value={j.handle} onChange={(e) => row('joiners', i, 'handle', e.target.value)} />
            <div className="row-wrap"><Field id={`j-foll-${i}`} label="Followers" maxLength={20} value={j.followers} onChange={(e) => row('joiners', i, 'followers', e.target.value)} /><button type="button" className="btn btn-secondary btn-sm" onClick={() => del('joiners', i)}>Remove</button></div>
          </div>
        ))}
        {sc.joiners.length < 6 && <div><button type="button" className="btn btn-secondary btn-sm" onClick={() => add('joiners', { name: '', handle: '', followers: '' })}><Plus size={15} />Add a clipper</button></div>}
      </div></Panel>
      <Panel title="Views and totals"><div className="panel-body stack" style={{ gap: 14 }}>
        {sc.apps.map((a, i) => (
          <div className="grid-2 row-end" key={i}>
            <Field id={`a-app-${i}`} label="App"><select id={`a-app-${i}`} className="select" value={a.app} onChange={(e) => row('apps', i, 'app', e.target.value)}>{SHOW_APPS.map((slug) => <option key={slug} value={slug}>{PLATFORMS.find((p) => p.slug === slug).name}</option>)}</select></Field>
            <div className="row-wrap"><Field id={`a-views-${i}`} label="Verified views" type="number" min={0} value={a.views} onChange={(e) => row('apps', i, 'views', e.target.value === '' ? '' : Number(e.target.value))} /><button type="button" className="btn btn-secondary btn-sm" onClick={() => del('apps', i)}>Remove</button></div>
          </div>
        ))}
        {sc.apps.length < 6 && <div><button type="button" className="btn btn-secondary btn-sm" onClick={() => add('apps', { app: SHOW_APPS[0], views: 0 })}><Plus size={15} />Add an app</button></div>}
        <div className="grid-3"><Field id="sc-posts" label="Posts live" min={0} {...num('postsLive')} /><Field id="sc-spent" label="Spent" min={0} {...num('spent')} /><Field id="sc-payouts" label="Payouts sent" min={0} {...num('payouts')} /></div>
      </div></Panel>
      <Panel title="The four steps"><div className="panel-body stack" style={{ gap: 14 }}>
        {sc.steps.map((st, i) => (
          <div className="grid-2 row-end" key={i}>
            <Field id={`st-title-${i}`} label="Step" maxLength={60} value={st.title} onChange={(e) => row('steps', i, 'title', e.target.value)} />
            <div className="row-wrap"><Field id={`st-text-${i}`} label="What happens"><textarea id={`st-text-${i}`} className="textarea" rows={2} maxLength={200} value={st.text} onChange={(e) => row('steps', i, 'text', e.target.value)} /></Field><button type="button" className="btn btn-secondary btn-sm" onClick={() => del('steps', i)}>Remove</button></div>
          </div>
        ))}
        {sc.steps.length < 6 && <div><button type="button" className="btn btn-secondary btn-sm" onClick={() => add('steps', { title: '', text: '' })}><Plus size={15} />Add a step</button></div>}
      </div></Panel>
      <Save busy={busy}>Save example</Save>
    </form>
  );
});
export const GooglePage = settingsPage(({ start, save, busy }) => {
  const { s, set, f, submit } = useParts(start, save);
  const title = `${s.brand} | ${s.tagline || 'Get paid to clip videos'}`;
  const host = window.location.host;
  return (
    <Pair wide="lead">
      <Panel title="Words and picture"><form className="panel-body stack" style={{ gap: 16 }} onSubmit={submit(['tagline', 'description', 'shareImage'])}>
        <Field id="s-tag" label="Title after the site name" maxLength={70} placeholder="Get paid to clip videos" {...f('tagline')} />
        <Field id="s-desc" label="Short text about the site"><textarea id="s-desc" className="textarea" rows={4} maxLength={200} {...f('description')} /></Field>
        <Pic label="Picture for shared links" pick="Upload picture" value={s.shareImage} set={(v) => set('shareImage', v)} />
        <Save busy={busy} />
      </form></Panel>
      <Preview>
        <div className="bo-google"><small>{host}</small><b>{title}</b><span>{s.description || 'Your short text shows here.'}</span></div>
        <div className="bo-share">{s.shareImage ? <img src={s.shareImage} alt="" /> : <span><Image size={30} strokeWidth={1.5} /></span>}<div><small>{host}</small><b>{title}</b></div></div>
      </Preview>
    </Pair>
  );
});
export const SocialPage = settingsPage(({ start, save, busy }) => {
  const { s, set, submit } = useParts(start, save);
  return (
    <Panel title="Your pages"><form className="panel-body stack" style={{ gap: 20 }} onSubmit={submit(['social'], 'Social links saved')}>
      <div className="grid-3 roomy">{SOCIAL.map(([k, label]) => <div className="field bo-social" key={k}><label htmlFor={`so-${k}`}><img src={`/icons/social/${k}.svg`} alt="" />{label}</label><input id={`so-${k}`} className="input" placeholder="https://" value={s.social[k]} onChange={(e) => set('social', { ...s.social, [k]: e.target.value })} /></div>)}</div>
      <p className="mk-small">They show at the bottom of the site. Leave one empty to hide it.</p>
      <Save busy={busy}>Save social links</Save>
    </form></Panel>
  );
});
export const LegalTextPage = settingsPage(({ start, save, busy }) => {
  const { f, submit } = useParts(start, save);
  return (
    <form className="stack" style={{ gap: 20 }} onSubmit={submit(['terms', 'privacy'])}>
      <Pair>{[['terms', 'Terms'], ['privacy', 'Privacy']].map(([k, label]) => <Panel key={k} title={label} side={start[k] && <a className="btn btn-ghost btn-sm" href={`/${k}`} target="_blank" rel="noreferrer">Open the page <ExternalLink size={14} /></a>}><div className="panel-body"><textarea className="textarea bo-long" aria-label={label} maxLength={60000} {...f(k)} /></div></Panel>)}</Pair>
      <div className="row-wrap"><button className="btn btn-primary" disabled={busy}>Save</button><span className="mk-small">Each page shows up on the site once you write it. Start a line with # to make it a heading.</span></div>
    </form>
  );
});
export function EmailPage() {
  const { data, error } = useApi('/api/admin/mail');
  const [act, busy] = useAct();
  const { push } = useToast();
  if (!data) return <Wait error={error} />;
  const test = async () => { const out = await act('/api/admin/mail/test', 'POST'); if (out) push(`Sent to ${out.to}`); };
  return (
    <Pair wide="lead">
      <Panel title="Connect your email"><ol className="bo-steps">
        <li><b>Make an account at a mail company</b><span className="mk-small">For example Brevo, Mailgun, Postmark, Resend or Google Workspace</span></li>
        <li><b>Confirm your domain there</b><span className="mk-small">Without this, your email lands in spam</span></li>
        <li><b>Put the details in the .env file on your server</b>{data.missing?.length > 0 ? <span className="mk-small">Still missing: <code>{data.missing.join(', ')}</code></span> : <span className="mk-small">All details are there</span>}</li>
        <li><b>Restart the server and send a test email</b></li>
      </ol></Panel>
      <Panel title="Email" side={<State s={data.ready ? 'active' : 'ended'} words={{ active: 'Connected', ended: 'Not connected' }} />}><div className="panel-body stack" style={{ gap: 16 }}>
        <p className="ts-text">{data.ready ? 'People get emails about their clips, campaigns and money, and can reset a forgotten password.' : 'Until this is connected, people cannot reset a forgotten password by themselves.'}</p>
        {data.ready && <div><button type="button" className="btn btn-primary" disabled={busy} onClick={test}><Mail size={16} />Send me a test email</button></div>}
      </div></Panel>
    </Pair>
  );
}

/* The site part of the Settings page. */
export const SiteTiles = settingsPage(({ start: s, locked }) => {
  const { data } = useApi('/api/admin/mail');
  const A = '/app/admin/settings';
  const linked = SOCIAL.filter(([k]) => s.social[k]).length;
  return <Group title="The site"><Tiles label="The site" items={[
    { to: `${A}/brand`, info: s.brand }, { to: `${A}/contact`, info: s.signups && !locked ? 'Sign ups are open' : 'Sign ups are closed' }, { to: `${A}/home`, info: s.homeShowcase ? 'Showing' : 'Hidden' }, { to: `${A}/email`, info: !data ? '...' : data.ready ? 'Connected' : 'Not connected' },
    { to: `${A}/google`, Icon: Globe, info: s.shareImage ? 'Picture added' : 'No picture yet' }, { to: `${A}/social`, info: linked ? `${linked} added` : 'None yet' }, { to: `${A}/legal`, info: s.terms && s.privacy ? 'Both written' : 'Not written yet' }
  ]} /></Group>;
});
