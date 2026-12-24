/* Admin commands for the server's own database. Run "npm run admin" to list them. */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { CLIPS_DIR, DATA_DIR, THUMBS_DIR, UPLOADS_DIR } from '../server/config.js';
import { hashPassword } from '../server/auth.js';
import { createWorkspaceForUser, db, newId, twoStepOff } from '../server/db.js';
import '../server/market.js';

const [command, ...args] = process.argv.slice(2);
const mb = (n) => `${(n / 1048576).toFixed(1)} MB`;
const sizeOf = (dir) => fs.readdirSync(dir).reduce((n, f) => n + fs.statSync(path.join(dir, f)).size, 0);
const newPassword = () => crypto.randomBytes(9).toString('base64url');
const fail = (msg) => { console.error(msg); process.exit(1); };
const findUser = (email) => {
  if (!email) fail('Give the email of the account.');
  return db.prepare('SELECT * FROM users WHERE email = ?').get(email.trim().toLowerCase()) || fail(`No account uses ${email}.`);
};

const COMMANDS = {
  users() {
    console.table(db.prepare(`SELECT u.email, u.name, u.account_type AS type, u.role, u.created_at,
      (SELECT COUNT(*) FROM campaigns c WHERE c.owner_id = u.id) AS campaigns,
      (SELECT COUNT(*) FROM submissions s WHERE s.user_id = u.id) AS submissions,
      (SELECT COUNT(*) FROM clips c WHERE c.user_id = u.id) AS clips
      FROM users u ORDER BY u.created_at`).all().map(({ created_at: at, ...u }) => ({ ...u, joined: new Date(at).toISOString().slice(0, 10) })));
  },
  'create-user'([email, ...name]) {
    if (!email?.includes('@') || !name.length) fail('Usage: npm run admin -- create-user <email> <name>');
    const clean = email.trim().toLowerCase();
    if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(clean)) fail(`${clean} already has an account.`);
    const id = newId('usr');
    const password = newPassword();
    const now = Date.now();
    db.prepare('INSERT INTO users (id, email, name, password_hash, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)').run(id, clean, name.join(' ').slice(0, 80), hashPassword(password), now, now);
    createWorkspaceForUser(id, 'Personal');
    console.log(`Created ${clean}\nTemporary password: ${password}`);
  },
  'reset-password'([email]) {
    const user = findUser(email);
    const password = newPassword();
    db.prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?').run(hashPassword(password), Date.now(), user.id);
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(user.id);
    console.log(`Temporary password for ${user.email}: ${password}\nEvery device was signed out.`);
  },
  'two-step-off'([email]) {
    const user = findUser(email);
    twoStepOff(user.id);
    console.log(`Two step login is off for ${user.email}.`);
  },
  'make-admin'([email]) {
    const user = findUser(email);
    db.prepare("UPDATE users SET role = 'admin', updated_at = ? WHERE id = ?").run(Date.now(), user.id);
    console.log(`${user.email} is now an admin and can handle money.`);
  },
  'remove-admin'([email]) {
    const user = findUser(email);
    db.prepare("UPDATE users SET role = 'user', updated_at = ? WHERE id = ?").run(Date.now(), user.id);
    console.log(`${user.email} is no longer an admin.`);
  },
  'delete-user'([email, confirm]) {
    const user = findUser(email);
    const money = db.prepare(`SELECT (SELECT COUNT(*) FROM deposits d JOIN campaigns c ON c.id = d.campaign_id WHERE c.owner_id = ?) + (SELECT COUNT(*) FROM payouts WHERE user_id = ?) + (SELECT COUNT(*) FROM submissions WHERE user_id = ? AND status = 'approved') AS n`).get(user.id, user.id, user.id).n;
    if (money) fail(`${user.email} has money records, so the account cannot be deleted. Use reset-password to lock it instead.`);
    const mine = 'workspace_id IN (SELECT id FROM workspaces WHERE owner_id = ?)';
    const sources = db.prepare(`SELECT stored_name, thumb_name FROM sources WHERE ${mine}`).all(user.id);
    const clips = db.prepare(`SELECT output_name, thumb_name FROM clips WHERE ${mine}`).all(user.id);
    if (confirm !== '--yes') fail(`This permanently deletes ${user.email} with ${sources.length} video(s), ${clips.length} clip(s), and every campaign they own with the clips sent to it. Add --yes to do it.`);
    db.prepare('DELETE FROM users WHERE id = ?').run(user.id);
    const files = [...sources.map((s) => [UPLOADS_DIR, s.stored_name]), ...clips.map((c) => [CLIPS_DIR, c.output_name]), ...[...sources, ...clips].map((x) => [THUMBS_DIR, x.thumb_name])];
    for (const [dir, name] of files) if (name) fs.rmSync(path.join(dir, name), { force: true });
    console.log(`Deleted ${user.email}.`);
  },
  stats() {
    const n = (sql) => db.prepare(`SELECT COUNT(*) AS n FROM ${sql}`).get().n;
    console.table({ users: n('users'), 'open campaigns': n("campaigns WHERE status = 'active'"), 'clips to review': n("submissions WHERE status = 'pending'"), 'payments to confirm': n("deposits WHERE status = 'pending'"), 'payouts to send': n("payouts WHERE status = 'requested'"), workspaces: n('workspaces'), sources: n('sources'), clips: n('clips'), 'failed clips': n("clips WHERE status = 'failed'"), 'waiting or rendering': n("clips WHERE status IN ('queued', 'rendering')"), 'uploads size': mb(sizeOf(UPLOADS_DIR)), 'clips size': mb(sizeOf(CLIPS_DIR)), 'data folder': DATA_DIR });
  },
  backup() {
    const dir = path.join(DATA_DIR, 'backups');
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, `clipy-${new Date().toISOString().replace(/[:.]/g, '-')}.db`);
    db.prepare('VACUUM INTO ?').run(file);
    console.log(`Database saved to ${file}\nVideos are not included. Copy the uploads, clips and thumbs folders as well.`);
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
  backup                         Save a copy of the database`);
  process.exit(command ? 1 : 0);
}
COMMANDS[command](args);
