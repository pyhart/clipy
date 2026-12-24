import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowRight, Copy, CreditCard, ExternalLink, Image as ImageIcon, Megaphone, Paperclip, Plus, Search, Wallet, X } from 'lucide-react';
import { apiRequest, uploadAsset } from '../lib/api.js';
import { formatDate, money, timeAgo, views } from '../lib/format.js';
import { PLATFORMS, platform } from '../data/site.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { Pair } from '../components/Tiles.jsx';
import { Avatar } from '../components/Avatar.jsx';
import { site } from '../editable/site.js';

const CATEGORIES = ['Podcast', 'Gaming', 'Music', 'Business', 'Comedy', 'Sports', 'Education', 'Other'];
const CLIP_STATE = { pending: 'Waiting for review', approved: 'Approved', rejected: 'Not accepted' };
export const CAMPAIGN_STATE = { unpaid: 'Waiting for payment', active: 'Open', paused: 'Paused', ended: 'Ended' };
export const State = ({ s, words = CLIP_STATE }) => <span className={`mk-state ${s}`}><i />{words[s]}</span>;

/* Loads one endpoint and gives back a reload function. */
export function useApi(url) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const load = useCallback(() => apiRequest(url).then((d) => { setData(d); setError(''); }, (e) => setError(e.message)), [url]);
  useEffect(() => { setData(null); load(); }, [load]);
  return { data, error, load };
}

export function Kpis({ items }) {
  return <div className={`kpi-grid k${items.length}`} style={{ marginBottom: 0 }}>{items.map(([label, value]) => <div className="kpi-card" key={label}><span className="kpi-label">{label}</span><span className="kpi-value">{value}</span></div>)}</div>;
}
export const Empty = ({ Icon, text, children }) => <div className="empty-box"><Icon size={28} strokeWidth={1.5} /><div>{text}</div>{children}</div>;
export const Apps = ({ list }) => <span className="mk-apps">{list.map((p) => <img key={p} src={platform(p)?.icon} alt={platform(p)?.name || p} title={platform(p)?.name || p} />)}</span>;

function Budget({ c }) {
  const used = c.budget ? Math.min(100, (c.spent / c.budget) * 100) : 0;
  return <div className="mk-budget"><div><span>{money(c.spent)} earned</span><span>{money(c.budget)} budget</span></div><span><i style={{ width: `${used}%` }} /></span></div>;
}

export function CampaignCard({ c, to, cta }) {
  const own = c.mine || c.due !== undefined;
  return (
    <Link className="mk-card" to={to || `/app/campaigns/${c.id}`}>
      {c.image && <img className="mk-card-img" src={c.image} alt="" loading="lazy" />}
      <div className="mk-card-top"><span className="mk-cat">{c.category}</span>{own ? <State s={c.status} words={CAMPAIGN_STATE} /> : <Apps list={c.platforms} />}</div>
      {!c.mine && <div className="mk-by"><Avatar name={c.creator} src={c.creatorAvatar} color={c.creatorColor} size={28} /><span className="mk-by-who"><b>{c.creator}</b>{c.createdAt && <small>{timeAgo(c.createdAt)}</small>}</span></div>}
      <h3>{c.title}</h3>
      <p className="mk-rate"><b>{money(c.rate)}</b> per 1,000 views</p>
      <Budget c={c} />
      <strong>{own && c.status === 'unpaid' ? (c.mine ? 'Pay to open it' : 'Open') : own && c.pending ? `${c.pending} to review` : cta || 'View campaign'} <ArrowRight size={16} /></strong>
    </Link>
  );
}

