import express from 'express';
import { requireAuth } from './auth.js';
import { db, newId } from './db.js';
import { mailReady } from './mail.js';
import { capturePaypal, gatewayStatus, openGateways, readWebhook, removeGateway, saveGateway, startCheckout } from './gateways.js';
import { Bad, getSettings, isAdmin, log, notify, notifyAdmins, requireAdmin, money as route, outside, text } from './settings.js';

/* The marketplace. Creators pay Clipy first, then the campaign opens. Approved clips add to the clipper's balance and Clipy pays it out.
   Card, PayPal and Razorpay payments confirm themselves. Other payments and all payouts are confirmed by an admin. All money is in cents.
   campaigns.budget_cents is only money that has arrived, less the Clipy fee and refunds. */

const HOSTS = {
  tiktok: ['tiktok.com'], instagram: ['instagram.com'], youtube: ['youtube.com', 'youtu.be'], facebook: ['facebook.com', 'fb.watch'],
  x: ['x.com', 'twitter.com'], linkedin: ['linkedin.com'], threads: ['threads.net', 'threads.com'], bluesky: ['bsky.app'], pinterest: ['pinterest.com', 'pin.it']
};
export const CATEGORIES = ['Podcast', 'Gaming', 'Music', 'Business', 'Comedy', 'Sports', 'Education', 'Other'];

const asset = (v) => { const u = text(v, 300); if (!u || /^\/api\/site\/files\/file_[0-9a-f]+\.\w+$/.test(u)) return u; throw new Bad('Upload the file first'); };
const cents = (v, label, min, max) => {
  const n = Math.round(Number(v) * 100);
  if (!Number.isFinite(n) || n < min * 100 || n > max * 100) throw new Bad(`${label} must be between $${min} and $${max.toLocaleString('en-US')}`);
  return n;
};
const count = (v, label) => {
  const n = Number(v);
  if (!Number.isInteger(n) || n < 0 || n > 1e10) throw new Bad(`${label} must be a whole number`);
  return n;
};
const link = (v) => {
  let url;
  try { url = new URL(text(v, 500)); } catch { throw new Bad('Enter a full link that starts with https://'); }
  if (!['https:', 'http:'].includes(url.protocol)) throw new Bad('Enter a full link that starts with https://');
  return url;
};

const CAMPAIGN = `
  SELECT c.*, u.name AS owner_name, u.avatar AS owner_avatar, u.avatar_color AS owner_color,
    (SELECT COALESCE(SUM(amount_cents), 0) FROM submissions s WHERE s.campaign_id = c.id AND s.status = 'approved') AS spent_cents,
    (SELECT COALESCE(SUM(views), 0) FROM submissions s WHERE s.campaign_id = c.id AND s.status = 'approved') AS views,
    (SELECT COUNT(*) FROM submissions s WHERE s.campaign_id = c.id) AS clips,
    (SELECT COUNT(*) FROM submissions s WHERE s.campaign_id = c.id AND s.status = 'pending') AS pending,
    (SELECT d.amount_cents FROM deposits d WHERE d.campaign_id = c.id AND d.status = 'pending') AS due_cents,
    (SELECT d.id FROM deposits d WHERE d.campaign_id = c.id AND d.status = 'pending') AS due_id,
    (SELECT d.fee_percent FROM deposits d WHERE d.campaign_id = c.id AND d.status = 'pending') AS due_fee
  FROM campaigns c JOIN users u ON u.id = c.owner_id`;
