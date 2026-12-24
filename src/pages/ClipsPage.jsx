import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  Archive,
  Download,
  Film,
  Play,
  RefreshCw,
  Scissors,
  Search,
  Trash2,
  X
} from 'lucide-react';
import { apiRequest, downloadBlobPost } from '../lib/api.js';
import { formatBytes, formatDate, formatDurationShort, stateLabelText, shapeName } from '../lib/format.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export function ClipsPage() {
  const { activeWorkspace } = useAuth();
  const { sseTick } = useOutletContext() || {};
  const { push } = useToast();

  const [clips, setClips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [sort, setSort] = useState('newest');
  const [selected, setSelected] = useState(new Set());
  const [previewClip, setPreviewClip] = useState(null);
  const [zipping, setZipping] = useState(false);

  const load = useCallback(async () => {
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (status) params.set('status', status);
    if (sort) params.set('sort', sort);
    try {
      const data = await apiRequest(`/api/clips?${params.toString()}`);
      setClips(data.clips || []);
    } catch (err) {
      push(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [query, status, sort, push]);

  useEffect(() => {
    const t = setTimeout(load, 120);
    return () => clearTimeout(t);
  }, [load, activeWorkspace?.id, sseTick]);

  const allSelected = clips.length > 0 && clips.every((c) => selected.has(c.id));
  const selectedIds = useMemo(() => [...selected].filter((id) => clips.some((c) => c.id === id)), [selected, clips]);
  const selectedDoneCount = useMemo(
    () => clips.filter((c) => selected.has(c.id) && c.status === 'done').length,
    [clips, selected]
  );

  const toggleAll = () => {
    if (allSelected) {
      setSelected(new Set());
    } else {
      setSelected(new Set(clips.map((c) => c.id)));
    }
  };

  const toggleOne = (id) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleBulkZip = async () => {
    if (!selectedDoneCount) {
      push('Select at least one completed clip', 'error');
      return;
    }
    setZipping(true);
    try {
      await downloadBlobPost('/api/clips/bulk-download', { ids: selectedIds }, 'clipy-clips.zip');
      push('ZIP archive downloaded');
    } catch (err) {
      push(err.message, 'error');
    } finally {
      setZipping(false);
    }
  };

  const handleBulkRender = async () => {
    if (!selectedIds.length) return;
    try {
      const res = await apiRequest('/api/clips/bulk-render', {
        method: 'POST',
        body: { ids: selectedIds }
      });
      push(`Queued ${res.queued} clip(s)`);
      load();
    } catch (err) {
      push(err.message, 'error');
    }
  };

  const handleBulkDelete = async () => {
    if (!selectedIds.length) return;
    if (!window.confirm(`Delete ${selectedIds.length} selected clip(s)?`)) return;
    try {
      await apiRequest('/api/clips/bulk-delete', {
        method: 'POST',
        body: { ids: selectedIds }
      });
      setSelected(new Set());
      push('Clips deleted');
      load();
    } catch (err) {
      push(err.message, 'error');
    }
  };

  const handleRenderOne = async (id) => {
    try {
      await apiRequest(`/api/clips/${id}/render`, { method: 'POST' });
      push('Making your clip');
      load();
    } catch (err) {
      push(err.message, 'error');
    }
  };

  const handleDeleteOne = async (id) => {
    if (!window.confirm('Delete this clip?')) return;
    try {
      await apiRequest(`/api/clips/${id}`, { method: 'DELETE' });
      setSelected((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      push('Clip deleted');
      load();
    } catch (err) {
      push(err.message, 'error');
    }
  };

  return (
    <div className="stack" style={{ gap: 16 }}>
      <div className="row-between">
        <div className="row-wrap" style={{ flex: 1 }}>
          <div style={{ position: 'relative', minWidth: 220, maxWidth: 320, flex: 1 }}>
            <Search size={15} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }} />
            <input
              className="input"
              style={{ paddingLeft: 34 }}
              placeholder="Search clips..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <select className="select" style={{ width: 150 }} value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All statuses</option>
            <option value="done">Done</option>
            <option value="rendering">Making</option>
            <option value="queued">Waiting</option>
            <option value="draft">Draft</option>
            <option value="failed">Failed</option>
          </select>
          <select className="select" style={{ width: 170 }} value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
            <option value="duration_desc">Longest</option>
            <option value="duration_asc">Shortest</option>
            <option value="title">Title A-Z</option>
          </select>
        </div>
      </div>

      {selectedIds.length > 0 && (
        <div className="bulk-bar">
          <div style={{ fontSize: 13.5, fontWeight: 600 }}>
            {selectedIds.length} selected
          </div>
          <div className="row-wrap">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={zipping || selectedDoneCount === 0}
              onClick={handleBulkZip}
            >
              <Archive size={14} />
              <span>{zipping ? 'Preparing ZIP...' : `Download ZIP (${selectedDoneCount})`}</span>
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleBulkRender}>
              <RefreshCw size={14} />
              <span>Make</span>
            </button>
            <button type="button" className="btn btn-danger btn-sm" onClick={handleBulkDelete}>
              <Trash2 size={14} />
              <span>Delete</span>
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSelected(new Set())}>
              Clear
            </button>
          </div>
        </div>
      )}

      <div className="panel">
        {loading ? (
          <div className="panel-body muted">Loading clips...</div>
        ) : clips.length === 0 ? (
          <div className="empty-box">
            <Film size={28} strokeWidth={1.5} />
            <div>No clips found</div>
            <Link to="/app/studio" className="btn btn-primary btn-sm">Open studio</Link>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th style={{ width: 40 }}>
                    <input type="checkbox" checked={allSelected} onChange={toggleAll} aria-label="Select all clips" />
                  </th>
                  <th>Clip</th>
                  <th>Video</th>
                  <th>Duration</th>
                  <th>Shape</th>
                  <th>Size</th>
                  <th>Status</th>
                  <th>Updated</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {clips.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <input
                        type="checkbox"
                        checked={selected.has(c.id)}
                        onChange={() => toggleOne(c.id)}
                        aria-label={`Select ${c.title}`}
                      />
                    </td>
                    <td>
                      <div className="row" style={{ gap: 10 }}>
                        {c.thumbUrl ? <img className="thumb-sm" src={c.thumbUrl} alt="" /> : <span className="thumb-sm" />}
                        <strong style={{ color: 'var(--ink)' }}>{c.title}</strong>
                      </div>
                    </td>
                    <td className="muted">{c.sourceTitle || '-'}</td>
                    <td style={{ fontVariantNumeric: 'tabular-nums' }}>{formatDurationShort(c.duration)}</td>
                    <td className="muted" style={{ fontSize: 12.5 }}>
                      {shapeName(c.aspectRatio)} / {c.outputFormat.toUpperCase()}
                    </td>
                    <td className="muted" style={{ fontVariantNumeric: 'tabular-nums' }}>
                      {c.outputSize ? formatBytes(c.outputSize) : '-'}
                    </td>
                    <td>
                      <span className={`state-label ${c.status}`}>
                        <span className="state-dot" />
                        {stateLabelText(c.status)}
                        {(c.status === 'rendering' || c.status === 'queued') ? ` ${c.progress}%` : ''}
                      </span>
                      {(c.status === 'rendering' || c.status === 'queued') && (
                        <div className="progress-bar">
                          <span style={{ width: `${c.progress}%` }} />
                        </div>
                      )}
                    </td>
                    <td className="muted" style={{ fontSize: 12.5, whiteSpace: 'nowrap' }}>
                      {formatDate(c.updatedAt)}
                    </td>
                    <td>
                      <div className="row" style={{ justifyContent: 'flex-end', gap: 4 }}>
                        {c.status === 'done' && (
                          <>
                            <button
                              type="button"
                              className="btn btn-ghost btn-icon"
                              title="Preview"
                              onClick={() => setPreviewClip(c)}
                            >
                              <Play size={14} />
                            </button>
                            <a className="btn btn-secondary btn-icon" title="Download" href={c.downloadUrl}>
                              <Download size={14} />
                            </a>
                          </>
                        )}
                        <Link
                          className="btn btn-ghost btn-icon"
                          title="Edit in studio"
                          to={`/app/studio?source=${c.sourceId}&clip=${c.id}`}
                        >
                          <Scissors size={14} />
                        </Link>
                        <button
                          type="button"
                          className="btn btn-ghost btn-icon"
                          title="Make clip"
                          onClick={() => handleRenderOne(c.id)}
                        >
                          <RefreshCw size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-icon"
                          title="Delete"
                          onClick={() => handleDeleteOne(c.id)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {previewClip && (
        <div className="modal-backdrop" onClick={() => setPreviewClip(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <h3>{previewClip.title}</h3>
              <button type="button" className="btn btn-ghost btn-icon" onClick={() => setPreviewClip(null)}>
                <X size={16} />
              </button>
            </div>
            <div className="modal-body stack">
              {previewClip.outputFormat === 'gif' ? (
                <img src={previewClip.streamUrl} alt={previewClip.title} style={{ width: '100%', borderRadius: 8 }} />
              ) : (
                <video
                  src={previewClip.streamUrl}
                  controls
                  autoPlay
                  style={{ width: '100%', borderRadius: 8, background: '#000' }}
                />
              )}
              <div className="row-between">
                <span className="muted" style={{ fontSize: 13 }}>
                  {formatDurationShort(previewClip.duration)} / {shapeName(previewClip.aspectRatio)} / {formatBytes(previewClip.outputSize)}
                </span>
                <a className="btn btn-primary btn-sm" href={previewClip.downloadUrl}>
                  <Download size={14} />
                  <span>Download</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
