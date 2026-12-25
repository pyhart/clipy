/* Many people doing the same thing at the same moment, and a database copy that has to work again. Run: npm test */
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { openFile } from '../server/database.js';
import { TABLES } from '../server/schema.js';
import { testDb } from './test-db.mjs';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'clipy-race-'));
const own = await testDb(dir);
const PORT = 4095;
const base = `http://127.0.0.1:${PORT}/api`;
const env = { ...process.env, DATA_DIR: dir, DATABASE_URL: own.DATABASE_URL, PORT, HOST: '127.0.0.1', SIGNUPS_ENABLED: 'true', ADMIN_SIGNUP_CODE: 'test-code', SMTP_HOST: '', MAIL_FROM: '' };
const server = spawn(process.execPath, ['--no-warnings', 'server/index.js'], { env, stdio: ['ignore', 'ignore', 'pipe'] });
let errors = '';
server.stderr.on('data', (d) => { errors += d; });
const call = async (token, method, url, body) => {
  const res = await fetch(base + url, { method, headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) }, body: body && JSON.stringify(body) });
  return { status: res.status, ...(await res.json()) };
};
const same = (n, fn) => Promise.all(Array.from({ length: n }, (_, i) => fn(i)));
const good = (list) => list.filter((r) => r.status < 300);
try {
  for (let i = 0; i < 100; i += 1) { try { await fetch(`${base}/health`); break; } catch { await new Promise((r) => setTimeout(r, 200)); } }
  const join = (name) => call(null, 'POST', '/auth/signup', { name, email: `${name}@example.test`, password: 'test-pass', adminCode: 'test-code' });
  const first = await same(6, (i) => join(`p${i}`));
  assert.equal(first.filter((r) => r.user?.role === 'admin').length, 1, 'only one first account becomes the admin');
  assert.deepEqual((await same(4, () => join('twin'))).map((r) => r.status).sort(), [201, 409, 409, 409]);
  const admin = first.find((r) => r.user.role === 'admin').token;
  const [creator, ...clippers] = first.filter((r) => r.token !== admin).map((r) => r.token);

  await call(admin, 'PUT', '/admin/settings', { payMethods: [{ name: 'Bank', details: 'IBAN' }] });
  const { campaign } = await call(creator, 'POST', '/campaigns', { title: 'Race', brief: 'x', sourceUrl: 'https://youtube.com/watch?v=a', category: 'Podcast', platforms: ['tiktok'], rate: 10, budget: 25 });
  const deposit = (await call(admin, 'GET', '/admin/money')).deposits[0].id;
  const paid = await same(5, () => call(admin, 'POST', `/admin/deposits/${deposit}`, { status: 'done', amount: 25, reference: 'r' }));
  assert.equal(good(paid).length, 1, 'one payment is only counted once');
  assert.equal((await call(creator, 'GET', `/campaigns/${campaign.id}`)).campaign.budget, 25);

  const link = (n) => ({ url: `https://www.tiktok.com/@a/video/${n}` });
  assert.equal(good(await same(4, (i) => call(clippers[i], 'POST', `/campaigns/${campaign.id}/submissions`, link(1)))).length, 1, 'one link counts for one person');
  await Promise.all(clippers.flatMap((t, i) => [call(t, 'POST', `/campaigns/${campaign.id}/submissions`, link(10 + i))]));
  const { submissions } = await call(creator, 'GET', `/campaigns/${campaign.id}`);
  assert.equal(submissions.length, 5);
  /* Each clip would earn $10, but there is only $25. */
  await Promise.all(submissions.map((s) => call(creator, 'PATCH', `/submissions/${s.id}`, { status: 'approved', views: 1000 })));
  assert.equal((await call(creator, 'GET', `/campaigns/${campaign.id}`)).campaign.spent, 25, 'more than the budget is never paid');

  let asked = 0;
  for (const t of clippers) {
    await call(t, 'PATCH', '/auth/profile', { payoutNote: 'PayPal' });
    const { totals } = await call(t, 'GET', '/my/submissions');
    const done = good(await same(5, () => call(t, 'POST', '/my/payouts')));
    assert.equal(done.length, totals.balance >= 10 ? 1 : 0, 'one balance is paid out once');
    asked += done.length;
  }
  assert.ok(asked >= 1);
  const { payouts } = await call(admin, 'GET', '/admin/money');
  assert.equal(good(await same(5, () => call(admin, 'POST', `/admin/payouts/${payouts[0].id}`, { status: 'paid', reference: 'x' }))).length, 1);
  assert.equal((await call(null, 'POST', '/support', { name: 'A\u0000B', email: 'a@example.test', message: 'Hello 100% _ \' "' })).status, 201);
  for (const q of ['%', '_', '!', "'", '\\']) assert.equal((await call(creator, 'GET', `/clips?q=${encodeURIComponent(q)}`)).status, 200);

  /* The copy has to hold everything, and Clipy has to open it. */
  const db = await own.open();
  execFileSync(process.execPath, ['--no-warnings', 'scripts/admin.mjs', 'backup'], { env });
  const file = fs.readdirSync(path.join(dir, 'backups')).filter((f) => f.startsWith('clipy-')).map((f) => path.join(dir, 'backups', f))[0];
  const again = path.join(dir, 'again');
  fs.mkdirSync(again);
  fs.copyFileSync(file, path.join(again, 'clipy.db'));
  const copy = openFile(path.join(again, 'clipy.db'));
  for (const t of TABLES) {
    const read = async (d) => (await d.prepare(`SELECT * FROM ${t}`).all()).map((r) => JSON.stringify(Object.entries(r).sort())).sort();
    assert.deepEqual(await read(copy), await read(db), `the copy of ${t} is complete`);
  }
  await copy.close();
  await db.close();
  assert.match(execFileSync(process.execPath, ['--no-warnings', 'scripts/admin.mjs', 'users'], { env: { ...env, DATABASE_URL: '', DATA_DIR: again } }).toString(), /twin@example\.test/);
  assert.equal(errors, '', 'nothing failed on the server');
  console.log(`Race and copy checks passed (${own.DATABASE_URL ? 'Postgres' : 'file'})`);
} catch (err) {
  console.error(errors);
  throw err;
} finally {
  server.kill();
  await new Promise((r) => { server.once('exit', r); if (server.exitCode !== null) r(); });
  await own.remove();
  fs.rmSync(dir, { recursive: true, force: true, maxRetries: 20, retryDelay: 100 });
}