const campaignById = (id) => db.prepare(`${CAMPAIGN} WHERE c.id = ?`).get(id);
/* Short code the creator writes on the payment, so it can be matched. */
const codeOf = (id) => id.slice(-8).toUpperCase();
const feeOf = (amount, percent) => Math.round((amount * percent) / 100);
const showCampaign = (c, userId, admin) => ({
  id: c.id, title: c.title, brief: c.brief, sourceUrl: c.source_url, category: c.category, platforms: JSON.parse(c.platforms_json),
  rate: c.rate_cents / 100, budget: c.budget_cents / 100, spent: c.spent_cents / 100, maxPayout: c.max_payout_cents / 100, minViews: c.min_views,
  image: c.image || '', files: JSON.parse(c.files_json || '[]'),
  status: c.status, creator: c.owner_name, creatorAvatar: c.owner_avatar || '', creatorColor: c.owner_color || '#13294b', clips: c.clips, views: c.views, pending: c.pending, mine: c.owner_id === userId, createdAt: c.created_at,
  /* The fee is locked when the payment is created, so a later change never surprises a creator. */
  ...((admin || c.owner_id === userId) && { due: c.due_id ? { amount: c.due_cents / 100, feePercent: c.due_fee, fee: feeOf(c.due_cents, c.due_fee) / 100, code: codeOf(c.due_id) } : null })
});
const showSubmission = (s) => ({
  id: s.id, campaignId: s.campaign_id, campaign: s.campaign_title, clipper: s.clipper, platform: s.platform, url: s.url,
  status: s.status, views: s.views, amount: s.amount_cents / 100, reason: s.reason, createdAt: s.created_at
});

const showPayout = (p) => ({ id: p.id, amount: p.amount_cents / 100, payTo: p.pay_to, status: p.status, reference: p.reference, createdAt: p.created_at });

function readCampaign(body, old) {
  const has = (k) => !old || body[k] !== undefined;
  const c = old ? { ...old } : { max_payout_cents: 0, min_views: 0, budget_cents: 0, image: '', files_json: '[]' };
  if (has('title')) c.title = text(body.title, 90) || (() => { throw new Bad('Give the campaign a title'); })();
  if (has('brief')) c.brief = text(body.brief, 3000) || (() => { throw new Bad('Tell clippers what you want'); })();
  if (has('sourceUrl')) c.source_url = link(body.sourceUrl).href;
  if (has('category')) c.category = CATEGORIES.includes(body.category) ? body.category : 'Other';
  if (has('platforms')) {
    const list = [...new Set(Array.isArray(body.platforms) ? body.platforms : [])].filter((p) => Object.hasOwn(HOSTS, p));
    if (!list.length) throw new Bad('Pick at least one app');
    c.platforms_json = JSON.stringify(list);
  }
  if (has('rate')) c.rate_cents = cents(body.rate, 'Pay per 1,000 views', 0.1, 1000);
  if (body.maxPayout !== undefined) c.max_payout_cents = Number(body.maxPayout) ? cents(body.maxPayout, 'Most one clip can earn', 1, 1000000) : 0;
  if (body.minViews !== undefined) c.min_views = count(body.minViews || 0, 'Fewest views to get paid');
  if (has('image')) c.image = asset(body.image);
  if (has('files')) c.files_json = JSON.stringify((Array.isArray(body.files) ? body.files : []).slice(0, 8).map((x) => ({ name: text(x?.name, 80) || 'File', url: asset(x?.url) })).filter((x) => x.url));
  if (old && body.status !== undefined) {
    if (!['active', 'paused', 'ended'].includes(body.status)) throw new Bad('Unknown status');
    if (!c.budget_cents) throw new Bad('Pay for the campaign first');
    c.status = body.status;
  }
  return c;
}

