import express from 'express';
import { requireAuth } from './auth.js';
import { db, newId } from './db.js';

/* The marketplace: creators post campaigns, clippers submit clip links, creators approve them and pay per view. All money is in cents. */
db.exec(`
  CREATE TABLE IF NOT EXISTS campaigns (
    id TEXT PRIMARY KEY,
    owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    brief TEXT NOT NULL,
    source_url TEXT NOT NULL,
    category TEXT NOT NULL,
    platforms_json TEXT NOT NULL,
    rate_cents INTEGER NOT NULL,
    budget_cents INTEGER NOT NULL,
    max_payout_cents INTEGER NOT NULL DEFAULT 0,
    min_views INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'active',
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS submissions (
    id TEXT PRIMARY KEY,
    campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    platform TEXT NOT NULL,
    url TEXT NOT NULL UNIQUE,
    status TEXT NOT NULL DEFAULT 'pending',
    views INTEGER NOT NULL DEFAULT 0,
    amount_cents INTEGER NOT NULL DEFAULT 0,
    reason TEXT NOT NULL DEFAULT '',
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_campaigns_status ON campaigns(status, created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_submissions_campaign ON submissions(campaign_id, status);
  CREATE INDEX IF NOT EXISTS idx_submissions_user ON submissions(user_id, created_at DESC);
`);

const HOSTS = {
  tiktok: ['tiktok.com'], instagram: ['instagram.com'], youtube: ['youtube.com', 'youtu.be'], facebook: ['facebook.com', 'fb.watch'],
  x: ['x.com', 'twitter.com'], linkedin: ['linkedin.com'], threads: ['threads.net', 'threads.com'], bluesky: ['bsky.app'], pinterest: ['pinterest.com', 'pin.it']
};
export const CATEGORIES = ['Podcast', 'Gaming', 'Music', 'Business', 'Comedy', 'Sports', 'Education', 'Other'];

class Bad extends Error { constructor(message, status = 400) { super(message); this.status = status; } }
const text = (v, max) => String(v ?? '').trim().slice(0, max);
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

/* Approved and paid clips both use up budget. */
const CAMPAIGN = `
  SELECT c.*, u.name AS owner_name,
    (SELECT COALESCE(SUM(amount_cents), 0) FROM submissions s WHERE s.campaign_id = c.id AND s.status IN ('approved', 'paid')) AS spent_cents,
    (SELECT COALESCE(SUM(views), 0) FROM submissions s WHERE s.campaign_id = c.id AND s.status IN ('approved', 'paid')) AS views,
    (SELECT COUNT(*) FROM submissions s WHERE s.campaign_id = c.id) AS clips,
    (SELECT COUNT(*) FROM submissions s WHERE s.campaign_id = c.id AND s.status = 'pending') AS pending
  FROM campaigns c JOIN users u ON u.id = c.owner_id`;
const campaignById = (id) => db.prepare(`${CAMPAIGN} WHERE c.id = ?`).get(id);
const showCampaign = (c, userId) => ({
  id: c.id, title: c.title, brief: c.brief, sourceUrl: c.source_url, category: c.category, platforms: JSON.parse(c.platforms_json),
  rate: c.rate_cents / 100, budget: c.budget_cents / 100, spent: c.spent_cents / 100, maxPayout: c.max_payout_cents / 100, minViews: c.min_views,
  status: c.status, creator: c.owner_name, clips: c.clips, views: c.views, pending: c.pending, mine: c.owner_id === userId, createdAt: c.created_at
});
const showSubmission = (s) => ({
  id: s.id, campaignId: s.campaign_id, campaign: s.campaign_title, clipper: s.clipper, payTo: s.pay_to, platform: s.platform, url: s.url,
  status: s.status, views: s.views, amount: s.amount_cents / 100, reason: s.reason, createdAt: s.created_at
});

