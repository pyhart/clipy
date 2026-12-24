import { keyOf } from './keys.js';

/* All tables, for both kinds of database. Tables that point to another one come after it, so rows can be copied in this order. */
export const TABLES = ['users', 'sessions', 'workspaces', 'workspace_members', 'sources', 'clips', 'render_jobs', 'integrations', 'auth_links', 'backup_codes', 'support', 'settings', 'secrets', 'site_edits', 'admin_log', 'notifications', 'campaigns', 'submissions', 'deposits', 'payouts'];

/* Makes what is missing and leaves the rest alone. Two servers that start together wait for each other here. */
export const setup = (db) => db.tx(async () => {
  await db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'user',
    avatar_color TEXT NOT NULL DEFAULT '#13294b',
    avatar TEXT NOT NULL DEFAULT '',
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
  const userColumns = await db.columns('users');
  if (!userColumns.includes('account_type')) await db.exec("ALTER TABLE users ADD COLUMN account_type TEXT NOT NULL DEFAULT 'clipper'");
  if (!userColumns.includes('payout_note')) await db.exec("ALTER TABLE users ADD COLUMN payout_note TEXT NOT NULL DEFAULT ''");
  if (!userColumns.includes('suspended')) await db.exec('ALTER TABLE users ADD COLUMN suspended INTEGER NOT NULL DEFAULT 0');
  if (!userColumns.includes('verified')) await db.exec('ALTER TABLE users ADD COLUMN verified INTEGER NOT NULL DEFAULT 0');
  if (!userColumns.includes('email_notices')) await db.exec('ALTER TABLE users ADD COLUMN email_notices INTEGER NOT NULL DEFAULT 1');
  if (!userColumns.includes('avatar')) await db.exec("ALTER TABLE users ADD COLUMN avatar TEXT NOT NULL DEFAULT ''");
  for (const [name, type] of [['totp_secret', "TEXT NOT NULL DEFAULT ''"], ['totp_new', "TEXT NOT NULL DEFAULT ''"], ['totp_step', 'INTEGER NOT NULL DEFAULT 0']]) if (!userColumns.includes(name)) await db.exec(`ALTER TABLE users ADD COLUMN ${name} ${type}`);
  const sessionColumns = await db.columns('sessions');
  if (!sessionColumns.includes('agent')) await db.exec("ALTER TABLE sessions ADD COLUMN agent TEXT NOT NULL DEFAULT ''");
  if (!sessionColumns.includes('seen_at')) await db.exec('ALTER TABLE sessions ADD COLUMN seen_at INTEGER NOT NULL DEFAULT 0');
  // Older versions saved login tokens as they are. Only their fingerprint is kept now, and people stay logged in.
  for (const { token } of await db.prepare("SELECT token FROM sessions WHERE token NOT LIKE 'h:%'").all()) await db.prepare('UPDATE sessions SET token = ? WHERE token = ?').run(keyOf(token), token);
  await db.exec(`
  CREATE TABLE IF NOT EXISTS auth_links (hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, kind TEXT NOT NULL, expires_at INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS backup_codes (user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, hash TEXT NOT NULL, PRIMARY KEY (user_id, hash));
  CREATE TABLE IF NOT EXISTS support (id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL, message TEXT NOT NULL, done INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL);
  `);

  await db.exec(`
  CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS secrets (key TEXT PRIMARY KEY, value TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS site_edits (kind TEXT NOT NULL, key TEXT NOT NULL, value TEXT NOT NULL, PRIMARY KEY (kind, key));
  CREATE TABLE IF NOT EXISTS admin_log (id INTEGER PRIMARY KEY, who TEXT NOT NULL, action TEXT NOT NULL, created_at INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    text TEXT NOT NULL,
    link TEXT NOT NULL DEFAULT '',
    read INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, created_at DESC);
  `);

  await db.exec(`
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
    image TEXT NOT NULL DEFAULT '',
    files_json TEXT NOT NULL DEFAULT '[]',
    status TEXT NOT NULL DEFAULT 'unpaid',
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
  /* Money records have no ON DELETE CASCADE on purpose: an account with money history cannot be deleted. */
  CREATE TABLE IF NOT EXISTS deposits (
    id TEXT PRIMARY KEY,
    campaign_id TEXT NOT NULL REFERENCES campaigns(id),
    kind TEXT NOT NULL DEFAULT 'payment',
    amount_cents INTEGER NOT NULL,
    fee_percent REAL NOT NULL DEFAULT 0,
    fee_cents INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'pending',
    reference TEXT NOT NULL DEFAULT '',
    handled_by TEXT NOT NULL DEFAULT '',
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS payouts (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id),
    amount_cents INTEGER NOT NULL,
    pay_to TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'requested',
    reference TEXT NOT NULL DEFAULT '',
    handled_by TEXT NOT NULL DEFAULT '',
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE UNIQUE INDEX IF NOT EXISTS idx_deposits_open ON deposits(campaign_id) WHERE status = 'pending';
  CREATE UNIQUE INDEX IF NOT EXISTS idx_payouts_open ON payouts(user_id) WHERE status = 'requested';
  CREATE INDEX IF NOT EXISTS idx_campaigns_status ON campaigns(status, created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_submissions_campaign ON submissions(campaign_id, status);
  CREATE INDEX IF NOT EXISTS idx_submissions_user ON submissions(user_id, created_at DESC);
  `);

  /* Older databases had no cover image or files on a campaign. */
  const campaignColumns = await db.columns('campaigns');
  if (!campaignColumns.includes('image')) await db.exec("ALTER TABLE campaigns ADD COLUMN image TEXT NOT NULL DEFAULT ''");
  if (!campaignColumns.includes('files_json')) await db.exec("ALTER TABLE campaigns ADD COLUMN files_json TEXT NOT NULL DEFAULT '[]'");

  /* Supabase also offers tables through a public web address. This closes that door. Clipy owns the tables, so nothing changes for it. */
  if (db.kind === 'postgres') {
    const open = await db.prepare('SELECT relname AS name FROM pg_class WHERE relnamespace = current_schema()::regnamespace AND NOT relrowsecurity').all();
    for (const { name } of open) if (TABLES.includes(name)) await db.exec(`ALTER TABLE ${name} ENABLE ROW LEVEL SECURITY`);
  }
}, true);
