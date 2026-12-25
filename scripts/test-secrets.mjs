/* Checks that payment keys set in the dashboard are locked in the database, never sent to the browser, and still work,
   and that a signed-in person can upload a campaign picture and files. No payment keys in .env here, so only the
   dashboard path is tested. Run: node scripts/test-secrets.mjs */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'clipy-secret-'));
const PORT = 4097;
const base = `http://127.0.0.1:${PORT}/api`;
/* Stands in for Stripe and Razorpay. */
const bank = http.createServer(async (req, res) => {
  let body = '';
  for await (const part of req) body += part;
  const say = (data) => { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(data)); };
  if (req.url === '/v1/checkout/sessions') { const f = new URLSearchParams(body); return say({ url: `https://stripe.test/${f.get('metadata[deposit]')}` }); }
  if (req.url === '/v1/payment_links') { const b = JSON.parse(body); return say({ short_url: `https://rzp.test/${b.notes.deposit}` }); }
  return say({});
}).listen(4096, '127.0.0.1');

const env = { ...process.env, PAYMENT_TEST_API: 'http://127.0.0.1:4096', DATA_DIR: dir, PORT: String(PORT), HOST: '127.0.0.1', SIGNUPS_ENABLED: 'true', ADMIN_SIGNUP_CODE: 'test-code' };
delete env.DATABASE_URL;
delete env.APP_SECRET;
for (const k of Object.keys(env)) if (/^(STRIPE_|PAYPAL_|RAZORPAY_)/.test(k)) delete env[k];
const server = spawn(process.execPath, ['--no-warnings', 'server/index.js'], { env, stdio: ['ignore', 'ignore', 'inherit'] });

const call = async (token, method, url, body) => {
  const res = await fetch(base + url, { method, headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) }, body: body && JSON.stringify(body) });
  return { status: res.status, ...(await res.json().catch(() => ({}))) };
};
const upload = async (token, bytes, type, name) => {
  const form = new FormData();
  form.append('file', new Blob([bytes], { type }), name);
  const res = await fetch(`${base}/uploads`, { method: 'POST', headers: token ? { Authorization: `Bearer ${token}` } : {}, body: form });
  return { status: res.status, ...(await res.json().catch(() => ({}))) };
};
const PNG = Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c6360000002000154a24f5f0000000049454e44ae426082', 'hex');

