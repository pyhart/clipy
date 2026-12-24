import React, { useState } from 'react';
import { Link, Navigate, Outlet } from 'react-router-dom';
import { Check, ImagePlus, LifeBuoy, Mail, Megaphone, PenLine, Plus, Search, Send, Trash2, Users, Wallet } from 'lucide-react';
import { apiRequest } from '../lib/api.js';
import { formatDate, money, views } from '../lib/format.js';
import { MoneyChart } from '../components/MoneyChart.jsx';
import { PromoBar, SOCIAL } from '../components/PublicLayout.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { site } from '../editable/site.js';
import { CAMPAIGN_STATE, CampaignCard, Empty, Kpis, State, useApi } from './MarketPages.jsx';

export const AdminOnly = () => (useAuth().user?.role === 'admin' ? <Outlet context={{}} /> : <Navigate to="/app" replace />);

const Wait = ({ error }) => <p className="mk-note" role={error ? 'alert' : undefined}>{error || 'Loading...'}</p>;
export const Field = ({ id, label, children, ...rest }) => <div className="field"><label htmlFor={id}>{label}</label>{children || <input id={id} className="input" {...rest} />}</div>;
export const Panel = ({ title, side, children }) => <section className="panel"><div className="panel-head"><h2>{title}</h2>{side}</div>{children}</section>;
export const Toggle = ({ label, on, set }) => <label className="ad-toggle"><input type="checkbox" role="switch" checked={on} onChange={(e) => set(e.target.checked)} /><i />{label}</label>;

/* Runs one admin action, shows the result and reloads the list. */
export function useAct(reload) {
  const { push } = useToast();
  const [busy, setBusy] = useState(false);
  const act = async (url, method, body, msg) => {
    setBusy(true);
    try { const out = await apiRequest(url, { method, body }); if (msg) push(msg); await reload?.(); return out; } catch (e) { push(e.message, 'error'); return null; } finally { setBusy(false); }
  };
  return [act, busy];
}
export async function uploadFile(file) {
  const body = new FormData();
  body.append('file', file);
  return (await apiRequest('/api/admin/files', { method: 'POST', body })).url;
}

/* ---------------- Home ---------------- */
export function AdminHome({ Hello }) {
  const { user } = useAuth();
  const { data: m, error } = useApi('/api/admin/money');
  const { data: log } = useApi('/api/admin/log');
  if (!m) return <Wait error={error} />;
  const todo = [
    [!m.ready, 'Add at least one way for creators to pay you', '/app/admin/settings', 'Add it'],
    [m.deposits.length, `${m.deposits.length} ${m.deposits.length === 1 ? 'payment' : 'payments'} to confirm`, '/app/admin/money', 'Open'],
    [m.payouts.length, `${m.payouts.length} ${m.payouts.length === 1 ? 'payout' : 'payouts'} to send`, '/app/admin/money', 'Open'],
    [m.refunds.length, `${m.refunds.length} unused ${m.refunds.length === 1 ? 'budget' : 'budgets'} to send back`, '/app/admin/money', 'Open'],
    [m.waiting.length, `Clips waited 3 days for an answer in ${m.waiting.length} ${m.waiting.length === 1 ? 'campaign' : 'campaigns'}`, '/app/admin/money', 'Open']
  ].filter(([on]) => on);
  return (
    <div className="stack" style={{ gap: 22 }}>
      <Hello name={user.name}><Link className="btn btn-white" to="/app/admin/money"><Wallet size={18} />Money</Link><Link className="btn btn-deep" to="/app/admin/site"><PenLine size={18} />Edit site</Link></Hello>
      <Kpis items={[['Money you hold', money(m.totals.holding)], ['Owed to clippers', money(m.totals.owed)], ['Your fees', money(m.totals.fees)], ['Paid in by creators', money(m.totals.received)]]} />
      <Panel title="To do">{todo.length ? <ul className="mk-subs">{todo.map(([, text, to, cta]) => <li className="mk-sub ad-line" key={text}><b>{text}</b><Link className="btn btn-primary btn-sm" to={to}>{cta}</Link></li>)}</ul> : <Empty Icon={Check} text="All done for now" />}</Panel>
      <MoneyChart weeks={m.weeks} />
      <Panel title="What admins did">{log?.items.length ? <ul className="mk-subs ad-log">{log.items.slice(0, 15).map((l) => <li className="mk-sub ad-line" key={l.id}><span><b>{l.who}</b> {l.action}</span><small>{formatDate(l.createdAt)}</small></li>)}</ul> : <Empty Icon={Users} text="Nothing yet" />}</Panel>
    </div>
  );
}

