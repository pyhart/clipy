/* End to end check of the marketplace rules against a throwaway database. Run: npm test */
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { testDb } from './test-db.mjs';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'clipy-test-'));
const own = await testDb(dir);
const PORT = 4099;
const base = `http://127.0.0.1:${PORT}/api`;
/* Stands in for Stripe, PayPal and Razorpay, so no real money or account is needed. */
const orders = {};
const bank = http.createServer(async (req, res) => {
  let body = '';
  for await (const part of req) body += part;
  const say = (data, status = 200) => { res.writeHead(status, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(data)); };
  const id = req.url.match(/orders\/(\w+)/)?.[1];
  if (req.url === '/v1/checkout/sessions') { const f = new URLSearchParams(body); return say({ url: `https://stripe.test/${f.get('metadata[deposit]')}/${f.get('line_items[0][price_data][unit_amount]')}` }); }
  if (req.url === '/v1/payment_links') { const b = JSON.parse(body); return say({ short_url: `https://rzp.test/${b.notes.deposit}/${b.amount}` }); }
  if (req.url === '/v1/oauth2/token') return say({ access_token: 'test' });
  if (req.url === '/v2/checkout/orders') { const b = JSON.parse(body).purchase_units[0]; orders.ORDER12345 = { capture: { id: 'CAPTURE12345', status: 'COMPLETED', custom_id: b.custom_id, amount: b.amount } }; return say({ links: [{ rel: 'payer-action', href: 'https://paypal.test/ORDER12345' }] }); }
  if (req.url.endsWith('/capture') && orders[id].done) return say({ details: [{ issue: 'ORDER_ALREADY_CAPTURED' }] }, 422);
  if (req.url.endsWith('/capture')) orders[id].done = true;
  return say(req.url.includes('/captures/') ? orders.ORDER12345.capture : { purchase_units: [{ payments: { captures: [orders[id].capture] } }] });
}).listen(4098, '127.0.0.1');
const env = { ...process.env, PAYMENT_TEST_API: 'http://127.0.0.1:4098', STRIPE_SECRET_KEY: 'sk_test_x', STRIPE_WEBHOOK_SECRET: 'whsec_x', PAYPAL_CLIENT_ID: 'x', PAYPAL_CLIENT_SECRET: 'x', RAZORPAY_KEY_ID: 'rzp_test_x', RAZORPAY_KEY_SECRET: 'x', RAZORPAY_WEBHOOK_SECRET: 'rzpsec', DATA_DIR: dir, DATABASE_URL: own.DATABASE_URL, PORT, HOST: '127.0.0.1', SIGNUPS_ENABLED: 'true', ADMIN_SIGNUP_CODE: 'test-code' };
const server = spawn(process.execPath, ['--no-warnings', 'server/index.js'], { env, stdio: ['ignore', 'ignore', 'inherit'] });
const call = async (token, method, url, body) => {
  const res = await fetch(base + url, { method, headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) }, body: body && JSON.stringify(body) });
  return { status: res.status, ...(await res.json()) };
};
try {
  for (let i = 0; i < 50; i += 1) { try { await fetch(`${base}/health`); break; } catch { await new Promise((r) => setTimeout(r, 200)); } }
  const join = async (name, accountType) => (await call(null, 'POST', '/auth/signup', { name, email: `${name}@example.test`, password: 'test-pass', accountType, adminCode: 'test-code' })).token;
  const admin = await join('boss', 'clipper');
  const me = async (t) => (await call(t, 'GET', '/auth/me')).user;
  assert.equal((await me(admin)).role, 'admin', 'the first account is the admin');
  const creator = await join('creator', 'creator');
  const clipper = await join('clipper', 'clipper');
  const other = await join('other', 'clipper');
  assert.equal((await call(other, 'PATCH', '/auth/profile', { role: 'admin' })).user.role, 'user', 'nobody can make themselves admin');
  for (const [m, u] of [['GET', '/admin/settings'], ['PUT', '/admin/settings'], ['PUT', '/admin/edits'], ['GET', '/admin/users'], ['POST', '/admin/files'], ['POST', '/admin/notify'], ['GET', '/admin/campaigns'], ['GET', '/admin/log']]) {
    assert.equal((await call(creator, m, u, m === 'GET' ? undefined : {})).status, 403, u);
    assert.equal((await call(null, m, u, m === 'GET' ? undefined : {})).status, 401, u);
  }
  await call(clipper, 'PATCH', '/auth/profile', { payoutNote: 'PayPal clipper' });
  const set = (body) => call(admin, 'PUT', '/admin/settings', body);
  assert.equal((await set({ feePercent: 95 })).status, 400);
  assert.equal((await set({ feePercent: 20, payMethods: [{ name: 'Bank', details: 'IBAN 1' }] })).settings.feePercent, 20);
  const good = { title: 'Podcast', brief: 'Funny parts', sourceUrl: 'https://youtube.com/watch?v=abc', category: 'Podcast', platforms: ['tiktok', 'youtube'], rate: 3, budget: 125, maxPayout: 80, minViews: 1000 };
  assert.equal((await call(null, 'POST', '/campaigns', good)).status, 401);
  assert.equal((await call(creator, 'POST', '/campaigns', { ...good, sourceUrl: 'javascript:alert(1)' })).status, 400);
  assert.equal((await call(creator, 'POST', '/campaigns', { ...good, platforms: ['constructor'] })).status, 400);
  const made = await call(creator, 'POST', '/campaigns', good);
  const { campaign } = made;
  assert.equal(campaign.status, 'unpaid');
  assert.equal(campaign.budget, 0, 'nothing counts until the money arrives');
  assert.equal(campaign.due.amount, 125);
  assert.equal(campaign.due.fee, 25);
  await set({ feePercent: 0 });
  assert.equal((await call(creator, 'GET', `/campaigns/${campaign.id}`)).campaign.due.fee, 25, 'a new fee does not change an old payment');
  assert.equal((await call(creator, 'GET', `/campaigns/${campaign.id}`)).payMethods[0].details, 'IBAN 1');
  assert.ok(!JSON.stringify(await call(null, 'GET', '/site')).includes('IBAN'), 'payment details stay private');
  const send = (t, url) => call(t, 'POST', `/campaigns/${campaign.id}/submissions`, { url });
  assert.equal((await send(clipper, 'https://tiktok.com/@a/video/1')).status, 404, 'closed until paid');
  assert.equal((await call(null, 'GET', '/campaigns')).campaigns.length, 0);
  assert.equal((await call(creator, 'PATCH', `/campaigns/${campaign.id}`, { status: 'active' })).status, 400, 'creators cannot open it themselves');
  for (const t of [creator, clipper]) assert.equal((await call(t, 'GET', '/admin/money')).status, 403);
  const money = () => call(admin, 'GET', '/admin/money');
  const [dep] = (await money()).deposits;
  assert.equal(dep.code, campaign.due.code);
  assert.equal((await call(creator, 'POST', `/admin/deposits/${dep.id}`, { status: 'done', amount: 125, reference: 'x' })).status, 403);
  assert.equal((await call(admin, 'POST', `/admin/deposits/${dep.id}`, { status: 'done', amount: 100 })).status, 400, 'needs a reference');
  assert.equal((await call(admin, 'POST', `/admin/deposits/${dep.id}`, { status: 'done', amount: 125, reference: 'bank 1' })).status, 200);
  assert.equal((await call(admin, 'POST', `/admin/deposits/${dep.id}`, { status: 'done', amount: 125, reference: 'bank 1' })).status, 409, 'cannot count twice');
  assert.equal((await call(null, 'GET', '/campaigns')).campaigns[0].budget, 100, 'the fee comes off the payment');

  assert.equal((await send(creator, 'https://tiktok.com/@a/video/1')).status, 400, 'not your own campaign');
  assert.equal((await send(clipper, 'https://instagram.com/reel/1')).status, 400, 'wrong app');
  assert.equal((await send(clipper, 'https://nottiktok.com/@a/video/1')).status, 400, 'lookalike site');
  const a = (await send(clipper, 'https://www.tiktok.com/@a/video/1?utm=x')).submission;
  assert.equal((await send(other, 'https://tiktok.com/@a/video/1/')).status, 409, 'same clip twice');
  const b = (await send(clipper, 'https://www.youtube.com/watch?v=one&t=3')).submission;
  assert.ok(b.url.endsWith('?v=one'));
  const own = (await send(admin, 'https://tiktok.com/@admin/video/5')).submission;
  const review = (t, id, body) => call(t, 'PATCH', `/submissions/${id}`, body);
  assert.equal((await review(clipper, a.id, { status: 'approved', views: 1e6 })).status, 404, 'clippers cannot approve');
  assert.equal((await review(admin, own.id, { status: 'approved', views: 5000 })).status, 400, 'admins cannot approve their own clip');
  assert.equal((await review(creator, own.id, { status: 'rejected', reason: 'no' })).status, 200);
  assert.equal((await review(creator, a.id, { status: 'approved', views: 500 })).status, 400, 'below minimum views');
  assert.equal((await review(creator, a.id, { status: 'paid' })).status, 400, 'creators cannot mark as paid');
  assert.equal((await review(creator, a.id, { status: 'approved', views: 2000 })).submission.amount, 6);
  assert.equal((await call(clipper, 'POST', '/my/payouts')).status, 400, 'below the smallest payout');
  assert.equal((await review(creator, a.id, { status: 'approved', views: 1000 })).status, 400, 'views cannot drop');
  assert.equal((await review(creator, a.id, { status: 'rejected', reason: 'x' })).status, 400, 'approved is final');
  assert.equal((await review(creator, a.id, { status: 'approved', views: 90000 })).submission.amount, 80, 'cap per clip');
  assert.equal((await review(admin, b.id, { status: 'approved', views: 50000 })).submission.amount, 20, 'never over budget, and admins can step in');
  assert.equal((await send(other, 'https://tiktok.com/@b/video/2')).status, 400, 'budget used up');
  assert.equal((await call(creator, 'PATCH', `/campaigns/${campaign.id}`, { rate: 1 })).status, 400, 'pay cannot drop');
  assert.equal((await call(creator, 'PATCH', `/campaigns/${campaign.id}`, { budget: 9999 })).campaign.budget, 100, 'budget cannot be typed in');

  assert.ok(!JSON.stringify(await call(creator, 'GET', `/campaigns/${campaign.id}`)).includes('PayPal clipper'), 'creators never see payment details');
  assert.equal((await call(other, 'GET', `/campaigns/${campaign.id}`)).submissions.length, 0, 'others cannot see your clips');
  assert.equal((await call(other, 'POST', '/my/payouts')).status, 400);
  const ask = await Promise.all([1, 2, 3].map(() => call(clipper, 'POST', '/my/payouts')));
  assert.deepEqual(ask.map((r) => r.status).sort(), [201, 400, 400], 'one payout at a time');
  let [pay] = (await money()).payouts;
  assert.equal(pay.amount, 100);
  assert.equal(pay.payTo, 'PayPal clipper');
  await call(admin, 'POST', `/admin/payouts/${pay.id}`, { status: 'rejected', reference: 'Wrong address' });
  assert.equal((await call(clipper, 'GET', '/my/submissions')).totals.balance, 100, 'a refused payout returns to the balance');
  await call(clipper, 'POST', '/my/payouts');
  [pay] = (await money()).payouts;
  assert.equal((await call(clipper, 'POST', `/admin/payouts/${pay.id}`, { status: 'paid', reference: 'x' })).status, 403);
  assert.equal((await call(admin, 'POST', `/admin/payouts/${pay.id}`, { status: 'paid', reference: 'bank 2' })).status, 200);
  assert.equal((await call(admin, 'POST', `/admin/payouts/${pay.id}`, { status: 'paid', reference: 'bank 2' })).status, 409);
  assert.deepEqual((await call(clipper, 'GET', '/my/submissions')).totals, { earned: 100, balance: 0, onTheWay: 0, paid: 100, views: 140000, pending: 0 });

  assert.equal((await call(creator, 'PUT', `/campaigns/${campaign.id}/payment`, { amount: 40 })).campaign.due.amount, 40);
  assert.equal((await call(creator, 'PUT', `/campaigns/${campaign.id}/payment`, { amount: 50 })).campaign.due.amount, 50);
  await call(admin, 'POST', `/admin/deposits/${(await money()).deposits[0].id}`, { status: 'done', amount: 45, reference: 'bank 3' });
  const late = (await send(other, 'https://tiktok.com/@b/video/2')).submission;
  await call(creator, 'PATCH', `/campaigns/${campaign.id}`, { status: 'ended' });
  const refund = () => call(admin, 'POST', `/admin/campaigns/${campaign.id}/refund`, { reference: 'bank 4' });
  assert.equal((await refund()).status, 409, 'review every clip before a refund');
  await review(creator, late.id, { status: 'approved', views: 5000 });
  assert.equal((await refund()).status, 200);
  assert.equal((await refund()).status, 409);
  assert.deepEqual((await money()).totals, { received: 170, fees: 25, refunded: 30, paidOut: 100, holding: 15, owed: 15 }, 'money held equals money owed');
  assert.equal((await call(null, 'GET', '/campaigns')).campaigns.length, 0);

  /* Settings, site edits, people and notifications */
  assert.equal((await set({ banner: { text: 'Hello', link: 'javascript:alert(1)' } })).status, 400);
  const { banner } = (await set({ banner: { text: 'Hello' } })).settings;
  assert.deepEqual([banner.text, banner.link], ['Hello', '/campaigns'], 'only the changed part is replaced');
  const edit = (body) => call(admin, 'PUT', '/admin/edits', body);
  await edit({ kind: 'text', key: 'Start free', value: 'Join now' });
  assert.equal((await edit({ kind: 'link', key: '/a|b', value: '//evil.test' })).status, 400);
  assert.equal((await edit({ kind: 'media', key: '/img/a.png', value: 'https://evil.test/a.png' })).status, 400);
  assert.equal((await call(null, 'GET', '/site')).edits.text['Start free'], 'Join now');
  await edit({ kind: 'text', key: 'Start free', value: null });
  assert.deepEqual((await call(null, 'GET', '/site')).edits.text, {});
  const post = async (type, name) => {
    const f = new FormData();
    f.append('file', new Blob([new Uint8Array(2000)], { type }), name);
    const res = await fetch(`${base}/admin/files`, { method: 'POST', headers: { Authorization: `Bearer ${admin}` }, body: f });
    return { status: res.status, ...(await res.json()) };
  };
  assert.equal((await post('image/svg+xml', 'a.svg')).status, 400);
  const { url: file } = await post('video/mp4', 'a.mp4');
  const part = await fetch(base.replace('/api', '') + file, { headers: { Range: 'bytes=0-99' } });
  assert.deepEqual([part.status, part.headers.get('content-type')], [206, 'video/mp4'], 'phones need parts of a video');
  assert.equal((await edit({ kind: 'media', key: '/videos/clip-1.mp4', value: file })).status, 200);
  const before = (await call(other, 'GET', '/notifications')).unread;
  assert.ok((await call(clipper, 'GET', '/notifications')).items.some((n) => n.text.includes('We sent you $100')));
  assert.equal((await call(admin, 'POST', '/admin/notify', { to: 'clipper', text: 'New campaigns', link: '/app/campaigns' })).sent, 3);
  assert.equal((await call(other, 'GET', '/notifications')).unread, before + 1);
  await call(other, 'POST', '/notifications/read');
  assert.equal((await call(other, 'GET', '/notifications')).unread, 0);
  const { users } = await call(admin, 'GET', '/admin/users');
  assert.ok(!JSON.stringify(users).includes('password'));
  const idOf = (n) => users.find((u) => u.name === n).id;
  assert.equal((await call(admin, 'PATCH', `/admin/users/${idOf('boss')}`, { role: 'user' })).status, 400, 'an admin cannot lock themselves out');
  const login = (password) => call(null, 'POST', '/auth/login', { email: 'other@example.test', password });
  await call(admin, 'PATCH', `/admin/users/${idOf('other')}`, { suspended: true });
  assert.equal((await call(other, 'GET', '/auth/me')).status, 401);
  assert.equal((await login('test-pass')).status, 403);
  await call(admin, 'PATCH', `/admin/users/${idOf('other')}`, { suspended: false });
  const { password } = await call(admin, 'POST', `/admin/users/${idOf('other')}/password`);
  assert.equal((await login(password)).status, 200);
  for (let i = 0; i < 10; i += 1) assert.equal((await login('wrong')).status, 401);
  assert.equal((await login(password)).status, 429, 'too many wrong passwords');
  /* Online payments */
  const { cpId, bill } = await (async () => {
    await set({ feePercent: 10 });
    const { campaign: cp } = await call(creator, 'POST', '/campaigns', { ...good, title: 'Online', budget: 100 });
    const start = await call(creator, 'POST', `/campaigns/${cp.id}/checkout`, { gateway: 'stripe' });
    assert.match(start.url, /^https:\/\/stripe\.test\/dep_\w+\/10000$/);
    return { cpId: cp.id, bill: start.url.split('/')[3] };
  })();
  const budget = async () => (await call(creator, 'GET', `/campaigns/${cpId}`)).campaign.budget;
  const hook = async (gateway, body, headers) => (await fetch(`${base}/webhooks/pay/${gateway}`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body })).status;
  const stripeHook = (over, secret = 'whsec_x', t = Math.floor(Date.now() / 1000)) => {
    const body = JSON.stringify({ type: 'checkout.session.completed', data: { object: { id: 'cs_1', payment_status: 'paid', amount_total: 10000, currency: 'usd', payment_intent: 'pi_1', metadata: { deposit: bill }, ...over } } });
    return hook('stripe', body, { 'Stripe-Signature': `t=${t},v1=${crypto.createHmac('sha256', secret).update(`${t}.${body}`).digest('hex')}` });
  };
  assert.equal((await call(clipper, 'POST', `/campaigns/${cpId}/checkout`, { gateway: 'stripe' })).status, 404, 'only the owner can pay');
  assert.equal(await hook('stripe', '{}'), 400, 'no signature');
  assert.equal(await stripeHook({}, 'wrong'), 400, 'wrong secret');
  assert.equal(await stripeHook({}, 'whsec_x', 1000), 400, 'old message');
  assert.equal(await stripeHook({ payment_status: 'unpaid' }), 200);
  assert.equal(await stripeHook({ currency: 'thb' }), 200);
  assert.equal(await budget(), 0, 'nothing counts before real dollars arrive');
  assert.equal(await stripeHook({ payment_intent: 'pi_2' }), 200);
  assert.equal(await stripeHook({ payment_intent: 'pi_2' }), 200);
  assert.equal(await budget(), 90, 'paid once, fee taken');
  assert.equal(await stripeHook({ payment_intent: 'pi_3' }), 200);
  assert.equal(await budget(), 90, 'a second payment for the same bill waits for an admin');
  await call(creator, 'PUT', `/campaigns/${cpId}/payment`, { amount: 50 });
  assert.equal((await call(creator, 'POST', `/campaigns/${cpId}/checkout`, { gateway: 'paypal' })).url, 'https://paypal.test/ORDER12345');
  for (let i = 0; i < 2; i += 1) assert.equal((await call(creator, 'POST', `/campaigns/${cpId}/checkout/paypal`, { order: 'ORDER12345' })).status, 200);
  assert.equal(await hook('paypal', JSON.stringify({ event_type: 'PAYMENT.CAPTURE.COMPLETED', resource: { id: 'CAPTURE12345' } })), 200);
  assert.equal(await budget(), 135, 'PayPal counts once');
  await call(creator, 'PUT', `/campaigns/${cpId}/payment`, { amount: 20 });
  const rzp = (await call(creator, 'POST', `/campaigns/${cpId}/checkout`, { gateway: 'razorpay' })).url.split('/')[3];
  await call(creator, 'DELETE', `/campaigns/${cpId}/payment`);
  const note = JSON.stringify({ event: 'payment_link.paid', payload: { payment_link: { entity: { notes: { deposit: rzp } } }, payment: { entity: { id: 'pay_1', amount: 2000, currency: 'USD' } } } });
  assert.equal(await hook('razorpay', note, { 'X-Razorpay-Signature': 'bad' }), 400);
  assert.equal(await hook('razorpay', note, { 'X-Razorpay-Signature': crypto.createHmac('sha256', 'rzpsec').update(note).digest('hex') }), 200);
  assert.equal(await budget(), 153, 'money that arrives after a cancel still counts');
  const after = await call(admin, 'GET', '/admin/money');
  assert.equal(after.totals.holding >= after.totals.owed, true);
  assert.equal(after.weeks.length, 12);
  assert.equal(Math.round(after.weeks.reduce((n, w) => n + w.in, 0) * 100), Math.round(after.totals.received * 100), 'the chart adds up');
  assert.ok(!JSON.stringify(after).includes('whsec_x'), 'keys never leave the server');
  await set({ signups: false });
  assert.equal((await call(null, 'POST', '/auth/signup', { name: 'x', email: 'x@example.test', password: 'test-pass' })).status, 403);
  assert.ok((await call(admin, 'GET', '/admin/log')).items.length > 10);
  execFileSync(process.execPath, ['--no-warnings', 'scripts/admin.mjs', 'make-admin', 'creator@example.test'], { env });
  assert.equal((await me(creator)).role, 'admin');
  console.log('Marketplace checks passed');
} finally {
  bank.close();
  server.kill();
  await new Promise((r) => server.once('exit', r));
  await own.remove();
  fs.rmSync(dir, { recursive: true, force: true, maxRetries: 20, retryDelay: 100 });
}
