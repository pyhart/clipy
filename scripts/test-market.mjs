/* End to end check of the marketplace rules against a throwaway database. Run: npm test */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'clipy-test-'));
const PORT = 4099;
const base = `http://127.0.0.1:${PORT}/api`;
const server = spawn(process.execPath, ['--no-warnings', 'server/index.js'], { env: { ...process.env, DATA_DIR: dir, PORT, HOST: '127.0.0.1', SIGNUPS_ENABLED: 'true' }, stdio: ['ignore', 'ignore', 'inherit'] });
const call = async (token, method, url, body) => {
  const res = await fetch(base + url, { method, headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) }, body: body && JSON.stringify(body) });
  return { status: res.status, ...(await res.json()) };
};
try {
  for (let i = 0; i < 50; i += 1) { try { await fetch(`${base}/health`); break; } catch { await new Promise((r) => setTimeout(r, 200)); } }
  const join = async (name, accountType) => (await call(null, 'POST', '/auth/signup', { name, email: `${name}@example.test`, password: 'test-pass', accountType })).token;
  const creator = await join('creator', 'creator');
  const clipper = await join('clipper', 'clipper');
  const other = await join('other', 'clipper');
  await call(clipper, 'PATCH', '/auth/profile', { payoutNote: 'PayPal clipper' });
  const good = { title: 'Podcast', brief: 'Funny parts', sourceUrl: 'https://youtube.com/watch?v=abc', category: 'Podcast', platforms: ['tiktok', 'youtube'], rate: 3, budget: 100, maxPayout: 80, minViews: 1000 };
  assert.equal((await call(null, 'POST', '/campaigns', good)).status, 401);
  assert.equal((await call(creator, 'POST', '/campaigns', { ...good, sourceUrl: 'javascript:alert(1)' })).status, 400);
  assert.equal((await call(creator, 'POST', '/campaigns', { ...good, platforms: ['constructor'] })).status, 400);
  const { campaign } = await call(creator, 'POST', '/campaigns', good);
  const send = (t, url) => call(t, 'POST', `/campaigns/${campaign.id}/submissions`, { url });
  assert.equal((await send(creator, 'https://tiktok.com/@a/video/1')).status, 400, 'not your own campaign');
  assert.equal((await send(clipper, 'https://instagram.com/reel/1')).status, 400, 'wrong app');
  assert.equal((await send(clipper, 'https://nottiktok.com/@a/video/1')).status, 400, 'lookalike site');
  const a = (await send(clipper, 'https://www.tiktok.com/@a/video/1?utm=x')).submission;
  assert.equal((await send(other, 'https://tiktok.com/@a/video/1/')).status, 409, 'same clip twice');
  const b = (await send(clipper, 'https://www.youtube.com/watch?v=one&t=3')).submission;
  assert.ok(b.url.endsWith('?v=one'));
  const review = (t, id, body) => call(t, 'PATCH', `/submissions/${id}`, body);
  assert.equal((await review(clipper, a.id, { status: 'approved', views: 1e6 })).status, 404, 'clippers cannot approve');
  assert.equal((await review(creator, a.id, { status: 'approved', views: 500 })).status, 400, 'below minimum views');
  assert.equal((await review(creator, a.id, { status: 'paid' })).status, 400, 'approve before paying');
  assert.equal((await review(creator, a.id, { status: 'approved', views: 10000 })).submission.amount, 30);
  assert.equal((await review(creator, a.id, { status: 'approved', views: 90000 })).submission.amount, 80, 'cap per clip');
  assert.equal((await review(creator, b.id, { status: 'approved', views: 50000 })).submission.amount, 20, 'never over budget');
  assert.equal((await send(other, 'https://tiktok.com/@b/video/2')).status, 400, 'budget used up');
  assert.equal((await call(creator, 'PATCH', `/campaigns/${campaign.id}`, { rate: 1 })).status, 400, 'pay cannot drop');
  assert.equal((await call(creator, 'PATCH', `/campaigns/${campaign.id}`, { budget: 50 })).status, 400);
  assert.equal((await call(creator, 'PATCH', `/campaigns/${campaign.id}`, { budget: 200 })).campaign.budget, 200);
  assert.equal((await review(creator, a.id, { status: 'paid' })).submission.status, 'paid');
  assert.equal((await review(creator, a.id, { status: 'rejected', reason: 'x' })).status, 400, 'paid is final');
  const seen = await call(creator, 'GET', `/campaigns/${campaign.id}`);
  assert.equal(seen.submissions[0].payTo, 'PayPal clipper');
  assert.equal((await call(other, 'GET', `/campaigns/${campaign.id}`)).submissions.length, 0, 'others cannot see your clips');
  assert.deepEqual((await call(clipper, 'GET', '/my/submissions')).totals, { earned: 100, owed: 20, paid: 80, views: 140000, pending: 0 });
  assert.ok(!JSON.stringify(await call(null, 'GET', '/campaigns')).includes('example.test'), 'public list has no emails');
  console.log('Marketplace checks passed');
} finally {
  server.kill();
  await new Promise((r) => server.once('exit', r));
  fs.rmSync(dir, { recursive: true, force: true });
}
