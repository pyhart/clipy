import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import express from 'express';
import multer from 'multer';
import { ZipArchive } from 'archiver';
import {
  ADMIN_CODE,
  CLIPS_DIR,
  CONFIG,
  DIST_DIR,
  THUMBS_DIR,
  UPLOADS_DIR
} from './config.js';
import {
  createWorkspaceForUser,
  db,
  getUserWorkspaces,
  newId,
  sanitizeUser,
  slugify,
  userHasWorkspace
} from './db.js';
import {
  clearSessionCookie,
  createSession,
  NOBODY,
  deleteSession,
  extractToken,
  getAuthContext,
  hashPassword,
  requireAuth,
  setSessionCookie,
  verifyPassword
} from './auth.js';
import { openClients, addSseClient, broadcast } from './services/events.js';
import {
  detectFfmpeg,
  extractThumbnail,
  generateSampleVideo,
  probeVideo,
  safeOutputExt,
  sanitizeFilename
} from './services/ffmpeg.js';
import { enqueueRenderJob, getQueueStats, resumeInterruptedJobs } from './services/queue.js';
import { market } from './market.js';
import { account, goodEmail, sendVerify, warn } from './account.js';
import { PUBLIC_URL } from './mail.js';
import { checkCode, twostep } from './twostep.js';
import { HOUR, forget, headers, hit, housekeeping, ipOf, limit, ownSiteOnly, roomFor, tooMany, tries } from './security.js';
import { dress, signupsOpen, site } from './settings.js';
import { getWhatsAppConfig, saveWhatsAppConfig } from './integrations/whatsapp.js';

const app = express();
app.disable('x-powered-by');
// A proxy on this machine or private network (nginx, Docker) may say who the visitor is.
app.set('trust proxy', 'loopback, uniquelocal');
app.use(headers, ownSiteOnly);
// Videos load in many small parts and payment companies send in bursts, so those are not counted.
const everyone = limit('all', 900, 60000);
app.use('/api', (req, res, next) => (/^\/(media|site\/files|webhooks)\//.test(req.path) ? next() : everyone(req, res, next)));
// Payment companies sign the exact bytes they send, so those are kept for the check.
app.use(express.json({ limit: '5mb', verify: (req, _res, buf) => { if (req.url.startsWith('/api/webhooks/pay/')) req.rawBody = buf; } }));

// Upload storage
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase() || '.mp4';
    const allowed = new Set(['.mp4', '.mov', '.webm', '.mkv', '.avi', '.m4v', '.ogv']);
    const safeExt = allowed.has(ext) ? ext : '.mp4';
    cb(null, `${newId('src')}${safeExt}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: CONFIG.maxUploadBytes },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype?.startsWith('video/') || /\.(mp4|mov|webm|mkv|avi|m4v|ogv)$/i.test(file.originalname || '')) {
      cb(null, true);
    } else {
      cb(Object.assign(new Error('Only video files are supported'), { status: 400 }));
    }
  }
});

function formatClip(row) {
  if (!row) return null;
  let tags = [];
  try { tags = JSON.parse(row.tags_json || '[]'); } catch {}
  return {
    id: row.id,
    workspaceId: row.workspace_id,
    sourceId: row.source_id,
    sourceTitle: row.source_title || '',
    userId: row.user_id,
    title: row.title,
    startTime: row.start_time,
    endTime: row.end_time,
    duration: row.duration,
    aspectRatio: row.aspect_ratio,
    outputFormat: row.output_format,
    quality: row.quality,
    speed: row.speed,
    muteAudio: Boolean(row.mute_audio),
    fadeIn: row.fade_in,
    fadeOut: row.fade_out,
    status: row.status,
    progress: row.progress,
    outputName: row.output_name,
    outputSize: row.output_size,
    thumbUrl: row.thumb_name ? `/api/media/thumbs/${encodeURIComponent(row.thumb_name)}` : '',
    streamUrl: row.output_name ? `/api/media/clips/${row.id}` : '',
    downloadUrl: row.output_name ? `/api/clips/${row.id}/download` : '',
    errorMsg: row.error_msg || '',
    renderCount: row.render_count || 0,
    notes: row.notes || '',
    tags,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    renderedAt: row.rendered_at || 0
  };
}

function formatSource(row) {
  if (!row) return null;
  return {
    id: row.id,
    workspaceId: row.workspace_id,
    userId: row.user_id,
    title: row.title,
    originalName: row.original_name,
    mimeType: row.mime_type,
    fileSize: row.file_size,
    duration: row.duration,
    width: row.width,
    height: row.height,
    fps: row.fps,
    codec: row.codec,
    hasAudio: Boolean(row.has_audio),
    thumbUrl: row.thumb_name ? `/api/media/thumbs/${encodeURIComponent(row.thumb_name)}` : '',
    streamUrl: `/api/media/sources/${row.id}`,
    originType: row.origin_type,
    originUrl: row.origin_url || '',
    clipCount: row.clip_count || 0,
    createdAt: row.created_at
  };
}

function streamMediaFile(req, res, filePath, mimeType) {
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: 'Media file not found' });
  }
  const stat = fs.statSync(filePath);
  const fileSize = stat.size;
  const range = req.headers.range;

  if (range) {
    const parts = range.replace(/bytes=/, '').split('-');
    const start = parseInt(parts[0], 10);
    const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
    if (Number.isNaN(start) || start >= fileSize || end >= fileSize || start > end) {
      res.writeHead(416, { 'Content-Range': `bytes */${fileSize}` });
      return res.end();
    }
    const chunkSize = end - start + 1;
    res.writeHead(206, {
      'Content-Range': `bytes ${start}-${end}/${fileSize}`,
      'Accept-Ranges': 'bytes',
      'Content-Length': chunkSize,
      'Content-Type': mimeType
    });
    fs.createReadStream(filePath, { start, end }).pipe(res);
  } else {
    res.writeHead(200, {
      'Content-Length': fileSize,
      'Content-Type': mimeType,
      'Accept-Ranges': 'bytes'
    });
    fs.createReadStream(filePath).pipe(res);
  }
}

/* ---------------- Health ---------------- */
app.get('/api/health', async (_req, res) => {
  const tools = await detectFfmpeg();
  res.json({ ok: true, name: 'clipy', ffmpeg: tools.ffmpeg, ffprobe: tools.ffprobe });
});

/* ---------------- SSE ---------------- */
app.get('/api/events', requireAuth, (req, res) => {
  if (openClients(req.auth.user.id) >= 12) return res.status(429).json({ error: 'Too many open tabs' });
  const wsId = req.auth.activeWorkspace?.id || null;
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no'
  });
  res.write(`event: connected\ndata: ${JSON.stringify({ workspaceId: wsId })}\n\n`);
  const remove = addSseClient(res, req.auth.user.id, wsId);
  req.on('close', remove);
});

/* ---------------- Auth ---------------- */
const AVATAR_COLORS = ['#13294b', '#1d3a66', '#1f56b8', '#a8823c', '#2c4a52', '#3d4957'];

app.post('/api/auth/signup', limit('signup', 20, HOUR), async (req, res) => {
  const name = String(req.body?.name || '').trim().slice(0, 80);
  const email = goodEmail(req.body?.email);
  const password = String(req.body?.password || '');
  const workspaceName = String(req.body?.workspaceName || '').trim().slice(0, 64) || 'My videos';
  const accountType = req.body?.accountType === 'creator' ? 'creator' : 'clipper';

  // The first account can always be created, so a new server is never locked out. It also becomes the admin.
  const someone = await db.prepare('SELECT 1 FROM users LIMIT 1').get();
  if (someone && !await signupsOpen()) return res.status(403).json({ error: 'Sign ups are closed. Ask the admin for an account.' });
  if (!name) return res.status(400).json({ error: 'Name is required' });
  if (!email) return res.status(400).json({ error: 'Valid email is required' });
  if (password.length < 8) return res.status(400).json({ error: 'Use at least 8 characters for the password' });
  // The first account becomes the admin, so it needs the code, but only after the basics are valid.
  if (!someone && String(req.body?.adminCode || '').trim() !== ADMIN_CODE) return res.status(403).json({ error: 'The first account needs the admin code. It is in the admin-code.txt file where the server keeps its data.' });

  const userId = newId('usr');
  const now = Date.now();
  const color = AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];
  const hash = hashPassword(password);
  // One at a time, so two people who sign up at the same moment cannot both be the first.
  const made = await db.tx(async () => {
    if (await db.prepare('SELECT id FROM users WHERE email = ?').get(email)) return null;
    const first = !await db.prepare('SELECT 1 FROM users LIMIT 1').get();
    await db.prepare(`
      INSERT INTO users (id, email, name, password_hash, role, avatar_color, account_type, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(userId, email, name, hash, first ? 'admin' : 'user', color, accountType, now, now);
    const ws = await createWorkspaceForUser(userId, workspaceName);
    return { ws, sess: await createSession(userId, ws.id, req.get('user-agent')) };
  }, true);
  if (!made) return res.status(409).json({ error: 'An account with this email already exists' });
  setSessionCookie(res, made.sess.token);

  const user = sanitizeUser(await db.prepare('SELECT * FROM users WHERE id = ?').get(userId));
  await sendVerify(user);
  res.status(201).json({
    user,
    token: made.sess.token,
    workspaces: await getUserWorkspaces(userId),
    activeWorkspace: made.ws
  });
});

