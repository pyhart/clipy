import React, { useState } from 'react';
import { Link, Navigate, Outlet, useParams } from 'react-router-dom';
import { Check, ChevronRight, ImagePlus, LifeBuoy, Mail, Megaphone, PenLine, Plus, Search, Undo2, Users, Wallet } from 'lucide-react';
import { apiRequest } from '../lib/api.js';
import { formatDate, money, views } from '../lib/format.js';
import { MoneyChart } from '../components/MoneyChart.jsx';
import { Pair, Tiles } from '../components/Tiles.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { site } from '../editable/site.js';
import { CAMPAIGN_STATE, CampaignCard, Empty, Kpis, useApi } from './MarketPages.jsx';

export const AdminOnly = () => (useAuth().user?.role === 'admin' ? <Outlet context={{}} /> : <Navigate to="/app" replace />);

export const Wait = ({ error }) => <p className="mk-note" role={error ? 'alert' : undefined}>{error || 'Loading...'}</p>;
export const Field = ({ id, label, children, ...rest }) => <div className="field"><label htmlFor={id}>{label}</label>{children || <input id={id} className="input" {...rest} />}</div>;
export const Panel = ({ title, side, children }) => <section className="panel"><div className="panel-head"><h2>{title}</h2>{side}</div>{children}</section>;
export const Toggle = ({ label, on, set }) => <label className="bo-toggle"><input type="checkbox" role="switch" checked={on} onChange={(e) => set(e.target.checked)} /><i />{label}</label>;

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
    <div className="bo-file">{value && (video ? <video src={value} muted loop autoPlay playsInline /> : <img src={value} alt="" />)}
      <label className="btn btn-secondary btn-sm"><ImagePlus size={16} />{busy ? 'Uploading...' : label}<input type="file" accept={accept} disabled={busy} onChange={pick} /></label></div>
  );
}
/* ---------------- Home ---------------- */
export function AdminHome({ Hello }) {
  const { user } = useAuth();
  const { data: m, error } = useApi('/api/admin/money');
  const { data: log } = useApi('/api/admin/log');
  if (!m) return <Wait error={error} />;
  const todo = [
    [!m.ready, 'Add at least one way for creators to pay you', '/app/admin/money/ways', 'Add it'],
    [m.deposits.length, `${m.deposits.length} ${m.deposits.length === 1 ? 'payment' : 'payments'} to confirm`, '/app/admin/money/payments', 'Open'],
    [m.payouts.length, `${m.payouts.length} ${m.payouts.length === 1 ? 'payout' : 'payouts'} to send`, '/app/admin/money/payouts', 'Open'],
    [m.refunds.length, `${m.refunds.length} unused ${m.refunds.length === 1 ? 'budget' : 'budgets'} to send back`, '/app/admin/money/refunds', 'Open'],
    [m.waiting.length, `Clips waited 3 days for an answer in ${m.waiting.length} ${m.waiting.length === 1 ? 'campaign' : 'campaigns'}`, '/app/admin/money/waiting', 'Open']
  ].filter(([on]) => on);
  return (
    <div className="stack" style={{ gap: 22 }}>
      <Hello name={user.name}><Link className="btn btn-white" to="/app/admin/money"><Wallet size={18} />Money</Link><Link className="btn btn-deep" to="/app/admin/site"><PenLine size={18} />Edit site</Link></Hello>
      <Kpis items={[['Money you hold', money(m.totals.holding)], ['Owed to clippers', money(m.totals.owed)], ['Your fees', money(m.totals.fees)], ['Paid in by creators', money(m.totals.received)]]} />
      <Pair><Panel title="To do">{todo.length ? <ul className="mk-subs">{todo.map(([, text, to, cta]) => <li className="mk-sub bo-line" key={text}><b>{text}</b><Link className="btn btn-primary btn-sm" to={to}>{cta}</Link></li>)}</ul> : <Empty Icon={Check} text="All done for now" />}</Panel>
      <Panel title="What admins did">{log?.items.length ? <ul className="mk-subs bo-log">{log.items.slice(0, 6).map((l) => <li className="mk-sub bo-line" key={l.id}><span><b>{l.who}</b> {l.action}</span><small>{formatDate(l.createdAt)}</small></li>)}</ul> : <Empty Icon={Users} text="Nothing yet" />}</Panel></Pair>
      <MoneyChart weeks={m.weeks} />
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
      <div className="bo-line"><div>{meta}</div><strong className="bo-amount">{money(item.amount)}</strong></div>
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
const History = ({ items }) => (items.length ? <ul className="mk-subs">{items.map((h, i) => <li className="mk-sub bo-line" key={i}><div><b>{KIND[h.kind]}, {h.name}</b><small>{formatDate(h.at)}, {h.reference || 'no reference'}</small></div><div className="bo-right"><b>{money(h.amount)}</b><small>{DONE[h.status]}{h.fee > 0 && `, fee ${money(h.fee)}`}</small></div></li>)}</ul> : <Empty Icon={Wallet} text="No money has moved yet" />);

export function AdminMoneyPage() {
  const { data: m, error } = useApi('/api/admin/money');
  const { data: set } = useApi('/api/admin/settings');
  if (!m) return <Wait error={error} />;
  const t = m.totals;
  const todo = (list, to, none) => ({ to: `/app/admin/money/${to}`, info: list.length ? `${list.length} to do` : none, hot: list.length > 0 });
  const ways = (set?.settings.payMethods.length || 0) + m.gateways.filter((g) => g.ready).length;
  return (
    <div className="stack" style={{ gap: 20 }}>
      {!m.ready && <div className="mk-alert"><Wallet size={20} /><span>Creators have no way to pay you yet.</span><Link className="btn btn-primary btn-sm" to="/app/admin/money/ways">Add a way to pay</Link></div>}
      <Kpis items={[['Money you hold', money(t.holding)], ['Owed to clippers', money(t.owed)], ['Your fees', money(t.fees)], ['Paid in', money(t.received)], ['Paid to clippers', money(t.paidOut)], ['Sent back', money(t.refunded)]]} />
      <Tiles label="To do" items={[todo(m.deposits, 'payments', 'Nothing to confirm'), todo(m.payouts, 'payouts', 'Nothing to send'), todo(m.refunds, 'refunds', 'Nothing to send back'), todo(m.waiting, 'waiting', 'Nothing is waiting')]} />
      <Tiles label="Set up" items={[{ to: '/app/admin/money/ways', info: !set ? '...' : ways ? `${ways} ready` : 'None yet' }, { to: '/app/admin/money/fee', info: set ? `You keep ${set.settings.feePercent}%` : '...' }, { to: '/app/admin/money/history', info: 'Every payment in and out' }]} />
      <Panel title="Latest" side={m.history.length > 5 && <Link className="btn btn-ghost btn-sm" to="/app/admin/money/history">View all<ChevronRight size={15} /></Link>}><History items={m.history.slice(0, 5)} /></Panel>
    </div>
  );
}

/* One kind of money work on its own page. */
const moneyPage = (key, Icon, none, Row) => function MoneyWork() {
  const { data: m, error, load } = useApi('/api/admin/money');
  const [act, busy] = useAct(load);
  if (!m) return <Wait error={error} />;
  return <div className="panel">{m[key].length ? <ul className="mk-subs">{m[key].map((x) => <Row key={x.id} x={x} act={act} busy={busy} />)}</ul> : <Empty Icon={Icon} text={none}><Link className="btn btn-secondary btn-sm" to="/app/admin/money">Back to Money</Link></Empty>}</div>;
};
export const PaymentsPage = moneyPage('deposits', Check, 'No payments to confirm', ({ x: d, act, busy }) => (
  <Handle item={d} busy={busy} yes="Money arrived" no="Cancel payment" fields={[{ k: 'amount', label: 'Amount that arrived ($)', value: d.amount, min: 1 }, { k: 'feePercent', label: 'Your fee (%)', value: d.feePercent, min: 0, max: 90 }]}
    meta={<><b><Link to={`/app/campaigns/${d.campaignId}`}>{d.campaign}</Link></b><small>{d.name}, {d.email}</small><small>Code <b className="bo-code">{d.code}</b> from {formatDate(d.createdAt)}</small></>}
    run={(mode, v) => act(`/api/admin/deposits/${d.id}`, 'POST', mode === 'yes' ? { status: 'done', ...v, feePercent: Number(v.feePercent) } : { status: 'cancelled', reference: v.reference }, mode === 'yes' ? 'Confirmed. The budget is ready' : 'Payment cancelled')} />
));
export const PayoutsPage = moneyPage('payouts', Check, 'No payouts to send', ({ x: p, act, busy }) => (
  <Handle item={p} busy={busy} yes="I sent it" no="Refuse" meta={<><b>{p.name}</b><small>{p.email}</small><small>Send to <b className="bo-code">{p.payTo}</b></small></>}
    run={(mode, v) => act(`/api/admin/payouts/${p.id}`, 'POST', { status: mode === 'yes' ? 'paid' : 'rejected', reference: v.reference }, mode === 'yes' ? 'Marked as sent' : 'The money is back in their balance')} />
));
export const RefundsPage = moneyPage('refunds', Undo2, 'No budgets to send back', ({ x: r, act, busy }) => (
  <Handle item={r} busy={busy} yes="I sent it back" meta={<><b><Link to={`/app/campaigns/${r.id}`}>{r.campaign}</Link></b><small>{r.name}</small></>} run={(_, v) => act(`/api/admin/campaigns/${r.id}/refund`, 'POST', { reference: v.reference }, 'Marked as sent back')} />
));
export const WaitingPage = moneyPage('waiting', Check, 'No clip has waited more than 3 days', ({ x: w }) => (
  <li className="mk-sub bo-line"><div><b>{w.campaign}</b><small>{w.name}, {w.pending} waiting</small></div><Link className="btn btn-primary btn-sm" to={`/app/campaigns/${w.id}`}>Check clips</Link></li>
));
export function MoneyHistoryPage() {
  const { data: m, error } = useApi('/api/admin/money');
  return m ? <div className="panel"><History items={m.history} /></div> : <Wait error={error} />;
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
      <div className="bo-acts"><Link className="btn btn-primary" to="/app/campaigns/new"><Plus size={17} />New campaign</Link><Link className="btn btn-secondary" to="/app/my-campaigns"><Megaphone size={17} />My campaigns</Link><Link className="btn btn-secondary" to="/app/campaigns"><Search size={17} />Find campaigns</Link><Link className="btn btn-secondary" to="/app/earnings"><Wallet size={17} />My earnings</Link></div>
      <Find q={q} setQ={setQ} label="Search campaigns or creators"><select className="select" aria-label="Status" value={s} onChange={(e) => setS(e.target.value)}><option value="">All</option>{Object.entries(CAMPAIGN_STATE).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></Find>
      {list.length ? <div className="mk-grid">{list.map((c) => <CampaignCard key={c.id} c={c} cta="Open" />)}</div> : <div className="panel"><Empty Icon={Megaphone} text="No campaigns here" /></div>}
    </div>
  );
}

const Avatar = ({ u }) => <span className="bo-av" aria-hidden="true">{u.name.slice(0, 2).toUpperCase()}</span>;
const Tags = ({ u }) => <>{u.role === 'admin' && <span className="bo-tag">Admin</span>}{u.suspended && <span className="bo-tag red">Blocked</span>}</>;
const DOES = { clipper: 'Clipper', creator: 'Creator' };
export function AdminPeoplePage() {
  const { data, error } = useApi('/api/admin/users');
  const [q, setQ] = useState('');
  const [type, setType] = useState('');
  if (!data) return <Wait error={error} />;
  const list = data.users.filter((u) => (!type || (type === 'admin' ? u.role === 'admin' : type === 'blocked' ? u.suspended : u.accountType === type)) && `${u.name} ${u.email}`.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <div className="stack" style={{ gap: 18 }}>
      <Find q={q} setQ={setQ} label="Search by name or email"><select className="select" aria-label="Who to show" value={type} onChange={(e) => setType(e.target.value)}><option value="">Everyone</option><option value="clipper">Clippers</option><option value="creator">Creators</option><option value="admin">Admins</option><option value="blocked">Blocked</option></select></Find>
      <Panel title={`${views(data.users.length)} ${data.users.length === 1 ? 'person' : 'people'}`}><ul className="mk-subs">{list.map((u) => (
        <li key={u.id}><Link className="bo-person" to={`/app/admin/people/${u.id}`}>
          <Avatar u={u} /><span className="who"><b>{u.name}<Tags u={u} /></b><small>{u.email}</small></span>
          <span className="cell">{DOES[u.accountType]}</span><span className="cell">{u.campaigns} {u.campaigns === 1 ? 'campaign' : 'campaigns'}</span><span className="cell">{u.clips} {u.clips === 1 ? 'clip' : 'clips'}</span><span className="cell">{money(u.earned)} earned</span><span className="cell">{formatDate(u.createdAt)}</span><ChevronRight size={18} />
        </Link></li>
      ))}</ul>{!list.length && <Empty Icon={Users} text="Nobody matches" />}</Panel>
    </div>
  );
}

const Do = ({ title, text, children }) => <li className="mk-sub bo-line"><div><b>{title}</b><small>{text}</small></div>{children}</li>;
export function AdminPersonPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { data, error, load } = useApi('/api/admin/users');
  const [act, busy] = useAct(load);
  const [secret, setSecret] = useState('');
  if (!data) return <Wait error={error} />;
  const u = data.users.find((x) => x.id === id);
  if (!u) return <div className="panel"><Empty Icon={Users} text="This person was not found"><Link className="btn btn-primary btn-sm" to="/app/admin/people">Back to People</Link></Empty></div>;
  const change = (body, msg, ask) => (!ask || window.confirm(ask)) && act(`/api/admin/users/${u.id}`, 'PATCH', body, msg);
  const reset = async () => {
    if (!window.confirm(`Make a new password for ${u.email}? The old one stops working.`)) return;
    const out = await act(`/api/admin/users/${u.id}/password`, 'POST');
    if (out) setSecret(out.password);
  };
  const boss = u.role === 'admin';
  return (
    <div className="stack" style={{ gap: 20 }}>
      <section className="panel bo-who"><Avatar u={u} /><div><h2>{u.name}<Tags u={u} /></h2><a href={`mailto:${u.email}`}>{u.email}</a></div></section>
      <Kpis items={[['Earned', money(u.earned)], ['Clips sent', views(u.clips)], ['Campaigns', views(u.campaigns)], ['Joined', formatDate(u.createdAt)]]} />
      {u.id === user.id ? <div className="panel"><Empty Icon={Users} text="This is you"><Link className="btn btn-primary btn-sm" to="/app/settings">Open my settings</Link></Empty></div> : <Pair>
        <Panel title="Account"><ul className="mk-subs">
          <Do title="What they do" text="This picks the dashboard they see"><select className="select bo-pick" aria-label="What they do" value={u.accountType} disabled={busy} onChange={(e) => change({ accountType: e.target.value }, 'Changed')}><option value="clipper">Clipper</option><option value="creator">Creator</option></select></Do>
          <Do title="Admin" text={boss ? 'They control money, people and the site' : 'They cannot open the admin pages'}><button className="btn btn-secondary btn-sm" disabled={busy} onClick={() => change({ role: boss ? 'user' : 'admin' }, 'Changed', boss ? `Remove ${u.name} as admin?` : `Make ${u.name} an admin? They will control money, people and the site.`)}>{boss ? 'Remove admin' : 'Make admin'}</button></Do>
        </ul></Panel>
        <Panel title="Login"><ul className="mk-subs">
          <Do title="Password" text="Use this when they cannot log in"><button className="btn btn-secondary btn-sm" disabled={busy} onClick={reset}>New password</button></Do>
          {secret && <li className="mk-sub"><div className="mk-alert"><span>New password: <b className="bo-code">{secret}</b></span><button className="btn btn-secondary btn-sm" onClick={() => setSecret('')}>Hide</button></div></li>}
          {u.twoStep && <Do title="Two step login" text="Use this when they lost their phone"><button className="btn btn-secondary btn-sm" disabled={busy} onClick={() => window.confirm(`Turn off two step login for ${u.email}? Only do this when you are sure it is really them.`) && act(`/api/admin/users/${u.id}/two-step-off`, 'POST', undefined, 'Turned off')}>Turn off</button></Do>}
          <Do title={u.suspended ? 'Blocked' : 'Block'} text={u.suspended ? 'They cannot log in' : 'They are signed out and cannot log in'}><button className={`btn btn-sm ${u.suspended ? 'btn-secondary' : 'btn-danger'}`} disabled={busy} onClick={() => change({ suspended: !u.suspended }, u.suspended ? 'Unblocked' : 'Blocked', u.suspended ? '' : `Block ${u.name}? They are signed out at once.`)}>{u.suspended ? 'Unblock' : 'Block'}</button></Do>
        </ul></Panel>
      </Pair>}
    </div>
  );
}

/* ---------------- Support ---------------- */
export function AdminSupportPage() {
  const { data, error, load } = useApi('/api/admin/support');
  const [act, busy] = useAct(load);
  const [done, setDone] = useState(false);
  if (!data) return <Wait error={error} />;
  const list = data.items.filter((m) => Boolean(m.done) === done);
  const n = data.items.filter((m) => !m.done).length;
  return (
    <div className="stack" style={{ gap: 18 }}>
      <div className="se-seg bo-seg" role="group" aria-label="Messages"><button type="button" aria-pressed={!done} onClick={() => setDone(false)}>To answer{n > 0 && ` (${n})`}</button><button type="button" aria-pressed={done} onClick={() => setDone(true)}>Answered</button></div>
      {list.length ? <div className="bo-cards">{list.map((m) => (
        <article className="panel bo-msg" key={m.id}>
          <div className="bo-line"><span><b>{m.name}</b> <a href={`mailto:${m.email}`}>{m.email}</a></span><small>{formatDate(m.createdAt)}</small></div>
          <p>{m.message}</p>
          <div className="row" style={{ gap: 8 }}><a className="btn btn-primary btn-sm" href={`mailto:${m.email}?subject=${encodeURIComponent(`${site.brand} support`)}`}><Mail size={15} />Answer</a><button className="btn btn-secondary btn-sm" disabled={busy} onClick={() => act(`/api/admin/support/${m.id}`, 'PATCH', { done: !m.done })}>{m.done ? 'Open again' : 'Done'}</button></div>
        </article>))}</div> : <div className="panel"><Empty Icon={LifeBuoy} text={done ? 'Nothing here yet' : 'No messages to answer'} /></div>}
    </div>
  );
}