/* Shared by the public page and the dashboard. */
export function CampaignBrowser({ to }) {
  const { data, error } = useApi('/api/campaigns');
  const [q, setQ] = useState('');
  const [app, setApp] = useState('');
  const [sort, setSort] = useState('new');
  const all = data?.campaigns || [];
  const term = q.trim().toLowerCase();
  const list = all
    .filter((c) => (!app || c.platforms.includes(app)) && (!term || `${c.title} ${c.creator} ${c.category} ${c.brief}`.toLowerCase().includes(term)))
    .sort((a, b) => (sort === 'pay' ? b.rate - a.rate : sort === 'left' ? (b.budget - b.spent) - (a.budget - a.spent) : b.createdAt - a.createdAt));
  if (error) return <p className="mk-note" role="alert">{error}</p>;
  if (!data) return <p className="mk-note">Loading campaigns...</p>;
  return (
    <div className="stack" style={{ gap: 18 }}>
      {all.length > 0 && (
        <div className="mk-filter">
          <label><Search size={17} /><input className="input" type="search" placeholder="Search campaigns" aria-label="Search campaigns" value={q} onChange={(e) => setQ(e.target.value)} /></label>
          <select className="select" aria-label="App" value={app} onChange={(e) => setApp(e.target.value)}><option value="">All apps</option>{PLATFORMS.map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}</select>
          <select className="select" aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value)}><option value="new">Newest</option><option value="pay">Best pay</option><option value="left">Most budget left</option></select>
        </div>
      )}
      {list.length ? <div className="mk-grid">{list.map((c) => <CampaignCard key={c.id} c={c} to={to?.(c)} />)}</div>
        : <div className="panel"><Empty Icon={Megaphone} text={all.length ? 'Nothing matches your search' : 'No open campaigns right now'} /></div>}
    </div>
  );
}

export const FindCampaignsPage = () => <CampaignBrowser />;

export function MyCampaignsPage() {
  const { user } = useAuth();
  const { data, error } = useApi('/api/my/campaigns');
  const list = data?.campaigns || [];
  if (error) return <p className="mk-note" role="alert">{error}</p>;
  if (!data) return <p className="mk-note">Loading campaigns...</p>;
  return (
    <div className="stack" style={{ gap: 18 }}>
      <div className={user?.role === 'admin' ? '' : 'small-only'}><Link className="btn btn-primary" to="/app/campaigns/new"><Plus size={17} />New campaign</Link></div>
      {list.length ? <div className="mk-grid">{list.map((c) => <CampaignCard key={c.id} c={c} cta="Open" />)}</div>
        : <div className="panel"><Empty Icon={Megaphone} text="You have no campaigns yet" /></div>}
    </div>
  );
}

const BLANK = { title: '', brief: '', sourceUrl: '', category: 'Podcast', platforms: ['tiktok', 'instagram', 'youtube'], rate: '', budget: '', maxPayout: '', minViews: '', image: '', files: [] };

