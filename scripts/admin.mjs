/* Admin commands for the server's own database. Run "npm run admin" to list them. */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { CLIPS_DIR, DATA_DIR, THUMBS_DIR, UPLOADS_DIR } from '../server/config.js';
import { hashPassword } from '../server/auth.js';
import { copyDatabase, createWorkspaceForUser, db, FILE, newId, twoStepOff } from '../server/db.js';
import { copyAll, openFile } from '../server/database.js';
import { setup, TABLES } from '../server/schema.js';

const [command, ...args] = process.argv.slice(2);
const mb = (n) => `${(n / 1048576).toFixed(1)} MB`;
const sizeOf = (dir) => fs.readdirSync(dir).reduce((n, f) => n + fs.statSync(path.join(dir, f)).size, 0);
const newPassword = () => crypto.randomBytes(9).toString('base64url');
const fail = (msg) => { console.error(msg); process.exit(1); };
const findUser = async (email) => {
  if (!email) fail('Give the email of the account.');
  return await db.prepare('SELECT * FROM users WHERE email = ?').get(email.trim().toLowerCase()) || fail(`No account uses ${email}.`);
};

const COMMANDS = {
  async users() {
    console.table((await db.prepare(`SELECT u.email, u.name, u.account_type AS type, u.role, u.created_at,
      (SELECT COUNT(*) FROM campaigns c WHERE c.owner_id = u.id) AS campaigns,
      (SELECT COUNT(*) FROM submissions s WHERE s.user_id = u.id) AS submissions,
      (SELECT COUNT(*) FROM clips c WHERE c.user_id = u.id) AS clips
      FROM users u ORDER BY u.created_at`).all()).map(({ created_at: at, ...u }) => ({ ...u, joined: new Date(at).toISOString().slice(0, 10) })));
  },
  async 'create-user'([email, ...name]) {
    if (!email?.includes('@') || !name.length) fail('Usage: npm run admin -- create-user <email> <name>');
    const clean = email.trim().toLowerCase();
    if (await db.prepare('SELECT 1 FROM users WHERE email = ?').get(clean)) fail(`${clean} already has an account.`);
    const id = newId('usr');
    const password = newPassword();
    const now = Date.now();
    await db.prepare('INSERT INTO users (id, email, name, password_hash, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)').run(id, clean, name.join(' ').slice(0, 80), hashPassword(password), now, now);
    await createWorkspaceForUser(id, 'Personal');
    console.log(`Created ${clean}\nTemporary password: ${password}`);
  },
  async 'reset-password'([email]) {
    const user = await findUser(email);
    const password = newPassword();
    await db.prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?').run(hashPassword(password), Date.now(), user.id);
    await db.prepare('DELETE FROM sessions WHERE user_id = ?').run(user.id);
    console.log(`Temporary password for ${user.email}: ${password}\nEvery device was signed out.`);
  },
  async 'two-step-off'([email]) {
    const user = await findUser(email);
    await twoStepOff(user.id);
    console.log(`Two step login is off for ${user.email}.`);
  },
  async 'make-admin'([email]) {
    const user = await findUser(email);
    await db.prepare("UPDATE users SET role = 'admin', updated_at = ? WHERE id = ?").run(Date.now(), user.id);
    console.log(`${user.email} is now an admin and can handle money.`);
  },
  async 'remove-admin'([email]) {
    const user = await findUser(email);
    await db.prepare("UPDATE users SET role = 'user', updated_at = ? WHERE id = ?").run(Date.now(), user.id);
    console.log(`${user.email} is no longer an admin.`);
  },
  async 'delete-user'([email, confirm]) {
    const user = await findUser(email);
    const money = (await db.prepare(`SELECT (SELECT COUNT(*) FROM deposits d JOIN campaigns c ON c.id = d.campaign_id WHERE c.owner_id = ?) + (SELECT COUNT(*) FROM payouts WHERE user_id = ?) + (SELECT COUNT(*) FROM submissions WHERE user_id = ? AND status = 'approved') AS n`).get(user.id, user.id, user.id)).n;
    if (money) fail(`${user.email} has money records, so the account cannot be deleted. Use reset-password to lock it instead.`);
    const mine = 'workspace_id IN (SELECT id FROM workspaces WHERE owner_id = ?)';
    const sources = await db.prepare(`SELECT stored_name, thumb_name FROM sources WHERE ${mine}`).all(user.id);
    const clips = await db.prepare(`SELECT output_name, thumb_name FROM clips WHERE ${mine}`).all(user.id);
    if (confirm !== '--yes') fail(`This permanently deletes ${user.email} with ${sources.length} video(s), ${clips.length} clip(s), and every campaign they own with the clips sent to it. Add --yes to do it.`);
    await db.prepare('DELETE FROM users WHERE id = ?').run(user.id);
    const files = [...sources.map((s) => [UPLOADS_DIR, s.stored_name]), ...clips.map((c) => [CLIPS_DIR, c.output_name]), ...[...sources, ...clips].map((x) => [THUMBS_DIR, x.thumb_name])];
    for (const [dir, name] of files) if (name) fs.rmSync(path.join(dir, name), { force: true });
    console.log(`Deleted ${user.email}.`);
  },
  async stats() {
    const n = async (sql) => (await db.prepare(`SELECT COUNT(*) AS n FROM ${sql}`).get()).n;
    console.table({ users: await n('users'), 'open campaigns': await n("campaigns WHERE status = 'active'"), 'clips to review': await n("submissions WHERE status = 'pending'"), 'payments to confirm': await n("deposits WHERE status = 'pending'"), 'payouts to send': await n("payouts WHERE status = 'requested'"), workspaces: await n('workspaces'), sources: await n('sources'), clips: await n('clips'), 'failed clips': await n("clips WHERE status = 'failed'"), 'waiting or rendering': await n("clips WHERE status IN ('queued', 'rendering')"), 'uploads size': mb(sizeOf(UPLOADS_DIR)), 'clips size': mb(sizeOf(CLIPS_DIR)), 'data folder': DATA_DIR });
  },
  async backup() {
    const dir = path.join(DATA_DIR, 'backups');
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, `clipy-${new Date().toISOString().replace(/[:.]/g, '-')}.db`);
    await copyDatabase(file);
    console.log(`Database saved to ${file}\nVideos are not included. Copy the uploads, clips and thumbs folders as well.`);
  },
  async 'copy-in'([from = FILE]) {
    if (db.kind !== 'postgres') fail('Put DATABASE_URL in .env first. This fills that new database.');
    if (!fs.existsSync(from)) fail(`There is no database at ${from}`);
    if (await db.prepare('SELECT 1 FROM users LIMIT 1').get()) fail('The new database already has accounts in it, so nothing was copied.');
    /* A copy is read, so the old file is never changed. */
    const temp = path.join(DATA_DIR, `copy-in-${process.pid}.db`);
    const old = openFile(from);
    await old.prepare('VACUUM INTO ?').run(temp);
    await old.close();
    const copy = openFile(temp);
    try {
      await setup(copy);
      console.table(await copyAll(copy, db, TABLES));
    } finally {
      await copy.close();
      for (const end of ['', '-wal', '-shm']) fs.rmSync(temp + end, { force: true });
    }
    console.log(`Everything was copied to ${db.where}. The old file is still at ${from}. Start Clipy again.`);
  }
};

if (!COMMANDS[command]) {
  console.log(`Usage: npm run admin -- <command>

  users                          List every account
  create-user <email> <name>     Add an account with a temporary password
  make-admin <email>             Let an account confirm payments and send payouts
  remove-admin <email>           Take that right away
  reset-password <email>         Set a temporary password and sign out every device
  two-step-off <email>           Turn off two step login for someone who lost their phone
  delete-user <email> --yes      Delete an account with its videos and clips
  stats                          Show totals and disk use
  backup                         Save a copy of the database
  copy-in [file]                 Fill a new Postgres database with everything from the database file`);
  process.exit(command ? 1 : 0);
}
await COMMANDS[command](args);
await db.close();
