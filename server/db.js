import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { DATA_DIR } from './config.js';
import { keyOf } from './keys.js';

// SQLite WAL database pattern adapted from Jules-final (Reinhart-py/Jules-final).
const DB_PATH = path.join(DATA_DIR, 'clipy.db');
export const db = new DatabaseSync(DB_PATH);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA synchronous = NORMAL;
  PRAGMA temp_store = MEMORY;
  PRAGMA cache_size = -32000;
  PRAGMA foreign_keys = ON;
  PRAGMA busy_timeout = 5000;

  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'user',
    avatar_color TEXT NOT NULL DEFAULT '#13294b',
    default_aspect TEXT NOT NULL DEFAULT 'original',
    default_quality TEXT NOT NULL DEFAULT 'high',
    default_format TEXT NOT NULL DEFAULT 'mp4',
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    active_workspace_id TEXT,
    expires_at INTEGER NOT NULL,
    created_at INTEGER NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS workspaces (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    slug TEXT NOT NULL,
    owner_id TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS workspace_members (
    workspace_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'owner',
    created_at INTEGER NOT NULL,
    PRIMARY KEY (workspace_id, user_id),
    FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS sources (
    id TEXT PRIMARY KEY,
    workspace_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    title TEXT NOT NULL,
    original_name TEXT NOT NULL,
    stored_name TEXT NOT NULL,
    mime_type TEXT NOT NULL DEFAULT 'video/mp4',
    file_size INTEGER NOT NULL DEFAULT 0,
    duration REAL NOT NULL DEFAULT 0,
    width INTEGER NOT NULL DEFAULT 0,
    height INTEGER NOT NULL DEFAULT 0,
    fps REAL NOT NULL DEFAULT 0,
    codec TEXT NOT NULL DEFAULT '',
    has_audio INTEGER NOT NULL DEFAULT 1,
    thumb_name TEXT DEFAULT '',
    origin_type TEXT NOT NULL DEFAULT 'upload',
    origin_url TEXT DEFAULT '',
    created_at INTEGER NOT NULL,
    FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS clips (
    id TEXT PRIMARY KEY,
    workspace_id TEXT NOT NULL,
    source_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    title TEXT NOT NULL,
    start_time REAL NOT NULL DEFAULT 0,
    end_time REAL NOT NULL DEFAULT 0,
    duration REAL NOT NULL DEFAULT 0,
    aspect_ratio TEXT NOT NULL DEFAULT 'original',
    output_format TEXT NOT NULL DEFAULT 'mp4',
    quality TEXT NOT NULL DEFAULT 'high',
    speed REAL NOT NULL DEFAULT 1,
    mute_audio INTEGER NOT NULL DEFAULT 0,
    fade_in REAL NOT NULL DEFAULT 0,
    fade_out REAL NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'draft',
    progress INTEGER NOT NULL DEFAULT 0,
    output_name TEXT DEFAULT '',
    output_size INTEGER NOT NULL DEFAULT 0,
    thumb_name TEXT DEFAULT '',
    error_msg TEXT DEFAULT '',
    render_count INTEGER NOT NULL DEFAULT 0,
    notes TEXT DEFAULT '',
    tags_json TEXT NOT NULL DEFAULT '[]',
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    rendered_at INTEGER DEFAULT 0,
    FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE,
    FOREIGN KEY (source_id) REFERENCES sources(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS render_jobs (
    id TEXT PRIMARY KEY,
    clip_id TEXT NOT NULL,
    workspace_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'queued',
    progress INTEGER NOT NULL DEFAULT 0,
    error_msg TEXT DEFAULT '',
    started_at INTEGER DEFAULT 0,
    finished_at INTEGER DEFAULT 0,
    created_at INTEGER NOT NULL,
    FOREIGN KEY (clip_id) REFERENCES clips(id) ON DELETE CASCADE,
    FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS integrations (
    id TEXT PRIMARY KEY,
    workspace_id TEXT NOT NULL,
    provider TEXT NOT NULL,
    enabled INTEGER NOT NULL DEFAULT 0,
    config_json TEXT NOT NULL DEFAULT '{}',
    updated_at INTEGER NOT NULL,
    UNIQUE(workspace_id, provider),
    FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_sources_ws ON sources(workspace_id, created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_clips_ws ON clips(workspace_id, created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_clips_source ON clips(source_id);
  CREATE INDEX IF NOT EXISTS idx_clips_status ON clips(workspace_id, status);
  CREATE INDEX IF NOT EXISTS idx_jobs_ws ON render_jobs(workspace_id, created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
`);

/* Columns added after the first release, so older databases keep working. */
const userColumns = db.prepare('PRAGMA table_info(users)').all().map((c) => c.name);
if (!userColumns.includes('account_type')) db.exec("ALTER TABLE users ADD COLUMN account_type TEXT NOT NULL DEFAULT 'clipper'");
if (!userColumns.includes('payout_note')) db.exec("ALTER TABLE users ADD COLUMN payout_note TEXT NOT NULL DEFAULT ''");
if (!userColumns.includes('suspended')) db.exec('ALTER TABLE users ADD COLUMN suspended INTEGER NOT NULL DEFAULT 0');
if (!userColumns.includes('verified')) db.exec('ALTER TABLE users ADD COLUMN verified INTEGER NOT NULL DEFAULT 0');
if (!userColumns.includes('email_notices')) db.exec('ALTER TABLE users ADD COLUMN email_notices INTEGER NOT NULL DEFAULT 1');
for (const [name, type] of [['totp_secret', "TEXT NOT NULL DEFAULT ''"], ['totp_new', "TEXT NOT NULL DEFAULT ''"], ['totp_step', 'INTEGER NOT NULL DEFAULT 0']]) if (!userColumns.includes(name)) db.exec(`ALTER TABLE users ADD COLUMN ${name} ${type}`);
const sessionColumns = db.prepare('PRAGMA table_info(sessions)').all().map((c) => c.name);
if (!sessionColumns.includes('agent')) db.exec("ALTER TABLE sessions ADD COLUMN agent TEXT NOT NULL DEFAULT ''");
if (!sessionColumns.includes('seen_at')) db.exec('ALTER TABLE sessions ADD COLUMN seen_at INTEGER NOT NULL DEFAULT 0');
// Older versions saved login tokens as they are. Only their fingerprint is kept now, and people stay logged in.
for (const { token } of db.prepare("SELECT token FROM sessions WHERE token NOT LIKE 'h:%'").all()) db.prepare('UPDATE sessions SET token = ? WHERE token = ?').run(keyOf(token), token);
db.exec(`
  CREATE TABLE IF NOT EXISTS auth_links (hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, kind TEXT NOT NULL, expires_at INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS backup_codes (user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, hash TEXT NOT NULL, PRIMARY KEY (user_id, hash));
  CREATE TABLE IF NOT EXISTS support (id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL, message TEXT NOT NULL, done INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL);
`);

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

export function twoStepOff(userId) {
  db.prepare("UPDATE users SET totp_secret = '', totp_new = '', totp_step = 0 WHERE id = ?").run(userId);
  db.prepare('DELETE FROM backup_codes WHERE user_id = ?').run(userId);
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
    defaultAspect: row.default_aspect,
    defaultQuality: row.default_quality,
    defaultFormat: row.default_format,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

export function getUserWorkspaces(userId) {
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

export function userHasWorkspace(userId, workspaceId) {
  if (!workspaceId) return false;
  const row = db.prepare(
    'SELECT 1 AS ok FROM workspace_members WHERE workspace_id = ? AND user_id = ?'
  ).get(workspaceId, userId);
  return Boolean(row);
}

export function createWorkspaceForUser(userId, name) {
  const id = newId('ws');
  const now = Date.now();
  const cleanName = String(name || 'Personal').trim().slice(0, 64) || 'Personal';
  db.prepare(`
    INSERT INTO workspaces (id, name, slug, owner_id, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(id, cleanName, slugify(cleanName), userId, now, now);
  db.prepare(`
    INSERT INTO workspace_members (workspace_id, user_id, role, created_at)
    VALUES (?, ?, 'owner', ?)
  `).run(id, userId, now);
  return { id, name: cleanName, slug: slugify(cleanName), ownerId: userId, role: 'owner', createdAt: now, updatedAt: now };
}
