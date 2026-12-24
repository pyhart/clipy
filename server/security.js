import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { CONFIG, DATA_DIR, DIST_DIR } from './config.js';
import { copyDatabase, db } from './db.js';

/* Who is calling. Behind Cloudflare Pages the address comes in a header, which only counts together with the shared secret. */
const SECRET = process.env.PROXY_SECRET || '';
export const same = (a, b) => { const x = Buffer.from(String(a)); const y = Buffer.from(String(b || '')); return x.length === y.length && crypto.timingSafeEqual(x, y); };
export const ipOf = (req) => (SECRET && same(SECRET, req.get('x-proxy-secret')) && req.get('x-client-ip')) || req.ip || '';

/* Counts tries per key. It lives in memory, which is enough for one server. */
const seen = new Map();
export function hit(key, max, ms) {
  const now = Date.now();
  let b = seen.get(key);
  if (!b || b.until < now) { b = { n: 0, until: now + ms }; seen.set(key, b); }
  b.n += 1;
  return b.n > max ? Math.ceil((b.until - now) / 1000) : 0;
}
export const tries = (key) => { const b = seen.get(key); return b && b.until > Date.now() ? b.n : 0; };
export const forget = (key) => seen.delete(key);
setInterval(() => {
  const now = Date.now();
  for (const [k, b] of seen) if (b.until < now) seen.delete(k);
}, 60000).unref();

export function tooMany(res, wait) {
  const min = Math.ceil(wait / 60);
  res.set('Retry-After', String(wait)).status(429).json({ error: `Too many tries. Wait ${min} ${min === 1 ? 'minute' : 'minutes'} and try again.` });
}
export const limit = (name, max, ms) => (req, res, next) => {
  const wait = hit(`${name}|${ipOf(req)}`, max, ms);
  return wait ? tooMany(res, wait) : next();
};
export const HOUR = 3600e3;

/* Inline scripts of the built page are allowed by their fingerprint, so no other inline script can run. */
const html = path.join(DIST_DIR, 'index.html');
const inline = fs.existsSync(html) ? [...fs.readFileSync(html, 'utf8').replaceAll('\r\n', '\n').matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => `'sha256-${crypto.createHash('sha256').update(m[1]).digest('base64')}'`) : [];
const CSP = [
  "default-src 'self'", `script-src 'self' ${inline.join(' ')}`, "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:", "media-src 'self' blob:", "font-src 'self' data:",
  "connect-src 'self'", "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'self'"
].join('; ');
export function headers(_req, res, next) {
  res.set({
    'Content-Security-Policy': CSP, 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'SAMEORIGIN', 'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()', ...(CONFIG.cookieSecure && { 'Strict-Transport-Security': 'max-age=31536000' })
  });
  next();
}

/* Another website must not be able to act with the login of a visitor. Webhooks are not sent by browsers, so they pass. */
export function ownSiteOnly(req, res, next) {
  const from = req.get('sec-fetch-site');
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method) || !from || from === 'same-origin' || from === 'none') return next();
  return res.status(403).json({ error: 'This request came from another website' });
}

/* Stops one account from filling the disk. Runs before the upload is accepted. */
export async function roomFor(req, res, next) {
  const size = Number(req.get('content-length')) || 0;
  const n = async (sql) => (await db.prepare(sql).get(req.auth.user.id)).n;
  const used = await n('SELECT COALESCE(SUM(file_size), 0) AS n FROM sources WHERE user_id = ?') + await n('SELECT COALESCE(SUM(output_size), 0) AS n FROM clips WHERE user_id = ?');
  if (used + size > CONFIG.maxStorageBytes) return res.status(413).json({ error: 'Your storage is full. Delete old videos or clips first.' });
  const disk = fs.statfsSync(DATA_DIR);
  if (disk.bavail * disk.bsize < size + 1024 ** 3) return res.status(507).json({ error: 'The server has no space left. Try again later.' });
  return next();
}

/* Once an hour: old logins and used links go, and the database is copied once a day. The last 7 copies stay. */
export async function housekeeping() {
  const now = Date.now();
  await db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(now);
  await db.prepare('DELETE FROM auth_links WHERE expires_at < ?').run(now);
  if (!await db.prepare('SELECT 1 FROM users LIMIT 1').get()) return;
  const dir = path.join(DATA_DIR, 'backups');
  fs.mkdirSync(dir, { recursive: true });
  const mine = () => fs.readdirSync(dir).filter((f) => /^auto-[\dT-]+\.db$/.test(f)).sort();
  const last = mine().at(-1);
  if (last && now - fs.statSync(path.join(dir, last)).mtimeMs < 24 * HOUR) return;
  await copyDatabase(path.join(dir, `auto-${new Date().toISOString().slice(0, 19).replaceAll(':', '-')}.db`));
  mine().slice(0, -7).forEach((f) => fs.rmSync(path.join(dir, f), { force: true }));
}
