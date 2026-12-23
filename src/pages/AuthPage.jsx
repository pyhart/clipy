import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Logo } from '../components/Logo.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export function AuthPage({ mode = 'login' }) {
  const isSignup = mode === 'signup';
  const navigate = useNavigate();
  const { login, signup } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [workspaceName, setWorkspaceName] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (isSignup) {
        await signup(name, email, password, workspaceName);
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
      <form className="auth-card" onSubmit={onSubmit}>
        <div className="row-between">
          <Link to="/"><Logo /></Link>
        </div>

        <h1>{isSignup ? 'Create account' : 'Sign in'}</h1>

        {error && <div className="auth-error">{error}</div>}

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

          {isSignup && (
            <div className="field">
              <label htmlFor="auth-ws">Workspace</label>
              <input
                id="auth-ws"
                className="input"
                type="text"
                placeholder="Personal"
                value={workspaceName}
                onChange={(e) => setWorkspaceName(e.target.value)}
              />
            </div>
          )}
        </div>

        <button className="btn btn-primary" type="submit" disabled={busy} style={{ width: '100%', padding: '12px' }}>
          {busy ? 'Please wait...' : isSignup ? 'Create account' : 'Sign in'}
        </button>

        <div style={{ fontSize: '13.5px', textAlign: 'center' }} className="muted">
          {isSignup ? (
            <>Already have an account? <Link to="/login" style={{ color: 'var(--link)', fontWeight: 600 }}>Sign in</Link></>
          ) : (
            <>No account yet? <Link to="/signup" style={{ color: 'var(--link)', fontWeight: 600 }}>Create account</Link></>
          )}
        </div>
      </form>
    </div>
  );
}