/* Pick one cover picture for the campaign. It is uploaded at once and only its address is kept. */
function CoverPick({ value, set }) {
  const { push } = useToast();
  const [busy, setBusy] = useState(false);
  const pick = async (e) => {
    const file = e.target.files?.[0]; e.target.value = '';
    if (!file) return;
    setBusy(true);
    try { set((await uploadAsset(file)).url); } catch (err) { push(err.message, 'error'); }
    setBusy(false);
  };
  return (
    <div className="field"><label>Cover picture (optional)</label>
      <div className="mk-cover">
        {value ? <img src={value} alt="" /> : <div className="mk-cover-empty"><ImageIcon size={26} /><span>No picture yet</span></div>}
        <div className="row-wrap">
          <label className="btn btn-secondary btn-sm">{busy ? 'Uploading...' : value ? 'Change picture' : 'Upload picture'}<input type="file" accept="image/*" hidden onChange={pick} disabled={busy} /></label>
          {value && <button type="button" className="btn btn-secondary btn-sm" onClick={() => set('')} disabled={busy}>Remove</button>}
        </div>
      </div>
    </div>
  );
}
/* Extra files for clippers: a brand kit, a logo, example clips or longer rules. */
function FilesPick({ list, set }) {
  const { push } = useToast();
  const [busy, setBusy] = useState(false);
  const add = async (e) => {
    const file = e.target.files?.[0]; e.target.value = '';
    if (!file) return;
    if (list.length >= 8) { push('You can add up to 8 files', 'error'); return; }
    setBusy(true);
    try { const { url, name } = await uploadAsset(file); set([...list, { name: name || file.name, url }]); } catch (err) { push(err.message, 'error'); }
    setBusy(false);
  };
  return (
    <div className="field"><label>Files for clippers (optional)</label>
      {list.length > 0 && <ul className="mk-files">{list.map((x, i) => (
        <li key={x.url}><Paperclip size={15} /><a href={x.url} target="_blank" rel="noreferrer">{x.name || 'File'}</a><button type="button" aria-label={`Remove ${x.name || 'file'}`} onClick={() => set(list.filter((_, n) => n !== i))}><X size={15} /></button></li>
      ))}</ul>}
      <label className="btn btn-secondary btn-sm">{busy ? 'Uploading...' : 'Add a file'}<input type="file" accept="image/*,application/pdf" hidden onChange={add} disabled={busy} /></label>
      <span className="mk-small">A brand kit, a logo, example clips or longer rules. Pictures or PDF, up to 8.</span>
    </div>
  );
}
export function CampaignFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { push } = useToast();
  const [f, setF] = useState(id ? null : BLANK);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!id) { setF(BLANK); return; }
    apiRequest(`/api/campaigns/${id}`).then(({ campaign: c, review }) => {
      if (!review) navigate(`/app/campaigns/${id}`, { replace: true });
      else setF({ ...c, maxPayout: c.maxPayout || '', minViews: c.minViews || '' });
    }, (e) => setError(e.message));
  }, [id, navigate]);
  if (!f) return <p className="mk-note" role="alert">{error || 'Loading...'}</p>;

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const put = (k, v) => setF((x) => ({ ...x, [k]: typeof v === 'function' ? v(x[k]) : v }));
  const toggle = (p) => setF({ ...f, platforms: f.platforms.includes(p) ? f.platforms.filter((x) => x !== p) : [...f.platforms, p] });
  const forClippers = (Number(f.budget) || 0) * (id ? 1 : 1 - site.feePercent / 100);
  const reach = Number(f.rate) > 0 && forClippers > 0 ? Math.floor((forClippers / Number(f.rate)) * 1000) : 0;
  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    const { title, brief, sourceUrl, category, platforms, rate, budget } = f;
    try {
      const { campaign } = await apiRequest(id ? `/api/campaigns/${id}` : '/api/campaigns', { method: id ? 'PATCH' : 'POST', body: { title, brief, sourceUrl, category, platforms, rate, ...(!id && { budget }), maxPayout: Number(f.maxPayout) || 0, minViews: Number(f.minViews) || 0, image: f.image, files: f.files } });
      push(id ? 'Campaign saved' : 'Saved. Now pay the budget to open it');
      navigate(`/app/campaigns/${campaign.id}`);
    } catch (err) { setError(err.message); setBusy(false); }
  };
  const num = (k, label, extra) => <div className="field"><label htmlFor={`c-${k}`}>{label}</label><input id={`c-${k}`} className="input" type="number" inputMode="decimal" value={f[k]} onChange={set(k)} {...extra} /></div>;

  return (
    <form className="pair lead" onSubmit={save}>
      <section className="panel"><div className="panel-head"><h2>Your campaign</h2></div><div className="panel-body stack" style={{ gap: 20 }}>
        <div className="field"><label htmlFor="c-title">Campaign title</label><input id="c-title" className="input" required maxLength={90} placeholder="Clip the best moments of my podcast" value={f.title} onChange={set('title')} /></div>
        <div className="grid-2">
          <div className="field"><label htmlFor="c-url">Link to your videos</label><input id="c-url" className="input" type="url" required placeholder="https://youtube.com/@you" value={f.sourceUrl} onChange={set('sourceUrl')} /></div>
          <div className="field"><label htmlFor="c-cat">Topic</label><select id="c-cat" className="select" value={f.category} onChange={set('category')}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></div>
        </div>
        <div className="field"><label htmlFor="c-brief">What should clippers do?</label><textarea id="c-brief" className="textarea" rows={6} required maxLength={3000} placeholder={'Pick funny or surprising moments.\nTag my account in the caption.\nNo music over my voice.'} value={f.brief} onChange={set('brief')} /></div>
        <fieldset className="mk-pick"><legend>Where can they post?</legend>{PLATFORMS.map((p) => <button key={p.slug} type="button" aria-pressed={f.platforms.includes(p.slug)} onClick={() => toggle(p.slug)}><img src={p.icon} alt="" />{p.name}</button>)}</fieldset>
        <CoverPick value={f.image} set={(v) => put('image', v)} />
        <FilesPick list={f.files} set={(v) => put('files', v)} />
      </div></section>
      <section className="panel"><div className="panel-head"><h2>Pay and budget</h2></div><div className="panel-body stack" style={{ gap: 20 }}>
        <div className="grid-2 roomy">
          {num('rate', 'Pay per 1,000 views ($)', { required: true, min: 0.1, max: 1000, step: 0.01, placeholder: '3' })}
          {!id && num('budget', 'Total budget, what you pay ($)', { required: true, min: site.minBudget, step: 0.01, placeholder: '500' })}
          {num('minViews', 'Fewest views to get paid (optional)', { min: 0, step: 1, placeholder: '1000' })}
          {num('maxPayout', 'Most one clip can earn in $ (optional)', { min: 1, step: 0.01, placeholder: '100' })}
        </div>
        {!id && Number(f.budget) > 0 && <Split amount={Number(f.budget)} percent={site.feePercent} />}
        {reach > 0 && <div className="mk-reach">This budget pays for about <b>{views(reach)} views</b></div>}
        {error && <div className="auth-error" role="alert">{error}</div>}
        <div className="row" style={{ gap: 10 }}><button className="btn btn-primary" disabled={busy}>{busy ? 'Saving...' : id ? 'Save changes' : 'Post campaign'}</button><button type="button" className="btn btn-secondary" onClick={() => navigate(-1)}>Cancel</button></div>
      </div></section>
    </form>
  );
}

