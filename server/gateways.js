import crypto from 'node:crypto';
import { Bad } from './settings.js';

/* Online payments. The keys are secrets, so they live in .env and never in the database or the browser.
   Signature checks follow webhook-verification.ts from the Key repository (MIT). */
const e = process.env;
const TEST = e.PAYMENT_TEST_API;
const API = {
  stripe: TEST || 'https://api.stripe.com',
  razorpay: TEST || 'https://api.razorpay.com',
  paypal: TEST || (e.PAYPAL_MODE === 'live' ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com')
};
export const PUBLIC_URL = (e.PUBLIC_URL || 'http://localhost:5173').replace(/\/+$/, '');
const NAMES = { stripe: 'Card', paypal: 'PayPal', razorpay: 'Razorpay' };
const NEEDS = { stripe: ['STRIPE_SECRET_KEY', 'STRIPE_WEBHOOK_SECRET'], paypal: ['PAYPAL_CLIENT_ID', 'PAYPAL_CLIENT_SECRET'], razorpay: ['RAZORPAY_KEY_ID', 'RAZORPAY_KEY_SECRET', 'RAZORPAY_WEBHOOK_SECRET'] };
const ready = (id) => Boolean(NEEDS[id]?.every((k) => e[k]));
export const openGateways = () => Object.keys(NEEDS).filter(ready).map((id) => ({ id, name: NAMES[id] }));
export const gatewayStatus = () => Object.keys(NEEDS).map((id) => ({ id, ready: ready(id), missing: NEEDS[id].filter((k) => !e[k]), webhook: `${PUBLIC_URL}/api/webhooks/pay/${id}`, test: id === 'paypal' ? e.PAYPAL_MODE !== 'live' : /_test_/.test(e.STRIPE_SECRET_KEY || '') && id === 'stripe' || (id === 'razorpay' && /_test_/.test(e.RAZORPAY_KEY_ID || '')) }));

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

async function paypal(path, options = {}) {
  const { access_token: token } = await call(API.paypal, '/v1/oauth2/token', { headers: { Authorization: basic(e.PAYPAL_CLIENT_ID, e.PAYPAL_CLIENT_SECRET), 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=client_credentials' });
  return call(API.paypal, path, { method: options.method, ...(options.method === 'GET' ? { headers: { Authorization: `Bearer ${token}` } } : json(`Bearer ${token}`, options.body || {}, options.id && { 'PayPal-Request-Id': options.id })) });
}
const fromCapture = (c) => (c?.status === 'COMPLETED' ? { deposit: c.custom_id, cents: Math.round(Number(c.amount.value) * 100), currency: c.amount.currency_code, reference: `PayPal ${c.id}` } : null);
/* The buyer approved the order. Taking the money twice is not possible: PayPal answers "already captured". */
export async function capturePaypal(order) {
  if (!ready('paypal') || !/^[A-Z0-9]{8,30}$/.test(order)) throw new Bad('Unknown payment', 404);
  let data;
  try { data = await paypal(`/v2/checkout/orders/${order}/capture`, { id: `capture-${order}` }); } catch (err) {
    if (err.issue !== 'ORDER_ALREADY_CAPTURED') throw err;
    data = await paypal(`/v2/checkout/orders/${order}`, { method: 'GET' });
  }
  return fromCapture(data.purchase_units?.[0]?.payments?.captures?.[0]);
}

/* Makes the payment page and returns its address. All amounts are US dollars. */
export async function startCheckout(id, { deposit, cents, title, email, name, campaign }) {
  if (!ready(id)) throw new Bad('This way to pay is not set up');
  const back = `${PUBLIC_URL}/app/campaigns/${campaign}`;
  const about = `Budget: ${title}`.slice(0, 120);
  if (id === 'stripe') {
    const body = new URLSearchParams({
      mode: 'payment', client_reference_id: deposit, 'metadata[deposit]': deposit, customer_email: email, success_url: `${back}?paid=stripe`, cancel_url: back,
      'line_items[0][quantity]': '1', 'line_items[0][price_data][currency]': 'usd', 'line_items[0][price_data][unit_amount]': String(cents), 'line_items[0][price_data][product_data][name]': about
    });
    return (await call(API.stripe, '/v1/checkout/sessions', { headers: { Authorization: `Bearer ${e.STRIPE_SECRET_KEY}`, 'Content-Type': 'application/x-www-form-urlencoded' }, body })).url;
  }
  if (id === 'razorpay') {
    return (await call(API.razorpay, '/v1/payment_links', json(basic(e.RAZORPAY_KEY_ID, e.RAZORPAY_KEY_SECRET), {
      amount: cents, currency: 'USD', reference_id: `${deposit}_${Date.now().toString(36)}`, description: about, customer: { name, email }, notify: { sms: false, email: false }, notes: { deposit }, callback_url: `${back}?paid=razorpay`, callback_method: 'get'
    }))).short_url;
  }
  const order = await paypal('/v2/checkout/orders', { body: {
    intent: 'CAPTURE', purchase_units: [{ custom_id: deposit, description: about, amount: { currency_code: 'USD', value: (cents / 100).toFixed(2) } }],
    payment_source: { paypal: { experience_context: { user_action: 'PAY_NOW', shipping_preference: 'NO_SHIPPING', return_url: `${back}?paid=paypal`, cancel_url: back } } }
  } });
  return order.links?.find((l) => ['payer-action', 'approve'].includes(l.rel))?.href;
}

const same = (a, b) => { const x = Buffer.from(a); const y = Buffer.from(b || ''); return x.length === y.length && crypto.timingSafeEqual(x, y); };
const hmac = (secret, data) => crypto.createHmac('sha256', secret).update(data).digest('hex');
/* Turns a message from a payment company into { deposit, cents, currency, reference }, or null when it is about something else. */
export async function readWebhook(id, req) {
  if (!ready(id)) throw new Bad('Not set up', 404);
  const raw = req.rawBody || Buffer.alloc(0);
  const b = req.body || {};
  if (id === 'stripe') {
    const parts = String(req.get('stripe-signature') || '').split(',').map((p) => p.trim().split('='));
    const t = parts.find(([k]) => k === 't')?.[1];
    if (!t || Math.abs(Date.now() / 1000 - Number(t)) > 300) throw new Bad('Bad signature');
    const want = hmac(e.STRIPE_WEBHOOK_SECRET, Buffer.concat([Buffer.from(`${t}.`), raw]));
    if (!parts.some(([k, v]) => k === 'v1' && same(want, v))) throw new Bad('Bad signature');
    const s = b.data?.object;
    if (!['checkout.session.completed', 'checkout.session.async_payment_succeeded'].includes(b.type) || s?.payment_status !== 'paid' || !s.metadata?.deposit) return null;
    return { deposit: s.metadata.deposit, cents: s.amount_total, currency: s.currency, reference: `Stripe ${s.payment_intent || s.id}` };
  }
  if (id === 'razorpay') {
    if (!same(hmac(e.RAZORPAY_WEBHOOK_SECRET, raw), req.get('x-razorpay-signature'))) throw new Bad('Bad signature');
    const p = b.payload?.payment?.entity;
    const deposit = b.payload?.payment_link?.entity?.notes?.deposit;
    if (b.event !== 'payment_link.paid' || !p || !deposit) return null;
    return { deposit, cents: p.amount, currency: p.currency, reference: `Razorpay ${p.id}` };
  }
  /* PayPal: nothing in the message is trusted. Only the id is used, and PayPal itself is asked about it. */
  const thing = String(b.resource?.id || '');
  if (!/^[A-Z0-9]{8,30}$/.test(thing)) return null;
  if (b.event_type === 'CHECKOUT.ORDER.APPROVED') return capturePaypal(thing);
  if (b.event_type === 'PAYMENT.CAPTURE.COMPLETED') return fromCapture(await paypal(`/v2/payments/captures/${thing}`, { method: 'GET' }));
  return null;
}