// Ten wrong passwords from one place stop more tries for 15 minutes. So do 60 for one account from anywhere.
const QUARTER = 15 * 60000;
app.post('/api/auth/login', limit('login', 100, QUARTER), async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const row = await db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  const here = `miss|${email}|${ipOf(req)}`;
  const anywhere = `miss|${email}`;
  if (tries(here) >= 10 || tries(anywhere) >= 60) return tooMany(res, QUARTER / 1000);
  if (!verifyPassword(password, row?.password_hash || NOBODY) || !row) {
    hit(here, 10, QUARTER);
    hit(anywhere, 60, QUARTER);
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  if (row.suspended) return res.status(403).json({ error: 'This account is blocked. Contact support.' });
  // The password was right. Accounts with two step login need a code as well.
  if (row.totp_secret) {
    if (!req.body?.code) return res.json({ needCode: true });
    if (tries(`code|${row.id}`) >= 10) return tooMany(res, QUARTER / 1000);
    if (!await checkCode(row, req.body.code)) return res.status(401).json({ error: 'That code is not right or was already used' });
  }
  forget(here);

  const workspaces = await getUserWorkspaces(row.id);
  const activeWorkspace = workspaces[0] || await createWorkspaceForUser(row.id, 'My videos');
  const sess = await createSession(row.id, activeWorkspace.id, req.get('user-agent'));
  setSessionCookie(res, sess.token);

  res.json({
    user: sanitizeUser(row),
    token: sess.token,
    workspaces: await getUserWorkspaces(row.id),
    activeWorkspace
  });
});

app.post('/api/auth/logout', async (req, res) => {
  const token = extractToken(req);
  await deleteSession(token);
  clearSessionCookie(res);
  res.json({ ok: true });
});

app.get('/api/auth/me', async (req, res) => {
  const ctx = await getAuthContext(req);
  if (!ctx) return res.status(401).json({ error: 'Not signed in' });
  res.json({
    user: ctx.user,
    workspaces: ctx.workspaces,
    activeWorkspace: ctx.activeWorkspace
  });
});

