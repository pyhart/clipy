import React, { useState } from 'react';
import { apiRequest } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export function SettingsPage() {
  const { user, setUser } = useAuth();
  const { push } = useToast();

  const [name, setName] = useState(user?.name || '');
  const [accountType, setAccountType] = useState(user?.accountType || 'clipper');
  const [payoutNote, setPayoutNote] = useState(user?.payoutNote || '');
  const [defaultAspect, setDefaultAspect] = useState(user?.defaultAspect || 'original');
  const [defaultQuality, setDefaultQuality] = useState(user?.defaultQuality || 'high');
  const [defaultFormat, setDefaultFormat] = useState(user?.defaultFormat || 'mp4');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingPw, setSavingPw] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const data = await apiRequest('/api/auth/profile', {
        method: 'PATCH',
        body: { name, accountType, payoutNote, defaultAspect, defaultQuality, defaultFormat }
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

  return (
    <div className="stack" style={{ gap: 20, maxWidth: 680 }}>
      <form className="panel" onSubmit={handleSaveProfile}>
        <div className="panel-head"><h2>Profile</h2></div>
        <div className="panel-body stack">
          <div className="field">
            <label htmlFor="set-name">Name</label>
            <input id="set-name" className="input" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="set-type">I use Clipy to</label>
            <select id="set-type" className="select" value={accountType} onChange={(e) => setAccountType(e.target.value)}>
              <option value="clipper">Earn by clipping</option>
              <option value="creator">Get my videos clipped</option>
            </select>
          </div>
          {(accountType === 'clipper' || user?.role === 'admin') && <div className="field">
            <label htmlFor="set-pay">How should we pay you?</label>
            <input id="set-pay" className="input" maxLength={200} placeholder="PayPal: name@example.com" value={payoutNote} onChange={(e) => setPayoutNote(e.target.value)} />
          </div>}
          {accountType === 'clipper' && <div className="grid-3">
            <div className="field">
              <label htmlFor="set-aspect">Clip shape</label>
              <select id="set-aspect" className="select" value={defaultAspect} onChange={(e) => setDefaultAspect(e.target.value)}>
                <option value="original">Same as the video</option>
                <option value="9:16">Tall</option>
                <option value="1:1">Square</option>
                <option value="4:5">Portrait</option>
                <option value="16:9">Wide</option>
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
              <label htmlFor="set-format">File type</label>
              <select id="set-format" className="select" value={defaultFormat} onChange={(e) => setDefaultFormat(e.target.value)}>
                <option value="mp4">MP4</option>
                <option value="webm">WebM</option>
                <option value="gif">GIF</option>
              </select>
            </div>
          </div>}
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
    </div>
  );
}
