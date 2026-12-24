import crypto from 'node:crypto';
import { CONFIG } from './config.js';
import { db, getUserWorkspaces, sanitizeUser } from './db.js';
import { keyOf } from './keys.js';

export { keyOf };

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password, stored) {
  if (!stored || !stored.includes(':')) return false;
  const [salt, keyHex] = stored.split(':');
  const derived = crypto.scryptSync(String(password), salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

/* A made up password, checked when an email is unknown, so both cases take the same time. */
export const NOBODY = hashPassword(crypto.randomBytes(16).toString('hex'));

export async function createSession(userId, activeWorkspaceId = null, agent = '') {
  const token = crypto.randomBytes(32).toString('hex');
  const now = Date.now();
  const expiresAt = now + CONFIG.sessionDays * 24 * 60 * 60 * 1000;
  await db.prepare(`
    INSERT INTO sessions (token, user_id, active_workspace_id, expires_at, created_at, seen_at, agent)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(keyOf(token), userId, activeWorkspaceId, expiresAt, now, now, String(agent || '').slice(0, 200));
  return { token, expiresAt };
}

export async function deleteSession(token) {
  if (!token) return;
  await db.prepare('DELETE FROM sessions WHERE token = ?').run(keyOf(token));
}

export function parseCookies(req) {
  const out = {};
  const header = req.headers.cookie || '';
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      try {
        out[k] = decodeURIComponent(v);
      } catch {
        out[k] = v;
      }
    }
  }
  return out;
}

export function extractToken(req) {
  const auth = req.headers.authorization || '';
  if (auth.toLowerCase().startsWith('bearer ')) {
    return auth.slice(7).trim();
  }
  const cookies = parseCookies(req);
  if (cookies[CONFIG.cookieName]) {
    return cookies[CONFIG.cookieName];
  }
  return null;
}

export function setSessionCookie(res, token) {
  const maxAge = CONFIG.sessionDays * 24 * 60 * 60;
  res.setHeader(
    'Set-Cookie',
    `${CONFIG.cookieName}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${CONFIG.cookieSecure ? '; Secure' : ''}`
  );
}

export function clearSessionCookie(res) {
  res.setHeader(
    'Set-Cookie',
    `${CONFIG.cookieName}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${CONFIG.cookieSecure ? '; Secure' : ''}`
  );
}

export async function getAuthContext(req) {
  const raw = extractToken(req);
  if (!raw) return null;
  const token = keyOf(raw);

  const sess = await db.prepare(
    'SELECT token, user_id, active_workspace_id, expires_at, seen_at FROM sessions WHERE token = ?'
  ).get(token);

  if (!sess) return null;
  if (sess.expires_at < Date.now()) {
    await deleteSession(raw);
    return null;
  }

  const userRow = await db.prepare('SELECT * FROM users WHERE id = ?').get(sess.user_id);
  if (!userRow || userRow.suspended) return null;

  if (Date.now() - sess.seen_at > 10 * 60000) await db.prepare('UPDATE sessions SET seen_at = ? WHERE token = ?').run(Date.now(), token);

  const workspaces = await getUserWorkspaces(userRow.id);
  const requestedWs = req.headers['x-workspace-id'] || req.query?.workspaceId || sess.active_workspace_id;
  let activeWorkspace = workspaces.find((w) => w.id === requestedWs) || workspaces[0] || null;

  if (activeWorkspace && sess.active_workspace_id !== activeWorkspace.id && !req.headers['x-workspace-id']) {
    await db.prepare('UPDATE sessions SET active_workspace_id = ? WHERE token = ?')
      .run(activeWorkspace.id, token);
  }

  return {
    token,
    user: sanitizeUser(userRow),
    workspaces,
    activeWorkspace
  };
}

export async function requireAuth(req, res, next) {
  const ctx = await getAuthContext(req);
  if (!ctx) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  req.auth = ctx;
  next();
}
