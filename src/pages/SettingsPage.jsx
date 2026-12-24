import React, { Suspense, lazy, useState } from 'react';
import { Camera, LogOut } from 'lucide-react';
import { apiRequest, uploadAsset } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { site } from '../editable/site.js';
import { formatDate } from '../lib/format.js';
import { useApi } from './MarketPages.jsx';
import { Avatar } from '../components/Avatar.jsx';
import { Group, Pair, Tiles } from '../components/Tiles.jsx';
import { TwoStep } from '../components/TwoStep.jsx';
import { useForm } from './AccountPages.jsx';

const SiteTiles = lazy(() => import('./AdminSettingsPages.jsx').then((m) => ({ default: m.SiteTiles })));

/* The browser and system, read from what the browser says about itself. */
const device = (a) => {
  const app = [[/Edg/, 'Edge'], [/OPR/, 'Opera'], [/SamsungBrowser/, 'Samsung Internet'], [/Firefox|FxiOS/, 'Firefox'], [/Chrome|CriOS/, 'Chrome'], [/Safari/, 'Safari']].find(([r]) => r.test(a))?.[1];
  const os = [[/iPhone|iPad/, 'iPhone or iPad'], [/Android/, 'Android'], [/Windows/, 'Windows'], [/Mac OS/, 'Mac'], [/Linux/, 'Linux']].find(([r]) => r.test(a))?.[1];
  return app && os ? `${app} on ${os}` : app || os || 'Unknown device';
};
function Devices() {
  const { data, load } = useApi('/api/auth/sessions');
  const { push } = useToast();
  if (!data) return null;
  const leave = () => apiRequest('/api/auth/sessions', { method: 'DELETE' }).then(() => { push('Logged out everywhere else'); load(); }, (e) => push(e.message, 'error'));
  return (
    <section className="panel"><div className="panel-head"><h2>Where you are logged in</h2>{data.items.length > 1 && <button type="button" className="btn btn-secondary btn-sm" onClick={leave}><LogOut size={15} />Log out the others</button>}</div>
      <ul className="mk-subs bo-log">{data.items.map((s) => <li className="mk-sub bo-line" key={s.id}><b>{device(s.agent)}</b><small>{s.current ? 'This device' : formatDate(s.seenAt)}</small></li>)}</ul></section>
  );
}
function EmailForm() {
  const { user, setUser } = useAuth();
  const { push } = useToast();
  const f = useForm(async (d) => { const out = await apiRequest('/api/auth/email', { method: 'POST', body: Object.fromEntries(d) }); setUser(out.user); push('Email changed'); });
  const again = () => apiRequest('/api/auth/verify/send', { method: 'POST' }).then(() => push('We sent you a new link'), (e) => push(e.message, 'error'));
  return (
    <form className="panel" onSubmit={f.submit} key={user.email}>
      <div className="panel-head"><h2>Email</h2></div>
      <div className="panel-body stack" style={{ gap: 16 }}>
        <div className="bo-line"><b>{user.email}</b>{site.mail && (user.verified ? <span className="mk-state active"><i />Confirmed</span> : <button type="button" className="btn btn-secondary btn-sm" onClick={again}>Send the link again</button>)}</div>
        {f.error && <div className="auth-error" role="alert">{f.error}</div>}
        <div className="field"><label htmlFor="em-new">New email</label><input id="em-new" name="email" type="email" className="input" autoComplete="email" required /></div>
          <div className="field"><label htmlFor="em-pw">Your password</label><input id="em-pw" name="password" type="password" className="input" autoComplete="current-password" required /></div>
        <div><button className="btn btn-primary" disabled={f.busy}>Change email</button></div>
      </div>
    </form>
  );
}

const SHAPES = [['original', 'Same as the video'], ['9:16', 'Tall'], ['1:1', 'Square'], ['4:5', 'Portrait'], ['16:9', 'Wide']];
const QUALITY = [['high', 'High'], ['medium', 'Medium'], ['draft', 'Fast draft']];
const FILES = [['mp4', 'MP4'], ['webm', 'WebM'], ['gif', 'GIF']];

/* Saves only the parts that are given, everything else stays as it is. */
function useProfile() {
  const { user, setUser } = useAuth();
  const { push } = useToast();
  const [busy, setBusy] = useState(false);
  const save = async (body, msg = 'Saved') => {
    setBusy(true);
    try { setUser((await apiRequest('/api/auth/profile', { method: 'PATCH', body })).user); push(msg); } catch (e) { push(e.message, 'error'); }
    setBusy(false);
  };
  return { user, save, busy };
}

export function SettingsPage() {
  const { user } = useAuth();
  const clips = user.role === 'admin' || user.accountType === 'clipper';
  const S = '/app/settings';
  const mine = <Tiles label="Your account" items={[
    { to: `${S}/profile`, info: user.name }, clips && { to: `${S}/pay`, info: user.payoutNote || 'Not added yet', hot: !user.payoutNote && user.role !== 'admin' },
    { to: `${S}/login`, info: user.email }, { to: `${S}/safety`, info: user.twoStep ? 'Two step login is on' : 'Two step login is off' }
  ]} />;
  return user.role === 'admin' ? <div className="stack" style={{ gap: 28 }}><Suspense fallback={null}><SiteTiles /></Suspense><Group title="Your account">{mine}</Group></div> : mine;
}

