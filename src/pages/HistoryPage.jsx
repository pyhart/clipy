import React, { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Clock } from 'lucide-react';
import { apiRequest } from '../lib/api.js';
import { formatDate, stateLabelText } from '../lib/format.js';
import { useAuth } from '../context/AuthContext.jsx';

export function HistoryPage() {
  const { activeWorkspace } = useAuth();
  const { sseTick } = useOutletContext() || {};
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const data = await apiRequest('/api/jobs');
      setJobs(data.jobs || []);
    } catch {
      setJobs([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load, activeWorkspace?.id, sseTick]);

  return (
    <div className="panel">
      {loading ? (
        <div className="panel-body muted">Loading history...</div>
      ) : jobs.length === 0 ? (
        <div className="empty-box">
          <Clock size={28} strokeWidth={1.5} />
          <div>No render jobs yet</div>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Clip</th>
                <th>Status</th>
                <th>Progress</th>
                <th>Created</th>
                <th>Error</th>
              </tr>
            </thead>
            <tbody>
              {jobs.map((j) => (
                <tr key={j.id}>
                  <td style={{ fontWeight: 600, color: 'var(--ink)' }}>{j.clip_title || j.clip_id}</td>
                  <td>
                    <span className={`state-label ${j.status}`}>
                      <span className="state-dot" />
                      {stateLabelText(j.status)}
                    </span>
                  </td>
                  <td style={{ fontVariantNumeric: 'tabular-nums' }}>{j.progress}%</td>
                  <td className="muted">{formatDate(j.created_at)}</td>
                  <td className="muted" style={{ fontSize: 12.5 }}>{j.error_msg || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