export const market = express.Router();
const addDeposit = async (campaignId, amount, kind = 'payment', status = 'pending', reference = '', by = '') => {
  const now = Date.now();
  await db.prepare('INSERT INTO deposits (id, campaign_id, kind, amount_cents, fee_percent, status, reference, handled_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run(newId('dep'), campaignId, kind, amount, kind === 'payment' ? (await getSettings()).feePercent : 0, status, reference, by, now, now);
};
/* Requested payouts are already taken off, so the same money cannot be asked for twice. */
const balanceOf = async (userId) => (await db.prepare(`SELECT (SELECT COALESCE(SUM(amount_cents), 0) FROM submissions WHERE user_id = ? AND status = 'approved')
  - (SELECT COALESCE(SUM(amount_cents), 0) FROM payouts WHERE user_id = ? AND status IN ('requested', 'paid')) AS n`).get(userId, userId)).n;
const ownCampaign = async (req) => {
  const c = await campaignById(req.params.id);
  if (!c || (c.owner_id !== req.auth.user.id && !isAdmin(req))) throw new Bad('Campaign not found', 404);
  return c;
};

/* With email set up, people confirm theirs before they post, send clips or ask for money. */
const confirmed = (req, res, next) => (mailReady() && !req.auth.user.verified && !isAdmin(req) ? res.status(403).json({ error: 'Confirm your email first. The link is in your inbox, and you can get a new one in Settings.' }) : next());

/* Public: anyone can see open campaigns before signing up. */
market.get('/campaigns', route(async (req, res) => {
  const rows = await db.prepare(`${CAMPAIGN} WHERE c.status = 'active' ORDER BY c.created_at DESC LIMIT 200`).all();
  res.json({ campaigns: rows.filter((c) => c.spent_cents < c.budget_cents).map((c) => showCampaign(c)) });
}));

market.get('/my/campaigns', requireAuth, route(async (req, res) => {
  res.json({ campaigns: (await db.prepare(`${CAMPAIGN} WHERE c.owner_id = ? ORDER BY c.created_at DESC`).all(req.auth.user.id)).map((c) => showCampaign(c, req.auth.user.id)) });
}));

market.post('/campaigns', requireAuth, confirmed, route(async (req, res) => {
  const c = readCampaign(req.body || {});
  const amount = cents(req.body?.budget, 'Budget', (await getSettings()).minBudget, 1000000);
  const id = newId('cmp');
  const now = Date.now();
  await db.tx(async () => {
    await db.prepare(`INSERT INTO campaigns (id, owner_id, title, brief, source_url, category, platforms_json, rate_cents, budget_cents, max_payout_cents, min_views, image, files_json, status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'unpaid', ?, ?)`).run(id, req.auth.user.id, c.title, c.brief, c.source_url, c.category, c.platforms_json, c.rate_cents, c.budget_cents, c.max_payout_cents, c.min_views, c.image, c.files_json, now, now);
    await addDeposit(id, amount);
  });
  await notifyAdmins(`New campaign to be paid: ${c.title}`, '/app/admin/money/payments');
  res.status(201).json({ campaign: showCampaign(await campaignById(id), req.auth.user.id) });
}));

/* Owners and admins get every clip. Everyone else gets only their own clips. */
market.get('/campaigns/:id', requireAuth, route(async (req, res) => {
  const c = await campaignById(req.params.id);
  const me = req.auth.user.id;
  if (!c) throw new Bad('Campaign not found', 404);
  const mine = c.owner_id === me;
  const review = mine || isAdmin(req);
  const subs = await db.prepare(`SELECT s.*, u.name AS clipper FROM submissions s JOIN users u ON u.id = s.user_id
    WHERE s.campaign_id = ? AND (? = 1 OR s.user_id = ?) ORDER BY s.status = 'pending' DESC, s.created_at DESC`).all(c.id, review ? 1 : 0, me);
  if (!review && c.status !== 'active' && !subs.length) throw new Bad('Campaign not found', 404);
  res.json({ campaign: showCampaign(c, me, isAdmin(req)), submissions: subs.map(showSubmission), review, ...(review && { payMethods: (await getSettings()).payMethods, gateways: await openGateways() }) });
}));

/* Add money, or change the amount of a payment that has not arrived yet. */
market.put('/campaigns/:id/payment', requireAuth, route(async (req, res) => {
  const c = await ownCampaign(req);
  if (c.status === 'ended') throw new Bad('Open the campaign again before you add money');
  const amount = cents(req.body?.amount, 'Amount', 1, 1000000);
  if (c.due_id) await db.prepare("UPDATE deposits SET amount_cents = ?, fee_percent = ?, updated_at = ? WHERE id = ? AND status = 'pending'").run(amount, (await getSettings()).feePercent, Date.now(), c.due_id);
  else {
    await addDeposit(c.id, amount);
    await notifyAdmins(`Money is being added to: ${c.title}`, '/app/admin/money/payments');
  }
  res.json({ campaign: showCampaign(await campaignById(c.id), req.auth.user.id, isAdmin(req)) });
}));

market.delete('/campaigns/:id/payment', requireAuth, route(async (req, res) => {
  const c = await ownCampaign(req);
  await db.prepare("UPDATE deposits SET status = 'cancelled', updated_at = ? WHERE campaign_id = ? AND status = 'pending'").run(Date.now(), c.id);
  res.json({ campaign: showCampaign(await campaignById(c.id), req.auth.user.id) });
}));

/* Money arrived: the fee comes off, the rest becomes budget and a new campaign opens. "amount" is what really arrived. Call inside tx(). */
async function settle(d, c, amount, percent, ref, by) {
  const now = Date.now();
  const fee = feeOf(amount, percent);
  await db.prepare("UPDATE deposits SET status = 'done', amount_cents = ?, fee_percent = ?, fee_cents = ?, reference = ?, handled_by = ?, updated_at = ? WHERE id = ?").run(amount, percent, fee, ref, by, now, d.id);
  await db.prepare("UPDATE campaigns SET budget_cents = budget_cents + ?, status = CASE status WHEN 'unpaid' THEN 'active' ELSE status END, updated_at = ? WHERE id = ?").run(amount - fee, now, c.id);
  await notify(c.owner_id, c.status === 'unpaid' ? `We got your payment. ${c.title} is now open` : `We got your payment. The budget of ${c.title} went up`, `/app/campaigns/${c.id}`);
  return fee;
}
/* A payment company says the money arrived. The same payment can be reported many times, so its reference is only used once.
   A payment that was cancelled here but still paid counts. Anything that does not fit is never guessed: an admin looks at it. */
async function online(p) {
  if (!p) return;
  await db.tx(async () => {
    if (await db.prepare('SELECT 1 FROM deposits WHERE reference = ?').get(p.reference)) return;
    const d = await db.prepare('SELECT * FROM deposits WHERE id = ?').get(p.deposit);
    const c = d && await campaignById(d.campaign_id);
    const sum = `${(p.cents / 100).toFixed(2)} ${String(p.currency).toUpperCase()}`;
    if (!c || d.status === 'done' || d.kind !== 'payment' || String(p.currency).toLowerCase() !== 'usd' || !(p.cents > 0)) await notifyAdmins(`Check this payment by hand: ${sum}, ${p.reference}${c ? `, for ${c.title}` : ''}`, '/app/admin/money/history');
    else {
      await settle(d, c, p.cents, d.fee_percent, p.reference, 'online');
      await notifyAdmins(`${sum} arrived for ${c.title}`, '/app/admin/money/history');
    }
  }, true);
}

market.post('/campaigns/:id/checkout', requireAuth, outside(async (req, res) => {
  const c = await ownCampaign(req);
  if (!c.due_id) throw new Bad('There is nothing to pay');
  const { email, name } = req.auth.user;
  const url = await startCheckout(String(req.body?.gateway), { deposit: c.due_id, cents: c.due_cents, title: c.title, email, name, campaign: c.id });
  if (!/^https?:/.test(url || '')) throw new Bad('The payment could not be started. Try again', 502);
  res.json({ url });
}));
/* The buyer is back from PayPal. The money is taken now. */
market.post('/campaigns/:id/checkout/paypal', requireAuth, outside(async (req, res) => {
  await ownCampaign(req);
  await online(await capturePaypal(String(req.body?.order || '')));
  res.json({ ok: true });
}));
market.post('/webhooks/pay/:gateway', outside(async (req, res) => {
  await online(await readWebhook(req.params.gateway, req));
  res.json({ received: true });
}));

market.patch('/campaigns/:id', requireAuth, route(async (req, res) => {
  const old = await ownCampaign(req);
  const c = readCampaign(req.body || {}, old);
  if (old.clips && (c.rate_cents < old.rate_cents || c.min_views > old.min_views || (c.max_payout_cents && (!old.max_payout_cents || c.max_payout_cents < old.max_payout_cents)))) {
    throw new Bad('Clippers already sent clips, so you can only make the pay better');
  }
  await db.prepare(`UPDATE campaigns SET title = ?, brief = ?, source_url = ?, category = ?, platforms_json = ?, rate_cents = ?, max_payout_cents = ?, min_views = ?, image = ?, files_json = ?, status = ?, updated_at = ? WHERE id = ?`)
    .run(c.title, c.brief, c.source_url, c.category, c.platforms_json, c.rate_cents, c.max_payout_cents, c.min_views, c.image, c.files_json, c.status, Date.now(), old.id);
  if (old.owner_id !== req.auth.user.id) {
    await log(req, `Changed the campaign ${old.title}${c.status !== old.status ? `, now ${c.status}` : ''}`);
    await notify(old.owner_id, `An admin changed your campaign ${c.title}`, `/app/campaigns/${old.id}`);
  }
  res.json({ campaign: showCampaign(await campaignById(old.id), req.auth.user.id) });
}));

market.post('/campaigns/:id/submissions', requireAuth, confirmed, route(async (req, res) => {
  const c = await campaignById(req.params.id);
  if (!c || c.status !== 'active') throw new Bad('This campaign is not taking clips', 404);
  if (c.owner_id === req.auth.user.id) throw new Bad('You cannot send clips to your own campaign');
  if (c.spent_cents >= c.budget_cents) throw new Bad('This campaign has used its whole budget');
  const url = link(req.body?.url);
  const host = url.hostname.toLowerCase().replace(/^www\./, '');
  const platform = Object.keys(HOSTS).find((p) => HOSTS[p].some((h) => host === h || host.endsWith(`.${h}`)));
  if (!platform || !JSON.parse(c.platforms_json).includes(platform)) throw new Bad('The link is not from an app this campaign accepts');
  /* YouTube keeps the video id in "v". Everything else in the query or hash is tracking. */
  const v = platform === 'youtube' && url.searchParams.get('v');
  const clean = `https://${host}${url.pathname.replace(/\/+$/, '')}${v ? `?v=${encodeURIComponent(v)}` : ''}`;
  if (!v && url.pathname.length < 2) throw new Bad('Link to the clip itself, not the home page');
  if (await db.prepare('SELECT 1 FROM submissions WHERE url = ?').get(clean)) throw new Bad('This clip was already sent in', 409);
  const id = newId('sub');
  const now = Date.now();
  await db.prepare('INSERT INTO submissions (id, campaign_id, user_id, platform, url, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)').run(id, c.id, req.auth.user.id, platform, clean, now, now);
  await notify(c.owner_id, `${req.auth.user.name} sent a clip for ${c.title}`, `/app/campaigns/${c.id}`);
  res.status(201).json({ submission: showSubmission(await db.prepare('SELECT * FROM submissions WHERE id = ?').get(id)) });
}));

/* Creators review clips. An admin can step in when a creator does not. Approved money is the clipper's, so it can only go up. */
market.patch('/submissions/:id', requireAuth, route(async (req, res) => {
  const s = await db.prepare('SELECT * FROM submissions WHERE id = ?').get(req.params.id);
  const c = s && await campaignById(s.campaign_id);
  if (!c || (c.owner_id !== req.auth.user.id && !isAdmin(req))) throw new Bad('Clip not found', 404);
  if (s.user_id === req.auth.user.id) throw new Bad('You cannot review your own clip');
  const status = req.body?.status;
  let { views, amount_cents: amount } = s;
  let reason = '';
  if (status === 'approved') {
    views = count(req.body?.views, 'Views');
    if (!views) throw new Bad('Enter how many views the clip has');
    if (s.status === 'approved' && views < s.views) throw new Bad('Views on an approved clip can only go up');
    if (views < c.min_views) throw new Bad(`This campaign pays from ${c.min_views.toLocaleString('en-US')} views`);
    const left = c.budget_cents - c.spent_cents + (s.status === 'approved' ? s.amount_cents : 0);
    amount = Math.max(s.status === 'approved' ? s.amount_cents : 0, Math.min(Math.floor((views * c.rate_cents) / 1000), c.max_payout_cents || Infinity, left));
    if (amount <= 0) throw new Bad(left <= 0 ? 'The budget is used up. Add money to approve more clips' : 'That is too few views to earn a cent');
  } else if (status === 'rejected') {
    if (s.status === 'approved') throw new Bad('This clip is already approved and the money belongs to the clipper');
    reason = text(req.body?.reason, 300);
    if (!reason) throw new Bad('Tell the clipper why');
    views = 0;
    amount = 0;
  } else throw new Bad('Unknown status');
  await db.prepare('UPDATE submissions SET status = ?, views = ?, amount_cents = ?, reason = ?, updated_at = ? WHERE id = ?').run(status, views, amount, reason, Date.now(), s.id);
  const dollars = (n) => `$${(n / 100).toFixed(2)}`;
  if (status === 'rejected') await notify(s.user_id, `Your clip for ${c.title} was not accepted: ${reason}`, `/app/campaigns/${c.id}`);
  else if (amount > s.amount_cents) await notify(s.user_id, s.status === 'approved' ? `Your clip for ${c.title} now earned ${dollars(amount)}` : `Your clip for ${c.title} was approved. You earned ${dollars(amount)}`, '/app/earnings');
  if (c.owner_id !== req.auth.user.id) await log(req, `${status === 'approved' ? 'Approved' : 'Refused'} a clip in ${c.title}`);
  res.json({ submission: showSubmission(await db.prepare('SELECT * FROM submissions WHERE id = ?').get(s.id)), campaign: showCampaign(await campaignById(c.id), req.auth.user.id) });
}));

market.get('/my/submissions', requireAuth, route(async (req, res) => {
  const me = req.auth.user.id;
  const rows = await db.prepare('SELECT s.*, c.title AS campaign_title FROM submissions s JOIN campaigns c ON c.id = s.campaign_id WHERE s.user_id = ? ORDER BY s.created_at DESC').all(me);
  const sum = (list) => list.reduce((n, r) => n + r.amount_cents, 0);
  const payouts = await db.prepare('SELECT * FROM payouts WHERE user_id = ? ORDER BY created_at DESC').all(me);
  res.json({
    submissions: rows.map(showSubmission),
    payouts: payouts.map(showPayout),
    minPayout: (await getSettings()).minPayout,
    totals: { earned: sum(rows) / 100, balance: await balanceOf(me) / 100, onTheWay: sum(payouts.filter((p) => p.status === 'requested')) / 100, paid: sum(payouts.filter((p) => p.status === 'paid')) / 100, views: rows.reduce((n, r) => n + r.views, 0), pending: rows.filter((r) => r.status === 'pending').length }
  });
}));

/* A payout is always the whole balance. The payment details are copied, so later changes in Settings do not redirect it. */
market.post('/my/payouts', requireAuth, confirmed, route(async (req, res) => {
  const me = req.auth.user;
  if (!me.payoutNote) throw new Bad('Add your payment details in Settings first');
  const id = newId('pay');
  await db.tx(async () => {
    if (await db.prepare("SELECT 1 FROM payouts WHERE user_id = ? AND status = 'requested'").get(me.id)) throw new Bad('Your last payout is still on its way');
    const amount = await balanceOf(me.id);
    const { minPayout } = await getSettings();
    if (amount < Math.round(minPayout * 100)) throw new Bad(`You can ask for a payout from $${minPayout}`);
    const now = Date.now();
    await db.prepare('INSERT INTO payouts (id, user_id, amount_cents, pay_to, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)').run(id, me.id, amount, me.payoutNote, now, now);
  });
  await notifyAdmins(`${me.name} asked for a payout`, '/app/admin/money/payouts');
  res.status(201).json({ payout: showPayout(await db.prepare('SELECT * FROM payouts WHERE id = ?').get(id)) });
}));

/* ---------------- Admin ---------------- */
const reference = (req, message) => text(req.body?.reference, 200) || (() => { throw new Bad(message); })();
const refundable = (c) => (c.status === 'ended' && !c.pending ? c.budget_cents - c.spent_cents : 0);

/* The last 12 weeks of money in and out, oldest first. Weeks start on Monday. */
async function weekly() {
  const WEEK = 7 * 864e5;
  const now = new Date();
  const monday = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - ((now.getUTCDay() + 6) % 7));
  const weeks = Array.from({ length: 12 }, (_, i) => ({ start: monday - (11 - i) * WEEK, in: 0, out: 0 }));
  const add = async (sql, k) => (await db.prepare(sql).all(weeks[0].start)).forEach((r) => { const w = weeks[Math.min(11, Math.floor((r.at - weeks[0].start) / WEEK))]; w[k] = Math.round(w[k] * 100 + r.n) / 100; });
  await add("SELECT updated_at AS at, amount_cents AS n FROM deposits WHERE kind = 'payment' AND status = 'done' AND updated_at >= ?", 'in');
  await add("SELECT updated_at AS at, amount_cents AS n FROM payouts WHERE status = 'paid' AND updated_at >= ?", 'out');
  return weeks;
}

