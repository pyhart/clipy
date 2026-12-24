import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { CONFIG } from '../config.js';

function runProcess(bin, args, { timeoutMs = 30000 } = {}) {
  return new Promise((resolve, reject) => {
    const proc = spawn(bin, args, { windowsHide: true });
    let stdout = '';
    let stderr = '';
    const timer = timeoutMs
      ? setTimeout(() => {
          proc.kill('SIGKILL');
          reject(new Error(`Command timed out: ${bin}`));
        }, timeoutMs)
      : null;

    proc.stdout.on('data', (chunk) => {
      stdout += chunk.toString();
    });
    proc.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
    });
    proc.on('error', (err) => {
      if (timer) clearTimeout(timer);
      reject(err);
    });
    proc.on('close', (code) => {
      if (timer) clearTimeout(timer);
      if (code === 0) {
        resolve({ stdout, stderr });
      } else {
        reject(new Error(stderr.trim() || `${bin} exited with code ${code}`));
      }
    });
  });
}

let cachedTools = null;
export async function detectFfmpeg() {
  if (cachedTools) return cachedTools;
  const info = { ffmpeg: false, ffprobe: false, ffmpegVersion: '', ffprobeVersion: '' };
  try {
    const { stdout } = await runProcess(CONFIG.ffmpegPath, ['-version'], { timeoutMs: 8000 });
    info.ffmpeg = true;
    info.ffmpegVersion = stdout.split(/\r?\n/)[0] || '';
  } catch {
    info.ffmpeg = false;
  }
  try {
    const { stdout } = await runProcess(CONFIG.ffprobePath, ['-version'], { timeoutMs: 8000 });
    info.ffprobe = true;
    info.ffprobeVersion = stdout.split(/\r?\n/)[0] || '';
  } catch {
    info.ffprobe = false;
  }
  cachedTools = info;
  return info;
}

export function resetFfmpegCache() {
  cachedTools = null;
}

export async function probeVideo(filePath) {
  const fallback = {
    duration: 0,
    width: 0,
    height: 0,
    fps: 0,
    codec: '',
    hasAudio: true,
    fileSize: fs.existsSync(filePath) ? fs.statSync(filePath).size : 0
  };
  const tools = await detectFfmpeg();
  if (!tools.ffprobe) return fallback;

  try {
    const { stdout } = await runProcess(CONFIG.ffprobePath, [
      '-v', 'quiet',
      '-print_format', 'json',
      '-show_format',
      '-show_streams',
      filePath
    ]);
    const parsed = JSON.parse(stdout);
    const streams = Array.isArray(parsed.streams) ? parsed.streams : [];
    const videoStream = streams.find((s) => s.codec_type === 'video');
    const audioStream = streams.find((s) => s.codec_type === 'audio');
    const format = parsed.format || {};

    let fps = 0;
    if (videoStream && videoStream.r_frame_rate) {
      const [num, den] = String(videoStream.r_frame_rate).split('/').map(Number);
      if (num && den) fps = Math.round((num / den) * 100) / 100;
    }

    return {
      duration: Number(format.duration || videoStream?.duration || 0) || 0,
      width: Number(videoStream?.width || 0),
      height: Number(videoStream?.height || 0),
      fps,
      codec: String(videoStream?.codec_name || ''),
      hasAudio: Boolean(audioStream),
      fileSize: Number(format.size || fallback.fileSize) || fallback.fileSize
    };
  } catch {
    return fallback;
  }
}

export async function extractThumbnail(inputPath, outputPath, timestampSec = 1) {
  const tools = await detectFfmpeg();
  if (!tools.ffmpeg) return false;
  const safeTs = Math.max(0, Number(timestampSec) || 0);
  try {
    await runProcess(CONFIG.ffmpegPath, [
      '-y',
      '-ss', safeTs.toFixed(2),
      '-i', inputPath,
      '-vframes', '1',
      '-vf', 'scale=640:-2',
      '-q:v', '4',
      outputPath
    ], { timeoutMs: 20000 });
    return fs.existsSync(outputPath);
  } catch {
    return false;
  }
}

export async function generateSampleVideo(outputPath, durationSec = 24) {
  const tools = await detectFfmpeg();
  if (!tools.ffmpeg) {
    throw new Error('FFmpeg is required to generate a sample video');
  }
  await runProcess(CONFIG.ffmpegPath, [
    '-y',
    '-f', 'lavfi',
    '-i', `testsrc2=size=1280x720:rate=30:duration=${durationSec}`,
    '-f', 'lavfi',
    '-i', `sine=frequency=440:sample_rate=44100:duration=${durationSec}`,
    '-c:v', 'libx264',
    '-preset', 'ultrafast',
    '-pix_fmt', 'yuv420p',
    '-c:a', 'aac',
    '-b:a', '128k',
    '-movflags', '+faststart',
    outputPath
  ], { timeoutMs: 60000 });
  return outputPath;
}

function buildAspectFilter(aspectRatio) {
  switch (aspectRatio) {
    case '9:16':
      return "scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920";
    case '1:1':
      return "scale=1080:1080:force_original_aspect_ratio=increase,crop=1080:1080";
    case '4:5':
      return "scale=1080:1350:force_original_aspect_ratio=increase,crop=1080:1350";
    case '16:9':
      return "scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720";
    default:
      return null;
  }
}

