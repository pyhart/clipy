import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import multer from 'multer';
import { hashPassword, requireAuth } from './auth.js';
import { CONFIG, DATA_DIR } from './config.js';
import { db, newId, twoStepOff } from './db.js';
import { mailLater, mailReady } from './mail.js';
import { broadcast, dropClients } from './services/events.js';

/* Everything the admin panel controls apart from money: settings, site edits, files, people and notifications. */

export class Bad extends Error { constructor(message, status = 400) { super(message); this.status = status; } }
/* A request that changes something counts as a whole or not at all, and the answer is sent only when it is saved.
   "money" requests also wait for each other, so the same dollar is never counted twice. "outside" is for requests that talk to other companies first. */
const answer = (run) => async (req, res) => {
  try { await run(req, res); } catch (err) {
    if (!(err instanceof Bad)) throw err;
    res.status(err.status).json({ error: err.message });
  }
};
const step = (alone) => (fn) => answer(async (req, res) => {
  if (req.method === 'GET') return fn(req, res);
  const send = res.json;
  let body;
  res.json = (v) => { body = v; return res; };
  try { await db.tx(() => fn(req, res), alone); } finally { res.json = send; }
  return res.json(body);
});
export const route = step(false);
export const money = step(true);
export const outside = answer;
export const text = (v, max) => String(v ?? '').trim().slice(0, max);
export const isAdmin = (req) => req.auth.user.role === 'admin';
export const requireAdmin = [requireAuth, (req, res, next) => (isAdmin(req) ? next() : res.status(403).json({ error: 'Admins only' }))];
export const log = (req, action) => db.prepare('INSERT INTO admin_log (who, action, created_at) VALUES (?, ?, ?)').run(req.auth.user.name, action.slice(0, 300), Date.now());

