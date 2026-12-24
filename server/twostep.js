import crypto from 'node:crypto';
import express from 'express';
import { requireAuth, verifyPassword } from './auth.js';
import { warn } from './account.js';
import { db, sanitizeUser, twoStepOff } from './db.js';
import { keyOf } from './keys.js';
import { HOUR, forget, hit, limit, tries } from './security.js';
import { Bad, getSettings, route, text } from './settings.js';

/* Login with a second step. It uses the common 6 digit codes (RFC 6238) that every authenticator app can make. Nobody has to turn it on. */
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const newSecret = () => [...crypto.randomBytes(32)].map((b) => ABC[b & 31]).join('');
function bytesOf(secret) {
  const bits = [...secret].map((c) => ABC.indexOf(c).toString(2).padStart(5, '0')).join('');
  return Buffer.from(bits.match(/.{8}/g).map((b) => parseInt(b, 2)));
}
export function codeAt(secret, step) {
  const n = Buffer.alloc(8);
  n.writeBigUInt64BE(BigInt(step));
  const h = crypto.createHmac('sha1', bytesOf(secret)).update(n).digest();
  return String((h.readUInt32BE(h[19] & 15) & 0x7fffffff) % 1e6).padStart(6, '0');
}
/* Gives back the 30 second step a code belongs to, or 0. One step early or late is fine, because phone clocks differ. */
function stepOf(secret, code, after = 0) {
  const now = Math.floor(Date.now() / 30000);
  return [now, now - 1, now + 1].find((s) => s > after && codeAt(secret, s) === code) || 0;
}
const clean = (v) => text(v, 40).replace(/[\s-]/g, '').toUpperCase();

/* True when the code is right. Every code and backup code works only once. Ten wrong ones stop more tries for 15 minutes. */
export async function checkCode(user, value) {
  const code = clean(value);
  const key = `code|${user.id}`;
  if (tries(key) >= 10) throw new Bad('Too many wrong codes. Wait 15 minutes and try again', 429);
  const step = /^\d{6}$/.test(code) && stepOf(user.totp_secret, code, user.totp_step);
  const ok = step
    ? (await db.prepare('UPDATE users SET totp_step = ? WHERE id = ? AND totp_step < ?').run(step, user.id, step)).changes
    : (await db.prepare('DELETE FROM backup_codes WHERE user_id = ? AND hash = ?').run(user.id, keyOf(`${user.id}:${code}`))).changes;
  if (ok) forget(key); else hit(key, 10, HOUR / 4);
  return Boolean(ok);
}

export const twostep = express.Router();
const rowOf = (req) => db.prepare('SELECT * FROM users WHERE id = ?').get(req.auth.user.id);
const slow = limit('twostep', 30, HOUR);
const needPassword = (req, row) => { if (!verifyPassword(String(req.body?.password || ''), row.password_hash)) throw new Bad('The password is not right'); };

twostep.post('/auth/two-step/start', requireAuth, slow, route(async (req, res) => {
  const row = await rowOf(req);
  if (row.totp_secret) throw new Bad('Two step login is already on');
  needPassword(req, row);
  const secret = newSecret();
  await db.prepare('UPDATE users SET totp_new = ? WHERE id = ?').run(secret, row.id);
  const brand = encodeURIComponent((await getSettings()).brand.replaceAll(':', ' '));
  res.set('Cache-Control', 'no-store').json({ secret, link: `otpauth://totp/${brand}:${encodeURIComponent(row.email)}?secret=${secret}&issuer=${brand}` });
}));
/* It starts only after one right code, so a failed scan cannot lock anyone out. */
twostep.post('/auth/two-step/on', requireAuth, slow, route(async (req, res) => {
  const row = await rowOf(req);
  if (row.totp_secret || !row.totp_new) throw new Bad('Start again');
  const step = stepOf(row.totp_new, clean(req.body?.code));
  if (!step) throw new Bad('That code is not right. Check that the clock of your phone is right');
  const codes = Array.from({ length: 8 }, () => newSecret().slice(0, 10));
  await db.prepare("UPDATE users SET totp_secret = totp_new, totp_new = '', totp_step = ? WHERE id = ?").run(step, row.id);
  await db.prepare('DELETE FROM backup_codes WHERE user_id = ?').run(row.id);
  for (const c of codes) await db.prepare('INSERT INTO backup_codes (user_id, hash) VALUES (?, ?)').run(row.id, keyOf(`${row.id}:${c}`));
  await db.prepare('DELETE FROM sessions WHERE user_id = ? AND token <> ?').run(row.id, req.auth.token);
  warn(row, 'Two step login was turned on');
  res.set('Cache-Control', 'no-store').json({ user: sanitizeUser(await rowOf(req)), codes: codes.map((c) => `${c.slice(0, 5)}-${c.slice(5)}`) });
}));
twostep.post('/auth/two-step/off', requireAuth, slow, route(async (req, res) => {
  const row = await rowOf(req);
  if (!row.totp_secret) throw new Bad('Two step login is already off');
  needPassword(req, row);
  if (!await checkCode(row, req.body?.code)) throw new Bad('That code is not right');
  await twoStepOff(row.id);
  warn(row, 'Two step login was turned off');
  res.json({ user: sanitizeUser(await rowOf(req)) });
}));
