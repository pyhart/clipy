import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DATA_DIR } from './config.js';
import { db } from './db.js';

/* Payment keys and other secrets are locked with AES-256-GCM before they ever touch the database.
   The lock key comes from APP_SECRET, or from a random key kept in one file next to the data that only the
   server can read. So a stolen database, a backup or a leaked dump never gives the keys away. */
function loadKey() {
  const fromEnv = process.env.APP_SECRET;
  if (fromEnv) return crypto.createHash('sha256').update(fromEnv).digest();
  const file = path.join(DATA_DIR, 'secret.key');
  try {
    const key = Buffer.from(fs.readFileSync(file, 'utf8').trim(), 'hex');
    if (key.length === 32) return key;
  } catch { /* No key yet: make one below. */ }
  const key = crypto.randomBytes(32);
  fs.writeFileSync(file, key.toString('hex'), { mode: 0o600 });
  try { fs.chmodSync(file, 0o600); } catch { /* Windows has no file modes. */ }
  return key;
}
const KEY = loadKey();

export function encrypt(plain) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', KEY, iv);
  const body = Buffer.concat([c.update(String(plain), 'utf8'), c.final()]);
  return `v1:${iv.toString('base64')}:${c.getAuthTag().toString('base64')}:${body.toString('base64')}`;
}
export function decrypt(blob) {
  const [v, iv, tag, body] = String(blob).split(':');
  if (v !== 'v1' || !iv || !tag || !body) throw new Error('Not a secret');
  const d = crypto.createDecipheriv('aes-256-gcm', KEY, Buffer.from(iv, 'base64'));
  d.setAuthTag(Buffer.from(tag, 'base64'));
  return Buffer.concat([d.update(Buffer.from(body, 'base64')), d.final()]).toString('utf8');
}

/* Secrets live in their own table, never in getSettings or anything the browser can read.
   A key the lock cannot open (the lock key changed or is gone) reads back as empty, so the admin just types it again. */
export async function getSecret(key) {
  const row = await db.prepare('SELECT value FROM secrets WHERE key = ?').get(key);
  if (!row) return '';
  try { return decrypt(row.value); } catch { return ''; }
}
export async function setSecret(key, plain) {
  if (plain === '' || plain == null) { await db.prepare('DELETE FROM secrets WHERE key = ?').run(key); return; }
  await db.prepare('INSERT INTO secrets (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value').run(key, encrypt(plain));
}