/* ---------------- Money ---------------- */
function Handle({ item, meta, yes, no, fields = [], run, busy }) {
  const [mode, setMode] = useState('');
  const [v, setV] = useState(() => Object.fromEntries(fields.map((f) => [f.k, f.value])));
  const [ref, setRef] = useState('');
  const id = `h-${item.id}`;
  const submit = async (e) => { e.preventDefault(); if (await run(mode, { ...v, reference: ref })) setMode(''); };
  return (
    <li className="mk-sub">
      <div className="ad-line"><div>{meta}</div><strong className="ad-amount">{money(item.amount)}</strong></div>
      {!mode ? <div className="mk-sub-act"><button className="btn btn-primary btn-sm" onClick={() => { setRef(''); setMode('yes'); }}>{yes}</button>{no && <button className="btn btn-secondary btn-sm" onClick={() => { setRef(''); setMode('no'); }}>{no}</button>}</div>
        : <form className="mk-sub-form" onSubmit={submit}>
          {mode === 'yes' && fields.map((f) => <Field key={f.k} id={`${id}-${f.k}`} label={f.label} type="number" inputMode="decimal" step="0.01" min={f.min} max={f.max} required value={v[f.k]} onChange={(e) => setV({ ...v, [f.k]: e.target.value })} />)}
          <Field id={`${id}-ref`} label={mode === 'yes' ? 'Payment reference' : 'Reason'} required autoFocus maxLength={200} value={ref} onChange={(e) => setRef(e.target.value)} />
          <button className="btn btn-primary btn-sm" disabled={busy}>{mode === 'yes' ? yes : 'Send'}</button><button type="button" className="btn btn-secondary btn-sm" onClick={() => setMode('')}>Cancel</button>
        </form>}
    </li>
  );
}
const KIND = { payment: 'Payment in', refund: 'Refund', payout: 'Payout' };
const DONE = { done: 'Done', cancelled: 'Cancelled', paid: 'Sent', rejected: 'Refused' };
export function AdminMoneyPage() {
  const { data: m, error, load } = useApi('/api/admin/money');
  const [act, busy] = useAct(load);
  if (!m) return <Wait error={error} />;
  const t = m.totals;
  return (
    <div className="stack" style={{ gap: 20 }}>
      <Kpis items={[['Money you hold', money(t.holding)], ['Owed to clippers', money(t.owed)], ['Your fees', money(t.fees)], ['Paid in', money(t.received)], ['Paid to clippers', money(t.paidOut)], ['Sent back', money(t.refunded)]]} />
      {!m.ready && <div className="mk-alert"><Wallet size={20} /><span>Creators have no way to pay you yet.</span><Link className="btn btn-primary btn-sm" to="/app/admin/settings">Add a way to pay</Link></div>}
      <Panel title="Payments to confirm">{m.deposits.length ? <ul className="mk-subs">{m.deposits.map((d) => (
        <Handle key={d.id} item={d} busy={busy} yes="Money arrived" no="Cancel payment" fields={[{ k: 'amount', label: 'Amount that arrived ($)', value: d.amount, min: 1 }, { k: 'feePercent', label: 'Your fee (%)', value: d.feePercent, min: 0, max: 90 }]}
          meta={<><b><Link to={`/app/campaigns/${d.campaignId}`}>{d.campaign}</Link></b><small>{d.name}, {d.email}</small><small>Code <b className="ad-code">{d.code}</b> from {formatDate(d.createdAt)}</small></>}
          run={(mode, v) => act(`/api/admin/deposits/${d.id}`, 'POST', mode === 'yes' ? { status: 'done', ...v, feePercent: Number(v.feePercent) } : { status: 'cancelled', reference: v.reference }, mode === 'yes' ? 'Confirmed. The budget is ready' : 'Payment cancelled')} />
      ))}</ul> : <Empty Icon={Check} text="No payments to confirm" />}</Panel>
      <Panel title="Payouts to send">{m.payouts.length ? <ul className="mk-subs">{m.payouts.map((p) => (
        <Handle key={p.id} item={p} busy={busy} yes="I sent it" no="Refuse" meta={<><b>{p.name}</b><small>{p.email}</small><small>Send to <b className="ad-code">{p.payTo}</b></small></>}
          run={(mode, v) => act(`/api/admin/payouts/${p.id}`, 'POST', { status: mode === 'yes' ? 'paid' : 'rejected', reference: v.reference }, mode === 'yes' ? 'Marked as sent' : 'The money is back in their balance')} />
      ))}</ul> : <Empty Icon={Check} text="No payouts to send" />}</Panel>
      {m.refunds.length > 0 && <Panel title="Unused budgets to send back"><ul className="mk-subs">{m.refunds.map((r) => <Handle key={r.id} item={r} busy={busy} yes="I sent it back" meta={<><b><Link to={`/app/campaigns/${r.id}`}>{r.campaign}</Link></b><small>{r.name}</small></>} run={(_, v) => act(`/api/admin/campaigns/${r.id}/refund`, 'POST', { reference: v.reference }, 'Marked as sent back')} />)}</ul></Panel>}
      {m.waiting.length > 0 && <Panel title="Clips waiting for more than 3 days"><ul className="mk-subs">{m.waiting.map((w) => <li className="mk-sub ad-line" key={w.id}><div><b>{w.campaign}</b><small>{w.name}, {w.pending} waiting</small></div><Link className="btn btn-primary btn-sm" to={`/app/campaigns/${w.id}`}>Check clips</Link></li>)}</ul></Panel>}
      <Panel title="History">{m.history.length ? <ul className="mk-subs">{m.history.map((h, i) => <li className="mk-sub ad-line" key={i}><div><b>{KIND[h.kind]}, {h.name}</b><small>{formatDate(h.at)}, {h.reference || 'no reference'}</small></div><div className="ad-right"><b>{money(h.amount)}</b><small>{DONE[h.status]}{h.fee > 0 && `, fee ${money(h.fee)}`}</small></div></li>)}</ul> : <Empty Icon={Wallet} text="No money has moved yet" />}</Panel>
    </div>
  );
}

