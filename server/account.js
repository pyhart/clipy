import crypto from 'node:crypto';
import express from 'express';
import { hashPassword, keyOf, requireAuth, verifyPassword } from './auth.js';
import { db, newId, sanitizeUser } from './db.js';
import { mailLater, mailMissing, mailReady, sendMail } from './mail.js';
import { HOUR, hit, limit, tooMany } from './security.js';
import { dropClients } from './services/events.js';
import { Bad, getSettings, log, notifyAdmins, requireAdmin, route, text } from './settings.js';

/* Email checks, forgotten passwords, devices and messages to support. */
export const account = express.Router();
export const goodEmail = (v) => { const s = text(v, 160).toLowerCase(); return /^[^\s@<>"',;:]+@[^\s@<>"',;:]+\.[^\s@<>"',;:]+$/.test(s) ? s : ''; };

/* A link works once. Only its fingerprint is saved, so a copy of the database cannot be used to get in. */
async function makeLink(userId, kind, ms) {
  const token = crypto.randomBytes(32).toString('base64url');
  await db.prepare('DELETE FROM auth_links WHERE user_id = ? AND kind = ?').run(userId, kind);
  await db.prepare('INSERT INTO auth_links (hash, user_id, kind, expires_at) VALUES (?, ?, ?, ?)').run(keyOf(token), userId, kind, Date.now() + ms);
  /* After the # the token is never sent to a server or saved in its log. */
  return `/${kind}#${token}`;
}
async function useLink(token, kind) {
  const row = await db.prepare('DELETE FROM auth_links WHERE hash = ? AND kind = ? AND expires_at > ? RETURNING user_id').get(keyOf(text(token, 100)), kind, Date.now());
  if (!row) throw new Bad('This link is old or was already used. Ask for a new one');
  return row.user_id;
}
export async function sendVerify(user) {
  if (mailReady()) mailLater({ to: user.email, subject: 'Confirm your email', lines: [`Hi ${user.name},`, 'Press the button to confirm that this email is yours.'], button: ['Confirm email', await makeLink(user.id, 'verify', 48 * HOUR)], small: 'If you did not make an account, ignore this email.' });
}
export const warn = (user, what) => mailLater({ to: user.email, subject: what, lines: [`Hi ${user.name},`, `${what}.`, 'If this was not you, choose a new password now and write to support.'], button: ['Choose a new password', '/forgot'] });

account.post('/auth/forgot', limit('forgot', 10, HOUR), route(async (req, res) => {
  if (!mailReady()) throw new Bad('Email is not set up on this site yet. Write to support to get a new password', 503);
  const email = goodEmail(req.body?.email);
  if (!email) throw new Bad('Enter your email');
  const u = await db.prepare('SELECT id, name, email FROM users WHERE email = ? AND suspended = 0').get(email);
  if (u && !hit(`forgot|${email}`, 3, HOUR)) mailLater({ to: u.email, subject: 'Choose a new password', lines: [`Hi ${u.name},`, 'Press the button to choose a new password. The link works for one hour.'], button: ['Choose a new password', await makeLink(u.id, 'reset', HOUR)], small: 'If you did not ask for this, ignore this email. Your password stays the same.' });
  /* Always the same answer, so nobody can find out who has an account. */
  res.json({ ok: true });
}));
account.post('/auth/reset', limit('reset', 20, HOUR), route(async (req, res) => {
  const password = String(req.body?.password || '');
  if (password.length < 8) throw new Bad('Use at least 8 characters');
  const id = await useLink(req.body?.token, 'reset');
  /* The link came by email, so the email is confirmed as well. */
  await db.prepare('UPDATE users SET password_hash = ?, verified = 1, updated_at = ? WHERE id = ?').run(hashPassword(password), Date.now(), id);
  await db.prepare('DELETE FROM sessions WHERE user_id = ?').run(id);
  dropClients(id);
  warn(await db.prepare('SELECT name, email FROM users WHERE id = ?').get(id), 'Your password was changed');
  res.json({ ok: true });
}));
account.post('/auth/verify', limit('verify', 30, HOUR), route(async (req, res) => {
  await db.prepare('UPDATE users SET verified = 1 WHERE id = ?').run(await useLink(req.body?.token, 'verify'));
  res.json({ ok: true });
}));
account.post('/auth/verify/send', requireAuth, async (req, res) => {
  const wait = hit(`resend|${req.auth.user.id}`, 5, HOUR);
  if (wait) return tooMany(res, wait);
  if (!mailReady()) return res.status(503).json({ error: 'Email is not set up on this site yet' });
  if (!req.auth.user.verified) await sendVerify(req.auth.user);
  return res.json({ ok: true });
});
account.post('/auth/email', requireAuth, limit('email', 10, HOUR), route(async (req, res) => {
  const me = req.auth.user;
  const email = goodEmail(req.body?.email);
  if (!email) throw new Bad('Enter a real email');
  if (!verifyPassword(String(req.body?.password || ''), (await db.prepare('SELECT password_hash FROM users WHERE id = ?').get(me.id)).password_hash)) throw new Bad('The password is not right');
  if (email === me.email) throw new Bad('That is already your email');
  if (await db.prepare('SELECT 1 FROM users WHERE email = ?').get(email)) throw new Bad('That email cannot be used', 409);
  await db.prepare('UPDATE users SET email = ?, verified = 0, updated_at = ? WHERE id = ?').run(email, Date.now(), me.id);
  await db.prepare('DELETE FROM auth_links WHERE user_id = ?').run(me.id);
  warn(me, 'The email of your account was changed');
  const user = sanitizeUser(await db.prepare('SELECT * FROM users WHERE id = ?').get(me.id));
  await sendVerify(user);
  res.json({ user });
}));