function Review({ s, c, done }) {
  const { push } = useToast();
  const [mode, setMode] = useState('');
  const [val, setVal] = useState('');
  const [busy, setBusy] = useState(false);
  const open = (m, v = '') => { setMode(m); setVal(v); };
  const est = Math.min((Number(val) || 0) * c.rate / 1000, c.maxPayout || Infinity, c.budget - c.spent + s.amount);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    const yes = mode === 'approve';
    try {
      await apiRequest(`/api/submissions/${s.id}`, { method: 'PATCH', body: yes ? { status: 'approved', views: Number(val) } : { status: 'rejected', reason: val } });
      push(yes ? 'Clip approved' : 'Clipper will see your reason');
      setMode('');
      await done();
    } catch (err) { push(err.message, 'error'); }
    setBusy(false);
  };
  return (
    <li className="mk-sub">
      <div className="mk-sub-main">
        <img src={platform(s.platform)?.icon} alt={platform(s.platform)?.name} />
        <div><b>{s.clipper}</b><small>{formatDate(s.createdAt)}</small></div>
        <a className="btn btn-secondary btn-sm" href={s.url} target="_blank" rel="noreferrer">Watch clip <ExternalLink size={14} /></a>
      </div>
      <div className="mk-sub-side">
        <State s={s.status} />
        {s.amount > 0 && <span>{views(s.views)} views, <b>{money(s.amount)}</b></span>}
        {s.reason && <span>{s.reason}</span>}
      </div>
      {!mode && (
        <div className="mk-sub-act">
          {s.status === 'approved' ? <button className="btn btn-secondary btn-sm" onClick={() => open('approve', String(s.views))}>Update views</button>
            : <button className="btn btn-primary btn-sm" onClick={() => open('approve')}>Approve</button>}
          {s.status === 'pending' && <button className="btn btn-secondary btn-sm" onClick={() => open('reject')}>Say no</button>}
        </div>
      )}
      {mode && (
        <form className="mk-sub-form" onSubmit={submit}>
          <div className="field"><label htmlFor={`v-${s.id}`}>{mode === 'approve' ? 'Views shown on the clip' : 'Why not?'}</label>
            <input id={`v-${s.id}`} className="input" autoFocus required type={mode === 'approve' ? 'number' : 'text'} min={mode === 'approve' ? Math.max(1, s.views) : undefined} maxLength={300} value={val} onChange={(e) => setVal(e.target.value)} /></div>
          <button className="btn btn-primary btn-sm" disabled={busy}>{mode === 'approve' ? `Approve ${money(Math.floor(est * 100) / 100)}` : 'Send'}</button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setMode('')}>Cancel</button>
        </form>
      )}
    </li>
  );
}