/* ---------------- Campaigns and people ---------------- */
const Find = ({ q, setQ, label, children }) => <div className="mk-filter"><label><Search size={17} /><input className="input" type="search" placeholder={label} aria-label={label} value={q} onChange={(e) => setQ(e.target.value)} /></label>{children}</div>;
export function AdminCampaignsPage() {
  const { data, error } = useApi('/api/admin/campaigns');
  const [q, setQ] = useState('');
  const [s, setS] = useState('');
  if (!data) return <Wait error={error} />;
  const list = data.campaigns.filter((c) => (!s || c.status === s) && `${c.title} ${c.creator}`.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <div className="stack" style={{ gap: 18 }}>
      <Find q={q} setQ={setQ} label="Search campaigns or creators"><select className="select" aria-label="Status" value={s} onChange={(e) => setS(e.target.value)}><option value="">All</option>{Object.entries(CAMPAIGN_STATE).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></Find>
      {list.length ? <div className="mk-grid">{list.map((c) => <CampaignCard key={c.id} c={c} cta="Open" />)}</div> : <div className="panel"><Empty Icon={Megaphone} text="No campaigns here" /></div>}
    </div>
  );
}

export function AdminPeoplePage() {
  const { user } = useAuth();
  const { data, error, load } = useApi('/api/admin/users');
  const [act, busy] = useAct(load);
  const [q, setQ] = useState('');
  const [secret, setSecret] = useState(null);
  if (!data) return <Wait error={error} />;
  const list = data.users.filter((u) => `${u.name} ${u.email}`.toLowerCase().includes(q.trim().toLowerCase()));
  const change = (u, body, msg, ask) => (!ask || window.confirm(ask)) && act(`/api/admin/users/${u.id}`, 'PATCH', body, msg);
  const reset = async (u) => {
    if (!window.confirm(`Make a new password for ${u.email}? The old one stops working.`)) return;
    const out = await act(`/api/admin/users/${u.id}/password`, 'POST');
    if (out) setSecret({ id: u.id, password: out.password });
  };
  return (
    <div className="stack" style={{ gap: 18 }}>
      <Find q={q} setQ={setQ} label="Search by name or email" />
      <Panel title={`${views(data.users.length)} ${data.users.length === 1 ? 'person' : 'people'}`}><ul className="mk-subs">{list.map((u) => (
        <li className="mk-sub" key={u.id}>
          <div className="ad-line"><div><b>{u.name}{u.role === 'admin' && <span className="ad-tag">Admin</span>}{u.suspended && <span className="ad-tag red">Blocked</span>}</b><small>{u.email}</small><small>{u.campaigns} campaigns, {u.clips} clips, {money(u.earned)} earned. Joined {formatDate(u.createdAt)}</small></div></div>
          {u.id === user.id ? <small>This is you</small> : <div className="mk-sub-act">
            <select className="select" aria-label={`What ${u.name} does`} value={u.accountType} disabled={busy} onChange={(e) => change(u, { accountType: e.target.value }, 'Changed')}><option value="clipper">Clipper</option><option value="creator">Creator</option></select>
            <button className="btn btn-secondary btn-sm" disabled={busy} onClick={() => change(u, { role: u.role === 'admin' ? 'user' : 'admin' }, 'Changed', u.role === 'admin' ? `Remove ${u.name} as admin?` : `Make ${u.name} an admin? They will control money, people and the site.`)}>{u.role === 'admin' ? 'Remove admin' : 'Make admin'}</button>
            <button className="btn btn-secondary btn-sm" disabled={busy} onClick={() => reset(u)}>New password</button>
            {u.twoStep && <button className="btn btn-secondary btn-sm" disabled={busy} onClick={() => window.confirm(`Turn off two step login for ${u.email}? Only do this when you are sure it is really them.`) && act(`/api/admin/users/${u.id}/two-step-off`, 'POST', undefined, 'Turned off')}>Turn off two step login</button>}
            <button className="btn btn-secondary btn-sm" disabled={busy} onClick={() => change(u, { suspended: !u.suspended }, u.suspended ? 'Unblocked' : 'Blocked', u.suspended ? '' : `Block ${u.name}? They are signed out at once.`)}>{u.suspended ? 'Unblock' : 'Block'}</button>
          </div>}
          {secret?.id === u.id && <div className="mk-alert"><span>New password: <b className="ad-code">{secret.password}</b></span><button className="btn btn-secondary btn-sm" onClick={() => setSecret(null)}>Hide</button></div>}
        </li>
      ))}</ul>{!list.length && <Empty Icon={Users} text="Nobody matches" />}</Panel>
    </div>
  );
}

/* ---------------- Settings, bar and messages ---------------- */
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
export function FilePick({ label, value, set, accept = 'image/*' }) {
  const { push } = useToast();
  const [busy, setBusy] = useState(false);
  const pick = async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    try { set(await uploadFile(file)); } catch (err) { push(err.message, 'error'); }
    setBusy(false);
  };
  const video = /\.(mp4|webm)$/.test(value || '');
  return (
    <div className="ad-file">{value && (video ? <video src={value} muted loop autoPlay playsInline /> : <img src={value} alt="" />)}
      <label className="btn btn-secondary btn-sm"><ImagePlus size={16} />{busy ? 'Uploading...' : label}<input type="file" accept={accept} disabled={busy} onChange={pick} /></label></div>
  );
}
const LINK_HINT = '/campaigns or https://';