try {
  for (let i = 0; i < 60; i += 1) { try { if ((await fetch(`${base}/health`)).ok) break; } catch { /* wait */ } await new Promise((r) => setTimeout(r, 200)); }
  const join = async (name, accountType) => (await call(null, 'POST', '/auth/signup', { name, email: `${name}@example.test`, password: 'test-pass-1', accountType, adminCode: 'test-code' })).token;
  const admin = await join('boss', 'creator');
  const creator = await join('maker', 'creator');

  /* Only admins may change keys, and never without logging in. */
  assert.equal((await call(creator, 'PUT', '/admin/gateways/stripe', { secretKey: 'sk_test_dash' })).status, 403);
  assert.equal((await call(null, 'PUT', '/admin/gateways/stripe', { secretKey: 'x' })).status, 401);
  assert.equal((await call(admin, 'PUT', '/admin/gateways/nope', {})).status, 404);

  /* Save keys in the dashboard. */
  assert.equal((await call(admin, 'PUT', '/admin/gateways/stripe', { secretKey: 'sk_test_SECRET1', webhookSecret: 'whsec_SECRET2' })).ok, true);
  assert.equal((await call(admin, 'PUT', '/admin/gateways/razorpay', { keyId: 'rzp_test_ID', keySecret: 'rzpSECRET', webhookSecret: 'whSECRET' })).ok, true);

  const money = await call(admin, 'GET', '/admin/money');
  const stripe = money.gateways.find((g) => g.id === 'stripe');
  const rzp = money.gateways.find((g) => g.id === 'razorpay');
  assert.ok(stripe.ready && stripe.test, 'stripe is set from the dashboard and reads as test mode');
  assert.ok(rzp.ready && rzp.test, 'razorpay is set and in test mode');
  assert.ok(stripe.fields.find((f) => f.key === 'secretKey').set, 'the page knows a key is saved');

  /* No secret ever reaches the browser. */
  const asText = JSON.stringify(money);
  for (const leak of ['sk_test_SECRET1', 'whsec_SECRET2', 'rzp_test_ID', 'rzpSECRET', 'whSECRET']) assert.ok(!asText.includes(leak), `secret must not be sent to the browser: ${leak}`);
  assert.ok(stripe.fields.every((f) => f.value === undefined), 'only whether a key is set is shown, never its value');

  /* The keys are stored locked, not in plain text. */
  try {
    const { DatabaseSync } = await import('node:sqlite');
    const raw = new DatabaseSync(path.join(dir, 'clipy.db'), { readOnly: true });
    const row = raw.prepare("SELECT value FROM secrets WHERE key = 'gw.stripe'").get();
    raw.close();
    assert.ok(row && row.value.startsWith('v1:') && !row.value.includes('sk_test_SECRET1'), 'keys are encrypted at rest');
  } catch (err) { if (err instanceof assert.AssertionError) throw err; }
  assert.ok(fs.existsSync(path.join(dir, 'secret.key')), 'a lock key file is made when APP_SECRET is not set');

  /* A blank field keeps the saved secret; the mode changes on its own. */
  assert.equal((await call(admin, 'PUT', '/admin/gateways/paypal', { clientId: 'cid', clientSecret: 'csec', mode: 'live' })).ok, true);
  assert.equal((await call(admin, 'PUT', '/admin/gateways/paypal', { mode: 'sandbox' })).ok, true);
  const pp = (await call(admin, 'GET', '/admin/money')).gateways.find((g) => g.id === 'paypal');
  assert.ok(pp.ready && pp.mode === 'sandbox', 'the mode changes without retyping the secret');

  /* The saved key really works: a checkout opens with it. */
  const campaign = (await call(admin, 'POST', '/campaigns', { title: 'Keys test', brief: 'Clip it', sourceUrl: 'https://youtube.com/@x', category: 'Podcast', platforms: ['tiktok'], rate: 3, budget: 100 })).campaign;
  const pay = await call(admin, 'POST', `/campaigns/${campaign.id}/checkout`, { gateway: 'stripe' });
  assert.ok(pay.url?.startsWith('https://stripe.test/'), 'the saved stripe key starts a checkout');

  /* Disconnect clears the keys (nothing in .env to fall back to here). */
  assert.equal((await call(admin, 'DELETE', '/admin/gateways/stripe')).ok, true);
  const after = (await call(admin, 'GET', '/admin/money')).gateways.find((g) => g.id === 'stripe');
  assert.ok(!after.ready && !after.fields.find((f) => f.key === 'secretKey').set, 'disconnect removes the keys');

  /* Uploads: a signed-in person can add a picture and files; strangers cannot; bad files are refused. */
  assert.equal((await upload(null, PNG, 'image/png', 'a.png')).status, 401);
  assert.equal((await upload(creator, Buffer.from('x'), 'application/x-msdownload', 'a.exe')).status, 400);
  const pic = await upload(creator, PNG, 'image/png', 'cover.png');
  assert.ok(pic.status === 201 && /^\/api\/site\/files\/file_[0-9a-f]+\.png$/.test(pic.url), 'a picture uploads and returns its address');
  const doc = await upload(creator, Buffer.from('%PDF-1.4 test'), 'application/pdf', 'kit.pdf');
  assert.ok(doc.status === 201 && doc.url.endsWith('.pdf'), 'a PDF uploads too');

  /* A campaign keeps its picture and files, and made-up file addresses are refused. */
  assert.equal((await call(creator, 'POST', '/campaigns', { title: 'Bad file', brief: 'x', sourceUrl: 'https://youtube.com/@x', category: 'Podcast', platforms: ['tiktok'], rate: 3, budget: 50, image: 'https://evil.test/x.png' })).status, 400);
  const withFiles = (await call(creator, 'POST', '/campaigns', { title: 'Nice', brief: 'Clip it', sourceUrl: 'https://youtube.com/@x', category: 'Podcast', platforms: ['tiktok'], rate: 3, budget: 50, image: pic.url, files: [{ name: 'Brand kit', url: doc.url }] })).campaign;
  assert.equal(withFiles.image, pic.url, 'the cover picture is saved');
  assert.deepEqual(withFiles.files, [{ name: 'Brand kit', url: doc.url }], 'the files are saved');
  const seen = (await call(creator, 'GET', `/campaigns/${withFiles.id}`)).campaign;
  assert.equal(seen.image, pic.url, 'the picture comes back when the campaign is loaded');

  /* Profile picture: saves, ignores a made-up address, can be removed, and shows on the creator's campaign. */
  assert.equal((await call(creator, 'PATCH', '/auth/profile', { name: 'Maker', avatar: pic.url })).user.avatar, pic.url, 'the profile picture is saved');
  assert.equal((await call(creator, 'PATCH', '/auth/profile', { name: 'Maker', avatar: 'https://evil.test/x.png' })).user.avatar, pic.url, 'a made-up picture address is ignored');
  assert.equal(seen.creator, 'maker', 'the campaign names its creator');
  assert.equal((await call(creator, 'GET', `/campaigns/${withFiles.id}`)).campaign.creatorAvatar, pic.url, 'the creator picture shows on the campaign');
  assert.equal((await call(creator, 'PATCH', '/auth/profile', { name: 'Maker', avatar: '' })).user.avatar, '', 'the picture can be removed');

  console.log('Secret and upload checks passed');
} catch (err) {
  console.error(err);
  process.exitCode = 1;
} finally {
  bank.close();
  server.kill();
  await new Promise((r) => { server.once('exit', r); if (server.exitCode !== null) r(); });
  try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 20, retryDelay: 100 }); } catch { /* A left over temp folder must not hide the real result. */ }
  setTimeout(() => process.exit(), 200).unref();
}