const Pick = ({ id, label, options, start }) => <div className="field"><label htmlFor={id}>{label}</label><select id={id} name={id} className="select" defaultValue={start}>{options.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></div>;
const values = (e) => { e.preventDefault(); return Object.fromEntries(new FormData(e.currentTarget)); };

/* Upload or remove the profile picture. It saves on its own, like the email switch. */
function PhotoPick({ user, save, busy }) {
  const { push } = useToast();
  const [up, setUp] = useState(false);
  const pick = async (e) => {
    const file = e.target.files?.[0]; e.target.value = '';
    if (!file) return;
    setUp(true);
    try { await save({ avatar: (await uploadAsset(file)).url }, 'Picture saved'); } catch (err) { push(err.message, 'error'); }
    setUp(false);
  };
  return (
    <div className="set-photo">
      <span className="set-photo-ring">
        <Avatar name={user.name} src={user.avatar} color={user.avatarColor} size={72} />
        <label className="set-photo-cam" title="Change picture"><Camera size={15} /><input type="file" accept="image/*" hidden onChange={pick} disabled={up || busy} /></label>
      </span>
      <div className="stack" style={{ gap: 6 }}>
        <label className="btn btn-secondary btn-sm">{up ? 'Uploading...' : user.avatar ? 'Change picture' : 'Upload a picture'}<input type="file" accept="image/*" hidden onChange={pick} disabled={up || busy} /></label>
        {user.avatar && <button type="button" className="link-btn" onClick={() => save({ avatar: '' }, 'Picture removed')} disabled={busy}>Remove</button>}
      </div>
    </div>
  );
}

export function ProfilePage() {
  const { user, save, busy } = useProfile();
  const editor = user.role === 'admin' || user.accountType === 'clipper';
  return (
    <Pair>
      <form className="panel" onSubmit={(e) => save(values(e))}>
        <div className="panel-head"><h2>You</h2></div>
        <div className="panel-body stack" style={{ gap: 16 }}>
          <PhotoPick user={user} save={save} busy={busy} />
          <div className="field"><label htmlFor="name">Name</label><input id="name" name="name" className="input" required maxLength={80} autoComplete="name" defaultValue={user.name} /></div>
          <Pick id="accountType" label={`I use ${site.brand} to`} start={user.accountType} options={[['clipper', 'Earn by clipping'], ['creator', 'Get my videos clipped']]} />
          {site.mail && <label className="bo-toggle"><input type="checkbox" role="switch" checked={user.emailNotices ?? true} disabled={busy} onChange={(e) => save({ emailNotices: e.target.checked })} /><i />Email me about my clips, campaigns and money</label>}
          <div><button className="btn btn-primary" disabled={busy}>Save</button></div>
        </div>
      </form>
      {editor && <form className="panel" onSubmit={(e) => save(values(e))}>
        <div className="panel-head"><h2>New clips start with</h2></div>
        <div className="panel-body stack" style={{ gap: 16 }}>
          <Pick id="defaultAspect" label="Clip shape" options={SHAPES} start={user.defaultAspect || 'original'} />
          <div className="grid-2"><Pick id="defaultQuality" label="Quality" options={QUALITY} start={user.defaultQuality || 'high'} /><Pick id="defaultFormat" label="File type" options={FILES} start={user.defaultFormat || 'mp4'} /></div>
          <div><button className="btn btn-primary" disabled={busy}>Save</button></div>
        </div>
      </form>}
    </Pair>
  );
}

const PAY = [['PayPal', 'PayPal: name@example.com'], ['Bank transfer', 'Bank: name, account number, bank name, country'], ['Wise', 'Wise: name@example.com'], ['UPI', 'UPI: name@bank']];
export function PayPage() {
  const { user, save, busy } = useProfile();
  const [note, setNote] = useState(user.payoutNote || '');
  return (
    <Pair wide="lead">
      <form className="panel" onSubmit={(e) => { e.preventDefault(); save({ payoutNote: note }); }}>
        <div className="panel-head"><h2>Where should we send your money?</h2></div>
        <div className="panel-body stack" style={{ gap: 16 }}>
          <div className="field"><label htmlFor="set-pay">Your payment details</label><textarea id="set-pay" className="textarea" rows={4} maxLength={200} placeholder="PayPal: name@example.com" value={note} onChange={(e) => setNote(e.target.value)} /></div>
          <p className="mk-small">Only admins see this. Never write a password or a card number here.</p>
          <div><button className="btn btn-primary" disabled={busy}>Save</button></div>
        </div>
      </form>
      <section className="panel"><div className="panel-head"><h2>Press one to start</h2></div><ul className="mk-subs">{PAY.map(([name, text]) => <li key={name}><button type="button" className="bo-choice" onClick={() => { setNote(text); document.getElementById('set-pay').focus(); }}><b>{name}</b><small>{text}</small></button></li>)}</ul></section>
    </Pair>
  );
}

function PasswordForm() {
  const { push } = useToast();
  const f = useForm(async (d) => { await apiRequest('/api/auth/password', { method: 'POST', body: Object.fromEntries(d) }); push('Password changed. Other devices were logged out'); setN((n) => n + 1); });
  const [n, setN] = useState(0);
  return (
    <form className="panel" onSubmit={f.submit} key={n}>
      <div className="panel-head"><h2>Password</h2></div>
      <div className="panel-body stack" style={{ gap: 16 }}>
        {f.error && <div className="auth-error" role="alert">{f.error}</div>}
        <div className="field"><label htmlFor="pw-curr">Current password</label><input id="pw-curr" name="currentPassword" type="password" className="input" autoComplete="current-password" required /></div>
        <div className="field"><label htmlFor="pw-new">New password</label><input id="pw-new" name="newPassword" type="password" className="input" autoComplete="new-password" minLength={8} placeholder="At least 8 characters" required /></div>
        <div><button className="btn btn-primary" disabled={f.busy}>Change password</button></div>
      </div>
    </form>
  );
}
export const LoginPage = () => <Pair><EmailForm /><PasswordForm /></Pair>;
export const SafetyPage = () => <Pair><TwoStep /><Devices /></Pair>;
