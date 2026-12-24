import nodemailer from 'nodemailer';
import './config.js';
import { db } from './db.js';

/* Sends email through any SMTP service. The login for it stays in .env. */
const e = process.env;
export const PUBLIC_URL = (e.PUBLIC_URL || 'http://localhost:5173').replace(/\/+$/, '');
const NEEDS = ['SMTP_HOST', 'MAIL_FROM'];
export const mailMissing = () => NEEDS.filter((k) => !e[k]);
export const mailReady = () => !mailMissing().length;
const port = Number(e.SMTP_PORT || 587);
const box = mailReady() && nodemailer.createTransport({
  host: e.SMTP_HOST, port, secure: port === 465, requireTLS: port !== 465 && e.SMTP_TLS !== 'false', ignoreTLS: e.SMTP_TLS === 'false',
  auth: e.SMTP_USER ? { user: e.SMTP_USER, pass: e.SMTP_PASS } : undefined, pool: true, maxConnections: 3, connectionTimeout: 15000, socketTimeout: 30000
});

const brand = async () => { const r = await db.prepare("SELECT value FROM settings WHERE key = 'brand'").get(); return r ? JSON.parse(r.value) : 'Clipy'; };
const safe = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const oneLine = (s) => String(s).replace(/[\r\n]+/g, ' ').slice(0, 150);

/* lines are plain text. button is [label, path or address]. */
export async function sendMail({ to, subject, lines, button, replyTo, small }) {
  if (!box) throw new Error('Email is not set up');
  const name = await brand();
  const url = button && (button[1].startsWith('/') ? PUBLIC_URL + button[1] : button[1]);
  const html = `<div style="background:#f0f7ff;padding:32px 14px;font-family:Arial,sans-serif;color:#212121"><div style="max-width:520px;margin:auto;background:#fff;border-radius:18px;padding:30px">
<div style="font-size:22px;font-weight:bold;color:#0a6bef;margin-bottom:20px">${safe(name)}</div>
${lines.map((l) => `<p style="font-size:16px;line-height:1.55;margin:0 0 14px;white-space:pre-line">${safe(l)}</p>`).join('\n')}
${url ? `<p style="margin:24px 0"><a href="${safe(url)}" style="display:inline-block;background:#007bff;color:#fff;text-decoration:none;font-weight:bold;font-size:16px;padding:13px 24px;border-radius:11px">${safe(button[0])}</a></p>` : ''}
${small ? `<p style="font-size:13px;line-height:1.5;color:#666d77;margin:20px 0 0">${safe(small)}</p>` : ''}</div></div>`;
  const plain = [name, '', ...lines, ...(url ? ['', `${button[0]}: ${url}`] : []), ...(small ? ['', small] : [])].join('\n');
  await box.sendMail({ from: { name, address: e.MAIL_FROM }, to, replyTo, subject: oneLine(subject), text: plain, html });
}
/* For mail that nobody waits for. A failed mail must never break the action that caused it. */
export const mailLater = (m) => { if (box) db.after(() => sendMail(m).catch((err) => console.error('Email was not sent:', err.message))); };