function BannerForm({ start, save, busy }) {
  const [b, setB] = useState(start);
  const f = (k) => ({ value: b[k], onChange: (e) => setB({ ...b, [k]: e.target.value }) });
  return (
    <Panel title="Top bar" side={<Toggle label="Show it" on={b.on} set={(on) => setB({ ...b, on })} />}>
      <form className="panel-body stack" style={{ gap: 16 }} onSubmit={(e) => { e.preventDefault(); save({ banner: b }, 'Top bar saved'); }}>
        <div className={`ck has-promo ad-bar${b.on ? '' : ' off'}`} aria-hidden="true" inert><PromoBar b={b} /></div>
        <div className="grid-2">
          <Field id="b-style" label="Look"><select id="b-style" className="select" {...f('style')}><option value="christmas">Christmas</option><option value="snow">Snow</option><option value="party">Party</option><option value="plain">Plain</option></select></Field>
          <div className="field"><label htmlFor="b-color">Color</label><div className="ad-color"><input id="b-color" type="color" value={b.color || '#b92a33'} onChange={(e) => setB({ ...b, color: e.target.value })} />{b.color ? <button type="button" className="btn btn-secondary btn-sm" onClick={() => setB({ ...b, color: '' })}>Use the normal color</button> : <span>Normal color</span>}</div></div>
          <Field id="b-tag" label="Small label" maxLength={30} {...f('tag')} /><Field id="b-text" label="Text" maxLength={80} {...f('text')} />
          <Field id="b-extra" label="Extra text, hidden on phones" maxLength={60} {...f('extra')} /><Field id="b-ends" label="Last day to show it (optional)" type="date" {...f('ends')} />
          <Field id="b-button" label="Button" maxLength={30} {...f('button')} /><Field id="b-link" label="Where the button goes" placeholder={LINK_HINT} {...f('link')} />
        </div>
        <div><button className="btn btn-primary" disabled={busy}>Save top bar</button></div>
      </form>
    </Panel>
  );
}
function PopupForm({ start, save, busy }) {
  const [p, setP] = useState(start);
  const f = (k) => ({ value: p[k], onChange: (e) => setP({ ...p, [k]: e.target.value }) });
  return (
    <Panel title="Pop-up" side={<Toggle label="Show it" on={p.on} set={(on) => setP({ ...p, on })} />}>
      <form className="panel-body stack" style={{ gap: 16 }} onSubmit={(e) => { e.preventDefault(); save({ popup: p }, 'Pop-up saved'); }}>
        <Field id="p-title" label="Title" maxLength={80} required={p.on} {...f('title')} />
        <Field id="p-text" label="Text"><textarea id="p-text" className="textarea" rows={3} maxLength={400} {...f('text')} /></Field>
        <div className="grid-2"><Field id="p-button" label="Button (optional)" maxLength={30} {...f('button')} /><Field id="p-link" label="Where the button goes" placeholder={LINK_HINT} {...f('link')} /></div>
        <div className="grid-2"><Field id="p-ends" label="Last day to show it (optional)" type="date" {...f('ends')} /><div className="field"><label>Picture (optional)</label><div className="row" style={{ gap: 8 }}><FilePick label="Upload picture" value={p.image} set={(image) => setP((x) => ({ ...x, image }))} />{p.image && <button type="button" className="btn btn-secondary btn-sm" onClick={() => setP({ ...p, image: '' })}>Remove</button>}</div></div></div>
        <div><button className="btn btn-primary" disabled={busy}>Save pop-up</button></div>
      </form>
    </Panel>
  );
}
function SendMessage() {
  const [act, busy] = useAct();
  const { push } = useToast();
  const [m, setM] = useState({ to: 'all', email: '', text: '', link: '' });
  const send = async (e) => {
    e.preventDefault();
    const out = await act('/api/admin/notify', 'POST', { to: m.to === 'one' ? m.email : m.to, text: m.text, link: m.link });
    if (out) { push(`Sent to ${out.sent} ${out.sent === 1 ? 'person' : 'people'}`); setM({ ...m, text: '', link: '' }); }
  };
  return (
    <Panel title="Send a notification"><form className="panel-body stack" style={{ gap: 16 }} onSubmit={send}>
      <div className="grid-2"><Field id="m-to" label="Who gets it"><select id="m-to" className="select" value={m.to} onChange={(e) => setM({ ...m, to: e.target.value })}><option value="all">Everyone</option><option value="clipper">All clippers</option><option value="creator">All creators</option><option value="one">One person</option></select></Field>
        {m.to === 'one' ? <Field id="m-email" label="Their email" type="email" required value={m.email} onChange={(e) => setM({ ...m, email: e.target.value })} /> : <Field id="m-link" label="Link (optional)" placeholder={LINK_HINT} value={m.link} onChange={(e) => setM({ ...m, link: e.target.value })} />}</div>
      <Field id="m-text" label="Message"><textarea id="m-text" className="textarea" rows={3} required maxLength={300} value={m.text} onChange={(e) => setM({ ...m, text: e.target.value })} /></Field>
      <div><button className="btn btn-primary" disabled={busy}><Send size={16} />Send</button></div>
    </form></Panel>
  );
}
export function AdminMessagesPage() {
  const { data, error, save, busy } = useSettings();
  if (!data) return <Wait error={error} />;
  return <div className="stack ad-form" style={{ gap: 20 }}><BannerForm start={data.settings.banner} save={save} busy={busy} /><PopupForm start={data.settings.popup} save={save} busy={busy} /><SendMessage /></div>;
}

