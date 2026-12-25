import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Camera, Check, Megaphone, Scissors } from 'lucide-react';
import { motion } from 'framer-motion';
import { Logo } from '../components/Logo.jsx';
import { Avatar } from '../components/Avatar.jsx';
import { useTitle } from '../components/PageKit.jsx';
import { apiRequest, uploadAsset } from '../lib/api.js';
import { site } from '../editable/site.js';
import { useAuth } from '../context/AuthContext.jsx';

const STICKERS = [['tiktok', { left: '16%', top: '16%' }, 8], ['instagram', { left: '9%', top: '44%' }, -7], ['facebook', { left: '18%', top: '74%' }, 5], ['youtube', { right: '17%', top: '18%' }, -6], ['linkedin', { right: '9%', top: '46%' }, 8], ['pinterest', { right: '18%', top: '75%' }, -5]];

const POINTS = {
  clipper: ['Pick campaigns you would watch anyway', 'Post clips on your own accounts', 'Get paid for every 1,000 views', 'Free to join, no card needed'],
  creator: ['Set a budget, a rate and a few rules', 'Many clippers post your best moments', 'Only pay for the views they bring', 'Start and stop whenever you like']
};

function Stickers() {
  return STICKERS.map(([icon, pos, r], i) => (
    <motion.img key={icon} className="auth-st" style={pos} src={`/icons/stickers/${icon}.webp`} alt="" initial={{ opacity: 0, scale: 0.3, y: 40, rotate: 0 }} animate={{ opacity: 1, scale: 1, y: 0, rotate: r }} transition={{ duration: 0.7, delay: 0.1 + i * 0.05, ease: [0.22, 1, 0.36, 1] }} />
  ));
}

/* The blue page with one white card. Log in and the password pages share it. */
export function AuthFrame({ title, chip, onSubmit, children }) {
  return (
    <div className="auth-page">
      <Stickers />
      <h1 className="ck-rise">{title} <span className="ck-glass">{chip}</span></h1>
      <div className="auth-frame ck-rise" style={{ '--d': '110ms' }}>
        <form className="auth-card" onSubmit={onSubmit}>
          <div className="row-between"><Link to="/"><Logo /></Link></div>
          {children}
        </form>
      </div>
    </div>
  );
}

/* Second step of signing up: add a profile picture. The account already exists, so the upload is allowed. */
function PhotoStep({ onDone }) {
  const { user, setUser } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pick = async (e) => {
    const file = e.target.files?.[0]; e.target.value = '';
    if (!file) return;
    setBusy(true); setError('');
    try {
      const { url } = await uploadAsset(file);
      const { user: u } = await apiRequest('/api/auth/profile', { method: 'PATCH', body: { name: user.name, avatar: url } });
      setUser(u);
    } catch (err) { setError(err.message); }
    setBusy(false);
  };
  return (
    <div className="stack" style={{ gap: 18 }}>
      <div><h2 className="auth-h2">Add a profile picture</h2><p className="auth-sub">People see this next to your name on campaigns. You can change it any time in Settings.</p></div>
      {error && <div className="auth-error" role="alert">{error}</div>}
      <div className="auth-photo-pick">
        <span className="set-photo-ring">
          <Avatar name={user.name} src={user.avatar} color={user.avatarColor} size={96} />
          <label className="set-photo-cam" title="Upload a picture"><Camera size={16} /><input type="file" accept="image/*" hidden onChange={pick} disabled={busy} /></label>
        </span>
        <label className="btn btn-secondary">{busy ? 'Uploading...' : user.avatar ? 'Change picture' : 'Upload a picture'}<input type="file" accept="image/*" hidden onChange={pick} disabled={busy} /></label>
      </div>
      <button type="button" className="btn btn-primary" disabled={busy} onClick={onDone}>{user.avatar ? 'Go to my dashboard' : 'Finish'}</button>
      {!user.avatar && <button type="button" className="auth-link auth-skip" onClick={onDone}>Skip for now</button>}
    </div>
  );
}