market.get('/admin/money', requireAdmin, route(async (req, res) => {
  const one = async (sql) => (await db.prepare(sql).get()).n / 100;
  const received = await one("SELECT COALESCE(SUM(amount_cents), 0) AS n FROM deposits WHERE kind = 'payment' AND status = 'done'");
  const fees = await one("SELECT COALESCE(SUM(fee_cents), 0) AS n FROM deposits WHERE status = 'done'");
  const refunded = await one("SELECT COALESCE(SUM(amount_cents), 0) AS n FROM deposits WHERE kind = 'refund' AND status = 'done'");
  const paidOut = await one("SELECT COALESCE(SUM(amount_cents), 0) AS n FROM payouts WHERE status = 'paid'");
  const earned = await one("SELECT COALESCE(SUM(amount_cents), 0) AS n FROM submissions WHERE status = 'approved'");
  const cents2 = (n) => Math.round(n * 100) / 100;
  res.json({
    ready: (await getSettings()).payMethods.length > 0 || (await openGateways()).length > 0,
    gateways: await gatewayStatus(),
    weeks: await weekly(),
    totals: { received, fees, refunded, paidOut, holding: cents2(received - fees - refunded - paidOut), owed: cents2(earned - paidOut) },
    deposits: (await db.prepare(`SELECT d.*, c.title, u.name, u.email FROM deposits d JOIN campaigns c ON c.id = d.campaign_id JOIN users u ON u.id = c.owner_id WHERE d.status = 'pending' ORDER BY d.created_at`).all())
      .map((d) => ({ id: d.id, code: codeOf(d.id), campaignId: d.campaign_id, campaign: d.title, name: d.name, email: d.email, amount: d.amount_cents / 100, feePercent: d.fee_percent, createdAt: d.created_at })),
    payouts: (await db.prepare(`SELECT p.*, u.name, u.email FROM payouts p JOIN users u ON u.id = p.user_id WHERE p.status = 'requested' ORDER BY p.created_at`).all())
      .map((p) => ({ ...showPayout(p), name: p.name, email: p.email })),
    refunds: (await db.prepare(`${CAMPAIGN} WHERE c.status = 'ended' ORDER BY c.updated_at`).all()).filter((c) => refundable(c) > 0)
      .map((c) => ({ id: c.id, campaign: c.title, name: c.owner_name, amount: refundable(c) / 100 })),
    waiting: (await db.prepare(`${CAMPAIGN} WHERE EXISTS (SELECT 1 FROM submissions s WHERE s.campaign_id = c.id AND s.status = 'pending' AND s.created_at < ?) ORDER BY c.created_at`).all(Date.now() - 3 * 864e5))
      .map((c) => ({ id: c.id, campaign: c.title, name: c.owner_name, pending: c.pending })),
    history: (await db.prepare(`SELECT d.kind, d.amount_cents, d.fee_cents, d.status, d.reference, d.updated_at, u.name FROM deposits d JOIN campaigns c ON c.id = d.campaign_id JOIN users u ON u.id = c.owner_id WHERE d.status != 'pending'
      UNION ALL SELECT 'payout', p.amount_cents, 0, p.status, p.reference, p.updated_at, u.name FROM payouts p JOIN users u ON u.id = p.user_id WHERE p.status != 'requested' ORDER BY 6 DESC LIMIT 100`).all())
      .map((h) => ({ kind: h.kind, amount: h.amount_cents / 100, fee: h.fee_cents / 100, status: h.status, reference: h.reference, at: h.updated_at, name: h.name }))
  });
}));