app.patch('/api/auth/profile', requireAuth, async (req, res) => {
  const name = req.body?.name !== undefined ? String(req.body.name).trim().slice(0, 80) : req.auth.user.name;
  const aspect = ['original', '9:16', '1:1', '4:5', '16:9'].includes(req.body?.defaultAspect)
    ? req.body.defaultAspect
    : req.auth.user.defaultAspect;
  const quality = ['draft', 'medium', 'high'].includes(req.body?.defaultQuality)
    ? req.body.defaultQuality
    : req.auth.user.defaultQuality;
  const format = ['mp4', 'webm', 'gif'].includes(req.body?.defaultFormat)
    ? req.body.defaultFormat
    : req.auth.user.defaultFormat;

  const accountType = ['creator', 'clipper'].includes(req.body?.accountType) ? req.body.accountType : req.auth.user.accountType;
  const payoutNote = req.body?.payoutNote !== undefined ? String(req.body.payoutNote).trim().slice(0, 200) : req.auth.user.payoutNote;

  const emailNotices = typeof req.body?.emailNotices === 'boolean' ? req.body.emailNotices : req.auth.user.emailNotices;

  // A profile picture is an address from /api/uploads, or blank to remove it. Anything else is ignored.
  const okAvatar = (v) => v === '' || /^\/api\/site\/files\/file_[0-9a-f]+\.\w+$/.test(v);
  const avatar = req.body?.avatar !== undefined && okAvatar(String(req.body.avatar)) ? String(req.body.avatar) : req.auth.user.avatar;

  if (!name) return res.status(400).json({ error: 'Name cannot be empty' });
  const now = Date.now();
  await db.prepare(`
    UPDATE users
    SET name = ?, default_aspect = ?, default_quality = ?, default_format = ?, account_type = ?, payout_note = ?, email_notices = ?, avatar = ?, updated_at = ?
    WHERE id = ?
  `).run(name, aspect, quality, format, accountType, payoutNote, emailNotices ? 1 : 0, avatar, now, req.auth.user.id);
  if (payoutNote !== req.auth.user.payoutNote && req.auth.user.payoutNote) warn(req.auth.user, 'Your payment details were changed');

  const user = sanitizeUser(await db.prepare('SELECT * FROM users WHERE id = ?').get(req.auth.user.id));
  res.json({ user });
});

app.post('/api/auth/password', requireAuth, limit('password', 20, HOUR), async (req, res) => {
  const currentPassword = String(req.body?.currentPassword || '');
  const newPassword = String(req.body?.newPassword || '');
  if (newPassword.length < 8) {
    return res.status(400).json({ error: 'Use at least 8 characters for the new password' });
  }
  const row = await db.prepare('SELECT password_hash FROM users WHERE id = ?').get(req.auth.user.id);
  if (!row || !verifyPassword(currentPassword, row.password_hash)) {
    return res.status(400).json({ error: 'Current password is incorrect' });
  }
  const hash = hashPassword(newPassword);
  await db.tx(async () => {
    await db.prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?').run(hash, Date.now(), req.auth.user.id);
    // Whoever knew the old password is logged out everywhere else.
    await db.prepare('DELETE FROM sessions WHERE user_id = ? AND token <> ?').run(req.auth.user.id, req.auth.token);
  });
  warn(req.auth.user, 'Your password was changed');
  res.json({ ok: true });
});

/* ---------------- Marketplace ---------------- */
app.use('/api', account);
app.use('/api', twostep);
app.use('/api', site);
app.use('/api', market);

/* ---------------- Workspaces ---------------- */
app.get('/api/workspaces', requireAuth, (req, res) => {
  res.json({
    workspaces: req.auth.workspaces,
    activeWorkspace: req.auth.activeWorkspace
  });
});

app.post('/api/workspaces', requireAuth, async (req, res) => {
  const name = String(req.body?.name || '').trim().slice(0, 64);
  if (!name) return res.status(400).json({ error: 'Workspace name is required' });
  const ws = await createWorkspaceForUser(req.auth.user.id, name);
  await db.prepare('UPDATE sessions SET active_workspace_id = ? WHERE token = ?')
    .run(ws.id, req.auth.token);
  res.status(201).json({
    workspace: ws,
    workspaces: await getUserWorkspaces(req.auth.user.id),
    activeWorkspace: ws
  });
});

app.post('/api/workspaces/switch', requireAuth, async (req, res) => {
  const workspaceId = String(req.body?.workspaceId || '');
  if (!await userHasWorkspace(req.auth.user.id, workspaceId)) {
    return res.status(404).json({ error: 'Workspace not found' });
  }
  await db.prepare('UPDATE sessions SET active_workspace_id = ? WHERE token = ?')
    .run(workspaceId, req.auth.token);
  const workspaces = await getUserWorkspaces(req.auth.user.id);
  const activeWorkspace = workspaces.find((w) => w.id === workspaceId);
  res.json({ workspaces, activeWorkspace });
});

app.patch('/api/workspaces/:id', requireAuth, async (req, res) => {
  const wsId = req.params.id;
  if (!await userHasWorkspace(req.auth.user.id, wsId)) {
    return res.status(404).json({ error: 'Workspace not found' });
  }
  const name = String(req.body?.name || '').trim().slice(0, 64);
  if (!name) return res.status(400).json({ error: 'Workspace name is required' });
  await db.prepare('UPDATE workspaces SET name = ?, slug = ?, updated_at = ? WHERE id = ?')
    .run(name, slugify(name), Date.now(), wsId);
  res.json({ workspaces: await getUserWorkspaces(req.auth.user.id) });
});