export function Split({ amount, percent }) {
  const fee = Math.round(amount * percent) / 100;
  return <dl className="mk-split"><div><dt>You pay</dt><dd>{money(amount)}</dd></div><div><dt>Clipy fee{percent > 0 && ` (${percent}%)`}</dt><dd>{money(fee)}</dd></div><div><dt>For clippers</dt><dd>{money(amount - fee)}</dd></div></dl>;
}

/* How the creator pays Clipy. The campaign opens, or the budget goes up, when an admin confirms the money. */
function PayPanel({ c, methods, gateways = [], done }) {
  const { push } = useToast();
  const [amount, setAmount] = useState(null);
  const [busy, setBusy] = useState(false);
  const call = async (method, body, msg) => {
    setBusy(true);
    try { await apiRequest(`/api/campaigns/${c.id}/payment`, { method, body }); setAmount(null); push(msg); await done(); } catch (e) { push(e.message, 'error'); }
    setBusy(false);
  };
  const first = c.status === 'unpaid';
  const online = async (gateway) => {
    setBusy(true);
    try { window.location.assign((await apiRequest(`/api/campaigns/${c.id}/checkout`, { method: 'POST', body: { gateway } })).url); } catch (e) { push(e.message, 'error'); setBusy(false); }
  };
  if (!c.due && amount === null) {
    if (c.status === 'ended') return null;
    return <div className="mk-alert"><Wallet size={20} /><span>{first ? 'Pay the budget to open this campaign.' : 'Want more views? Add to the budget.'}</span><button className="btn btn-primary btn-sm" onClick={() => setAmount('')}>{first ? 'Pay the budget' : 'Add money'}</button></div>;
  }
  if (amount !== null) {
    return (
      <form className="panel" onSubmit={(e) => { e.preventDefault(); call('PUT', { amount }, 'Amount saved'); }}>
        <div className="panel-head"><h2>{first ? 'Pay the budget' : 'Add money'}</h2></div>
        <div className="panel-body stack" style={{ gap: 16 }}>
          <div className="field"><label htmlFor="pay-amount">How much do you want to pay? ($)</label><input id="pay-amount" className="input" type="number" inputMode="decimal" autoFocus required min="1" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} /></div>
          {Number(amount) > 0 && <Split amount={Number(amount)} percent={site.feePercent} />}
          <div className="row" style={{ gap: 10 }}><button className="btn btn-primary" disabled={busy}>Continue</button><button type="button" className="btn btn-secondary" onClick={() => setAmount(null)}>Cancel</button></div>
        </div>
      </form>
    );
  }
  const copy = () => navigator.clipboard?.writeText(c.due.code).then(() => push('Code copied'), () => {});
  return (
    <section className="panel mk-pay">
      <div className="panel-head"><h2>{first ? 'Pay to open your campaign' : 'Finish adding money'}</h2></div>
      <div className="panel-body stack" style={{ gap: 18 }}>
        <Split amount={c.due.amount} percent={c.due.feePercent} />
        {gateways.length > 0 && <div className="mk-online">{gateways.map((g) => <button key={g.id} className="btn btn-primary" disabled={busy} onClick={() => online(g.id)}><CreditCard size={18} />{g.id === 'stripe' ? 'Pay by card' : `Pay with ${g.name}`}</button>)}</div>}
        {(methods?.length > 0 || !gateways.length) && <>{gateways.length > 0 && <b className="mk-or">Or send the money yourself</b>}
        <div className="mk-code"><span>Write this code on your payment</span><b>{c.due.code}</b><button type="button" className="btn btn-secondary btn-sm" onClick={copy}><Copy size={15} />Copy</button></div>
        {methods?.length ? <ul className="mk-ways">{methods.map((m) => <li key={m.name}><b>{m.name}</b>{m.details && <p>{m.details}</p>}{m.link && <a className="btn btn-primary btn-sm" href={m.link} target="_blank" rel="noreferrer">Pay {money(c.due.amount)} <ExternalLink size={14} /></a>}</li>)}</ul>
          : <p className="mk-note">The ways to pay are not set up yet. You will find them here soon.</p>}</>}
        <p className="mk-small">{first ? 'Your campaign opens when the money arrives. You will get a message.' : 'Your budget goes up when the money arrives. You will get a message.'}</p>
        <div className="row" style={{ gap: 10 }}><button className="btn btn-secondary btn-sm" onClick={() => setAmount(String(c.due.amount))}>Change amount</button><button className="btn btn-secondary btn-sm" disabled={busy} onClick={() => call('DELETE', undefined, 'Payment cancelled')}>Cancel payment</button></div>
      </div>
    </section>
  );
}