function readCampaign(body, old) {
  const has = (k) => !old || body[k] !== undefined;
  const c = old ? { ...old } : { max_payout_cents: 0, min_views: 0, status: 'active' };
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
  if (has('budget')) c.budget_cents = cents(body.budget, 'Budget', 1, 1000000);
  if (body.maxPayout !== undefined) c.max_payout_cents = Number(body.maxPayout) ? cents(body.maxPayout, 'Most one clip can earn', 1, 1000000) : 0;
  if (body.minViews !== undefined) c.min_views = count(body.minViews || 0, 'Fewest views to get paid');
  if (old && body.status !== undefined) {
    if (!['active', 'paused', 'ended'].includes(body.status)) throw new Bad('Unknown status');
    c.status = body.status;
  }
  return c;
}

export const market = express.Router();
const route = (fn) => (req, res) => {
  try { fn(req, res); } catch (err) {
    if (!(err instanceof Bad)) throw err;
    res.status(err.status).json({ error: err.message });
  }
};
const ownCampaign = (req) => {
  const c = campaignById(req.params.id);
  if (!c || c.owner_id !== req.auth.user.id) throw new Bad('Campaign not found', 404);
  return c;
};

/* Public: anyone can see open campaigns before signing up. */
market.get('/campaigns', route((req, res) => {
  const rows = db.prepare(`${CAMPAIGN} WHERE c.status = 'active' ORDER BY c.created_at DESC LIMIT 200`).all();
  res.json({ campaigns: rows.filter((c) => c.spent_cents < c.budget_cents).map((c) => showCampaign(c)) });
}));

market.get('/my/campaigns', requireAuth, route((req, res) => {
  res.json({ campaigns: db.prepare(`${CAMPAIGN} WHERE c.owner_id = ? ORDER BY c.created_at DESC`).all(req.auth.user.id).map((c) => showCampaign(c, req.auth.user.id)) });
}));