export function AuthPage({ mode = 'login' }) {
  const isSignup = mode === 'signup';
  const navigate = useNavigate();
  const { login, signup } = useAuth();
  useTitle(isSignup ? 'Start free' : 'Log in');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [params] = useSearchParams();
  const [accountType, setAccountType] = useState(params.get('as') === 'creator' ? 'creator' : 'clipper');
  const [adminCode, setAdminCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [needCode, setNeedCode] = useState(false);
  const [code, setCode] = useState('');
  const [step, setStep] = useState(1);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (isSignup) {
        await signup(name, email, password, accountType, adminCode);
        setStep(2);
      } else {
        const out = await login(email, password, needCode ? code : undefined);
        if (out.needCode) { setNeedCode(true); return; }
        navigate('/app');
      }
    } catch (err) {
      setError(err.message || 'Authentication failed');
    } finally {
      setBusy(false);
    }
  };

  /* Log in, with the two step code when it is on. */
  if (!isSignup) {
    if (needCode) return (
      <AuthFrame title="One more" chip="step" onSubmit={onSubmit}>
        {error && <div className="auth-error" role="alert">{error}</div>}
        <div className="field"><label htmlFor="auth-code">6 digit code from your app, or a backup code</label><input id="auth-code" className="input auth-code" autoComplete="one-time-code" autoCapitalize="characters" spellCheck={false} maxLength={16} required autoFocus value={code} onChange={(e) => setCode(e.target.value)} /></div>
        <button className="btn btn-primary" type="submit" disabled={busy}>{busy ? 'Please wait...' : 'Log in'}</button>
        <div className="auth-alt"><button type="button" className="auth-link" onClick={() => { setNeedCode(false); setCode(''); setError(''); setPassword(''); }}>Use another account</button><br />Lost your phone? <Link to="/help#ask">Write to support</Link></div>
      </AuthFrame>
    );
    return (
      <AuthFrame title="Welcome" chip="back." onSubmit={onSubmit}>
        {error && <div className="auth-error" role="alert">{error}</div>}
        <div className="stack">
          <div className="field"><label htmlFor="auth-email">Email</label><input id="auth-email" className="input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
          <div className="field"><label htmlFor="auth-password">Password</label><input id="auth-password" className="input" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} /></div>
        </div>
        <button className="btn btn-primary" type="submit" disabled={busy}>{busy ? 'Please wait...' : 'Log in'}</button>
        <div className="auth-alt"><Link to="/forgot">Forgot password?</Link><br />No account yet? <Link to="/signup">Start free</Link></div>
      </AuthFrame>
    );
  }

  /* Sign up: a wide page with a side panel, in two steps. */
  const creator = accountType === 'creator';
  return (
    <div className="auth-page">
      <Stickers />
      <h1 className="ck-rise">{step === 2 ? <>One last <span className="ck-glass">touch.</span></> : creator ? <>Get more <span className="ck-glass">views.</span></> : <>Get paid to <span className="ck-glass">clip.</span></>}</h1>
      <div className="auth-frame wide ck-rise" style={{ '--d': '110ms' }}>
        <div className="auth-wide">
          <aside className="auth-aside">
            <Link to="/" className="auth-aside-logo"><Logo /></Link>
            <div className="auth-steps"><span className={step >= 1 ? 'on' : ''}>1. Account</span><span className={step >= 2 ? 'on' : ''}>2. Picture</span></div>
            <h2>{creator ? 'Reach new people with your best moments.' : 'Turn your clips into money.'}</h2>
            <ul className="auth-points">{POINTS[accountType].map((t) => <li key={t}><Check size={18} />{t}</li>)}</ul>
          </aside>
          <div className="auth-card">
            {step === 1 ? (
              <form className="stack" style={{ gap: 16 }} onSubmit={onSubmit}>
                {!site.signups && !site.firstRun && <div className="auth-error" role="status">New accounts are closed right now.</div>}
                {error && <div className="auth-error" role="alert">{error}</div>}
                {site.firstRun && <div className="field"><label htmlFor="auth-code">Admin code</label><input id="auth-code" className="input" required value={adminCode} onChange={(e) => setAdminCode(e.target.value)} placeholder="From admin-code.txt on the server" /><span className="auth-legal">This is the first account, so it becomes the admin. Paste the code from the admin-code.txt file where the server keeps its data.</span></div>}
                <fieldset className="auth-pick"><legend>I want to</legend>
                  {[['clipper', 'Earn by clipping', Scissors], ['creator', 'Get my videos clipped', Megaphone]].map(([id, label, Icon]) => <label key={id}><input type="radio" name="as" checked={accountType === id} onChange={() => setAccountType(id)} /><Icon size={20} />{label}</label>)}
                </fieldset>
                <div className="field"><label htmlFor="auth-name">Name</label><input id="auth-name" className="input" type="text" autoComplete="name" required value={name} onChange={(e) => setName(e.target.value)} /></div>
                <div className="field"><label htmlFor="auth-email">Email</label><input id="auth-email" className="input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
                <div className="field"><label htmlFor="auth-password">Password</label><input id="auth-password" className="input" type="password" autoComplete="new-password" required minLength={8} placeholder="At least 8 characters" value={password} onChange={(e) => setPassword(e.target.value)} /></div>
                <button className="btn btn-primary" type="submit" disabled={busy || (!site.signups && !site.firstRun)}>{busy ? 'Please wait...' : 'Create account'}</button>
                <div className="auth-alt">{(site.terms || site.privacy) && <span className="auth-legal">By signing up you agree to our {site.terms && <Link to="/terms">terms</Link>}{site.terms && site.privacy && ' and '}{site.privacy && <Link to="/privacy">privacy rules</Link>}.</span>}Already have an account? <Link to="/login">Log in</Link></div>
              </form>
            ) : (
              <PhotoStep onDone={() => navigate('/app')} />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
