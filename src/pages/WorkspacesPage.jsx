import React, { useState } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import { apiRequest } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export function WorkspacesPage() {
  const { workspaces, activeWorkspace, setWorkspaces, setActiveWorkspace, switchWorkspace } = useAuth();
  const { push } = useToast();
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    try {
      const data = await apiRequest('/api/workspaces', { method: 'POST', body: { name: name.trim() } });
      setWorkspaces(data.workspaces || []);
      setActiveWorkspace(data.activeWorkspace || null);
      setName('');
      push('Workspace created');
    } catch (err) {
      push(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (ws) => {
    if (!window.confirm(`Delete workspace "${ws.name}" and its media?`)) return;
    try {
      const data = await apiRequest(`/api/workspaces/${ws.id}`, { method: 'DELETE' });
      setWorkspaces(data.workspaces || []);
      setActiveWorkspace(data.activeWorkspace || null);
      push('Workspace deleted');
    } catch (err) {
      push(err.message, 'error');
    }
  };

  return (
    <div className="stack" style={{ gap: 20, maxWidth: 820 }}>
      <form className="panel" onSubmit={handleCreate}>
        <div className="panel-head"><h2>Create workspace</h2></div>
        <div className="panel-body row">
          <input
            className="input"
            placeholder="Workspace name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <button type="submit" className="btn btn-primary" disabled={busy || !name.trim()}>
            <Plus size={15} />
            <span>Create</span>
          </button>
        </div>
      </form>

      <div className="panel">
        <div className="panel-head"><h2>Workspaces</h2></div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Sources</th>
                <th>Clips</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {workspaces.map((ws) => (
                <tr key={ws.id}>
                  <td style={{ fontWeight: 600, color: 'var(--ink)' }}>{ws.name}</td>
                  <td className="muted">{ws.sourceCount ?? 0}</td>
                  <td className="muted">{ws.clipCount ?? 0}</td>
                  <td style={{ textAlign: 'right' }}>
                    <div className="row" style={{ justifyContent: 'flex-end', gap: 6 }}>
                      {ws.id === activeWorkspace?.id ? (
                        <span className="state-label done">
                          <Check size={14} /> Active
                        </span>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={async () => {
                            await switchWorkspace(ws.id);
                            push('Workspace switched');
                          }}
                        >
                          Switch
                        </button>
                      )}
                      {workspaces.length > 1 && (
                        <button
                          type="button"
                          className="btn btn-ghost btn-icon"
                          aria-label="Delete workspace"
                          onClick={() => handleDelete(ws)}
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