/* ---------------- Devices ---------------- */
account.get('/auth/sessions', requireAuth, route(async (req, res) => {
  const rows = await db.prepare('SELECT token, agent, seen_at, created_at FROM sessions WHERE user_id = ? AND expires_at > ? ORDER BY seen_at DESC').all(req.auth.user.id, Date.now());
  res.json({ items: rows.map((s) => ({ id: s.token.slice(2, 14), agent: s.agent, seenAt: s.seen_at || s.created_at, current: s.token === req.auth.token })) });
}));
account.delete('/auth/sessions', requireAuth, route(async (req, res) => {
  const { changes } = await db.prepare('DELETE FROM sessions WHERE user_id = ? AND token <> ?').run(req.auth.user.id, req.auth.token);
  res.json({ closed: Number(changes) });
}));

/* ---------------- Support ---------------- */
account.post('/support', limit('support', 5, HOUR), route(async (req, res) => {
  /* People do not see this field. Programs that fill in every field do. */
  if (req.body?.website) return res.json({ ok: true });
  const name = text(req.body?.name, 80);
  const email = goodEmail(req.body?.email);
  const message = text(req.body?.message, 3000);
  if (!name || !email || message.length < 5) throw new Bad('Fill in your name, your email and a message');
  await db.prepare('INSERT INTO support (id, name, email, message, created_at) VALUES (?, ?, ?, ?, ?)').run(newId('sup'), name, email, message, Date.now());
  await notifyAdmins(`${name} wrote to support`, '/app/admin/support');
  const { supportEmail } = await getSettings();
  if (supportEmail) mailLater({ to: supportEmail, replyTo: email, subject: `Support: ${name}`, lines: [`${name} (${email}) wrote:`, message], button: ['Open support', '/app/admin/support'], small: 'Reply to this email to answer.' });
  return res.status(201).json({ ok: true });
}));
account.get('/admin/support', requireAdmin, route(async (_req, res) => res.json({ items: await db.prepare('SELECT id, name, email, message, done, created_at AS createdAt FROM support ORDER BY done, created_at DESC LIMIT 200').all() })));
account.patch('/admin/support/:id', requireAdmin, route(async (req, res) => {
  if (!(await db.prepare('UPDATE support SET done = ? WHERE id = ?').run(req.body?.done ? 1 : 0, req.params.id)).changes) throw new Bad('Message not found', 404);
  res.json({ ok: true });
}));

/* ---------------- Email status ---------------- */
account.get('/admin/mail', requireAdmin, route((_req, res) => res.json({ ready: mailReady(), missing: mailMissing() })));
account.post('/admin/mail/test', requireAdmin, limit('mailtest', 10, HOUR), async (req, res) => {
  const { email } = req.auth.user;
  try {
    await sendMail({ to: email, subject: 'Email works', lines: ['This is a test. Your site can send email.'] });
    await log(req, 'Sent a test email');
    res.json({ to: email });
  } catch (err) { res.status(502).json({ error: `The email was not sent: ${text(err.message, 200)}` }); }
});