function SubmitClip({ c, done }) {
  const { push } = useToast();
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const send = async (e) => {
    e.preventDefault();
    setBusy(true);
    try { await apiRequest(`/api/campaigns/${c.id}/submissions`, { method: 'POST', body: { url } }); setUrl(''); push('Clip sent to the creator'); await done(); } catch (err) { push(err.message, 'error'); }
    setBusy(false);
  };
  return (
    <form className="panel" onSubmit={send}>
      <div className="panel-head"><h2>Send your clip</h2></div>
      <div className="panel-body mk-send">
        <div className="field"><label htmlFor="s-url">Link to your posted clip</label><input id="s-url" className="input" type="url" required placeholder="https://" value={url} onChange={(e) => setUrl(e.target.value)} /></div>
        <button className="btn btn-primary" disabled={busy}>{busy ? 'Sending...' : 'Send clip'}</button>
      </div>
    </form>
  );
}

/* Verified views split by app, from the approved clips. Owners and admins see it. */
function ViewsByApp({ subs }) {
  const by = {};
  for (const sub of subs) if (sub.status === 'approved' && sub.views > 0) by[sub.platform] = (by[sub.platform] || 0) + sub.views;
  const rows = Object.entries(by).sort((a, b) => b[1] - a[1]);
  if (!rows.length) return null;
  const total = rows.reduce((n, [, v]) => n + v, 0);
  const max = rows[0][1];
  return (
    <section className="panel">
      <div className="panel-head"><h2>Views by app</h2><b className="vba-total">{views(total)} verified</b></div>
      <div className="panel-body stack vba" style={{ gap: 14 }}>
        {rows.map(([slug, v]) => { const pf = platform(slug); return (
          <div className="vba-row" key={slug}>
            <span className="vba-app">{pf?.icon && <img src={pf.icon} alt="" />}{pf?.name || slug}</span>
            <span className="vba-bar"><i style={{ width: `${Math.max(5, Math.round((v / max) * 100))}%` }} /></span>
            <b className="vba-n">{views(v)}</b>
          </div>
        ); })}
      </div>
    </section>
  );
}

