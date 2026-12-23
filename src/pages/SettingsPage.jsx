import React, { useEffect, useState } from 'react';
import { apiRequest } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export function SettingsPage() {
  const { user, setUser, activeWorkspace } = useAuth();
  const { push } = useToast();

  const [name, setName] = useState(user?.name || '');
  const [defaultAspect, setDefaultAspect] = useState(user?.defaultAspect || 'original');
  const [defaultQuality, setDefaultQuality] = useState(user?.defaultQuality || 'high');
  const [defaultFormat, setDefaultFormat] = useState(user?.defaultFormat || 'mp4');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingPw, setSavingPw] = useState(false);

  const [waEnabled, setWaEnabled] = useState(false);
  const [waMode, setWaMode] = useState('baileys');
  const [waWebhookUrl, setWaWebhookUrl] = useState('');
  const [savingWa, setSavingWa] = useState(false);

  useEffect(() => {
    apiRequest('/api/integrations/whatsapp')
      .then(({ integration }) => {
        if (!integration) return;
        setWaEnabled(Boolean(integration.enabled));
        setWaMode(integration.mode || 'baileys');
        setWaWebhookUrl(integration.webhookUrl || '');
      })
      .catch(() => {});
  }, [activeWorkspace?.id]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const data = await apiRequest('/api/auth/profile', {
        method: 'PATCH',
        body: { name, defaultAspect, defaultQuality, defaultFormat }
      });
      setUser(data.user);
      push('Profile updated');
    } catch (err) {
      push(err.message, 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePassword = async (e) => {
    e.preventDefault();
    setSavingPw(true);
    try {
      await apiRequest('/api/auth/password', {
        method: 'POST',
        body: { currentPassword, newPassword }
      });
      setCurrentPassword('');
      setNewPassword('');
      push('Password updated');
    } catch (err) {
      push(err.message, 'error');
    } finally {
      setSavingPw(false);
    }
  };

  const handleSaveWa = async (e) => {
    e.preventDefault();
    setSavingWa(true);
    try {
      await apiRequest('/api/integrations/whatsapp', {
        method: 'PUT',
        body: { enabled: waEnabled, mode: waMode, webhookUrl: waWebhookUrl }
      });
      push('Integration saved');
    } catch (err) {
      push(err.message, 'error');
    } finally {
      setSavingWa(false);
    }
  };

  return (
    <div className="stack" style={{ gap: 20, maxWidth: 680 }}>
      <form className="panel" onSubmit={handleSaveProfile}>
        <div className="panel-head"><h2>Profile &amp; export defaults</h2></div>
        <div className="panel-body stack">
          <div className="field">
            <label htmlFor="set-name">Name</label>
            <input id="set-name" className="input" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="grid-3">
            <div className="field">
              <label htmlFor="set-aspect">Aspect ratio</label>
              <select id="set-aspect" className="select" value={defaultAspect} onChange={(e) => setDefaultAspect(e.target.value)}>
                <option value="original">Original</option>
                <option value="9:16">9:16</option>
                <option value="1:1">1:1</option>
                <option value="4:5">4:5</option>
                <option value="16:9">16:9</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="set-quality">Quality</label>
              <select id="set-quality" className="select" value={defaultQuality} onChange={(e) => setDefaultQuality(e.target.value)}>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="draft">Fast draft</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="set-format">Format</label>
              <select id="set-format" className="select" value={defaultFormat} onChange={(e) => setDefaultFormat(e.target.value)}>
                <option value="mp4">MP4</option>
                <option value="webm">WebM</option>
                <option value="gif">GIF</option>
              </select>
            </div>
          </div>
          <div>
            <button type="submit" className="btn btn-primary" disabled={savingProfile}>
              {savingProfile ? 'Saving...' : 'Save profile'}
            </button>
          </div>
        </div>
      </form>

      <form className="panel" onSubmit={handlePassword}>
        <div className="panel-head"><h2>Password</h2></div>
        <div className="panel-body stack">
          <div className="grid-2">
            <div className="field">
              <label htmlFor="pw-curr">Current password</label>
              <input id="pw-curr" type="password" className="input" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required />
            </div>
            <div className="field">
              <label htmlFor="pw-new">New password</label>
              <input id="pw-new" type="password" className="input" minLength={6} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required />
            </div>
          </div>
          <div>
            <button type="submit" className="btn btn-secondary" disabled={savingPw}>
              {savingPw ? 'Updating...' : 'Update password'}
            </button>
          </div>
        </div>
      </form>

      <form className="panel" onSubmit={handleSaveWa}>
        <div className="panel-head"><h2>WhatsApp hook (optional)</h2></div>
        <div className="panel-body stack">
          <label className="row" style={{ fontSize: 14, color: 'var(--ink)', cursor: 'pointer' }}>
            <input type="checkbox" checked={waEnabled} onChange={(e) => setWaEnabled(e.target.checked)} />
            <span>Enable WhatsApp integration adapter</span>
          </label>
          <div className="grid-2">
            <div className="field">
              <label htmlFor="wa-mode">Adapter mode</label>
              <select id="wa-mode" className="select" value={waMode} onChange={(e) => setWaMode(e.target.value)}>
                <option value="baileys">Baileys</option>
                <option value="cloud_api">Cloud API</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="wa-hook">Webhook URL</label>
              <input id="wa-hook" className="input" placeholder="https://" value={waWebhookUrl} onChange={(e) => setWaWebhookUrl(e.target.value)} />
            </div>
          </div>
          <div>
            <button type="submit" className="btn btn-secondary" disabled={savingWa}>
              {savingWa ? 'Saving...' : 'Save integration'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