function qualitySettings(quality, format) {
  if (format === 'webm') {
    if (quality === 'draft') return ['-c:v', 'libvpx-vp9', '-crf', '38', '-b:v', '0', '-deadline', 'realtime'];
    if (quality === 'medium') return ['-c:v', 'libvpx-vp9', '-crf', '33', '-b:v', '0', '-deadline', 'good'];
    return ['-c:v', 'libvpx-vp9', '-crf', '28', '-b:v', '0', '-deadline', 'good'];
  }
  if (quality === 'draft') return ['-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '28'];
  if (quality === 'medium') return ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23'];
  return ['-c:v', 'libx264', '-preset', 'fast', '-crf', '19'];
}

function buildAtempoChain(speed) {
  const s = Math.min(4, Math.max(0.25, Number(speed) || 1));
  const filters = [];
  let rem = s;
  while (rem > 2) {
    filters.push('atempo=2.0');
    rem /= 2;
  }
  while (rem < 0.5) {
    filters.push('atempo=0.5');
    rem /= 0.5;
  }
  filters.push(`atempo=${rem.toFixed(3)}`);
  return filters;
}

export function renderClip({ inputPath, outputPath, clip, hasAudio = true, onProgress }) {
  return new Promise((resolve, reject) => {
    const start = Math.max(0, Number(clip.start_time) || 0);
    const end = Math.max(start + 0.1, Number(clip.end_time) || start + 1);
    const rawDuration = end - start;
    const speed = Math.min(4, Math.max(0.25, Number(clip.speed) || 1));
    const targetDuration = rawDuration / speed;
    const format = clip.output_format === 'webm' ? 'webm' : clip.output_format === 'gif' ? 'gif' : 'mp4';

    const args = ['-y', '-ss', start.toFixed(3), '-t', rawDuration.toFixed(3), '-i', inputPath];

    const vFilters = [];
    const aspectFilter = buildAspectFilter(clip.aspect_ratio);
    if (aspectFilter) vFilters.push(aspectFilter);
    if (Math.abs(speed - 1) > 0.01) {
      vFilters.push(`setpts=${(1 / speed).toFixed(4)}*PTS`);
    }
    const fadeIn = Math.max(0, Math.min(targetDuration / 2, Number(clip.fade_in) || 0));
    const fadeOut = Math.max(0, Math.min(targetDuration / 2, Number(clip.fade_out) || 0));
    if (fadeIn > 0) {
      vFilters.push(`fade=t=in:st=0:d=${fadeIn.toFixed(2)}`);
    }
    if (fadeOut > 0) {
      const fadeStart = Math.max(0, targetDuration - fadeOut);
      vFilters.push(`fade=t=out:st=${fadeStart.toFixed(2)}:d=${fadeOut.toFixed(2)}`);
    }

    if (format === 'gif') {
      vFilters.push('fps=12');
      if (!aspectFilter) vFilters.push('scale=640:-1:flags=lanczos');
      args.push('-vf', vFilters.join(','));
      args.push('-loop', '0');
    } else {
      if (vFilters.length) {
        args.push('-vf', vFilters.join(','));
      }
      args.push(...qualitySettings(clip.quality, format));
      if (format === 'mp4') {
        args.push('-pix_fmt', 'yuv420p', '-movflags', '+faststart');
      }

      if (clip.mute_audio || !hasAudio) {
        args.push('-an');
      } else {
        const aFilters = [];
        if (Math.abs(speed - 1) > 0.01) {
          aFilters.push(...buildAtempoChain(speed));
        }
        if (fadeIn > 0) {
          aFilters.push(`afade=t=in:st=0:d=${fadeIn.toFixed(2)}`);
        }
        if (fadeOut > 0) {
          const fadeStart = Math.max(0, targetDuration - fadeOut);
          aFilters.push(`afade=t=out:st=${fadeStart.toFixed(2)}:d=${fadeOut.toFixed(2)}`);
        }
        if (aFilters.length) {
          args.push('-af', aFilters.join(','));
        }
        if (format === 'webm') {
          args.push('-c:a', 'libopus', '-b:a', '128k');
        } else {
          args.push('-c:a', 'aac', '-b:a', '128k');
        }
      }
    }

    // Phones save the place where a video was made inside the file. A clip must not carry that.
    args.push('-map_metadata', '-1', '-map_chapters', '-1');
    args.push('-progress', 'pipe:1', '-nostats', outputPath);

    const proc = spawn(CONFIG.ffmpegPath, args, { windowsHide: true });
    let stderr = '';
    let buf = '';
    let lastPct = -1;

    proc.stdout.on('data', (chunk) => {
      buf += chunk.toString();
      const lines = buf.split(/\r?\n/);
      buf = lines.pop() || '';
      for (const line of lines) {
        if (line.startsWith('out_time_us=')) {
          const us = Number(line.slice('out_time_us='.length));
          if (Number.isFinite(us) && targetDuration > 0) {
            const pct = Math.max(0, Math.min(99, Math.round((us / 1_000_000 / targetDuration) * 100)));
            if (pct !== lastPct) {
              lastPct = pct;
              onProgress?.(pct);
            }
          }
        }
      }
    });

    proc.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
    });

    proc.on('error', (err) => reject(err));
    proc.on('close', (code) => {
      if (code === 0 && fs.existsSync(outputPath)) {
        const stat = fs.statSync(outputPath);
        onProgress?.(100);
        resolve({ outputPath, fileSize: stat.size, duration: targetDuration });
      } else {
        reject(new Error(stderr.split(/\r?\n/).slice(-8).join(' ').trim() || `FFmpeg exited with code ${code}`));
      }
    });
  });
}

export function safeOutputExt(format) {
  if (format === 'webm') return '.webm';
  if (format === 'gif') return '.gif';
  return '.mp4';
}

export function sanitizeFilename(name, fallback = 'clip') {
  const base = path.basename(String(name || fallback))
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72);
  return base || fallback;
}
