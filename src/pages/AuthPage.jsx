import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Megaphone, Scissors } from 'lucide-react';
import { motion } from 'framer-motion';
import { Logo } from '../components/Logo.jsx';
import { useTitle } from '../components/PageKit.jsx';
import { site } from '../editable/site.js';
import { useAuth } from '../context/AuthContext.jsx';

const STICKERS = [['tiktok', { left: '16%', top: '16%' }, 8], ['instagram', { left: '9%', top: '44%' }, -7], ['facebook', { left: '18%', top: '74%' }, 5], ['youtube', { right: '17%', top: '18%' }, -6], ['linkedin', { right: '9%', top: '46%' }, 8], ['pinterest', { right: '18%', top: '75%' }, -5]];

/* The blue page with one white card. Log in, sign up and the password pages share it. */
export function AuthFrame({ title, chip, onSubmit, children }) {
  return (
    <div className="auth-page">
      {STICKERS.map(([icon, pos, r], i) => (
        <motion.img key={icon} className="auth-st" style={pos} src={`/icons/stickers/${icon}.webp`} alt="" initial={{ opacity: 0, scale: 0.3, y: 40, rotate: 0 }} animate={{ opacity: 1, scale: 1, y: 0, rotate: r }} transition={{ duration: 0.7, delay: 0.1 + i * 0.05, ease: [0.22, 1, 0.36, 1] }} />
      ))}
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
  const creator = isSignup && accountType === 'creator';
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [needCode, setNeedCode] = useState(false);
  const [code, setCode] = useState('');

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (isSignup) {
        await signup(name, email, password, accountType);
      } else {
        const out = await login(email, password, needCode ? code : undefined);
        if (out.needCode) { setNeedCode(true); return; }
      }
      navigate('/app');
    } catch (err) {
      setError(err.message || 'Authentication failed');
    } finally {
      setBusy(false);
    }
  };

  if (needCode && !isSignup) return (
    <AuthFrame title="One more" chip="step" onSubmit={onSubmit}>
      {error && <div className="auth-error" role="alert">{error}</div>}
      <div className="field"><label htmlFor="auth-code">6 digit code from your app, or a backup code</label><input id="auth-code" className="input auth-code" autoComplete="one-time-code" autoCapitalize="characters" spellCheck={false} maxLength={16} required autoFocus value={code} onChange={(e) => setCode(e.target.value)} /></div>
      <button className="btn btn-primary" type="submit" disabled={busy}>{busy ? 'Please wait...' : 'Log in'}</button>
      <div className="auth-alt"><button type="button" className="auth-link" onClick={() => { setNeedCode(false); setCode(''); setError(''); setPassword(''); }}>Use another account</button><br />Lost your phone? <Link to="/help#ask">Write to support</Link></div>
    </AuthFrame>
  );

  return (
    <AuthFrame title={creator ? 'Get more' : isSignup ? 'Get paid to' : 'Welcome'} chip={creator ? 'views.' : isSignup ? 'clip.' : 'back.'} onSubmit={onSubmit}>
        {isSignup && !site.signups && <div className="auth-error" role="status">New accounts are closed right now.</div>}
        {error && <div className="auth-error" role="alert">{error}</div>}

        {isSignup && (
          <fieldset className="auth-pick"><legend>I want to</legend>
            {[['clipper', 'Earn by clipping', Scissors], ['creator', 'Get my videos clipped', Megaphone]].map(([id, label, Icon]) => <label key={id}><input type="radio" name="as" checked={accountType === id} onChange={() => setAccountType(id)} /><Icon size={20} />{label}</label>)}
          </fieldset>
        )}

        <div className="stack">
          {isSignup && (
            <div className="field">
              <label htmlFor="auth-name">Name</label>
              <input
                id="auth-name"
                className="input"
                type="text"
                autoComplete="name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
          )}

          <div className="field">
            <label htmlFor="auth-email">Email</label>
            <input
              id="auth-email"
              className="input"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="auth-password">Password</label>
            <input
              id="auth-password"
              className="input"
              type="password"
              autoComplete={isSignup ? 'new-password' : 'current-password'}
              required
              minLength={isSignup ? 8 : undefined}
              placeholder={isSignup ? 'At least 8 characters' : undefined}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
        </div>

        <button className="btn btn-primary" type="submit" disabled={busy}>
          {busy ? 'Please wait...' : isSignup ? 'Start free' : 'Log in'}
        </button>

        <div className="auth-alt">
          {isSignup ? (
            <>{(site.terms || site.privacy) && <span className="auth-legal">By signing up you agree to our {site.terms && <Link to="/terms">terms</Link>}{site.terms && site.privacy && ' and '}{site.privacy && <Link to="/privacy">privacy rules</Link>}.</span>}Already have an account? <Link to="/login">Log in</Link></>
          ) : (
            <><Link to="/forgot">Forgot password?</Link><br />No account yet? <Link to="/signup">Start free</Link></>
          )}
        </div>
    </AuthFrame>
  );
}