app.delete('/api/workspaces/:id', requireAuth, async (req, res) => {
  const wsId = req.params.id;
  if (!await userHasWorkspace(req.auth.user.id, wsId)) {
    return res.status(404).json({ error: 'Workspace not found' });
  }
  if (req.auth.workspaces.length <= 1) {
    return res.status(400).json({ error: 'You must keep at least one workspace' });
  }

  // Delete associated files on disk
  const sources = await db.prepare('SELECT stored_name, thumb_name FROM sources WHERE workspace_id = ?').all(wsId);
  for (const s of sources) {
    if (s.stored_name) try { fs.unlinkSync(path.join(UPLOADS_DIR, s.stored_name)); } catch {}
    if (s.thumb_name) try { fs.unlinkSync(path.join(THUMBS_DIR, s.thumb_name)); } catch {}
  }
  const clips = await db.prepare('SELECT output_name, thumb_name FROM clips WHERE workspace_id = ?').all(wsId);
  for (const c of clips) {
    if (c.output_name) try { fs.unlinkSync(path.join(CLIPS_DIR, c.output_name)); } catch {}
    if (c.thumb_name) try { fs.unlinkSync(path.join(THUMBS_DIR, c.thumb_name)); } catch {}
  }

  await db.prepare('DELETE FROM workspaces WHERE id = ?').run(wsId);
  const workspaces = await getUserWorkspaces(req.auth.user.id);
  const activeWorkspace = workspaces[0] || null;
  if (activeWorkspace) {
    await db.prepare('UPDATE sessions SET active_workspace_id = ? WHERE token = ?')
      .run(activeWorkspace.id, req.auth.token);
  }
  res.json({ workspaces, activeWorkspace });
});

/* ---------------- Dashboard ---------------- */
app.get('/api/dashboard', requireAuth, async (req, res) => {
  const wsId = req.auth.activeWorkspace.id;
  const stats = {
    sourceCount: (await db.prepare('SELECT COUNT(*) AS n FROM sources WHERE workspace_id = ?').get(wsId)).n,
    clipCount: (await db.prepare('SELECT COUNT(*) AS n FROM clips WHERE workspace_id = ?').get(wsId)).n,
    doneCount: (await db.prepare("SELECT COUNT(*) AS n FROM clips WHERE workspace_id = ? AND status = 'done'").get(wsId)).n,
    renderingCount: (await db.prepare("SELECT COUNT(*) AS n FROM clips WHERE workspace_id = ? AND status IN ('queued', 'rendering')").get(wsId)).n,
    failedCount: (await db.prepare("SELECT COUNT(*) AS n FROM clips WHERE workspace_id = ? AND status = 'failed'").get(wsId)).n,
    totalExportBytes: (await db.prepare('SELECT COALESCE(SUM(output_size), 0) AS n FROM clips WHERE workspace_id = ?').get(wsId)).n,
    totalClipSeconds: (await db.prepare("SELECT COALESCE(SUM(duration), 0) AS n FROM clips WHERE workspace_id = ? AND status = 'done'").get(wsId)).n
  };

  const recentSources = (await db.prepare(`
    SELECT s.*, (SELECT COUNT(*) FROM clips c WHERE c.source_id = s.id) AS clip_count
    FROM sources s
    WHERE s.workspace_id = ?
    ORDER BY s.created_at DESC
    LIMIT 6
  `).all(wsId)).map(formatSource);

  const recentClips = (await db.prepare(`
    SELECT c.*, s.title AS source_title
    FROM clips c
    LEFT JOIN sources s ON s.id = c.source_id
    WHERE c.workspace_id = ?
    ORDER BY c.updated_at DESC
    LIMIT 8
  `).all(wsId)).map(formatClip);

  const tools = await detectFfmpeg();
  res.json({
    stats,
    recentSources,
    recentClips,
    queue: getQueueStats(),
    ffmpeg: tools.ffmpeg
  });
});

/* ---------------- Sources ---------------- */
app.get('/api/sources', requireAuth, async (req, res) => {
  const wsId = req.auth.activeWorkspace.id;
  const rows = await db.prepare(`
    SELECT s.*, (SELECT COUNT(*) FROM clips c WHERE c.source_id = s.id) AS clip_count
    FROM sources s
    WHERE s.workspace_id = ?
    ORDER BY s.created_at DESC
  `).all(wsId);
  res.json({ sources: rows.map(formatSource) });
});

app.post('/api/sources/upload', requireAuth, roomFor, upload.single('video'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No video file uploaded' });
  }
  const wsId = req.auth.activeWorkspace.id;
  const filePath = req.file.path;
  const storedName = req.file.filename;
  const meta = await probeVideo(filePath);
  const sourceId = newId('src');
  const thumbName = `${sourceId}.jpg`;
  const thumbOk = await extractThumbnail(filePath, path.join(THUMBS_DIR, thumbName), Math.min(2, meta.duration / 3 || 1));

  const fallbackTitle = path.basename(req.file.originalname || 'Untitled video', path.extname(req.file.originalname || ''));
  const title = String(req.body?.title || fallbackTitle).trim().slice(0, 120) || 'Untitled video';
  const now = Date.now();

  await db.prepare(`
    INSERT INTO sources (
      id, workspace_id, user_id, title, original_name, stored_name, mime_type,
      file_size, duration, width, height, fps, codec, has_audio, thumb_name, origin_type, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'upload', ?)
  `).run(
    sourceId,
    wsId,
    req.auth.user.id,
    title,
    req.file.originalname || storedName,
    storedName,
    req.file.mimetype || 'video/mp4',
    meta.fileSize || req.file.size,
    meta.duration,
    meta.width,
    meta.height,
    meta.fps,
    meta.codec,
    meta.hasAudio ? 1 : 0,
    thumbOk ? thumbName : '',
    now
  );

  const row = await db.prepare(`
    SELECT s.*, 0 AS clip_count FROM sources s WHERE s.id = ?
  `).get(sourceId);
  const source = formatSource(row);
  broadcast('source:created', source, { workspaceId: wsId });
  res.status(201).json({ source });
});