const GATE = { stripe: ['Stripe', 'Cards, Apple Pay and Google Pay'], paypal: ['PayPal', 'PayPal balance and cards'], razorpay: ['Razorpay', 'Mostly for accounts in India'] };
function Gateways() {
  const { data } = useApi('/api/admin/money');
  if (!data) return null;
  return (
    <Panel title="Online payments"><div className="panel-body stack" style={{ gap: 14 }}>
      <ul className="ad-gate">{data.gateways.map((g) => <li key={g.id}>
        <div className="ad-line"><div><b>{GATE[g.id][0]}</b><small>{GATE[g.id][1]}</small></div><State s={g.ready ? 'active' : 'ended'} words={{ active: g.test ? 'Test mode' : 'Connected', ended: 'Not connected' }} /></div>
        {!g.ready && <span className="mk-small">Add to the .env file on the server: <code>{g.missing.join(', ')}</code></span>}
        <span className="mk-small">Webhook address: <code>{g.webhook}</code></span>
      </li>)}</ul>
      <p className="mk-small">Connected payments open the campaign by themselves. Payouts to clippers are still sent by you.</p>
    </div></Panel>
  );
}

function MailPanel() {
  const { data } = useApi('/api/admin/mail');
  const [act, busy] = useAct();
  const { push } = useToast();
  if (!data) return null;
  const test = async () => { const out = await act('/api/admin/mail/test', 'POST'); if (out) push(`Sent to ${out.to}`); };
  return (
    <Panel title="Email" side={<State s={data.ready ? 'active' : 'ended'} words={{ active: 'Connected', ended: 'Not connected' }} />}><div className="panel-body stack" style={{ gap: 14 }}>
      {data.ready ? <div><button type="button" className="btn btn-secondary" disabled={busy} onClick={test}><Mail size={16} />Send me a test email</button></div>
        : <><p className="mk-small">Until this is connected, people cannot reset a forgotten password by themselves.</p><span className="mk-small">Add to the .env file on the server: <code>{data.missing.join(', ')}</code></span></>}
    </div></Panel>
  );
}

