import React, { useMemo, useState } from 'react';
import { Copy } from 'lucide-react';
import qrcode from 'qrcode-generator';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { apiRequest } from '../lib/api.js';
import { useForm } from '../pages/AccountPages.jsx';

const post = (step, d) => apiRequest(`/api/auth/two-step/${step}`, { method: 'POST', body: Object.fromEntries(d) });
const Pass = () => <div className="field"><label htmlFor="ts-pw">Your password</label><input id="ts-pw" name="password" type="password" className="input" autoComplete="current-password" required /></div>;
const Code = ({ label }) => <div className="field"><label htmlFor="ts-code">{label}</label><input id="ts-code" name="code" className="input auth-code" autoComplete="one-time-code" spellCheck={false} maxLength={16} required /></div>;

/* The picture is made here in the browser, so the secret goes to nobody else. */
function Qr({ text }) {
  const src = useMemo(() => { const q = qrcode(0, 'M'); q.addData(text); q.make(); return q.createDataURL(6, 24); }, [text]);
  return <img className="ts-qr" src={src} alt="Code to scan with your authenticator app" />;
}

/* Nobody has to use this. It stays off until someone turns it on. */
export function TwoStep() {
  const { user, setUser } = useAuth();
  const { push } = useToast();
  const [view, setView] = useState('');
  const [setup, setSetup] = useState(null);
  const [codes, setCodes] = useState(null);
  const close = () => { setView(''); setSetup(null); setCodes(null); };
  const start = useForm(async (d) => { setSetup(await post('start', d)); setView('scan'); });
  const on = useForm(async (d) => { const out = await post('on', d); setCodes(out.codes); setView('codes'); setUser(out.user); });
  const off = useForm(async (d) => { const out = await post('off', d); setUser(out.user); close(); push('Two step login is off'); });
  const f = { ask: start, scan: on, off }[view];
  const copy = (text) => navigator.clipboard.writeText(text).then(() => push('Copied'), () => push('Select the text and copy it', 'error'));
  return (
    <section className="panel"><div className="panel-head"><h2>Two step login</h2><span className={`mk-state ${user.twoStep ? 'active' : 'ended'}`}><i />{user.twoStep ? 'On' : 'Off'}</span></div>
      <form className="panel-body stack" onSubmit={f?.submit} key={view}>
        {f?.error && <div className="auth-error" role="alert">{f.error}</div>}
        {!view && <><p className="ts-text">{user.twoStep ? 'We ask for a code from your phone each time you log in.' : 'Ask for a code from your phone each time you log in. Then a stolen password is not enough. You need an app like Google Authenticator.'}</p>
          <div><button type="button" className={`btn ${user.twoStep ? 'btn-secondary' : 'btn-primary'}`} onClick={() => setView(user.twoStep ? 'off' : 'ask')}>{user.twoStep ? 'Turn off' : 'Turn on'}</button></div></>}
        {view === 'ask' && <Pass />}
        {view === 'scan' && <div className="ts-scan"><Qr text={setup.link} /><div className="stack">
          <p className="ts-text">Scan this with your authenticator app. On this phone already? <a href={setup.link}>Open the app</a> or type in this key:</p>
          <div className="ts-key"><code>{setup.secret.match(/.{4}/g).join(' ')}</code><button type="button" className="btn btn-secondary btn-sm" onClick={() => copy(setup.secret)}><Copy size={15} />Copy</button></div>
          <Code label="Then enter the 6 digit code it shows" /></div></div>}
        {view === 'codes' && <><p className="ts-text"><b>It is on. Now save these backup codes.</b> Each one logs you in once if you lose your phone. We show them only now.</p>
          <ul className="ts-codes">{codes.map((c) => <li key={c}>{c}</li>)}</ul>
          <div className="row" style={{ gap: 8 }}><button type="button" className="btn btn-secondary" onClick={() => copy(codes.join('\n'))}><Copy size={16} />Copy codes</button><button type="button" className="btn btn-primary" onClick={close}>I saved them</button></div></>}
        {view === 'off' && <div className="grid-2"><Pass /><Code label="Code from your app, or a backup code" /></div>}
        {f && <div className="row" style={{ gap: 8 }}><button className="btn btn-primary" disabled={f.busy}>{view === 'ask' ? 'Next' : view === 'scan' ? 'Turn on' : 'Turn off'}</button><button type="button" className="btn btn-secondary" onClick={close}>Cancel</button></div>}
      </form>
    </section>
  );
}
