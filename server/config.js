import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT_DIR = path.resolve(__dirname, '..');

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    const val = line.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
    if (process.env[key] === undefined) {
      process.env[key] = val;
    }
  }
}

loadEnvFile(path.join(ROOT_DIR, '.env'));

export const DATA_DIR = path.resolve(ROOT_DIR, process.env.DATA_DIR || 'data');
export const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
export const CLIPS_DIR = path.join(DATA_DIR, 'clips');
export const THUMBS_DIR = path.join(DATA_DIR, 'thumbs');
export const EXPORTS_DIR = path.join(DATA_DIR, 'exports');
export const DIST_DIR = path.join(ROOT_DIR, 'dist');

for (const dir of [DATA_DIR, UPLOADS_DIR, CLIPS_DIR, THUMBS_DIR, EXPORTS_DIR]) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

export const CONFIG = {
  port: Number(process.env.PORT || 4000),
  host: process.env.HOST || '0.0.0.0',
  ffmpegPath: process.env.FFMPEG_PATH || 'ffmpeg',
  ffprobePath: process.env.FFPROBE_PATH || 'ffprobe',
  maxUploadBytes: Number(process.env.MAX_UPLOAD_MB || 2048) * 1024 * 1024,
  maxStorageBytes: Number(process.env.MAX_STORAGE_GB || 20) * 1024 ** 3,
  renderConcurrency: Math.max(1, Number(process.env.RENDER_CONCURRENCY || 2)),
  sessionDays: Math.max(1, Number(process.env.SESSION_DAYS || 30)),
  signupsEnabled: String(process.env.SIGNUPS_ENABLED || 'true').toLowerCase() !== 'false',
  cookieSecure: String(process.env.COOKIE_SECURE || 'false').toLowerCase() === 'true',
  whatsappEnabled: String(process.env.WHATSAPP_ENABLED || 'false').toLowerCase() === 'true',
  whatsappVerifyToken: process.env.WHATSAPP_VERIFY_TOKEN || '',
  cookieName: 'clipy_sid'
};
