import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { Film, Scissors, Sparkles, Trash2, Upload } from 'lucide-react';
import { apiRequest } from '../lib/api.js';
import { formatBytes, formatDurationShort } from '../lib/format.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export function SourcesPage() {
  const { activeWorkspace } = useAuth();
  const { sseTick } = useOutletContext() || {};
  const { push } = useToast();
  const inputRef = useRef(null);

  const [sources, setSources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [creatingSample, setCreatingSample] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await apiRequest('/api/sources');
      setSources(data.sources || []);
    } catch (err) {
      push(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [push]);

  useEffect(() => {
    load();
  }, [load, activeWorkspace?.id, sseTick]);

  const handleFiles = async (files) => {
    const file = files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('video', file);
      fd.append('title', file.name.replace(/\.[^.]+$/, ''));
      await apiRequest('/api/sources/upload', { method: 'POST', body: fd });
      push('Video uploaded');
      load();
    } catch (err) {
      push(err.message, 'error');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const handleSample = async () => {
    setCreatingSample(true);
    try {
      await apiRequest('/api/sources/sample', {
        method: 'POST',
        body: { title: 'Sample studio video', duration: 24 }
      });
      push('Sample video created');
      load();
    } catch (err) {
      push(err.message, 'error');
    } finally {
      setCreatingSample(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this source video and its clips?')) return;
    try {
      await apiRequest(`/api/sources/${id}`, { method: 'DELETE' });
      push('Source deleted');
      setSources((prev) => prev.filter((s) => s.id !== id));
    } catch (err) {
      push(err.message, 'error');
    }
  };

  return (
    <div className="stack" style={{ gap: 20 }}>
      <div
        className={`dropzone${dragOver ? ' is-drag' : ''}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          handleFiles(e.dataTransfer.files);
        }}
      >
        <Upload size={28} strokeWidth={1.6} />
        <div style={{ fontWeight: 600, color: 'var(--ink)' }}>
          {uploading ? 'Uploading video...' : 'Drop a video file here'}
        </div>
        <div className="row-wrap" style={{ justifyContent: 'center' }}>
          <input
            ref={inputRef}
            type="file"
            accept="video/*"
            hidden
            onChange={(e) => handleFiles(e.target.files)}
          />
          <button
            type="button"
            className="btn btn-primary"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
          >
            <Upload size={15} />
            <span>Select file</span>
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={creatingSample}
            onClick={handleSample}
          >
            <Sparkles size={15} />
            <span>{creatingSample ? 'Generating...' : 'Generate sample'}</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="muted">Loading sources...</div>
      ) : sources.length === 0 ? (
        <div className="panel">
          <div className="empty-box">
            <Film size={28} strokeWidth={1.5} />
            <div>No source videos in this workspace</div>
          </div>
        </div>
      ) : (
        <div className="media-grid">
          {sources.map((s) => (
            <div className="media-card" key={s.id}>
              <div className="media-card-thumb">
                {s.thumbUrl ? <img src={s.thumbUrl} alt="" /> : null}
                <span className="media-dur">{formatDurationShort(s.duration)}</span>
              </div>
              <div className="media-card-body">
                <h3 className="media-card-title">{s.title}</h3>
                <div className="media-card-meta">
                  {[
                    s.width && s.height ? `${s.width}x${s.height}` : null,
                    s.fps ? `${s.fps} fps` : null,
                    formatBytes(s.fileSize),
                    `${s.clipCount} clips`
                  ].filter(Boolean).join(' / ')}
                </div>
              </div>
              <div className="media-card-actions">
                <button
                  type="button"
                  className="btn btn-ghost btn-icon"
                  aria-label="Delete source"
                  onClick={() => handleDelete(s.id)}
                >
                  <Trash2 size={15} />
                </button>
                <Link className="btn btn-primary btn-sm" to={`/app/studio?source=${s.id}`}>
                  <Scissors size={14} />
                  <span>Open studio</span>
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
