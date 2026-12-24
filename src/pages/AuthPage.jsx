import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Megaphone, Scissors } from 'lucide-react';
import { motion } from 'framer-motion';
import { Logo } from '../components/Logo.jsx';
import { useTitle } from '../components/PageKit.jsx';
import { site } from '../editable/site.js';
import { useAuth } from '../context/AuthContext.jsx';

const STICKERS = [['tiktok', { left: '16%', top: '16%' }, 8], ['instagram', { left: '9%', top: '44%' }, -7], ['facebook', { left: '18%', top: '74%' }, 5], ['youtube', { right: '17%', top: '18%' }, -6], ['linkedin', { right: '9%', top: '46%' }, 8], ['pinterest', { right: '18%', top: '75%' }, -5]];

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

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (isSignup) {
        await signup(name, email, password, accountType);
      } else {
        await login(email, password);
      }
      navigate('/app');
    } catch (err) {
      setError(err.message || 'Authentication failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-page">
      {STICKERS.map(([icon, pos, r], i) => (
        <motion.img key={icon} className="auth-st" style={pos} src={`/icons/social/${icon}.svg`} alt="" initial={{ opacity: 0, scale: 0.3, y: 40, rotate: 0 }} animate={{ opacity: 1, scale: 1, y: 0, rotate: r }} transition={{ duration: 0.7, delay: 0.1 + i * 0.05, ease: [0.22, 1, 0.36, 1] }} />
      ))}
      <h1 className="ck-rise">{creator ? 'Get more' : isSignup ? 'Get paid to' : 'Welcome'} <span className="ck-glass">{creator ? 'views.' : isSignup ? 'clip.' : 'back.'}</span></h1>
      <div className="auth-frame ck-rise" style={{ '--d': '110ms' }}>
      <form className="auth-card" onSubmit={onSubmit}>
        <div className="row-between">
          <Link to="/"><Logo /></Link>
        </div>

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
              minLength={6}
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
            <>Already have an account? <Link to="/login">Log in</Link></>
          ) : (
            <>No account yet? <Link to="/signup">Start free</Link></>
          )}
        </div>
      </form>
      </div>
    </div>
  );
}
