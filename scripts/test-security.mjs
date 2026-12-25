/* Checks login safety, email, limits and privacy against a throwaway server. Run: npm test */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { testDb } from './test-db.mjs';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'clipy-safe-'));
const own = await testDb(dir);
const PORT = 4097;
const base = `http://127.0.0.1:${PORT}/api`;
/* Stands in for a mail service and keeps what it gets. */
const inbox = [];
const smtp = net.createServer((s) => {
  let data = null;
  let buf = '';
  s.write('220 test\r\n');
  s.on('error', () => {});
  s.on('data', (d) => {
    buf += d;
    for (let i = buf.indexOf('\r\n'); i >= 0; i = buf.indexOf('\r\n')) {
      const line = buf.slice(0, i);
      buf = buf.slice(i + 2);
      if (data !== null) {
        if (line === '.') { inbox.push(data.replace(/=\r\n/g, '').replace(/=3D/g, '=')); data = null; s.write('250 ok\r\n'); } else data += `${line}\r\n`;
      } else if (/^DATA/i.test(line)) { data = ''; s.write('354 go\r\n'); } else if (/^QUIT/i.test(line)) s.end('221 bye\r\n');
      else s.write('250 ok\r\n');
    }
  });
}).listen(4096, '127.0.0.1');
const mail = async (to, subject) => {
  for (let i = 0; i < 60; i += 1) {
    const at = inbox.findIndex((m) => m.includes(`To: ${to}`) && m.includes(`Subject: ${subject}`));
    if (at >= 0) return inbox.splice(at, 1)[0];
    await new Promise((r) => setTimeout(r, 50));
  }
  throw new Error(`No "${subject}" mail for ${to}`);
};
const env = { ...process.env, DATA_DIR: dir, DATABASE_URL: own.DATABASE_URL, PORT, HOST: '127.0.0.1', SIGNUPS_ENABLED: 'true', ADMIN_SIGNUP_CODE: 'test-code', SMTP_HOST: '127.0.0.1', SMTP_PORT: '4096', SMTP_TLS: 'false', SMTP_USER: '', MAIL_FROM: 'hello@example.test', MAX_STORAGE_GB: '0.000001', PROXY_SECRET: 'between-us', PUBLIC_URL: 'https://clips.example.test' };
let db;
const server = spawn(process.execPath, ['--no-warnings', 'server/index.js'], { env, stdio: ['ignore', 'ignore', 'pipe'] });
let errors = '';
server.stderr.on('data', (d) => { errors += d; });
const call = async (token, method, url, body, headers = {}) => {
  const res = await fetch(base + url, { method, headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }), ...headers }, body: body && JSON.stringify(body) });
  return { status: res.status, headers: res.headers, ...(await res.json()) };
};
try {
  for (let i = 0; i < 50; i += 1) { try { await fetch(`${base}/health`); break; } catch { await new Promise((r) => setTimeout(r, 200)); } }
  const pass = 'test-pass-1';
  const join = (name) => call(null, 'POST', '/auth/signup', { name, email: `${name}@example.test`, password: pass, accountType: 'clipper', adminCode: 'test-code' });
  const login = (name, password, headers) => call(null, 'POST', '/auth/login', { email: `${name}@example.test`, password }, headers);
  assert.equal((await call(null, 'POST', '/auth/signup', { name: 'x', email: 'x@example.test', password: 'short' })).status, 400);
  assert.equal((await call(null, 'POST', '/auth/signup', { name: 'x', email: 'a@b.test,c@d.test', password: pass })).status, 400, 'one address only');
  const boss = (await join('boss')).token;
  const ann = (await join('ann')).token;
  db = await own.open();

  /* Login tokens */
  const saved = (await db.prepare('SELECT token FROM sessions').all()).map((r) => r.token);
  assert.ok(saved.length === 2 && saved.every((t) => t.startsWith('h:') && !t.includes(ann)), 'tokens are not readable in the database');
  assert.equal((await call(saved[1], 'GET', '/auth/me')).status, 401, 'a token from the database does not work');

  /* Confirming the email */
  const campaign = { title: 'T', brief: 'B', sourceUrl: 'https://youtube.com/watch?v=abc', category: 'Podcast', platforms: ['tiktok'], rate: 3, budget: 100 };
  assert.equal((await call(ann, 'POST', '/campaigns', campaign)).status, 403, 'confirm the email first');
  const link = (m, kind) => m.match(new RegExp(`https://clips\\.example\\.test/${kind}#([\\w-]+)`))[1];
  const first = link(await mail('ann@example.test', 'Confirm your email'), 'verify');
  assert.equal((await call(null, 'POST', '/auth/reset', { token: first, password: 'other-pass' })).status, 400, 'a link only does its own job');
  assert.equal((await call(null, 'POST', '/auth/verify', { token: first })).status, 200);
  assert.equal((await call(null, 'POST', '/auth/verify', { token: first })).status, 400, 'a link works once');
  assert.equal((await call(ann, 'POST', '/campaigns', campaign)).status, 201);

  /* Forgotten password */
  const known = await call(null, 'POST', '/auth/forgot', { email: 'ann@example.test' });
  const unknown = await call(null, 'POST', '/auth/forgot', { email: 'nobody@example.test' });
  assert.deepEqual([known.status, known.ok], [unknown.status, unknown.ok], 'nobody can find out who has an account');
  const reset = link(await mail('ann@example.test', 'Choose a new password'), 'reset');
  assert.ok(!(await db.prepare('SELECT hash FROM auth_links').all()).some((r) => r.hash.includes(reset)));
  assert.equal((await call(null, 'POST', '/auth/reset', { token: reset, password: 'short' })).status, 400);
  assert.equal((await call(null, 'POST', '/auth/reset', { token: reset, password: 'new-pass-22' })).status, 200);
  assert.equal((await call(null, 'POST', '/auth/reset', { token: reset, password: 'new-pass-33' })).status, 400);
  await mail('ann@example.test', 'Your password was changed');
  assert.equal((await call(ann, 'GET', '/auth/me')).status, 401, 'a new password logs out every device');
  assert.equal((await login('ann', pass)).status, 401);
  const a1 = (await login('ann', 'new-pass-22')).token;
  const a2 = (await login('ann', 'new-pass-22')).token;
  await call(null, 'POST', '/auth/forgot', { email: 'ann@example.test' });
  const old = link(await mail('ann@example.test', 'Choose a new password'), 'reset');
  await db.prepare('UPDATE auth_links SET expires_at = 1').run();
  assert.equal((await call(null, 'POST', '/auth/reset', { token: old, password: 'new-pass-44' })).status, 400, 'old links stop working');

  /* Devices, new email, payment details */
  assert.equal((await call(a1, 'GET', '/auth/sessions')).items.filter((s) => s.current).length, 1);
  assert.equal((await call(a1, 'DELETE', '/auth/sessions')).closed, 1);
  assert.equal((await call(a2, 'GET', '/auth/me')).status, 401);
  await call(a1, 'PATCH', '/auth/profile', { payoutNote: 'PayPal a' });
  await call(a1, 'PATCH', '/auth/profile', { payoutNote: 'PayPal b' });
  await mail('ann@example.test', 'Your payment details were changed');
  assert.equal((await call(a1, 'POST', '/auth/email', { email: 'ann2@example.test', password: 'nope-nope' })).status, 400);
  const moved = await call(a1, 'POST', '/auth/email', { email: 'ann2@example.test', password: 'new-pass-22' });
  assert.equal(moved.user.verified, false);
  await mail('ann@example.test', 'The email of your account was changed');
  await mail('ann2@example.test', 'Confirm your email');

  /* Support */
  await call(boss, 'PUT', '/admin/settings', { supportEmail: 'help@example.test', brand: 'Clip<b>', icon: '', tagline: 'Earn "more"', privacy: 'We keep little.' });
  const ask = { name: 'Vi', email: 'vi@example.test', message: 'Hello <script>alert(1)</script>' };
  assert.equal((await call(null, 'POST', '/support', ask)).status, 201);
  const got = await mail('help@example.test', 'Support: Vi');
  assert.ok(got.includes('Reply-To: vi@example.test') && !/<script>alert/.test(got.slice(got.indexOf('text/html'))), 'messages cannot carry code');
  assert.equal((await call(null, 'POST', '/support', { ...ask, website: 'spam' })).status, 200);
  assert.equal((await call(boss, 'GET', '/admin/support')).items.length, 1);
  assert.equal((await call(a1, 'GET', '/admin/support')).status, 403);
  assert.equal((await call(null, 'GET', '/site/legal/privacy')).text, 'We keep little.');
  assert.equal((await call(null, 'GET', '/site/legal/terms')).status, 404);
  assert.equal((await call(boss, 'POST', '/admin/mail/test')).to, 'boss@example.test');

  /* Two step login, which is optional */
  const codeAt = (key, step) => {
    const bits = [...key].map((c) => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(c).toString(2).padStart(5, '0')).join('');
    const h = crypto.createHmac('sha1', Buffer.from(bits.match(/.{8}/g).map((b) => parseInt(b, 2)))).update(Buffer.from(step.toString(16).padStart(16, '0'), 'hex')).digest();
    return String((h.readUInt32BE(h[19] & 15) & 0x7fffffff) % 1e6).padStart(6, '0');
  };
  const now = () => Math.floor(Date.now() / 30000);
  const auth = (code, headers) => call(null, 'POST', '/auth/login', { email: 'boss@example.test', password: pass, code }, headers);
  assert.ok((await auth()).token, 'off until someone turns it on');
  assert.equal((await call(boss, 'POST', '/auth/two-step/start', { password: 'wrong-pass' })).status, 400);
  const { secret, link: otp } = await call(boss, 'POST', '/auth/two-step/start', { password: pass });
  assert.ok(otp.startsWith('otpauth://totp/') && otp.includes(secret));
  assert.ok((await auth()).token, 'a half finished setup locks nobody out');
  assert.equal((await call(boss, 'POST', '/auth/two-step/on', { code: '12' })).status, 400);
  const on = await call(boss, 'POST', '/auth/two-step/on', { code: codeAt(secret, now() - 1) });
  assert.ok(on.user.twoStep && on.codes.length === 8 && !JSON.stringify(on.user).includes(secret));
  await mail('boss@example.test', 'Two step login was turned on');
  const half = await auth();
  assert.ok(half.needCode && !half.token && !half.user && !half.headers.get('set-cookie'), 'the password alone does not log in');
  assert.equal((await login('boss', 'wrong-pass')).needCode, undefined);
  const good = codeAt(secret, now());
  assert.ok((await auth(good)).token);
  assert.equal((await auth(good)).status, 401, 'a code works once');
  assert.ok((await auth(on.codes[0].toLowerCase())).token);
  assert.equal((await auth(on.codes[0])).status, 401, 'a backup code works once');
  assert.equal((await call(boss, 'GET', '/admin/users')).users.find((u) => u.email === 'boss@example.test').twoStep, true);
  assert.equal((await call(boss, 'POST', '/auth/two-step/off', { password: pass, code: 'nope' })).status, 400);
  assert.equal((await call(boss, 'POST', '/auth/two-step/off', { password: pass, code: on.codes[1] })).user.twoStep, false);
  assert.ok((await auth()).token);
  const again = await call(a1, 'POST', '/auth/two-step/start', { password: 'new-pass-22' });
  const annOn = await call(a1, 'POST', '/auth/two-step/on', { code: codeAt(again.secret, now()) });
  const ann2 = (code, ip) => call(null, 'POST', '/auth/login', { email: 'ann2@example.test', password: 'new-pass-22', code }, { 'X-Client-IP': ip, 'X-Proxy-Secret': 'between-us' });
  for (let i = 0; i < 10; i += 1) assert.equal((await ann2('000000', `7.7.7.${i}`)).status, 401);
  assert.equal((await ann2(annOn.codes[0], '7.7.7.99')).status, 429, 'codes cannot be guessed from many places');
  const annId = (await call(a1, 'GET', '/auth/me')).user.id;
  assert.equal((await call(a1, 'POST', `/admin/users/${annId}/two-step-off`)).status, 403);
  assert.equal((await call(boss, 'POST', `/admin/users/${annId}/two-step-off`)).status, 200);
  assert.ok((await ann2(undefined, '7.7.7.98')).token);

  /* Other websites, headers and hidden details */
  assert.equal((await call(a1, 'POST', '/auth/logout', {}, { 'Sec-Fetch-Site': 'cross-site' })).status, 403, 'another website cannot act for you');
  const h = (await call(null, 'GET', '/health'));
  assert.ok(h.headers.get('content-security-policy').includes("frame-ancestors 'self'") && h.headers.get('x-content-type-options') === 'nosniff');
  assert.ok(!('node' in h) && !h.headers.get('x-powered-by'));
  const broken = await fetch(`${base}/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"a' });
  assert.deepEqual([broken.status, (await broken.json()).error], [400, 'The request could not be read']);
  if (fs.existsSync('dist/index.html')) {
    const open = async (p) => { const res = await fetch(`http://127.0.0.1:${PORT}${p}`); return [res.status, await res.text()]; };
    assert.ok((await open('/'))[1].includes('<title>Clip&#60;b&#62; | Earn &#34;more&#34;</title>'), 'the home page carries the site name, safely');
    assert.ok((await open('/about'))[1].includes('<title>About Clip&#60;b&#62; | Clip&#60;b&#62;</title>'), 'each page has its own title, safely');
    assert.equal((await open('/not-a-page'))[0], 404);
    assert.ok((await open('/sitemap.xml'))[1].includes('/docs/get-paid</loc>'));
  }

  /* Storage */
  const form = new FormData();
  form.append('video', new Blob([Buffer.alloc(5000)], { type: 'video/mp4' }), 'a.mp4');
  assert.equal((await fetch(`${base}/sources/upload`, { method: 'POST', headers: { Authorization: `Bearer ${a1}` }, body: form })).status, 413, 'one person cannot fill the disk');

  /* Limits. Visitors behind the trusted proxy are counted one by one, and nobody can fake that. */
  const from = (ip, secret = 'between-us') => ({ 'X-Client-IP': ip, 'X-Proxy-Secret': secret });
  for (let i = 0; i < 10; i += 1) assert.equal((await login('boss', 'wrong-pass', from('1.1.1.1'))).status, 401);
  assert.equal((await login('boss', pass, from('1.1.1.1'))).status, 429);
  assert.equal((await login('boss', pass, from('2.2.2.2'))).status, 200, 'other people can still log in');
  for (let i = 0; i < 5; i += 1) await call(null, 'POST', '/support', ask, from(`9.9.9.${i}`, 'guess'));
  assert.equal((await call(null, 'POST', '/support', ask, from('8.8.8.8', 'guess'))).status, 429);
  const flood = await Promise.all(Array.from({ length: 950 }, () => fetch(`${base}/site`, { headers: from('3.3.3.3') }).then((r) => r.text().then(() => r.status))));
  assert.ok(flood.includes(429) && flood.filter((s) => s === 200).length <= 900, 'floods are cut off');
  assert.equal((await call(null, 'GET', '/site', undefined, from('4.4.4.4'))).status, 200);
  await db.close();
  assert.equal(errors, '', 'nothing failed on the server');
  console.log('Security checks passed');
} catch (err) {
  console.error(errors);
  throw err;
} finally {
  smtp.close();
  server.kill();
  await new Promise((r) => { server.once('exit', r); if (server.exitCode !== null) r(); });
  await Promise.resolve(db?.close()).catch(() => {});
  await own.remove();
  try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 20, retryDelay: 100 }); } catch { /* A left over temp folder must not hide the real error. */ }
  setTimeout(() => process.exit(), 200).unref();
}
