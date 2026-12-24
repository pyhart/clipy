import crypto from 'node:crypto';
import { CONFIG } from '../config.js';
import { db, newId } from '../db.js';

/*
 * Optional modular WhatsApp integration adapter.
 * Follows signature verification patterns from Key (messaging/whatsapp/configs/webhook-verifier.ts)
 * and keeps Baileys (WhiskeySockets/Baileys, MIT) decoupled from the core clipping pipeline.
 * WhatsApp automation is optional and disabled by default.
 */

export function verifyMetaWebhookSignature(rawBody, signatureHeader, appSecret) {
  if (!appSecret || !signatureHeader) return false;
  const expected = 'sha256=' + crypto.createHmac('sha256', appSecret).update(rawBody).digest('hex');
  const a = Buffer.from(expected);
  const b = Buffer.from(signatureHeader);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function getWhatsAppConfig(workspaceId) {
  const row = await db.prepare(
    'SELECT enabled, config_json, updated_at FROM integrations WHERE workspace_id = ? AND provider = ?'
  ).get(workspaceId, 'whatsapp');

  if (!row) {
    return {
      provider: 'whatsapp',
      mode: 'baileys',
      enabled: CONFIG.whatsappEnabled,
      notifyOnRenderDone: false,
      webhookUrl: '',
      updatedAt: null
    };
  }

  let parsed = {};
  try { parsed = JSON.parse(row.config_json || '{}'); } catch {}
  return {
    provider: 'whatsapp',
    mode: parsed.mode || 'baileys',
    enabled: Boolean(row.enabled),
    notifyOnRenderDone: Boolean(parsed.notifyOnRenderDone),
    webhookUrl: String(parsed.webhookUrl || ''),
    updatedAt: row.updated_at
  };
}

export async function saveWhatsAppConfig(workspaceId, patch) {
  const current = await getWhatsAppConfig(workspaceId);
  const next = {
    mode: patch.mode === 'cloud_api' ? 'cloud_api' : 'baileys',
    notifyOnRenderDone: Boolean(patch.notifyOnRenderDone ?? current.notifyOnRenderDone),
    webhookUrl: String(patch.webhookUrl ?? current.webhookUrl).trim().slice(0, 500)
  };
  const enabled = patch.enabled !== undefined ? (patch.enabled ? 1 : 0) : (current.enabled ? 1 : 0);
  const now = Date.now();
  const existing = await db.prepare(
    'SELECT id FROM integrations WHERE workspace_id = ? AND provider = ?'
  ).get(workspaceId, 'whatsapp');

  if (existing) {
    await db.prepare(`
      UPDATE integrations SET enabled = ?, config_json = ?, updated_at = ?
      WHERE id = ?
    `).run(enabled, JSON.stringify(next), now, existing.id);
  } else {
    await db.prepare(`
      INSERT INTO integrations (id, workspace_id, provider, enabled, config_json, updated_at)
      VALUES (?, ?, 'whatsapp', ?, ?, ?)
    `).run(newId('int'), workspaceId, enabled, JSON.stringify(next), now);
  }

  return {
    provider: 'whatsapp',
    enabled: Boolean(enabled),
    ...next,
    updatedAt: now
  };
}
