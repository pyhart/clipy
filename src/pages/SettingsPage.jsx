import React, { useState } from 'react';
import { LogOut } from 'lucide-react';
import { apiRequest } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { site } from '../editable/site.js';
import { formatDate } from '../lib/format.js';
import { useApi } from './MarketPages.jsx';
import { TwoStep } from '../components/TwoStep.jsx';
import { useForm } from './AccountPages.jsx';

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
      <ul className="mk-subs ad-log">{data.items.map((s) => <li className="mk-sub ad-line" key={s.id}><b>{device(s.agent)}</b><small>{s.current ? 'This device' : formatDate(s.seenAt)}</small></li>)}</ul></section>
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
      <div className="panel-body stack">
        <div className="ad-line"><b>{user.email}</b>{site.mail && (user.verified ? <span className="mk-state active"><i />Confirmed</span> : <button type="button" className="btn btn-secondary btn-sm" onClick={again}>Send the link again</button>)}</div>
        {f.error && <div className="auth-error" role="alert">{f.error}</div>}
        <div className="grid-2"><div className="field"><label htmlFor="em-new">New email</label><input id="em-new" name="email" type="email" className="input" autoComplete="email" required /></div>
          <div className="field"><label htmlFor="em-pw">Your password</label><input id="em-pw" name="password" type="password" className="input" autoComplete="current-password" required /></div></div>
        <div><button className="btn btn-secondary" disabled={f.busy}>Change email</button></div>
      </div>
    </form>
  );
}

export function SettingsPage() {
  const { user, setUser } = useAuth();
  const { push } = useToast();

  const [name, setName] = useState(user?.name || '');
  const [accountType, setAccountType] = useState(user?.accountType || 'clipper');
  const [payoutNote, setPayoutNote] = useState(user?.payoutNote || '');
  const [defaultAspect, setDefaultAspect] = useState(user?.defaultAspect || 'original');
  const [defaultQuality, setDefaultQuality] = useState(user?.defaultQuality || 'high');
  const [defaultFormat, setDefaultFormat] = useState(user?.defaultFormat || 'mp4');
  const [emailNotices, setEmailNotices] = useState(user?.emailNotices ?? true);
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingPw, setSavingPw] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const data = await apiRequest('/api/auth/profile', {
        method: 'PATCH',
        body: { name, accountType, payoutNote, emailNotices, defaultAspect, defaultQuality, defaultFormat }
      });
      setUser(data.user);
      push('Profile updated');
    } catch (err) {
      push(err.message, 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePassword = async (e) => {
    e.preventDefault();
    setSavingPw(true);
    try {
      await apiRequest('/api/auth/password', {
        method: 'POST',
        body: { currentPassword, newPassword }
      });
      setCurrentPassword('');
      setNewPassword('');
      push('Password changed. Other devices were logged out');
    } catch (err) {
      push(err.message, 'error');
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <div className="stack" style={{ gap: 20, maxWidth: 680 }}>
      <form className="panel" onSubmit={handleSaveProfile}>
        <div className="panel-head"><h2>Profile</h2></div>
        <div className="panel-body stack">
          <div className="field">
            <label htmlFor="set-name">Name</label>
            <input id="set-name" className="input" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="set-type">I use Clipy to</label>
            <select id="set-type" className="select" value={accountType} onChange={(e) => setAccountType(e.target.value)}>
              <option value="clipper">Earn by clipping</option>
              <option value="creator">Get my videos clipped</option>
            </select>
          </div>
          {(accountType === 'clipper' || user?.role === 'admin') && <div className="field">
            <label htmlFor="set-pay">How should we pay you?</label>
            <input id="set-pay" className="input" maxLength={200} placeholder="PayPal: name@example.com" value={payoutNote} onChange={(e) => setPayoutNote(e.target.value)} />
          </div>}
          {accountType === 'clipper' && <div className="grid-3">
            <div className="field">
              <label htmlFor="set-aspect">Clip shape</label>
              <select id="set-aspect" className="select" value={defaultAspect} onChange={(e) => setDefaultAspect(e.target.value)}>
                <option value="original">Same as the video</option>
                <option value="9:16">Tall</option>
                <option value="1:1">Square</option>
                <option value="4:5">Portrait</option>
                <option value="16:9">Wide</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="set-quality">Quality</label>
              <select id="set-quality" className="select" value={defaultQuality} onChange={(e) => setDefaultQuality(e.target.value)}>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="draft">Fast draft</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="set-format">File type</label>
              <select id="set-format" className="select" value={defaultFormat} onChange={(e) => setDefaultFormat(e.target.value)}>
                <option value="mp4">MP4</option>
                <option value="webm">WebM</option>
                <option value="gif">GIF</option>
              </select>
            </div>
          </div>}
          {site.mail && <label className="ad-toggle"><input type="checkbox" role="switch" checked={emailNotices} onChange={(e) => setEmailNotices(e.target.checked)} /><i />Email me about my clips, campaigns and money</label>}
          <div>
            <button type="submit" className="btn btn-primary" disabled={savingProfile}>
              {savingProfile ? 'Saving...' : 'Save profile'}
            </button>
          </div>
        </div>
      </form>

      <EmailForm />

      <form className="panel" onSubmit={handlePassword}>
        <div className="panel-head"><h2>Password</h2></div>
        <div className="panel-body stack">
          <div className="grid-2">
            <div className="field">
              <label htmlFor="pw-curr">Current password</label>
              <input id="pw-curr" type="password" className="input" autoComplete="current-password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required />
            </div>
            <div className="field">
              <label htmlFor="pw-new">New password</label>
              <input id="pw-new" type="password" className="input" autoComplete="new-password" minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required />
            </div>
          </div>
          <div>
            <button type="submit" className="btn btn-secondary" disabled={savingPw}>
              {savingPw ? 'Updating...' : 'Update password'}
            </button>
          </div>
        </div>
      </form>
      <TwoStep />
      <Devices />
    </div>
  );
}