app.post('/api/sources/sample', requireAuth, async (req, res) => {
  const wsId = req.auth.activeWorkspace.id;
  const sourceId = newId('src');
  const storedName = `${sourceId}.mp4`;
  const filePath = path.join(UPLOADS_DIR, storedName);
  const durationSec = Math.min(60, Math.max(8, Number(req.body?.duration) || 24));
  const title = String(req.body?.title || 'Sample studio video').trim().slice(0, 120);

  try {
    await generateSampleVideo(filePath, durationSec);
    const meta = await probeVideo(filePath);
    const thumbName = `${sourceId}.jpg`;
    const thumbOk = await extractThumbnail(filePath, path.join(THUMBS_DIR, thumbName), 2);
    const now = Date.now();

    await db.prepare(`
      INSERT INTO sources (
        id, workspace_id, user_id, title, original_name, stored_name, mime_type,
        file_size, duration, width, height, fps, codec, has_audio, thumb_name, origin_type, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, 'video/mp4', ?, ?, ?, ?, ?, ?, ?, ?, 'sample', ?)
    `).run(
      sourceId,
      wsId,
      req.auth.user.id,
      title,
      'sample-studio.mp4',
      storedName,
      meta.fileSize,
      meta.duration || durationSec,
      meta.width || 1280,
      meta.height || 720,
      meta.fps || 30,
      meta.codec || 'h264',
      meta.hasAudio ? 1 : 0,
      thumbOk ? thumbName : '',
      now
    );

    const row = await db.prepare('SELECT s.*, 0 AS clip_count FROM sources s WHERE s.id = ?').get(sourceId);
    const source = formatSource(row);
    broadcast('source:created', source, { workspaceId: wsId });
    res.status(201).json({ source });
  } catch (err) {
    if (fs.existsSync(filePath)) try { fs.unlinkSync(filePath); } catch {}
    res.status(500).json({ error: err?.message || 'Failed to generate sample video' });
  }
});

app.get('/api/sources/:id', requireAuth, async (req, res) => {
  const row = await db.prepare(`
    SELECT s.*, (SELECT COUNT(*) FROM clips c WHERE c.source_id = s.id) AS clip_count
    FROM sources s
    WHERE s.id = ? AND s.workspace_id = ?
  `).get(req.params.id, req.auth.activeWorkspace.id);
  if (!row) return res.status(404).json({ error: 'Source not found' });
  res.json({ source: formatSource(row) });
});

app.delete('/api/sources/:id', requireAuth, async (req, res) => {
  const wsId = req.auth.activeWorkspace.id;
  const source = await db.prepare('SELECT * FROM sources WHERE id = ? AND workspace_id = ?').get(req.params.id, wsId);
  if (!source) return res.status(404).json({ error: 'Source not found' });

  const clips = await db.prepare('SELECT output_name, thumb_name FROM clips WHERE source_id = ?').all(source.id);
  for (const c of clips) {
    if (c.output_name) try { fs.unlinkSync(path.join(CLIPS_DIR, c.output_name)); } catch {}
    if (c.thumb_name) try { fs.unlinkSync(path.join(THUMBS_DIR, c.thumb_name)); } catch {}
  }
  if (source.stored_name) try { fs.unlinkSync(path.join(UPLOADS_DIR, source.stored_name)); } catch {}
  if (source.thumb_name) try { fs.unlinkSync(path.join(THUMBS_DIR, source.thumb_name)); } catch {}

  await db.prepare('DELETE FROM sources WHERE id = ?').run(source.id);
  res.json({ ok: true });
});

/* ---------------- Media Streaming ---------------- */
app.get('/api/media/sources/:id', requireAuth, async (req, res) => {
  const row = await db.prepare('SELECT stored_name, mime_type, workspace_id FROM sources WHERE id = ?').get(req.params.id);
  if (!row || !await userHasWorkspace(req.auth.user.id, row.workspace_id)) {
    return res.status(404).json({ error: 'Source not found' });
  }
  streamMediaFile(req, res, path.join(UPLOADS_DIR, row.stored_name), row.mime_type || 'video/mp4');
});

app.get('/api/media/clips/:id', requireAuth, async (req, res) => {
  const row = await db.prepare('SELECT output_name, output_format, workspace_id FROM clips WHERE id = ?').get(req.params.id);
  if (!row || !row.output_name || !await userHasWorkspace(req.auth.user.id, row.workspace_id)) {
    return res.status(404).json({ error: 'Clip output not found' });
  }
  const mime = row.output_format === 'webm' ? 'video/webm' : row.output_format === 'gif' ? 'image/gif' : 'video/mp4';
  streamMediaFile(req, res, path.join(CLIPS_DIR, row.output_name), mime);
});

app.get('/api/media/thumbs/:name', (req, res) => {
  const safeName = path.basename(req.params.name);
  const fullPath = path.join(THUMBS_DIR, safeName);
  if (!fs.existsSync(fullPath)) return res.status(404).end();
  res.setHeader('Content-Type', 'image/jpeg');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  fs.createReadStream(fullPath).pipe(res);
});