export function CampaignPage() {
  const { id } = useParams();
  const { push } = useToast();
  const { data, error, load } = useApi(`/api/campaigns/${id}`);
  /* Back from the payment page. The payment company usually needs a few seconds to confirm. */
  const [params] = useSearchParams();
  const checking = params.get('paid');
  const order = params.get('token');
  useEffect(() => {
    if (!checking) return undefined;
    let n = 0;
    if (checking === 'paypal' && order) apiRequest(`/api/campaigns/${id}/checkout/paypal`, { method: 'POST', body: { order } }).then(load, (e) => push(e.message, 'error'));
    const t = setInterval(() => { n += 1; load(); if (n > 9) clearInterval(t); }, 3000);
    return () => clearInterval(t);
  }, [checking, order, id, load, push]);
  if (error) return <div className="panel"><Empty Icon={Megaphone} text={error}><Link className="btn btn-primary btn-sm" to="/app">Back to home</Link></Empty></div>;
  if (!data) return <p className="mk-note">Loading...</p>;
  const { campaign: c, submissions: subs, review, payMethods, gateways } = data;
  const setStatus = (status) => apiRequest(`/api/campaigns/${id}`, { method: 'PATCH', body: { status } }).then(() => { push(`Campaign is now ${CAMPAIGN_STATE[status].toLowerCase()}`); return load(); }, (e) => push(e.message, 'error'));
  const full = c.spent >= c.budget;
  return (
    <div className="stack" style={{ gap: 20 }}>
      <Pair><section className="panel mk-head">
        <div className="mk-card-top"><span className="mk-cat">{c.category}</span>{review ? <State s={c.status} words={CAMPAIGN_STATE} /> : <Apps list={c.platforms} />}</div>
        <h2>{c.title}</h2>
        <div className="mk-by"><Avatar name={c.creator} src={c.creatorAvatar} color={c.creatorColor} size={34} /><span className="mk-by-who"><b>{c.creator}</b>{c.createdAt && <small>{timeAgo(c.createdAt)}</small>}</span></div>
        {c.image && <img className="mk-cover-img" src={c.image} alt="" loading="lazy" />}
        <Budget c={c} />
        <div className="mk-head-act">
          <a className={`btn ${review ? 'btn-secondary' : 'btn-primary'}`} href={c.sourceUrl} target="_blank" rel="noreferrer">Open the videos <ExternalLink size={16} /></a>
          {review && <Link className="btn btn-secondary" to={`/app/campaigns/${c.id}/edit`}>Edit</Link>}
          {review && c.budget > 0 && <button className="btn btn-secondary" onClick={() => setStatus(c.status === 'active' ? 'paused' : 'active')}>{c.status === 'active' ? 'Pause' : 'Open again'}</button>}
          {review && c.budget > 0 && c.status !== 'ended' && <button className="btn btn-secondary" onClick={() => setStatus('ended')}>End</button>}
        </div>
      </section>
      <section className="panel"><div className="panel-head"><h2>What to do</h2>{review && <Apps list={c.platforms} />}</div><div className="panel-body mk-brief">{c.brief}{c.files?.length > 0 && <ul className="mk-files mk-files-view">{c.files.map((x) => <li key={x.url}><Paperclip size={15} /><a href={x.url} target="_blank" rel="noreferrer">{x.name || 'File'}</a></li>)}</ul>}</div></section></Pair>
      {c.mine ? <>{checking && c.due && <div className="mk-alert" role="status"><Wallet size={20} /><span>Thank you. We are checking your payment.</span></div>}<PayPanel c={c} methods={payMethods} gateways={gateways} done={load} /></> : review && c.due && <div className="mk-alert"><Wallet size={20} /><span>Waiting for a payment of {money(c.due.amount)}.</span><Link className="btn btn-primary btn-sm" to="/app/admin/money/payments">Open payments</Link></div>}
      {review && c.status === 'ended' && c.budget > c.spent && <div className="mk-alert"><Wallet size={20} /><span>{c.pending ? 'Answer the clips that are waiting. Then the unused budget goes back to the creator.' : `${money(c.budget - c.spent)} was not used and will be sent back.`}</span></div>}
      <Kpis items={[['Per 1,000 views', money(c.rate)], ['Fewest views to get paid', c.minViews ? views(c.minViews) : 'Any'], ['Most one clip can earn', c.maxPayout ? money(c.maxPayout) : 'No limit'], review ? ['Views so far', views(c.views)] : ['Clips sent', views(c.clips)]]} />
      {review && <ViewsByApp subs={subs} />}
      {!c.mine && !(review && c.status !== 'active') && (c.status === 'active' && !full ? <SubmitClip c={c} done={load} /> : <p className="mk-note">This campaign is not taking new clips.</p>)}
      <section className="panel">
        <div className="panel-head"><h2>{review ? 'Clips from clippers' : 'Your clips here'}</h2></div>
        {!subs.length ? <Empty Icon={Megaphone} text={review ? 'No clips yet' : 'You have not sent a clip yet'} />
          : review ? <ul className="mk-subs">{subs.map((s) => <Review key={s.id} s={s} c={c} done={load} />)}</ul>
            : <ClipList rows={subs} />}
      </section>
    </div>
  );
}

