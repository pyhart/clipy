import fs from 'node:fs';
import path from 'node:path';
import { CONFIG, CLIPS_DIR, THUMBS_DIR, UPLOADS_DIR } from '../config.js';
import { db, newId } from '../db.js';
import { broadcast } from './events.js';
import { extractThumbnail, renderClip, safeOutputExt } from './ffmpeg.js';

const pending = [];
let activeCount = 0;

export async function enqueueRenderJob(clipId) {
  const clip = await db.prepare('SELECT * FROM clips WHERE id = ?').get(clipId);
  if (!clip) throw new Error('Clip not found');

  const jobId = newId('job');
  const now = Date.now();
  await db.prepare(`
    INSERT INTO render_jobs (id, clip_id, workspace_id, user_id, status, progress, created_at)
    VALUES (?, ?, ?, ?, 'queued', 0, ?)
  `).run(jobId, clip.id, clip.workspace_id, clip.user_id, now);

  await db.prepare(`
    UPDATE clips SET status = 'queued', progress = 0, error_msg = '', updated_at = ?
    WHERE id = ?
  `).run(now, clip.id);

  pending.push({ jobId, clipId: clip.id });
  broadcast('clip:updated', {
    id: clip.id,
    jobId,
    status: 'queued',
    progress: 0
  }, { workspaceId: clip.workspace_id });

  pump();
  return { jobId, clipId: clip.id, status: 'queued' };
}

/* The queue lives in memory, so renders cut off by a restart are queued again when the server starts. */
export async function resumeInterruptedJobs() {
  const clips = await db.prepare("SELECT id FROM clips WHERE status IN ('queued', 'rendering') ORDER BY updated_at").all();
  await db.prepare("UPDATE render_jobs SET status = 'failed', error_msg = 'Interrupted by a server restart', finished_at = ? WHERE status IN ('queued', 'rendering')").run(Date.now());
  for (const { id } of clips) await enqueueRenderJob(id);
  return clips.length;
}

function pump() {
  while (activeCount < CONFIG.renderConcurrency && pending.length > 0) {
    const task = pending.shift();
    activeCount += 1;
    processTask(task)
      .catch(() => {})
      .finally(() => {
        activeCount -= 1;
        pump();
      });
  }
}

async function processTask({ jobId, clipId }) {
  const clip = await db.prepare('SELECT * FROM clips WHERE id = ?').get(clipId);
  if (!clip) return;
  const source = await db.prepare('SELECT * FROM sources WHERE id = ?').get(clip.source_id);
  if (!source) {
    await markFailed(jobId, clip, 'Source video not found');
    return;
  }

  const inputPath = path.join(UPLOADS_DIR, source.stored_name);
  if (!fs.existsSync(inputPath)) {
    await markFailed(jobId, clip, 'Source video file is missing from disk');
    return;
  }

  const ext = safeOutputExt(clip.output_format);
  const outputName = `${clip.id}_${Date.now()}${ext}`;
  const outputPath = path.join(CLIPS_DIR, outputName);
  const startedAt = Date.now();

  await db.prepare(`UPDATE render_jobs SET status = 'rendering', started_at = ?, progress = 1 WHERE id = ?`)
    .run(startedAt, jobId);
  await db.prepare(`UPDATE clips SET status = 'rendering', progress = 1, error_msg = '', updated_at = ? WHERE id = ?`)
    .run(startedAt, clip.id);

  broadcast('job:progress', {
    jobId,
    clipId: clip.id,
    status: 'rendering',
    progress: 1
  }, { workspaceId: clip.workspace_id });

  /* One at a time and only the newest, so a slow database never falls behind and the last word is always "done". */
  let saving = null;
  let newest = 0;
  const saveProgress = (pct) => {
    newest = pct;
    saving ||= (async () => {
      for (let saved = 0; saved !== newest;) {
        saved = newest;
        await db.prepare('UPDATE render_jobs SET progress = ? WHERE id = ?').run(saved, jobId);
        await db.prepare('UPDATE clips SET progress = ?, updated_at = ? WHERE id = ?').run(saved, Date.now(), clip.id);
      }
    })().catch((err) => console.error('Progress was not saved:', err.message)).finally(() => { saving = null; });
  };

  try {
    const result = await renderClip({
      inputPath,
      outputPath,
      clip,
      hasAudio: Boolean(source.has_audio),
      onProgress: (pct) => {
        saveProgress(pct);
        broadcast('job:progress', {
          jobId,
          clipId: clip.id,
          status: 'rendering',
          progress: pct
        }, { workspaceId: clip.workspace_id });
      }
    });

    await saving;

    // Remove previous rendered output if re-rendering
    if (clip.output_name && clip.output_name !== outputName) {
      const oldPath = path.join(CLIPS_DIR, clip.output_name);
      if (fs.existsSync(oldPath)) {
        try { fs.unlinkSync(oldPath); } catch {}
      }
    }

    const thumbName = `${clip.id}.jpg`;
    const thumbPath = path.join(THUMBS_DIR, thumbName);
    const thumbOk = await extractThumbnail(
      inputPath,
      thumbPath,
      Math.max(0, Number(clip.start_time) + Math.min(1, (Number(clip.end_time) - Number(clip.start_time)) / 2))
    );

    const finishedAt = Date.now();
    await db.prepare(`
      UPDATE render_jobs SET status = 'done', progress = 100, finished_at = ?
      WHERE id = ?
    `).run(finishedAt, jobId);

    await db.prepare(`
      UPDATE clips
      SET status = 'done',
          progress = 100,
          output_name = ?,
          output_size = ?,
          thumb_name = ?,
          duration = ?,
          error_msg = '',
          render_count = render_count + 1,
          rendered_at = ?,
          updated_at = ?
      WHERE id = ?
    `).run(
      outputName,
      result.fileSize,
      thumbOk ? thumbName : (clip.thumb_name || source.thumb_name || ''),
      Math.round(result.duration * 100) / 100,
      finishedAt,
      finishedAt,
      clip.id
    );

    broadcast('job:done', {
      jobId,
      clipId: clip.id,
      status: 'done',
      progress: 100,
      outputSize: result.fileSize
    }, { workspaceId: clip.workspace_id });
  } catch (err) {
    if (fs.existsSync(outputPath)) {
      try { fs.unlinkSync(outputPath); } catch {}
    }
    await markFailed(jobId, clip, err?.message || 'Render failed');
  }
}

async function markFailed(jobId, clip, message) {
  const now = Date.now();
  await db.prepare(`
    UPDATE render_jobs SET status = 'failed', error_msg = ?, finished_at = ?
    WHERE id = ?
  `).run(message, now, jobId);
  await db.prepare(`
    UPDATE clips SET status = 'failed', error_msg = ?, updated_at = ?
    WHERE id = ?
  `).run(message, now, clip.id);
  broadcast('job:failed', {
    jobId,
    clipId: clip.id,
    status: 'failed',
    error: message
  }, { workspaceId: clip.workspace_id });
}

export function getQueueStats() {
  return {
    pending: pending.length,
    active: activeCount,
    concurrency: CONFIG.renderConcurrency
  };
}