/* ---------------- Clips ---------------- */
app.get('/api/clips', requireAuth, async (req, res) => {
  const wsId = req.auth.activeWorkspace.id;
  const status = String(req.query.status || '').trim();
  const sourceId = String(req.query.sourceId || '').trim();
  const q = String(req.query.q || '').trim().toLowerCase();
  const sort = String(req.query.sort || 'newest');

  let sql = `
    SELECT c.*, s.title AS source_title
    FROM clips c
    LEFT JOIN sources s ON s.id = c.source_id
    WHERE c.workspace_id = ?
  `;
  const params = [wsId];

  if (status && ['draft', 'queued', 'rendering', 'done', 'failed'].includes(status)) {
    sql += ' AND c.status = ?';
    params.push(status);
  }
  if (sourceId) {
    sql += ' AND c.source_id = ?';
    params.push(sourceId);
  }
  if (q) {
    sql += ' AND (LOWER(c.title) LIKE ? ESCAPE \'!\' OR LOWER(COALESCE(s.title, \'\')) LIKE ? ESCAPE \'!\' OR LOWER(COALESCE(c.notes, \'\')) LIKE ? ESCAPE \'!\')';
    const like = `%${q.replace(/[!%_]/g, '!$&')}%`;
    params.push(like, like, like);
  }

  switch (sort) {
    case 'oldest':
      sql += ' ORDER BY c.created_at ASC';
      break;
    case 'duration_desc':
      sql += ' ORDER BY c.duration DESC';
      break;
    case 'duration_asc':
      sql += ' ORDER BY c.duration ASC';
      break;
    case 'title':
      sql += ' ORDER BY LOWER(c.title) ASC';
      break;
    default:
      sql += ' ORDER BY c.updated_at DESC';
      break;
  }

  const rows = await db.prepare(sql).all(...params);
  res.json({ clips: rows.map(formatClip) });
});

app.post('/api/clips', requireAuth, async (req, res) => {
  const wsId = req.auth.activeWorkspace.id;
  const sourceId = String(req.body?.sourceId || '');
  const source = await db.prepare('SELECT * FROM sources WHERE id = ? AND workspace_id = ?').get(sourceId, wsId);
  if (!source) return res.status(404).json({ error: 'Source video not found' });

  const startTime = Math.max(0, Number(req.body?.startTime) || 0);
  const maxDur = source.duration > 0 ? source.duration : 36000;
  const endTime = Math.min(maxDur, Math.max(startTime + 0.1, Number(req.body?.endTime) || startTime + 5));
  const speed = Math.min(4, Math.max(0.25, Number(req.body?.speed) || 1));
  const duration = Math.round(((endTime - startTime) / speed) * 100) / 100;
  const aspectRatio = ['original', '9:16', '1:1', '4:5', '16:9'].includes(req.body?.aspectRatio)
    ? req.body.aspectRatio
    : req.auth.user.defaultAspect || 'original';
  const outputFormat = ['mp4', 'webm', 'gif'].includes(req.body?.outputFormat)
    ? req.body.outputFormat
    : req.auth.user.defaultFormat || 'mp4';
  const quality = ['draft', 'medium', 'high'].includes(req.body?.quality)
    ? req.body.quality
    : req.auth.user.defaultQuality || 'high';
  const muteAudio = req.body?.muteAudio ? 1 : 0;
  const fadeIn = Math.max(0, Math.min(10, Number(req.body?.fadeIn) || 0));
  const fadeOut = Math.max(0, Math.min(10, Number(req.body?.fadeOut) || 0));
  const title = String(req.body?.title || `Clip ${Math.round(startTime)}s-${Math.round(endTime)}s`).trim().slice(0, 120);
  const notes = String(req.body?.notes || '').trim().slice(0, 500);
  const tags = Array.isArray(req.body?.tags)
    ? req.body.tags.map((t) => String(t).trim().slice(0, 32)).filter(Boolean).slice(0, 10)
    : [];

  const clipId = newId('clip');
  const now = Date.now();
  await db.prepare(`
    INSERT INTO clips (
      id, workspace_id, source_id, user_id, title, start_time, end_time, duration,
      aspect_ratio, output_format, quality, speed, mute_audio, fade_in, fade_out,
      status, progress, thumb_name, notes, tags_json, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', 0, ?, ?, ?, ?, ?)
  `).run(
    clipId,
    wsId,
    source.id,
    req.auth.user.id,
    title,
    startTime,
    endTime,
    duration,
    aspectRatio,
    outputFormat,
    quality,
    speed,
    muteAudio,
    fadeIn,
    fadeOut,
    source.thumb_name || '',
    notes,
    JSON.stringify(tags),
    now,
    now
  );

  if (req.body?.renderNow) {
    await enqueueRenderJob(clipId);
  }

  const row = await db.prepare(`
    SELECT c.*, s.title AS source_title FROM clips c
    LEFT JOIN sources s ON s.id = c.source_id
    WHERE c.id = ?
  `).get(clipId);
  res.status(201).json({ clip: formatClip(row) });
});

app.get('/api/clips/:id', requireAuth, async (req, res) => {
  const row = await db.prepare(`
    SELECT c.*, s.title AS source_title FROM clips c
    LEFT JOIN sources s ON s.id = c.source_id
    WHERE c.id = ? AND c.workspace_id = ?
  `).get(req.params.id, req.auth.activeWorkspace.id);
  if (!row) return res.status(404).json({ error: 'Clip not found' });
  res.json({ clip: formatClip(row) });
});

