import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Check,
  ChevronDown,
  Clock,
  Film,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  Scissors,
  Search,
  Settings,
  Upload,
  X
} from 'lucide-react';
import { Logo } from './Logo.jsx';
import { ThemeButton } from './ThemeButton.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

const NAV = [
  { to: '/app', label: 'Dashboard', Icon: LayoutDashboard, end: true },
  { to: '/app/studio', label: 'Studio', Icon: Scissors },
  { to: '/app/sources', label: 'Sources', Icon: Upload },
  { to: '/app/clips', label: 'Clips', Icon: Film },
  { to: '/app/history', label: 'History', Icon: Clock },
  { to: '/app/workspaces', label: 'Workspaces', Icon: FolderKanban },
  { to: '/app/settings', label: 'Settings', Icon: Settings }
];

function titleFromPath(pathname) {
  if (pathname.startsWith('/app/studio')) return 'Studio';
  if (pathname.startsWith('/app/sources')) return 'Sources';
  if (pathname.startsWith('/app/clips')) return 'Clips';
  if (pathname.startsWith('/app/history')) return 'History';
  if (pathname.startsWith('/app/workspaces')) return 'Workspaces';
  if (pathname.startsWith('/app/settings')) return 'Settings';
  return 'Dashboard';
}

export function AppShell() {
  const { user, workspaces, activeWorkspace, switchWorkspace, logout } = useAuth();
  const { push } = useToast();
  const location = useLocation();
  const navigate = useNavigate();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [wsOpen, setWsOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');
  const [sseTick, setSseTick] = useState(0);
  const [lastEvent, setLastEvent] = useState(null);
  const wsRef = useRef(null);

  // Close workspace dropdown on outside click
  useEffect(() => {
    const onDoc = (e) => {
      if (wsRef.current && !wsRef.current.contains(e.target)) setWsOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  // Ctrl+K command palette (inspired by Jules-final)
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((v) => !v);
        setCmdQuery('');
      } else if (e.key === 'Escape') {
        setCmdOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Live SSE render progress updates (adapted from Jules-final)
  useEffect(() => {
    if (!activeWorkspace) return;
    const es = new EventSource('/api/events', { withCredentials: true });
    const handle = (type) => (e) => {
      try {
        const data = JSON.parse(e.data);
        setLastEvent({ type, data, ts: Date.now() });
        setSseTick((n) => n + 1);
        if (type === 'job:done') push('Clip render finished');
        if (type === 'job:failed') push(data.error || 'Render failed', 'error');
      } catch {}
    };
    es.addEventListener('job:progress', handle('job:progress'));
    es.addEventListener('job:done', handle('job:done'));
    es.addEventListener('job:failed', handle('job:failed'));
    es.addEventListener('clip:updated', handle('clip:updated'));
    es.addEventListener('source:created', handle('source:created'));
    return () => es.close();
  }, [activeWorkspace?.id, push]);

  const handleSwitchWs = async (id) => {
    setWsOpen(false);
    if (id === activeWorkspace?.id) return;
    try {
      await switchWorkspace(id);
      push('Workspace switched');
    } catch (err) {
      push(err.message, 'error');
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const filteredNav = NAV.filter((n) =>
    n.label.toLowerCase().includes(cmdQuery.trim().toLowerCase())
  );

  return (
    <div className="app-shell">
      <aside className={`app-sidebar${sidebarOpen ? ' is-open' : ''}`}>
        <div className="app-sidebar-top">
          <Link to="/"><Logo /></Link>
          <button
            type="button"
            className="btn btn-ghost btn-icon mobile-menu-btn"
            aria-label="Close sidebar"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={18} />
          </button>
        </div>

        <div className="ws-switcher" ref={wsRef}>
          <button type="button" className="ws-btn" onClick={() => setWsOpen((v) => !v)}>
            <span>{activeWorkspace?.name || 'Workspace'}</span>
            <ChevronDown size={15} />
          </button>
          {wsOpen && (
            <div className="ws-menu">
              {workspaces.map((ws) => (
                <button
                  key={ws.id}
                  type="button"
                  className={`ws-item${ws.id === activeWorkspace?.id ? ' active' : ''}`}
                  onClick={() => handleSwitchWs(ws.id)}
                >
                  <span>{ws.name}</span>
                  {ws.id === activeWorkspace?.id && <Check size={14} />}
                </button>
              ))}
              <Link
                to="/app/workspaces"
                className="ws-item"
                onClick={() => setWsOpen(false)}
                style={{ borderTop: '1px solid var(--line)', marginTop: 4, borderRadius: '0 0 6px 6px' }}
              >
                Manage workspaces
              </Link>
            </div>
          )}
        </div>

        <nav className="app-nav" aria-label="Workspace">
          {NAV.map(({ to, label, Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => `app-nav-link${isActive ? ' active' : ''}`}
              onClick={() => setSidebarOpen(false)}
            >
              <Icon size={17} strokeWidth={1.85} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="app-sidebar-foot">
          <div className="row" style={{ padding: '4px 6px' }}>
            <span
              className="nx-rev-av"
              style={{ width: 32, height: 32, fontSize: 12, background: user?.avatarColor || '#13294b' }}
            >
              {(user?.name || 'U').slice(0, 2).toUpperCase()}
            </span>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--ink)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {user?.name}
              </div>
              <div className="muted" style={{ fontSize: 11.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {user?.email}
              </div>
            </div>
          </div>
          <button type="button" className="app-nav-link" style={{ border: 0, background: 'transparent', width: '100%' }} onClick={handleLogout}>
            <LogOut size={16} strokeWidth={1.85} />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      <div className="app-main">
        <header className="app-topbar">
          <div className="app-topbar-left">
            <button
              type="button"
              className="btn btn-ghost btn-icon mobile-menu-btn"
              aria-label="Open menu"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu size={18} />
            </button>
            <h1 className="app-page-title">{titleFromPath(location.pathname)}</h1>
          </div>

          <div className="app-topbar-right">
            <button type="button" className="search-trigger" onClick={() => setCmdOpen(true)}>
              <span className="row" style={{ gap: 6 }}>
                <Search size={14} />
                <span className="label-text">Jump to...</span>
              </span>
              <kbd>Ctrl K</kbd>
            </button>
            <ThemeButton />
            <Link className="btn btn-primary btn-sm" to="/app/studio">
              <Scissors size={14} />
              <span>New clip</span>
            </Link>
          </div>
        </header>

        <main className="app-content">
          <Outlet context={{ sseTick, lastEvent }} />
        </main>
      </div>

      {cmdOpen && (
        <div className="modal-backdrop" onClick={() => setCmdOpen(false)}>
          <div className="modal-box" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ padding: 12, borderBottom: '1px solid var(--line)' }}>
              <input
                className="input"
                autoFocus
                placeholder="Navigate to page..."
                value={cmdQuery}
                onChange={(e) => setCmdQuery(e.target.value)}
              />
            </div>
            <div style={{ padding: 8, display: 'flex', flexDirection: 'column', gap: 2 }}>
              {filteredNav.map(({ to, label, Icon }) => (
                <button
                  key={to}
                  type="button"
                  className="ws-item"
                  onClick={() => {
                    navigate(to);
                    setCmdOpen(false);
                  }}
                >
                  <span className="row" style={{ gap: 10 }}>
                    <Icon size={16} />
                    <span>{label}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