function SettingsForms({ s: start, locked, save, busy }) {
  const [s, setS] = useState(start);
  const f = (k) => ({ value: s[k], onChange: (e) => setS({ ...s, [k]: e.target.value }) });
  const ways = s.payMethods;
  const way = (i, k, v) => setS({ ...s, payMethods: ways.map((w, n) => (n === i ? { ...w, [k]: v } : w)) });
  const kept = Math.round(100 * (Number(s.feePercent) || 0)) / 100;
  const submit = (keys, msg) => (e) => { e.preventDefault(); save(Object.fromEntries(keys.map((k) => [k, s[k]])), msg); };
  return <>
    <Panel title="Your fee and limits"><form className="panel-body stack" style={{ gap: 16 }} onSubmit={submit(['feePercent', 'minBudget', 'minPayout'], 'Saved')}>
      <div className="grid-3"><Field id="s-fee" label="Your fee (%)" type="number" inputMode="decimal" min="0" max="90" step="0.01" required {...f('feePercent')} /><Field id="s-budget" label="Smallest budget ($)" type="number" inputMode="decimal" min="1" step="0.01" required {...f('minBudget')} /><Field id="s-payout" label="Smallest payout ($)" type="number" inputMode="decimal" min="0.01" step="0.01" required {...f('minPayout')} /></div>
      <div className="mk-reach">When a creator pays $100, you keep <b>{money(kept)}</b> and clippers get <b>{money(100 - kept)}</b></div>
      <p className="mk-small">A new fee counts for new payments only.</p>
      <div><button className="btn btn-primary" disabled={busy}>Save</button></div>
    </form></Panel>
    <Gateways />
    <MailPanel />
    <Panel title="Other ways to pay"><form className="panel-body stack" style={{ gap: 16 }} onSubmit={submit(['payMethods'], 'Ways to pay saved')}>
      {ways.map((w, i) => <fieldset className="ad-way" key={i}><div className="grid-2"><Field id={`w-n${i}`} label="Name" required maxLength={60} placeholder="Bank transfer, PayPal, Stripe" value={w.name} onChange={(e) => way(i, 'name', e.target.value)} /><Field id={`w-l${i}`} label="Payment link (optional)" placeholder="https://" value={w.link} onChange={(e) => way(i, 'link', e.target.value)} /></div>
        <Field id={`w-d${i}`} label="What the creator needs to know"><textarea id={`w-d${i}`} className="textarea" rows={3} maxLength={600} placeholder="Account name and number, or the email to send to" value={w.details} onChange={(e) => way(i, 'details', e.target.value)} /></Field>
        <div><button type="button" className="btn btn-secondary btn-sm" onClick={() => setS({ ...s, payMethods: ways.filter((_, n) => n !== i) })}><Trash2 size={15} />Remove</button></div></fieldset>)}
      <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}><button type="button" className="btn btn-secondary" disabled={ways.length >= 10} onClick={() => setS({ ...s, payMethods: [...ways, { name: '', details: '', link: '' }] })}><Plus size={16} />Add a way to pay</button><button className="btn btn-primary" disabled={busy}>Save ways to pay</button></div>
    </form></Panel>
    <Panel title="Name and contact"><form className="panel-body stack" style={{ gap: 16 }} onSubmit={submit(['brand', 'logo', 'icon', 'supportEmail', 'signups'], 'Saved')}>
      <div className="grid-2"><Field id="s-brand" label="Name of the site" maxLength={30} required {...f('brand')} /><Field id="s-mail" label="Support email" type="email" {...f('supportEmail')} /></div>
      <div className="field"><label>Logo</label><div className="row" style={{ gap: 8 }}><FilePick label="Upload logo" value={s.logo} set={(logo) => setS((x) => ({ ...x, logo }))} />{s.logo && <button type="button" className="btn btn-secondary btn-sm" onClick={() => setS({ ...s, logo: '' })}>Use the normal logo</button>}</div></div>
      <div className="field"><label>Browser icon</label><div className="row" style={{ gap: 8 }}><FilePick label="Upload icon" value={s.icon} set={(icon) => setS((x) => ({ ...x, icon }))} />{s.icon && <button type="button" className="btn btn-secondary btn-sm" onClick={() => setS({ ...s, icon: '' })}>Use the normal icon</button>}</div><span className="mk-small">The small picture in the browser tab. Use a square one.</span></div>
      {locked ? <p className="mk-small">Sign ups are turned off in the server settings.</p> : <Toggle label="New people can sign up" on={s.signups} set={(signups) => setS({ ...s, signups })} />}
      <div><button className="btn btn-primary" disabled={busy}>Save</button></div>
    </form></Panel>
    <Panel title="Google and shared links"><form className="panel-body stack" style={{ gap: 16 }} onSubmit={submit(['tagline', 'description', 'shareImage'], 'Saved')}>
      <Field id="s-tag" label="Title after the site name" maxLength={70} placeholder="Get paid to clip videos" {...f('tagline')} />
      <Field id="s-desc" label="Short text about the site"><textarea id="s-desc" className="textarea" rows={2} maxLength={200} {...f('description')} /></Field>
      <div className="field"><label>Picture for shared links</label><div className="row" style={{ gap: 8 }}><FilePick label="Upload picture" value={s.shareImage} set={(shareImage) => setS((x) => ({ ...x, shareImage }))} />{s.shareImage && <button type="button" className="btn btn-secondary btn-sm" onClick={() => setS({ ...s, shareImage: '' })}>Remove</button>}</div></div>
      <div><button className="btn btn-primary" disabled={busy}>Save</button></div>
    </form></Panel>
    <Panel title="Social links"><form className="panel-body stack" style={{ gap: 16 }} onSubmit={submit(['social'], 'Social links saved')}>
      <div className="grid-2">{SOCIAL.map(([k, label]) => <Field key={k} id={`so-${k}`} label={label} placeholder="https://" value={s.social[k]} onChange={(e) => setS({ ...s, social: { ...s.social, [k]: e.target.value } })} />)}</div>
      <div><button className="btn btn-primary" disabled={busy}>Save social links</button></div>
    </form></Panel>
    <Panel title="Terms and privacy"><form className="panel-body stack" style={{ gap: 16 }} onSubmit={submit(['terms', 'privacy'], 'Saved')}>
      <Field id="s-terms" label="Terms"><textarea id="s-terms" className="textarea" rows={6} maxLength={60000} {...f('terms')} /></Field>
      <Field id="s-priv" label="Privacy"><textarea id="s-priv" className="textarea" rows={6} maxLength={60000} {...f('privacy')} /></Field>
      <p className="mk-small">Each page shows up on the site once you write it. Start a line with # to make it a heading.</p>
      <div><button className="btn btn-primary" disabled={busy}>Save</button></div>
    </form></Panel>
  </>;
}
export function AdminSettingsPage() {
  const { data, error, save, busy } = useSettings();
  if (!data) return <Wait error={error} />;
  return <div className="stack ad-form" style={{ gap: 20 }}><SettingsForms s={data.settings} locked={data.signupsLocked} save={save} busy={busy} /></div>;
}