app.patch('/api/clips/:id', requireAuth, async (req, res) => {
  const wsId = req.auth.activeWorkspace.id;
  const existing = await db.prepare('SELECT * FROM clips WHERE id = ? AND workspace_id = ?').get(req.params.id, wsId);
  if (!existing) return res.status(404).json({ error: 'Clip not found' });

  const title = req.body?.title !== undefined ? String(req.body.title).trim().slice(0, 120) : existing.title;
  const startTime = req.body?.startTime !== undefined ? Math.max(0, Number(req.body.startTime) || 0) : existing.start_time;
  const endTime = req.body?.endTime !== undefined ? Math.max(startTime + 0.1, Number(req.body.endTime) || startTime + 1) : existing.end_time;
  const speed = req.body?.speed !== undefined ? Math.min(4, Math.max(0.25, Number(req.body.speed) || 1)) : existing.speed;
  const duration = Math.round(((endTime - startTime) / speed) * 100) / 100;
  const aspectRatio = ['original', '9:16', '1:1', '4:5', '16:9'].includes(req.body?.aspectRatio)
    ? req.body.aspectRatio
    : existing.aspect_ratio;
  const outputFormat = ['mp4', 'webm', 'gif'].includes(req.body?.outputFormat)
    ? req.body.outputFormat
    : existing.output_format;
  const quality = ['draft', 'medium', 'high'].includes(req.body?.quality)
    ? req.body.quality
    : existing.quality;
  const muteAudio = req.body?.muteAudio !== undefined ? (req.body.muteAudio ? 1 : 0) : existing.mute_audio;
  const fadeIn = req.body?.fadeIn !== undefined ? Math.max(0, Math.min(10, Number(req.body.fadeIn) || 0)) : existing.fade_in;
  const fadeOut = req.body?.fadeOut !== undefined ? Math.max(0, Math.min(10, Number(req.body.fadeOut) || 0)) : existing.fade_out;
  const notes = req.body?.notes !== undefined ? String(req.body.notes).trim().slice(0, 500) : existing.notes;
  const tagsJson = Array.isArray(req.body?.tags)
    ? JSON.stringify(req.body.tags.map((t) => String(t).trim().slice(0, 32)).filter(Boolean).slice(0, 10))
    : existing.tags_json;

  await db.prepare(`
    UPDATE clips
    SET title = ?, start_time = ?, end_time = ?, duration = ?, aspect_ratio = ?,
        output_format = ?, quality = ?, speed = ?, mute_audio = ?, fade_in = ?,
        fade_out = ?, notes = ?, tags_json = ?, updated_at = ?
    WHERE id = ?
  `).run(title, startTime, endTime, duration, aspectRatio, outputFormat, quality, speed, muteAudio, fadeIn, fadeOut, notes, tagsJson, Date.now(), existing.id);

  if (req.body?.renderNow) {
    await enqueueRenderJob(existing.id);
  }

  const row = await db.prepare(`
    SELECT c.*, s.title AS source_title FROM clips c
    LEFT JOIN sources s ON s.id = c.source_id
    WHERE c.id = ?
  `).get(existing.id);
  res.json({ clip: formatClip(row) });
});

app.post('/api/clips/:id/render', requireAuth, async (req, res) => {
  const wsId = req.auth.activeWorkspace.id;
  const existing = await db.prepare('SELECT id FROM clips WHERE id = ? AND workspace_id = ?').get(req.params.id, wsId);
  if (!existing) return res.status(404).json({ error: 'Clip not found' });
  const job = await enqueueRenderJob(existing.id);
  res.status(202).json(job);
});

app.delete('/api/clips/:id', requireAuth, async (req, res) => {
  const wsId = req.auth.activeWorkspace.id;
  const existing = await db.prepare('SELECT id, output_name, thumb_name FROM clips WHERE id = ? AND workspace_id = ?').get(req.params.id, wsId);
  if (!existing) return res.status(404).json({ error: 'Clip not found' });
  if (existing.output_name) try { fs.unlinkSync(path.join(CLIPS_DIR, existing.output_name)); } catch {}
  if (existing.thumb_name && existing.thumb_name.startsWith('clip_')) {
    try { fs.unlinkSync(path.join(THUMBS_DIR, existing.thumb_name)); } catch {}
  }
  await db.prepare('DELETE FROM clips WHERE id = ?').run(existing.id);
  res.json({ ok: true });
});

/* ---------------- Bulk Actions ---------------- */
app.post('/api/clips/bulk-render', requireAuth, async (req, res) => {
  const wsId = req.auth.activeWorkspace.id;
  const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(String) : [];
  if (!ids.length) return res.status(400).json({ error: 'No clips selected' });

  const jobs = [];
  for (const id of ids) {
    const row = await db.prepare('SELECT id FROM clips WHERE id = ? AND workspace_id = ?').get(id, wsId);
    if (row) jobs.push(await enqueueRenderJob(row.id));
  }
  res.status(202).json({ queued: jobs.length, jobs });
});

app.post('/api/clips/bulk-delete', requireAuth, async (req, res) => {
  const wsId = req.auth.activeWorkspace.id;
  const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(String) : [];
  if (!ids.length) return res.status(400).json({ error: 'No clips selected' });

  let deleted = 0;
  for (const id of ids) {
    const row = await db.prepare('SELECT id, output_name, thumb_name FROM clips WHERE id = ? AND workspace_id = ?').get(id, wsId);
    if (!row) continue;
    if (row.output_name) try { fs.unlinkSync(path.join(CLIPS_DIR, row.output_name)); } catch {}
    if (row.thumb_name && row.thumb_name.startsWith('clip_')) {
      try { fs.unlinkSync(path.join(THUMBS_DIR, row.thumb_name)); } catch {}
    }
    await db.prepare('DELETE FROM clips WHERE id = ?').run(row.id);
    deleted += 1;
  }
  res.json({ deleted });
});

app.get('/api/clips/:id/download', requireAuth, async (req, res) => {
  const wsId = req.auth.activeWorkspace.id;
  const row = await db.prepare('SELECT title, output_name, output_format FROM clips WHERE id = ? AND workspace_id = ?').get(req.params.id, wsId);
  if (!row || !row.output_name) return res.status(404).json({ error: 'Rendered clip not available' });
  const filePath = path.join(CLIPS_DIR, row.output_name);
  if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'Clip file missing from disk' });
  const filename = `${sanitizeFilename(row.title, 'clipy-clip')}${safeOutputExt(row.output_format)}`;
  res.download(filePath, filename);
});

