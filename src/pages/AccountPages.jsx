import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthFrame } from './AuthPage.jsx';
import { LightHero, Page, useTitle } from '../components/PageKit.jsx';
import { apiRequest } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { site } from '../editable/site.js';

/* Runs one form and keeps its error, busy and done state. */
export function useForm(send) {
  const [s, setS] = useState({ busy: false, error: '', done: false });
  const submit = async (e) => {
    e.preventDefault();
    setS({ busy: true, error: '', done: false });
    try { await send(new FormData(e.target)); setS({ busy: false, error: '', done: true }); } catch (err) { setS({ busy: false, error: err.message, done: false }); }
  };
  return { ...s, submit };
}
const post = (url, body) => apiRequest(url, { method: 'POST', body });
const Oops = ({ text }) => (text ? <div className="auth-error" role="alert">{text}</div> : null);
const Back = () => <div className="auth-alt"><Link to="/login">Back to log in</Link></div>;

/* The code sits after the # of the link. It is taken out of the address bar right away. */
function useToken() {
  const [token] = useState(() => window.location.hash.slice(1));
  useEffect(() => { if (token) window.history.replaceState(window.history.state, '', window.location.pathname); }, [token]);
  return token;
}

export function ForgotPage() {
  useTitle('Forgot password');
  const f = useForm((d) => post('/api/auth/forgot', { email: d.get('email') }));
  return (
    <AuthFrame title="Forgot your" chip="password?" onSubmit={f.submit}>
      <Oops text={f.error} />
      {f.done ? <p className="auth-text" role="status">If there is an account with that email, we sent a link to it. The link works for one hour. Look in your spam folder too.</p>
        : !site.mail ? <p className="auth-text">{site.supportEmail ? <>Write to <a href={`mailto:${site.supportEmail}`}>{site.supportEmail}</a> to get a new password.</> : <>Ask <Link to="/help#ask">support</Link> for a new password.</>}</p>
          : <><div className="field"><label htmlFor="fp-email">Your email</label><input id="fp-email" name="email" className="input" type="email" autoComplete="email" required /></div>
            <button className="btn btn-primary" disabled={f.busy}>{f.busy ? 'Sending...' : 'Send me a link'}</button></>}
      <Back />
    </AuthFrame>
  );
}

export function ResetPage() {
  useTitle('New password');
  const token = useToken();
  const { refresh } = useAuth();
  const f = useForm(async (d) => {
    if (d.get('password') !== d.get('again')) throw new Error('The two passwords are not the same');
    await post('/api/auth/reset', { token, password: d.get('password') });
    await refresh();
  });
  return (
    <AuthFrame title="Choose a new" chip="password" onSubmit={f.submit}>
      <Oops text={f.error} />
      {f.done ? <><p className="auth-text" role="status">Your password is changed. Every device was logged out.</p><Link className="btn btn-primary" to="/login">Log in</Link></>
        : !token ? <><p className="auth-text">Open this page with the link from your email.</p><Link className="btn btn-primary" to="/forgot">Get a new link</Link></>
          : <><div className="field"><label htmlFor="rp-new">New password</label><input id="rp-new" name="password" className="input" type="password" autoComplete="new-password" minLength={8} placeholder="At least 8 characters" required /></div>
            <div className="field"><label htmlFor="rp-again">Same password again</label><input id="rp-again" name="again" className="input" type="password" autoComplete="new-password" minLength={8} required /></div>
            <button className="btn btn-primary" disabled={f.busy}>{f.busy ? 'Saving...' : 'Save password'}</button></>}
      {!f.done && <Back />}
    </AuthFrame>
  );
}

/* Needs a press, because some mail programs open every link by themselves. */
export function VerifyPage() {
  useTitle('Confirm email');
  const token = useToken();
  const navigate = useNavigate();
  const { user, refresh } = useAuth();
  const f = useForm(async () => { await post('/api/auth/verify', { token }); await refresh(); });
  return (
    <AuthFrame title="Confirm your" chip="email" onSubmit={f.submit}>
      <Oops text={f.error} />
      {f.done ? <><p className="auth-text" role="status">Done. Your email is confirmed.</p><button type="button" className="btn btn-primary" onClick={() => navigate(user ? '/app' : '/login')}>{user ? 'Go to my dashboard' : 'Log in'}</button></>
        : token ? <button className="btn btn-primary" disabled={f.busy}>{f.busy ? 'Please wait...' : 'Yes, this is my email'}</button>
          : <p className="auth-text">Open this page with the link from your email.</p>}
    </AuthFrame>
  );
}

/* Terms and privacy, written by the admin. A line that starts with # is a heading. */
export function LegalPage({ name }) {
  const title = name === 'terms' ? 'Terms' : 'Privacy';
  const [text, setText] = useState('');
  useEffect(() => { apiRequest(`/api/site/legal/${name}`).then((d) => setText(d.text), () => setText('This page is not written yet.')); }, [name]);
  return (
    <Page title={title} cta={null}>
      <LightHero title={title} />
      <div className="po-wrap lg">{text.split(/\n{2,}|\n(?=#)|(?<=^#[^\n]*)\n/m).filter((p) => p.trim()).map((p, i) => (p.startsWith('#') ? <h2 key={i}>{p.replace(/^#+\s*/, '')}</h2> : <p key={i}>{p}</p>))}</div>
    </Page>
  );
}
