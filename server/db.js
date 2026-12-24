import path from 'node:path';
import crypto from 'node:crypto';
import { DATA_DIR } from './config.js';
import fs from 'node:fs';
import { copyAll, openFile, openPostgres } from './database.js';
import { setup, TABLES } from './schema.js';

/* DATABASE_URL picks a Postgres database. Without it everything is in one file in the data folder. */
export const FILE = path.join(DATA_DIR, 'clipy.db');
async function open() {
  try {
    const db = process.env.DATABASE_URL ? await openPostgres(process.env.DATABASE_URL) : openFile(FILE);
    await setup(db);
    return db;
  } catch (err) {
    console.error(`The database could not be opened: ${err.message || err.code}`);
    return process.exit(1);
  }
}
export const db = await open();

/* A copy is always one file, also when the site runs on Postgres. Clipy can run on that file, so it works as a way back too. */
export async function copyDatabase(file) {
  if (db.kind === 'file') return db.prepare('VACUUM INTO ?').run(file);
  const part = `${file}.part`;
  fs.rmSync(part, { force: true });
  const copy = openFile(part);
  try {
    await setup(copy);
    await db.tx(async () => {
      await db.exec('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY');
      await copyAll(db, copy, TABLES);
    });
    await copy.prepare('PRAGMA journal_mode = DELETE').get();
  } finally { await copy.close(); }
  return fs.renameSync(part, file);
}

export function newId(prefix = '') {
  const raw = crypto.randomBytes(8).toString('hex');
  return prefix ? `${prefix}_${raw}` : raw;
}

export function slugify(text) {
  return String(text || 'workspace')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'workspace';
}

export async function twoStepOff(userId) {
  await db.tx(async () => {
    await db.prepare("UPDATE users SET totp_secret = '', totp_new = '', totp_step = 0 WHERE id = ?").run(userId);
    await db.prepare('DELETE FROM backup_codes WHERE user_id = ?').run(userId);
  });
}

export function sanitizeUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role,
    accountType: row.account_type,
    payoutNote: row.payout_note,
    verified: Boolean(row.verified),
    emailNotices: Boolean(row.email_notices),
    twoStep: Boolean(row.totp_secret),
    avatarColor: row.avatar_color,
    avatar: row.avatar || '',
    defaultAspect: row.default_aspect,
    defaultQuality: row.default_quality,
    defaultFormat: row.default_format,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

export async function getUserWorkspaces(userId) {
  return db.prepare(`
    SELECT w.id, w.name, w.slug, w.owner_id AS ownerId, w.created_at AS createdAt,
           w.updated_at AS updatedAt, wm.role,
           (SELECT COUNT(*) FROM sources s WHERE s.workspace_id = w.id) AS sourceCount,
           (SELECT COUNT(*) FROM clips c WHERE c.workspace_id = w.id) AS clipCount
    FROM workspaces w
    INNER JOIN workspace_members wm ON wm.workspace_id = w.id
    WHERE wm.user_id = ?
    ORDER BY w.created_at ASC
  `).all(userId);
}

export async function userHasWorkspace(userId, workspaceId) {
  if (!workspaceId) return false;
  const row = await db.prepare(
    'SELECT 1 AS ok FROM workspace_members WHERE workspace_id = ? AND user_id = ?'
  ).get(workspaceId, userId);
  return Boolean(row);
}

export async function createWorkspaceForUser(userId, name) {
  const id = newId('ws');
  const now = Date.now();
  const cleanName = String(name || 'Personal').trim().slice(0, 64) || 'Personal';
  await db.tx(async () => {
    await db.prepare(`
      INSERT INTO workspaces (id, name, slug, owner_id, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(id, cleanName, slugify(cleanName), userId, now, now);
    await db.prepare(`
      INSERT INTO workspace_members (workspace_id, user_id, role, created_at)
      VALUES (?, ?, 'owner', ?)
    `).run(id, userId, now);
  });
  return { id, name: cleanName, slug: slugify(cleanName), ownerId: userId, role: 'owner', createdAt: now, updatedAt: now };
}