/* ---------------- Support ---------------- */
export function AdminSupportPage() {
  const { data, error, load } = useApi('/api/admin/support');
  const [act, busy] = useAct(load);
  if (!data) return <Wait error={error} />;
  const list = (items, text) => (items.length ? <ul className="mk-subs">{items.map((m) => (
    <li className="mk-sub ad-msg" key={m.id}>
      <div className="ad-line"><span><b>{m.name}</b> <a href={`mailto:${m.email}`}>{m.email}</a></span><small>{formatDate(m.createdAt)}</small></div>
      <p>{m.message}</p>
      <div className="row" style={{ gap: 8 }}><a className="btn btn-primary btn-sm" href={`mailto:${m.email}?subject=${encodeURIComponent(`${site.brand} support`)}`}><Mail size={15} />Answer</a><button className="btn btn-secondary btn-sm" disabled={busy} onClick={() => act(`/api/admin/support/${m.id}`, 'PATCH', { done: !m.done })}>{m.done ? 'Open again' : 'Done'}</button></div>
    </li>))}</ul> : <Empty Icon={LifeBuoy} text={text} />);
  return <div className="stack" style={{ gap: 20 }}><Panel title="To answer">{list(data.items.filter((m) => !m.done), 'No messages to answer')}</Panel><Panel title="Answered">{list(data.items.filter((m) => m.done), 'Nothing here yet')}</Panel></div>;
}