/* The admin adds or changes the keys for a way to pay. The keys are locked before the database and never sent back. */
market.put('/admin/gateways/:id', requireAdmin, route(async (req, res) => {
  const name = await saveGateway(req.params.id, req.body || {});
  await log(req, `Changed the ${name} payment keys`);
  res.json({ ok: true });
}));
market.delete('/admin/gateways/:id', requireAdmin, route(async (req, res) => {
  const name = await removeGateway(req.params.id);
  await log(req, `Disconnected ${name} payments`);
  res.json({ ok: true });
}));

market.post('/admin/deposits/:id', requireAdmin, route(async (req, res) => {
  await db.tx(async () => {
    const d = await db.prepare("SELECT * FROM deposits WHERE id = ? AND status = 'pending'").get(req.params.id);
    if (!d) throw new Bad('This payment was already handled', 409);
    const c = await campaignById(d.campaign_id);
    const now = Date.now();
    if (req.body?.status === 'cancelled') {
      await db.prepare("UPDATE deposits SET status = 'cancelled', reference = ?, handled_by = ?, updated_at = ? WHERE id = ?").run(reference(req, 'Say why you cancel it'), req.auth.user.id, now, d.id);
      await log(req, `Cancelled a payment of $${d.amount_cents / 100} for ${c.title}`);
      await notify(c.owner_id, `Your payment for ${c.title} was cancelled: ${text(req.body.reference, 200)}`, `/app/campaigns/${c.id}`);
    } else if (req.body?.status === 'done') {
      const amount = cents(req.body.amount, 'Amount', 1, 1000000);
      const percent = req.body.feePercent === undefined ? d.fee_percent : Number(req.body.feePercent);
      if (!(percent >= 0 && percent <= 90)) throw new Bad('The fee must be between 0 and 90');
      const fee = await settle(d, c, amount, percent, reference(req, 'Enter the payment reference'), req.auth.user.id);
      await log(req, `Confirmed $${amount / 100} for ${c.title}, fee $${fee / 100}`);
    } else throw new Bad('Unknown status');
  });
  res.json({ ok: true });
}));