app.post('/api/clips/bulk-download', requireAuth, async (req, res) => {
  const wsId = req.auth.activeWorkspace.id;
  const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(String) : [];
  if (!ids.length) return res.status(400).json({ error: 'No clips selected' });

  const files = [];
  const usedNames = new Set();
  for (const id of ids) {
    const row = await db.prepare(
      "SELECT id, title, output_name, output_format FROM clips WHERE id = ? AND workspace_id = ? AND status = 'done'"
    ).get(id, wsId);
    if (!row || !row.output_name) continue;
    const fullPath = path.join(CLIPS_DIR, row.output_name);
    if (!fs.existsSync(fullPath)) continue;
    const ext = safeOutputExt(row.output_format);
    let base = sanitizeFilename(row.title, row.id);
    let candidate = `${base}${ext}`;
    let counter = 2;
    while (usedNames.has(candidate.toLowerCase())) {
      candidate = `${base}-${counter}${ext}`;
      counter += 1;
    }
    usedNames.add(candidate.toLowerCase());
    files.push({ fullPath, entryName: candidate });
  }

  if (!files.length) {
    return res.status(400).json({ error: 'No completed clips available to download' });
  }

  const archiveName = `clipy-clips-${Date.now()}.zip`;
  res.setHeader('Content-Type', 'application/zip');
  res.setHeader('Content-Disposition', `attachment; filename="${archiveName}"`);

  const archive = new ZipArchive({ zlib: { level: 1 } });
  archive.on('error', () => {
    if (!res.headersSent) res.status(500).end();
  });
  archive.pipe(res);
  for (const f of files) {
    archive.file(f.fullPath, { name: f.entryName });
  }
  archive.finalize();
});

/* ---------------- Render Jobs History ---------------- */
app.get('/api/jobs', requireAuth, async (req, res) => {
  const wsId = req.auth.activeWorkspace.id;
  const rows = await db.prepare(`
    SELECT j.*, c.title AS clip_title
    FROM render_jobs j
    LEFT JOIN clips c ON c.id = j.clip_id
    WHERE j.workspace_id = ?
    ORDER BY j.created_at DESC
    LIMIT 100
  `).all(wsId);
  res.json({ jobs: rows });
});

/* ---------------- Integrations ---------------- */
app.get('/api/integrations/whatsapp', requireAuth, async (req, res) => {
  res.json({ integration: await getWhatsAppConfig(req.auth.activeWorkspace.id) });
});

app.put('/api/integrations/whatsapp', requireAuth, async (req, res) => {
  const integration = await saveWhatsAppConfig(req.auth.activeWorkspace.id, req.body || {});
  res.json({ integration });
});

/* ---------------- Error Handler ---------------- */
app.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ error: err.message });
  }
  if (err) {
    // Only messages written for people are shown. Anything else stays in the server log.
    // Two people sent the same email or link at the same moment. The database keeps only the first.
    if (err.code === '23505' || [1555, 2067].includes(err.errcode)) return res.status(409).json({ error: 'That is already in use' });
    if (err.status >= 400 && err.status < 500) return res.status(err.status).json({ error: err.type ? 'The request could not be read' : err.message });
    console.error(err);
    return res.status(500).json({ error: 'Something went wrong. Try again.' });
  }
});

/* ---------------- Static Production Frontend ---------------- */
if (fs.existsSync(DIST_DIR)) {
  const page = fs.readFileSync(path.join(DIST_DIR, 'index.html'), 'utf8');
  const list = path.join(DIST_DIR, 'pages.json');
  const names = fs.existsSync(list) ? JSON.parse(fs.readFileSync(list, 'utf8')) : null;
  const known = (p) => !names || p in names || /^\/(app|use-cases)(\/|$)|^\/(forgot|reset|verify|terms|privacy)$/.test(p);
  app.get('/sitemap.xml', (_req, res) => res.type('xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${Object.keys(names || { '/': 1 }).filter((p) => p !== '/login').map((p) => `<url><loc>${PUBLIC_URL}${p}</loc></url>`).join('')}</urlset>\n`));
  app.get('/robots.txt', (_req, res) => res.type('text').send(`User-agent: *\nDisallow: /app\nDisallow: /api/\nSitemap: ${PUBLIC_URL}/sitemap.xml\n`));
  app.use(express.static(DIST_DIR, { index: false }));
  app.use(async (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    const at = req.path.replace(/(.)\/+$/, '$1');
    res.status(known(at) ? 200 : 404).set('Cache-Control', 'no-cache').type('html').send(await dress(page, PUBLIC_URL, at !== '/' && names && Object.hasOwn(names, at) ? names[at] : ''));
  });
}

function getLanIp() {
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) return net.address;
    }
  }
  return null;
}

const server = app.listen(CONFIG.port, CONFIG.host, async (err) => {
  if (err) {
    console.error(err.code === 'EADDRINUSE' ? `Port ${CONFIG.port} is already used. Stop the other program first, or set PORT.` : err.message);
    process.exit(1);
  }
  const clean = () => housekeeping().catch((e) => console.error('Clean up did not finish:', e.message));
  setInterval(clean, HOUR).unref();
  const tools = await detectFfmpeg();
  const resumed = await resumeInterruptedJobs().catch((e) => { console.error('Clips were not started again:', e.message); return 0; });
  if (resumed) console.log(`Resumed ${resumed} interrupted render(s)`);
  const lan = getLanIp();
  console.log(`Clipy API running at http://localhost:${CONFIG.port}`);
  if (lan) console.log(`LAN URL: http://${lan}:${CONFIG.port}`);
  console.log(`Database: ${db.kind === 'postgres' ? `Postgres at ${db.where}` : db.where}`);
  console.log(`FFmpeg: ${tools.ffmpeg ? 'available' : 'not found'} | FFprobe: ${tools.ffprobe ? 'available' : 'not found'}`);
  await clean();
});
// Slow senders cannot hold connections open. Large uploads may take up to two hours.
server.headersTimeout = 20000;
server.requestTimeout = 2 * HOUR;