export function ClipList({ rows }) {
  return <ul className="mk-subs">{rows.map((s) => (
    <li className="mk-sub" key={s.id}>
      <div className="mk-sub-main"><img src={platform(s.platform)?.icon} alt={platform(s.platform)?.name} /><div><b>{s.campaign ? <Link to={`/app/campaigns/${s.campaignId}`}>{s.campaign}</Link> : platform(s.platform)?.name}</b><small>{formatDate(s.createdAt)}</small></div><a className="btn btn-secondary btn-sm" href={s.url} target="_blank" rel="noreferrer">Watch clip <ExternalLink size={14} /></a></div>
      <div className="mk-sub-side"><State s={s.status} />{s.amount > 0 && <span>{views(s.views)} views, <b>{money(s.amount)}</b></span>}{s.reason && <span>{s.reason}</span>}</div>
    </li>
  ))}</ul>;
}

const PAYOUT_STATE = { requested: 'On its way', paid: 'Paid', rejected: 'Not sent' };
export function EarningsPage() {
  const { user } = useAuth();
  const { push } = useToast();
  const { data, error, load } = useApi('/api/my/submissions');
  const [busy, setBusy] = useState(false);
  if (error) return <p className="mk-note" role="alert">{error}</p>;
  if (!data) return <p className="mk-note">Loading...</p>;
  const { totals: t, submissions, payouts, minPayout } = data;
  const enough = t.balance >= minPayout;
  const ask = async () => {
    setBusy(true);
    try { await apiRequest('/api/my/payouts', { method: 'POST' }); push('We got it. Your money is on its way'); await load(); } catch (e) { push(e.message, 'error'); }
    setBusy(false);
  };
  return (
    <div className="stack" style={{ gap: 20 }}>
      <section className="mk-wallet">
        <div><span>Your balance</span><b>{money(t.balance)}</b></div>
        {!user?.payoutNote ? <div><p>Tell us how to pay you first.</p><Link className="btn btn-white" to="/app/settings/pay">Add payment details</Link></div>
          : t.onTheWay > 0 ? <div><p>{money(t.onTheWay)} is on its way to {user.payoutNote}</p></div>
            : <div><p>{enough ? `We send it to ${user.payoutNote}` : `You can get paid from ${money(minPayout)}`}</p><button className="btn btn-white" disabled={!enough || busy} onClick={ask}>Get paid</button></div>}
      </section>
      <Kpis items={[['Total earned', money(t.earned)], ['On its way', money(t.onTheWay)], ['Paid to you', money(t.paid)], ['Views', views(t.views)]]} />
      <Pair>{payouts.length > 0 && <section className="panel"><div className="panel-head"><h2>Payouts</h2></div><ul className="mk-subs">{payouts.map((p) => <li className="mk-sub mk-row" key={p.id}><b>{money(p.amount)}</b><small>{formatDate(p.createdAt)}</small><State s={p.status} words={PAYOUT_STATE} />{p.reference && <span>{p.reference}</span>}</li>)}</ul></section>}
      <section className="panel"><div className="panel-head"><h2>My clips</h2></div>{submissions.length ? <ClipList rows={submissions} /> : <Empty Icon={Wallet} text="Send a clip to start earning"><Link className="btn btn-primary btn-sm" to="/app/campaigns">Find campaigns</Link></Empty>}</section></Pair>
    </div>
  );
}
