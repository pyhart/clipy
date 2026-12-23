import React, { useCallback, useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { ArrowRight, Download, Film, Scissors, Upload } from 'lucide-react';
import { apiRequest } from '../lib/api.js';
import { formatBytes, formatDurationShort, stateLabelText } from '../lib/format.js';
import { useAuth } from '../context/AuthContext.jsx';

export function DashboardPage() {
  const { activeWorkspace } = useAuth();
  const { sseTick } = useOutletContext() || {};
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const res = await apiRequest('/api/dashboard');
      setData(res);
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load, activeWorkspace?.id, sseTick]);

  const stats = data?.stats || {};

  return (
    <div className="stack" style={{ gap: 22 }}>
      <div className="kpi-grid" style={{ marginBottom: 0 }}>
        <div className="kpi-card">
          <span className="kpi-label">Sources</span>
          <span className="kpi-value">{loading ? '-' : stats.sourceCount || 0}</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Clips</span>
          <span className="kpi-value">{loading ? '-' : stats.clipCount || 0}</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Completed</span>
          <span className="kpi-value">{loading ? '-' : stats.doneCount || 0}</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Export size</span>
          <span className="kpi-value">{loading ? '-' : formatBytes(stats.totalExportBytes || 0)}</span>
        </div>
      </div>

      <div className="panel">
        <div className="panel-head">
          <h2>Recent clips</h2>
          <Link to="/app/clips" className="btn btn-ghost btn-sm">
            <span>View all</span>
            <ArrowRight size={14} />
          </Link>
        </div>
        {(!data?.recentClips || data.recentClips.length === 0) ? (
          <div className="empty-box">
            <Scissors size={28} strokeWidth={1.5} />
            <div>No clips yet</div>
            <Link to="/app/studio" className="btn btn-primary btn-sm">Open studio</Link>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Clip</th>
                  <th>Source</th>
                  <th>Duration</th>
                  <th>Format</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {data.recentClips.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <div className="row" style={{ gap: 10 }}>
                        {c.thumbUrl ? (
                          <img className="thumb-sm" src={c.thumbUrl} alt="" />
                        ) : (
                          <span className="thumb-sm" />
                        )}
                        <strong style={{ color: 'var(--ink)' }}>{c.title}</strong>
                      </div>
                    </td>
                    <td className="muted">{c.sourceTitle || '-'}</td>
                    <td style={{ fontVariantNumeric: 'tabular-nums' }}>{formatDurationShort(c.duration)}</td>
                    <td style={{ textTransform: 'uppercase', fontSize: 12 }}>{c.outputFormat}</td>
                    <td>
                      <span className={`state-label ${c.status}`}>
                        <span className="state-dot" />
                        {stateLabelText(c.status)}
                        {(c.status === 'rendering' || c.status === 'queued') ? ` ${c.progress}%` : ''}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      {c.status === 'done' ? (
                        <a className="btn btn-secondary btn-sm" href={c.downloadUrl}>
                          <Download size={13} />
                          <span>Download</span>
                        </a>
                      ) : (
                        <Link className="btn btn-ghost btn-sm" to={`/app/studio?source=${c.sourceId}&clip=${c.id}`}>
                          Edit
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="panel">
        <div className="panel-head">
          <h2>Recent sources</h2>
          <Link to="/app/sources" className="btn btn-ghost btn-sm">
            <span>Manage sources</span>
            <ArrowRight size={14} />
          </Link>
        </div>
        <div className="panel-body">
          {(!data?.recentSources || data.recentSources.length === 0) ? (
            <div className="empty-box">
              <Upload size={28} strokeWidth={1.5} />
              <div>No videos uploaded</div>
              <Link to="/app/sources" className="btn btn-secondary btn-sm">Upload video</Link>
            </div>
          ) : (
            <div className="media-grid">
              {data.recentSources.map((s) => (
                <div className="media-card" key={s.id}>
                  <div className="media-card-thumb">
                    {s.thumbUrl ? <img src={s.thumbUrl} alt="" /> : null}
                    <span className="media-dur">{formatDurationShort(s.duration)}</span>
                  </div>
                  <div className="media-card-body">
                    <h3 className="media-card-title">{s.title}</h3>
                    <div className="media-card-meta">
                      {s.width && s.height ? `${s.width}x${s.height}` : ''} {s.fileSize ? `${formatBytes(s.fileSize)}` : ''}
                    </div>
                  </div>
                  <div className="media-card-actions">
                    <span className="muted" style={{ fontSize: 12 }}>
                      <Film size={13} style={{ display: 'inline', verticalAlign: '-2px', marginRight: 4 }} />
                      {s.clipCount} clips
                    </span>
                    <Link className="btn btn-primary btn-sm" to={`/app/studio?source=${s.id}`}>
                      Clip
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