market.post('/campaigns', requireAuth, route((req, res) => {
  const c = readCampaign(req.body || {});
  const id = newId('cmp');
  const now = Date.now();
  db.prepare(`INSERT INTO campaigns (id, owner_id, title, brief, source_url, category, platforms_json, rate_cents, budget_cents, max_payout_cents, min_views, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(id, req.auth.user.id, c.title, c.brief, c.source_url, c.category, c.platforms_json, c.rate_cents, c.budget_cents, c.max_payout_cents, c.min_views, now, now);
  res.status(201).json({ campaign: showCampaign(campaignById(id), req.auth.user.id) });
}));

/* Owners get every clip. Everyone else gets only their own clips. */
market.get('/campaigns/:id', requireAuth, route((req, res) => {
  const c = campaignById(req.params.id);
  const me = req.auth.user.id;
  if (!c) throw new Bad('Campaign not found', 404);
  const mine = c.owner_id === me;
  const subs = db.prepare(`SELECT s.*, u.name AS clipper, CASE WHEN ? = 1 AND s.status IN ('approved', 'paid') THEN u.payout_note ELSE '' END AS pay_to
    FROM submissions s JOIN users u ON u.id = s.user_id WHERE s.campaign_id = ? AND (? = 1 OR s.user_id = ?) ORDER BY s.status = 'pending' DESC, s.created_at DESC`).all(mine ? 1 : 0, c.id, mine ? 1 : 0, me);
  if (!mine && c.status !== 'active' && !subs.length) throw new Bad('Campaign not found', 404);
  res.json({ campaign: showCampaign(c, me), submissions: subs.map(showSubmission) });
}));

market.patch('/campaigns/:id', requireAuth, route((req, res) => {
  const old = ownCampaign(req);
  const c = readCampaign(req.body || {}, old);
  if (old.clips && (c.rate_cents < old.rate_cents || c.min_views > old.min_views || (c.max_payout_cents && (!old.max_payout_cents || c.max_payout_cents < old.max_payout_cents)))) {
    throw new Bad('Clippers already sent clips, so you can only make the pay better');
  }
  if (c.budget_cents < old.spent_cents) throw new Bad('Budget cannot be lower than what clippers already earned');
  db.prepare(`UPDATE campaigns SET title = ?, brief = ?, source_url = ?, category = ?, platforms_json = ?, rate_cents = ?, budget_cents = ?, max_payout_cents = ?, min_views = ?, status = ?, updated_at = ? WHERE id = ?`)
    .run(c.title, c.brief, c.source_url, c.category, c.platforms_json, c.rate_cents, c.budget_cents, c.max_payout_cents, c.min_views, c.status, Date.now(), old.id);
  res.json({ campaign: showCampaign(campaignById(old.id), req.auth.user.id) });
}));

market.post('/campaigns/:id/submissions', requireAuth, route((req, res) => {
  const c = campaignById(req.params.id);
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
  if (db.prepare('SELECT 1 FROM submissions WHERE url = ?').get(clean)) throw new Bad('This clip was already sent in', 409);
  const id = newId('sub');
  const now = Date.now();
  db.prepare('INSERT INTO submissions (id, campaign_id, user_id, platform, url, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)').run(id, c.id, req.auth.user.id, platform, clean, now, now);
  res.status(201).json({ submission: showSubmission(db.prepare('SELECT * FROM submissions WHERE id = ?').get(id)) });
}));

market.patch('/submissions/:id', requireAuth, route((req, res) => {
  const s = db.prepare('SELECT * FROM submissions WHERE id = ?').get(req.params.id);
  const c = s && campaignById(s.campaign_id);
  if (!c || c.owner_id !== req.auth.user.id) throw new Bad('Clip not found', 404);
  if (s.status === 'paid') throw new Bad('This clip is already paid');
  const status = req.body?.status;
  let { views, amount_cents: amount } = s;
  let reason = '';
  if (status === 'approved') {
    views = count(req.body?.views, 'Views');
    if (!views) throw new Bad('Enter how many views the clip has');
    if (views < c.min_views) throw new Bad(`This campaign pays from ${c.min_views.toLocaleString('en-US')} views`);
    const left = c.budget_cents - c.spent_cents + (s.status === 'approved' ? s.amount_cents : 0);
    amount = Math.min(Math.floor((views * c.rate_cents) / 1000), c.max_payout_cents || Infinity, left);
    if (amount <= 0) throw new Bad(left <= 0 ? 'The budget is used up. Raise it to approve more clips' : 'That is too few views to earn a cent');
  } else if (status === 'rejected') {
    reason = text(req.body?.reason, 300);
    if (!reason) throw new Bad('Tell the clipper why');
    views = 0;
    amount = 0;
  } else if (status === 'paid') {
    if (s.status !== 'approved') throw new Bad('Approve the clip first');
  } else throw new Bad('Unknown status');
  db.prepare('UPDATE submissions SET status = ?, views = ?, amount_cents = ?, reason = ?, updated_at = ? WHERE id = ?').run(status, views, amount, reason, Date.now(), s.id);
  res.json({ submission: showSubmission(db.prepare('SELECT * FROM submissions WHERE id = ?').get(s.id)), campaign: showCampaign(campaignById(c.id), req.auth.user.id) });
}));

market.get('/my/submissions', requireAuth, route((req, res) => {
  const me = req.auth.user.id;
  const rows = db.prepare('SELECT s.*, c.title AS campaign_title FROM submissions s JOIN campaigns c ON c.id = s.campaign_id WHERE s.user_id = ? ORDER BY s.created_at DESC').all(me);
  const sum = (...st) => rows.filter((r) => st.includes(r.status)).reduce((n, r) => n + r.amount_cents, 0) / 100;
  res.json({
    submissions: rows.map(showSubmission),
    totals: { earned: sum('approved', 'paid'), owed: sum('approved'), paid: sum('paid'), views: rows.reduce((n, r) => n + r.views, 0), pending: rows.filter((r) => r.status === 'pending').length }
  });
}));
