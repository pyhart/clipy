import crypto from 'node:crypto';
import { PUBLIC_URL } from './mail.js';
import { Bad } from './settings.js';
import { getSecret, setSecret } from './secret.js';

/* Online payments. The admin adds the keys in the dashboard. They are locked (see secret.js) before the database,
   and never sent back to the browser. Old installs that still keep keys in .env keep working.
   Signature checks follow webhook-verification.ts from the Key repository (MIT). */
const e = process.env;
const TEST = e.PAYMENT_TEST_API;
const paypalApi = (mode) => TEST || (mode === 'live' ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com');
const API = { stripe: TEST || 'https://api.stripe.com', razorpay: TEST || 'https://api.razorpay.com' };

/* Each way to pay, the fields the admin fills in, and which ones must be there before it works.
   "secret: false" fields (like the PayPal mode) may be shown back to the browser. Everything else never is. */
export const SPEC = {
  stripe: { name: 'Stripe', good: 'Cards, Apple Pay and Google Pay', url: 'https://dashboard.stripe.com/apikeys', events: ['checkout.session.completed', 'checkout.session.async_payment_succeeded'],
    fields: [['secretKey', 'Secret key', 'sk_live_... or sk_test_...'], ['webhookSecret', 'Webhook signing secret', 'whsec_...']], required: ['secretKey', 'webhookSecret'] },
  paypal: { name: 'PayPal', good: 'PayPal balance and cards', url: 'https://developer.paypal.com/dashboard', events: ['CHECKOUT.ORDER.APPROVED', 'PAYMENT.CAPTURE.COMPLETED'],
    fields: [['clientId', 'Client ID', ''], ['clientSecret', 'Secret', ''], ['mode', 'Mode', '', false]], required: ['clientId', 'clientSecret'] },
  razorpay: { name: 'Razorpay', good: 'Mostly for accounts in India', url: 'https://dashboard.razorpay.com', events: ['payment_link.paid'],
    fields: [['keyId', 'Key ID', 'rzp_live_... or rzp_test_...'], ['keySecret', 'Key secret', ''], ['webhookSecret', 'Webhook secret', '']], required: ['keyId', 'keySecret', 'webhookSecret'] }
};
/* The .env names that still work for people who set keys before. The dashboard value wins over these. */
const ENV = {
  stripe: { secretKey: 'STRIPE_SECRET_KEY', webhookSecret: 'STRIPE_WEBHOOK_SECRET' },
  paypal: { clientId: 'PAYPAL_CLIENT_ID', clientSecret: 'PAYPAL_CLIENT_SECRET', mode: 'PAYPAL_MODE' },
  razorpay: { keyId: 'RAZORPAY_KEY_ID', keySecret: 'RAZORPAY_KEY_SECRET', webhookSecret: 'RAZORPAY_WEBHOOK_SECRET' }
};
const secretKeys = (id) => SPEC[id].fields.filter(([, , , vis]) => vis !== false).map(([k]) => k);

/* The live keys for one way to pay: what the admin saved, or the .env value, or empty. Never leaves the server. */
async function conf(id) {
  const stored = JSON.parse((await getSecret(`gw.${id}`)) || '{}');
  const out = {};
  for (const [k] of SPEC[id].fields) out[k] = String(stored[k] ?? (ENV[id][k] ? e[ENV[id][k]] : '') ?? '');
  out.storedKeys = Object.keys(stored);
  return out;
}
const isReady = (id, c) => SPEC[id].required.every((k) => c[k]);
const isTest = (id, c) => (id === 'paypal' ? c.mode !== 'live' : /_test_/.test(c.secretKey || c.keyId || ''));

export async function openGateways() {
  const list = [];
  for (const id of Object.keys(SPEC)) { const c = await conf(id); if (isReady(id, c)) list.push({ id, name: SPEC[id].name }); }
  return list;
}
/* For the admin page. Says only whether each field is set and where from, never the value itself. The mode is not a secret, so it is shown. */
export async function gatewayStatus() {
  const out = [];
  for (const id of Object.keys(SPEC)) {
    const c = await conf(id);
    /* True when a key still comes from .env and not the dashboard, so the page can say "Disconnect" will not clear it. */
    const fromEnv = secretKeys(id).some((k) => !c.storedKeys.includes(k) && ENV[id][k] && e[ENV[id][k]]);
    out.push({
      id, name: SPEC[id].name, good: SPEC[id].good, url: SPEC[id].url, events: SPEC[id].events,
      ready: isReady(id, c), test: isTest(id, c), mode: id === 'paypal' ? (c.mode === 'live' ? 'live' : 'sandbox') : undefined,
      webhook: `${PUBLIC_URL}/api/webhooks/pay/${id}`, fromEnv,
      fields: SPEC[id].fields.map(([k, label, hint, vis]) => ({ key: k, label, hint, secret: vis !== false, set: Boolean(c[k]), value: vis === false ? c[k] : undefined }))
    });
  }
  return out;
}

const clean = (v) => { const s = String(v ?? '').trim(); if (/[\u0000-\u001f]/.test(s)) throw new Bad('That key has line breaks or hidden characters in it'); return s.slice(0, 400); };
/* Save keys for one way to pay. A field left blank keeps what is there, so the admin need not retype a secret to change the mode.
   To clear everything, use removeGateway. Returns the name, with no secret in it. */
export async function saveGateway(id, body) {
  if (!SPEC[id]) throw new Bad('Unknown way to pay', 404);
  const stored = JSON.parse((await getSecret(`gw.${id}`)) || '{}');
  const next = { ...stored };
  for (const [k, , , vis] of SPEC[id].fields) {
    if (!(k in (body || {}))) continue;
    if (k === 'mode') { next.mode = body.mode === 'live' ? 'live' : 'sandbox'; continue; }
    const v = clean(body[k]);
    if (v) next[k] = v; else if (vis === false) delete next[k];
  }
  await setSecret(`gw.${id}`, JSON.stringify(next));
  return SPEC[id].name;
}
export async function removeGateway(id) {
  if (!SPEC[id]) throw new Bad('Unknown way to pay', 404);
  await setSecret(`gw.${id}`, '');
  return SPEC[id].name;
}

async function call(base, path, { method = 'POST', headers = {}, body } = {}) {
  let res;
  try { res = await fetch(base + path, { method, headers, body, signal: AbortSignal.timeout(20000) }); } catch { throw new Bad('The payment company did not answer. Try again', 502); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    console.error('Payment error', path.split('?')[0], res.status, data?.error?.message || data?.error?.description || data?.message || '');
    throw Object.assign(new Bad('The payment could not be started. Try again or pick another way', 502), { issue: data?.details?.[0]?.issue });
  }
  return data;
}
const basic = (user, pass) => `Basic ${Buffer.from(`${user}:${pass}`).toString('base64')}`;
const json = (auth, body, extra) => ({ headers: { 'Content-Type': 'application/json', Authorization: auth, ...extra }, body: JSON.stringify(body) });

async function paypalCall(c, path, options = {}) {
  const base = paypalApi(c.mode);
  const { access_token: token } = await call(base, '/v1/oauth2/token', { headers: { Authorization: basic(c.clientId, c.clientSecret), 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=client_credentials' });
  return call(base, path, { method: options.method, ...(options.method === 'GET' ? { headers: { Authorization: `Bearer ${token}` } } : json(`Bearer ${token}`, options.body || {}, options.id && { 'PayPal-Request-Id': options.id })) });
}
const fromCapture = (c) => (c?.status === 'COMPLETED' ? { deposit: c.custom_id, cents: Math.round(Number(c.amount.value) * 100), currency: c.amount.currency_code, reference: `PayPal ${c.id}` } : null);
/* The buyer approved the order. Taking the money twice is not possible: PayPal answers "already captured". */
export async function capturePaypal(order) {
  const c = await conf('paypal');
  if (!isReady('paypal', c) || !/^[A-Z0-9]{8,30}$/.test(order)) throw new Bad('Unknown payment', 404);
  let data;
  try { data = await paypalCall(c, `/v2/checkout/orders/${order}/capture`, { id: `capture-${order}` }); } catch (err) {
    if (err.issue !== 'ORDER_ALREADY_CAPTURED') throw err;
    data = await paypalCall(c, `/v2/checkout/orders/${order}`, { method: 'GET' });
  }
  return fromCapture(data.purchase_units?.[0]?.payments?.captures?.[0]);
}

/* Makes the payment page and returns its address. All amounts are US dollars. */
export async function startCheckout(id, { deposit, cents, title, email, name, campaign }) {
  const c = SPEC[id] && (await conf(id));
  if (!c || !isReady(id, c)) throw new Bad('This way to pay is not set up');
  const back = `${PUBLIC_URL}/app/campaigns/${campaign}`;
  const about = `Budget: ${title}`.slice(0, 120);
  if (id === 'stripe') {
    const body = new URLSearchParams({
      mode: 'payment', client_reference_id: deposit, 'metadata[deposit]': deposit, customer_email: email, success_url: `${back}?paid=stripe`, cancel_url: back,
      'line_items[0][quantity]': '1', 'line_items[0][price_data][currency]': 'usd', 'line_items[0][price_data][unit_amount]': String(cents), 'line_items[0][price_data][product_data][name]': about
    });
    return (await call(API.stripe, '/v1/checkout/sessions', { headers: { Authorization: `Bearer ${c.secretKey}`, 'Content-Type': 'application/x-www-form-urlencoded' }, body })).url;
  }
  if (id === 'razorpay') {
    return (await call(API.razorpay, '/v1/payment_links', json(basic(c.keyId, c.keySecret), {
      amount: cents, currency: 'USD', reference_id: `${deposit}_${Date.now().toString(36)}`, description: about, customer: { name, email }, notify: { sms: false, email: false }, notes: { deposit }, callback_url: `${back}?paid=razorpay`, callback_method: 'get'
    }))).short_url;
  }
  const order = await paypalCall(c, '/v2/checkout/orders', { body: {
    intent: 'CAPTURE', purchase_units: [{ custom_id: deposit, description: about, amount: { currency_code: 'USD', value: (cents / 100).toFixed(2) } }],
    payment_source: { paypal: { experience_context: { user_action: 'PAY_NOW', shipping_preference: 'NO_SHIPPING', return_url: `${back}?paid=paypal`, cancel_url: back } } }
  } });
  return order.links?.find((l) => ['payer-action', 'approve'].includes(l.rel))?.href;
}

const same = (a, b) => { const x = Buffer.from(a); const y = Buffer.from(b || ''); return x.length === y.length && crypto.timingSafeEqual(x, y); };
const hmac = (secret, data) => crypto.createHmac('sha256', secret).update(data).digest('hex');
/* Turns a message from a payment company into { deposit, cents, currency, reference }, or null when it is about something else. */
export async function readWebhook(id, req) {
  const c = SPEC[id] && (await conf(id));
  if (!c || !isReady(id, c)) throw new Bad('Not set up', 404);
  const raw = req.rawBody || Buffer.alloc(0);
  const b = req.body || {};
  if (id === 'stripe') {
    const parts = String(req.get('stripe-signature') || '').split(',').map((p) => p.trim().split('='));
    const t = parts.find(([k]) => k === 't')?.[1];
    if (!t || Math.abs(Date.now() / 1000 - Number(t)) > 300) throw new Bad('Bad signature');
    const want = hmac(c.webhookSecret, Buffer.concat([Buffer.from(`${t}.`), raw]));
    if (!parts.some(([k, v]) => k === 'v1' && same(want, v))) throw new Bad('Bad signature');
    const s = b.data?.object;
    if (!['checkout.session.completed', 'checkout.session.async_payment_succeeded'].includes(b.type) || s?.payment_status !== 'paid' || !s.metadata?.deposit) return null;
    return { deposit: s.metadata.deposit, cents: s.amount_total, currency: s.currency, reference: `Stripe ${s.payment_intent || s.id}` };
  }
  if (id === 'razorpay') {
    if (!same(hmac(c.webhookSecret, raw), req.get('x-razorpay-signature'))) throw new Bad('Bad signature');
    const p = b.payload?.payment?.entity;
    const deposit = b.payload?.payment_link?.entity?.notes?.deposit;
    if (b.event !== 'payment_link.paid' || !p || !deposit) return null;
    return { deposit, cents: p.amount, currency: p.currency, reference: `Razorpay ${p.id}` };
  }
  /* PayPal: nothing in the message is trusted. Only the id is used, and PayPal itself is asked about it. */
  const thing = String(b.resource?.id || '');
  if (!/^[A-Z0-9]{8,30}$/.test(thing)) return null;
  if (b.event_type === 'CHECKOUT.ORDER.APPROVED') return capturePaypal(thing);
  if (b.event_type === 'PAYMENT.CAPTURE.COMPLETED') return fromCapture(await paypalCall(c, `/v2/payments/captures/${thing}`, { method: 'GET' }));
  return null;
}