/* A rejected payout puts the money back in the clipper's balance. */
market.post('/admin/payouts/:id', requireAdmin, route(async (req, res) => {
  const status = req.body?.status;
  if (!['paid', 'rejected'].includes(status)) throw new Bad('Unknown status');
  const ref = reference(req, status === 'paid' ? 'Enter the payment reference' : 'Tell the clipper why');
  const done = await db.prepare("UPDATE payouts SET status = ?, reference = ?, handled_by = ?, updated_at = ? WHERE id = ? AND status = 'requested'").run(status, ref, req.auth.user.id, Date.now(), req.params.id);
  if (!done.changes) throw new Bad('This payout was already handled', 409);
  const p = await db.prepare('SELECT p.*, u.email FROM payouts p JOIN users u ON u.id = p.user_id WHERE p.id = ?').get(req.params.id);
  await log(req, `${status === 'paid' ? 'Sent' : 'Refused'} a payout of $${p.amount_cents / 100} to ${p.email}`);
  await notify(p.user_id, status === 'paid' ? `We sent you $${(p.amount_cents / 100).toFixed(2)}` : `We could not send your payout: ${ref}`, '/app/earnings');
  res.json({ ok: true });
}));

/* Unused budget goes back to the creator once the campaign ended and every clip was reviewed. */
market.post('/admin/campaigns/:id/refund', requireAdmin, route(async (req, res) => {
  await db.tx(async () => {
    const c = await campaignById(req.params.id);
    const amount = c ? refundable(c) : 0;
    if (amount <= 0) throw new Bad('Nothing to refund', 409);
    await addDeposit(c.id, amount, 'refund', 'done', reference(req, 'Enter the payment reference'), req.auth.user.id);
    await db.prepare('UPDATE campaigns SET budget_cents = budget_cents - ?, updated_at = ? WHERE id = ?').run(amount, Date.now(), c.id);
    await log(req, `Refunded $${amount / 100} for ${c.title}`);
    await notify(c.owner_id, `We sent back $${(amount / 100).toFixed(2)} from ${c.title}`, `/app/campaigns/${c.id}`);
  });
  res.json({ ok: true });
}));

market.get('/admin/campaigns', requireAdmin, route(async (req, res) => {
  res.json({ campaigns: (await db.prepare(`${CAMPAIGN} ORDER BY c.created_at DESC`).all()).map((c) => showCampaign(c, req.auth.user.id, true)) });
}));