/* ---------------- Settings ---------------- */
const DEFAULTS = {
  brand: 'Clipy', logo: '', icon: '', tagline: '', description: '', shareImage: '', supportEmail: '', signups: true,
  social: { instagram: '', tiktok: '', youtube: '', x: '', facebook: '', linkedin: '' }, terms: '', privacy: '',
  feePercent: 0, minPayout: 10, minBudget: 1, payMethods: [], homeShowcase: true,
  showcase: {
    heading: 'See a campaign', headingAccent: 'come to life',
    title: 'Clip my podcast', budget: 5000, rate: 3, postsLive: 128, spent: 3480, payouts: 2900,
    steps: [{ title: 'Set up your campaign', text: 'Add your videos, a few rules and a budget. You pay once, up front.' }, { title: 'Clippers join', text: 'Many clippers pick it up and post on their own accounts.' }, { title: 'Posts go live', text: 'Your best moments reach feeds far past your own.' }, { title: 'Pay for real views', text: 'You only pay for the verified views the clips bring.' }],
    joiners: [{ name: 'Daily Clips', handle: '@dailyclips', followers: '1.2M' }, { name: 'Cut Master', handle: '@cutmaster', followers: '860K' }, { name: 'Viral Bits', handle: '@viralbits', followers: '540K' }, { name: 'Night Owl', handle: '@nightowl', followers: '2.4M' }],
    apps: [{ app: 'tiktok', views: 1180000 }, { app: 'youtube', views: 760000 }, { app: 'instagram', views: 460000 }]
  },
  banner: { on: true, style: 'christmas', color: '', tag: 'Christmas', text: 'Get paid to clip', extra: 'this holiday', button: 'Find campaigns', link: '/campaigns', ends: '2027-01-01' },
  popup: { on: false, title: '', text: '', image: '', button: '', link: '', ends: '' }
};
const siteLink = (v) => {
  const s = text(v, 500);
  if (!s || /^\/(?!\/)/.test(s) || /^(https?:\/\/|mailto:)[^\s]+$/i.test(s)) return s;
  throw new Bad('A link must start with / or https://');
};
const siteFile = (v) => {
  const s = text(v, 300);
  if (!s || /^\/(api\/site\/files|img|icons|videos)\/[\w./-]+$/.test(s)) return s;
  throw new Bad('Upload the file first');
};
const amount = (label, min, max) => (v) => {
  const n = Math.round(Number(v) * 100) / 100;
  if (!Number.isFinite(n) || n < min || n > max) throw new Bad(`${label} must be between ${min} and ${max}`);
  return n;
};
const whole = (max) => (v) => Math.max(0, Math.min(max, Math.round(Number(v) || 0)));
const day = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? v : '');
const color = (v) => (/^#[0-9a-f]{6}$/i.test(v) ? v : '');
const str = (max) => (v) => text(v, max);
const shape = (rules) => (v, old) => Object.fromEntries(Object.entries(rules).map(([k, read]) => [k, v?.[k] === undefined ? old[k] : read(v[k])]));
const CLEAN = {
  brand: (v) => text(v, 30) || 'Clipy', logo: siteFile, icon: siteFile, shareImage: siteFile, tagline: str(70), description: str(200), terms: str(60000), privacy: str(60000),
  social: shape(Object.fromEntries(Object.keys(DEFAULTS.social).map((k) => [k, siteLink]))), supportEmail: str(120), signups: Boolean,
  feePercent: amount('The fee', 0, 90), minPayout: amount('The smallest payout', 0.01, 10000), minBudget: amount('The smallest budget', 1, 100000), homeShowcase: Boolean,
  showcase: shape({
    heading: str(80), headingAccent: str(80),
    title: str(60), budget: amount('Budget', 0, 100000000), rate: amount('Rate', 0, 100000), postsLive: whole(100000000), spent: amount('Spent', 0, 100000000), payouts: amount('Payouts', 0, 100000000),
    steps: (v) => (Array.isArray(v) ? v : []).slice(0, 6).map((st) => ({ title: text(st?.title, 60), text: text(st?.text, 200) })).filter((st) => st.title),
    joiners: (v) => (Array.isArray(v) ? v : []).slice(0, 6).map((j) => ({ name: text(j?.name, 40), handle: text(j?.handle, 40), followers: text(j?.followers, 20) })).filter((j) => j.name),
    apps: (v) => (Array.isArray(v) ? v : []).slice(0, 6).map((a) => ({ app: text(a?.app, 20), views: whole(1000000000000)(a?.views) })).filter((a) => a.app)
  }),
  payMethods: (v) => (Array.isArray(v) ? v : []).slice(0, 10).map((m) => ({ name: text(m?.name, 60), details: text(m?.details, 600), link: siteLink(m?.link) })).filter((m) => m.name),
  banner: shape({ on: Boolean, style: (v) => (['christmas', 'snow', 'party', 'plain'].includes(v) ? v : 'plain'), color, tag: str(30), text: str(80), extra: str(60), button: str(30), link: siteLink, ends: day }),
  popup: shape({ on: Boolean, title: str(80), text: str(400), image: siteFile, button: str(30), link: siteLink, ends: day })
};
export async function getSettings() {
  const s = structuredClone(DEFAULTS);
  for (const { key, value } of await db.prepare('SELECT key, value FROM settings').all()) {
    if (!(key in s)) continue;
    const v = JSON.parse(value);
    s[key] = v && typeof v === 'object' && !Array.isArray(v) ? { ...s[key], ...v } : v;
  }
  return s;
}
export const signupsOpen = async () => CONFIG.signupsEnabled && (await getSettings()).signups;

/* ---------------- Notifications ---------------- */
/* Never the same time twice, so the newest one is always on top. */
let last = 0;
const now = () => { last = Math.max(Date.now(), last + 1); return last; };
export async function notify(userId, message, link = '', quiet = false) {
  await db.prepare('INSERT INTO notifications (id, user_id, text, link, created_at) VALUES (?, ?, ?, ?, ?)').run(newId('ntf'), userId, message, link, now());
  db.after(() => broadcast('notice', { text: message }, { userId }));
  if (quiet || !mailReady()) return;
  const u = await db.prepare('SELECT email, name FROM users WHERE id = ? AND verified = 1 AND email_notices = 1 AND suspended = 0').get(userId);
  if (u) mailLater({ to: u.email, subject: message, lines: [`Hi ${u.name},`, message], button: ['Open', link || '/app'], small: 'You can turn these emails off in Settings.' });
}
export async function notifyAdmins(message, link) {
  for (const u of await db.prepare("SELECT id FROM users WHERE role = 'admin' AND suspended = 0").all()) await notify(u.id, message, link);
}

export const site = express.Router();

/* Public: what every page needs before it draws. Payment details are never in here. */
site.get('/site', route(async (_req, res) => {
  const { payMethods, terms, privacy, ...s } = await getSettings();
  const firstRun = !await db.prepare('SELECT 1 FROM users LIMIT 1').get();
  const edits = { text: {}, link: {}, media: {} };
  for (const e of await db.prepare('SELECT kind, key, value FROM site_edits').all()) edits[e.kind][e.key] = e.value;
  res.set('Cache-Control', 'no-cache').json({ ...s, terms: Boolean(terms), privacy: Boolean(privacy), mail: mailReady(), signups: await signupsOpen(), firstRun, edits });
}));
site.get('/site/legal/:name', route(async (req, res) => {
  const body = ['terms', 'privacy'].includes(req.params.name) && (await getSettings())[req.params.name];
  if (!body) throw new Bad('Page not found', 404);
  res.json({ text: body });
}));

const FILES = path.join(DATA_DIR, 'site');
fs.mkdirSync(FILES, { recursive: true });
const TYPES = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif', 'image/avif': '.avif', 'video/mp4': '.mp4', 'video/webm': '.webm' };
site.get('/site/files/:name', (req, res) => {
  if (!/^file_[0-9a-f]+\.\w+$/.test(req.params.name)) return res.status(404).json({ error: 'File not found' });
  res.set('X-Content-Type-Options', 'nosniff');
  res.sendFile(req.params.name, { root: FILES, maxAge: '30d', immutable: true }, (err) => { if (err && !res.headersSent) res.status(404).json({ error: 'File not found' }); });
});

/* Any signed-in person can upload a picture or a PDF for their campaign. Files are served from the same place as site files. */
const ASSET_TYPES = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif', 'image/avif': '.avif', 'application/pdf': '.pdf' };
const assetUpload = multer({
  storage: multer.diskStorage({ destination: FILES, filename: (_req, file, cb) => cb(null, `${newId('file')}${ASSET_TYPES[file.mimetype]}`) }),
  limits: { fileSize: 20 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => (ASSET_TYPES[file.mimetype] ? cb(null, true) : cb(new Bad('Use a JPG, PNG, WebP, GIF or PDF file')))
});
site.post('/uploads', requireAuth, assetUpload.single('file'), route((req, res) => {
  if (!req.file) throw new Bad('Choose a file');
  res.status(201).json({ url: `/api/site/files/${req.file.filename}`, name: text(req.file.originalname, 80) });
}));

site.get('/notifications', requireAuth, route(async (req, res) => {
  const me = req.auth.user.id;
  res.json({
    unread: (await db.prepare('SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND read = 0').get(me)).n,
    items: await db.prepare('SELECT id, text, link, read, created_at AS createdAt FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 40').all(me)
  });
}));
site.post('/notifications/read', requireAuth, route(async (req, res) => {
  await db.prepare('UPDATE notifications SET read = 1 WHERE user_id = ?').run(req.auth.user.id);
  res.json({ ok: true });
}));

/* ---------------- Admin ---------------- */
site.use('/admin', requireAdmin);

site.get('/admin/settings', route(async (_req, res) => res.json({ settings: await getSettings(), signupsLocked: !CONFIG.signupsEnabled })));
site.put('/admin/settings', route(async (req, res) => {
  const old = await getSettings();
  const next = Object.entries(req.body || {}).filter(([k]) => Object.hasOwn(CLEAN, k)).map(([k, v]) => [k, CLEAN[k](v, old[k])]);
  if (!next.length) throw new Bad('Nothing to save');
  for (const [k, v] of next) await db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value').run(k, JSON.stringify(v));
  const names = { feePercent: `fee to ${(await getSettings()).feePercent}%`, payMethods: 'ways to pay', banner: 'top bar', popup: 'pop-up', minPayout: 'smallest payout', minBudget: 'smallest budget', supportEmail: 'support email', signups: 'sign ups', homeShowcase: 'home page example', showcase: 'home page example', brand: 'name', logo: 'logo', icon: 'browser icon', tagline: 'tab title', description: 'search text', shareImage: 'share picture', social: 'social links', terms: 'terms', privacy: 'privacy page' };
  await log(req, `Changed ${next.map(([k]) => names[k]).join(', ')}`);
  res.json({ settings: await getSettings() });
}));

/* One changed text, link or picture. An empty text hides it. "value: null" brings the original back. */
site.put('/admin/edits', route(async (req, res) => {
  const { kind, key, value } = req.body || {};
  if (!['text', 'link', 'media'].includes(kind) || typeof key !== 'string' || !key.trim() || key.length > 4000) throw new Bad('Unknown part of the site');
  if (value === null) await db.prepare('DELETE FROM site_edits WHERE kind = ? AND key = ?').run(kind, key);
  else {
    const v = kind === 'text' ? String(value ?? '').slice(0, 4000) : kind === 'link' ? siteLink(value) : siteFile(value);
    if (kind !== 'text' && !v) throw new Bad(kind === 'link' ? 'Enter a link' : 'Upload a file');
    await db.prepare('INSERT INTO site_edits (kind, key, value) VALUES (?, ?, ?) ON CONFLICT (kind, key) DO UPDATE SET value = excluded.value').run(kind, key, v);
  }
  await log(req, `${value === null ? 'Brought back' : 'Edited'} site ${kind === 'media' ? 'picture or video' : kind}: ${key.trim().slice(0, 80)}`);
  res.json({ ok: true });
}));

const upload = multer({
  storage: multer.diskStorage({ destination: FILES, filename: (_req, file, cb) => cb(null, `${newId('file')}${TYPES[file.mimetype]}`) }),
  limits: { fileSize: 80 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => (TYPES[file.mimetype] ? cb(null, true) : cb(new Bad('Use a JPG, PNG, WebP, GIF, MP4 or WebM file')))
});
site.post('/admin/files', upload.single('file'), route((req, res) => {
  if (!req.file) throw new Bad('Choose a file');
  res.status(201).json({ url: `/api/site/files/${req.file.filename}` });
}));

site.get('/admin/users', route(async (_req, res) => {
  res.json({ users: (await db.prepare(`SELECT u.id, u.name, u.email, u.role, u.account_type AS accountType, u.suspended, u.totp_secret <> '' AS twoStep, u.created_at AS createdAt,
    (SELECT COUNT(*) FROM campaigns c WHERE c.owner_id = u.id) AS campaigns, (SELECT COUNT(*) FROM submissions s WHERE s.user_id = u.id) AS clips,
    (SELECT COALESCE(SUM(amount_cents), 0) / 100.0 FROM submissions s WHERE s.user_id = u.id AND s.status = 'approved') AS earned
    FROM users u ORDER BY u.created_at DESC`).all()).map((u) => ({ ...u, suspended: Boolean(u.suspended), twoStep: Boolean(u.twoStep) })) });
}));
const otherUser = async (req) => {
  const u = await db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
  if (!u) throw new Bad('Account not found', 404);
  if (u.id === req.auth.user.id) throw new Bad('You cannot do this to your own account');
  return u;
};
site.patch('/admin/users/:id', route(async (req, res) => {
  const u = await otherUser(req);
  const { role, suspended, accountType } = req.body || {};
  if (['admin', 'user'].includes(role) && role !== u.role) {
    await db.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, u.id);
    await log(req, `${role === 'admin' ? 'Made' : 'Removed'} ${u.email} ${role === 'admin' ? 'an' : 'as'} admin`);
  }
  if (typeof suspended === 'boolean') {
    await db.prepare('UPDATE users SET suspended = ? WHERE id = ?').run(suspended ? 1 : 0, u.id);
    if (suspended) { await db.prepare('DELETE FROM sessions WHERE user_id = ?').run(u.id); dropClients(u.id); }
    await log(req, `${suspended ? 'Blocked' : 'Unblocked'} ${u.email}`);
  }
  if (['creator', 'clipper'].includes(accountType)) await db.prepare('UPDATE users SET account_type = ? WHERE id = ?').run(accountType, u.id);
  res.json({ ok: true });
}));
site.post('/admin/users/:id/password', route(async (req, res) => {
  const u = await otherUser(req);
  const password = crypto.randomBytes(9).toString('base64url');
  await db.prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?').run(hashPassword(password), Date.now(), u.id);
  await db.prepare('DELETE FROM sessions WHERE user_id = ?').run(u.id);
  await log(req, `Reset the password of ${u.email}`);
  res.json({ password });
}));

/* For someone who lost their phone and their backup codes. */
site.post('/admin/users/:id/two-step-off', route(async (req, res) => {
  const u = await otherUser(req);
  await twoStepOff(u.id);
  mailLater({ to: u.email, subject: 'Two step login was turned off', lines: [`Hi ${u.name},`, 'An admin turned off two step login for your account. If you did not ask for this, write to support.'] });
  await log(req, `Turned off two step login for ${u.email}`);
  res.json({ ok: true });
}));

site.post('/admin/notify', route(async (req, res) => {
  const message = text(req.body?.text, 300);
  const link = siteLink(req.body?.link);
  if (!message) throw new Bad('Write a message');
  const to = text(req.body?.to, 160).toLowerCase();
  const rows = to === 'all' ? await db.prepare('SELECT id FROM users WHERE suspended = 0').all()
    : ['creator', 'clipper'].includes(to) ? await db.prepare('SELECT id FROM users WHERE suspended = 0 AND account_type = ?').all(to)
      : await db.prepare('SELECT id FROM users WHERE email = ?').all(to);
  if (!rows.length) throw new Bad('Nobody matches that');
  for (const u of rows) await notify(u.id, message, link, true);
  await log(req, `Sent a message to ${rows.length} ${rows.length === 1 ? 'person' : 'people'}: ${message.slice(0, 80)}`);
  res.json({ sent: rows.length });
}));

/* The first page people and search engines get, already with the name, icon and texts from the settings. */
const esc = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
export async function dress(html, base, name) {
  const s = await getSettings();
  const title = name ? `${name.replace(/\bClipy\b/g, () => s.brand)} | ${s.brand}` : `${s.brand} | ${s.tagline || 'Get paid to clip videos'}`;
  const about = s.description || 'Creators post campaigns. Clippers cut short clips, post them and get paid for the views.';
  /* Our own share picture shows the name Clipy, so a renamed site needs its own. */
  const picture = s.shareImage || (s.brand === 'Clipy' && !s.logo ? '/brand/share.png' : '');
  const tags = [['og:title', title], ['og:description', about], ['og:type', 'website'], ...(picture ? [['og:image', base + picture], ['twitter:card', 'summary_large_image']] : [])];
  return html.replace(/<title>.*?<\/title>/, () => `<title>${esc(title)}</title>`)
    .replace(/<meta name="description"[^>]*>/, () => `<meta name="description" content="${esc(about)}" />\n    ${tags.map(([k, v]) => `<meta property="${k}" content="${esc(v)}" />`).join('\n    ')}`)
    .replace(/<link rel="icon"[^>]*>/, (m) => (s.icon || s.logo ? `<link rel="icon" href="${esc(s.icon || s.logo)}" />` : m))
    .replace(/<link rel="apple-touch-icon"[^>]*>/, (m) => (s.icon || s.logo ? `<link rel="apple-touch-icon" href="${esc(s.icon || s.logo)}" />` : m));
}

site.get('/admin/log', route(async (_req, res) => res.json({ items: await db.prepare('SELECT id, who, action, created_at AS createdAt FROM admin_log ORDER BY id DESC LIMIT 60').all() })));
