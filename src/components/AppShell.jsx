import React, { useEffect, useRef, useState } from 'react';
import { site } from '../editable/site.js';
import { apiRequest } from '../lib/api.js';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Check,
  ChevronDown,
  Clock,
  Film,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  MessageSquare,
  PenLine,
  Plus,
  Scissors,
  Search,
  Settings,
  SlidersHorizontal,
  Upload,
  Users,
  Wallet,
  X, LifeBuoy } from 'lucide-react';
import { Bell } from './Bell.jsx';
import { Logo } from './Logo.jsx';
import { useTitle } from './PageKit.jsx';
import { ThemeButton } from './ThemeButton.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

const HOME = { to: '/app', label: 'Home', Icon: LayoutDashboard, end: true };
const SETTINGS = { to: '/app/settings', label: 'Settings', Icon: Settings };
const FIND = { to: '/app/campaigns', label: 'Find campaigns', Icon: Search, end: true };
const EDITOR = [
  { to: '/app/studio', label: 'Cut a clip', Icon: Scissors },
  { to: '/app/sources', label: 'Videos', Icon: Upload },
  { to: '/app/clips', label: 'Finished clips', Icon: Film },
  { to: '/app/history', label: 'History', Icon: Clock },
  { to: '/app/workspaces', label: 'Folders', Icon: FolderKanban }
];
const EARN = { to: '/app/earnings', label: 'My earnings', Icon: Wallet };
const MINE = { to: '/app/my-campaigns', label: 'My campaigns', Icon: Megaphone };
const NEW = { to: '/app/campaigns/new', label: 'New campaign', Icon: Plus };
const ADMIN = [
  { to: '/app/admin/money', label: 'Money', Icon: Wallet },
  { to: '/app/admin/campaigns', label: 'All campaigns', Icon: Megaphone },
  { to: '/app/admin/people', label: 'People', Icon: Users },
  { to: '/app/admin/messages', label: 'Announcements', Icon: MessageSquare },
  { to: '/app/admin/support', label: 'Support', Icon: LifeBuoy },
  { to: '/app/admin/site', label: 'Edit site', Icon: PenLine },
  { to: '/app/admin/settings', label: 'Admin settings', Icon: SlidersHorizontal }
];
const NAVS = {
  /* An admin can do everything a creator and a clipper can. */
  admin: [[null, [HOME]], ['Admin', ADMIN], ['Campaigns', [MINE, NEW, FIND, EARN]], ['Clip editor', EDITOR], ['Account', [SETTINGS]]],
  clipper: [[null, [HOME, FIND, EARN]], ['Clip editor', EDITOR], ['Account', [SETTINGS]]],
  creator: [[null, [HOME, MINE, NEW, FIND]], ['Account', [SETTINGS]]]
};
const TITLES = [...EDITOR, ...ADMIN, FIND, SETTINGS, EARN, MINE, NEW];
function titleFromPath(pathname) {
  if (/^\/app\/campaigns\/.+\/edit$/.test(pathname)) return 'Edit campaign';
  return TITLES.find((t) => t.to === pathname.replace(/\/$/, ''))?.label || (pathname.startsWith('/app/campaigns/') ? 'Campaign' : 'Home');
}

export function AppShell() {
  const { user, workspaces, activeWorkspace, switchWorkspace, logout } = useAuth();
  const { push } = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  useTitle(titleFromPath(location.pathname));

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [wsOpen, setWsOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');
  const [sseTick, setSseTick] = useState(0);
  const [lastEvent, setLastEvent] = useState(null);
  const [notices, setNotices] = useState(0);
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
        if (type === 'job:done') push('Your clip is done');
        if (type === 'job:failed') push(data.error || 'The clip could not be made', 'error');
      } catch {}
    };
    es.addEventListener('job:progress', handle('job:progress'));
    es.addEventListener('job:done', handle('job:done'));
    es.addEventListener('job:failed', handle('job:failed'));
    es.addEventListener('clip:updated', handle('clip:updated'));
    es.addEventListener('source:created', handle('source:created'));
    es.addEventListener('notice', (e) => { setNotices((n) => n + 1); try { push(JSON.parse(e.data).text); } catch {} });
    return () => es.close();
  }, [activeWorkspace?.id, push]);

  const handleSwitchWs = async (id) => {
    setWsOpen(false);
    if (id === activeWorkspace?.id) return;
    try {
      await switchWorkspace(id);
      push('Folder switched');
    } catch (err) {
      push(err.message, 'error');
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const creator = user?.accountType === 'creator';
  const groups = NAVS[user?.role === 'admin' ? 'admin' : creator ? 'creator' : 'clipper'];
  const inEditor = EDITOR.some((n) => location.pathname.startsWith(n.to));
  const filteredNav = groups.flatMap(([, links]) => links).filter((n) =>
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

        {inEditor && <div className="ws-switcher" ref={wsRef}>
          <button type="button" className="ws-btn" onClick={() => setWsOpen((v) => !v)}>
            <span>{activeWorkspace?.name || 'Folder'}</span>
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
                Manage folders
              </Link>
            </div>
          )}
        </div>}

        <nav className="app-nav" aria-label="Dashboard">
          {groups.map(([title, links]) => (
            <React.Fragment key={title || 'main'}>
              {title && <p className="app-nav-title">{title}</p>}
              {links.map(({ to, label, Icon, end }) => (
                <NavLink key={to} to={to} end={end} className={({ isActive }) => `app-nav-link${isActive ? ' active' : ''}`} onClick={() => setSidebarOpen(false)}>
                  <Icon size={17} strokeWidth={1.85} /><span>{label}</span>
                </NavLink>
              ))}
            </React.Fragment>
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

      {sidebarOpen && <button type="button" className="app-scrim" aria-label="Close sidebar" onClick={() => setSidebarOpen(false)} />}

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
            <Bell tick={notices} />
            <ThemeButton />
            <Link className="btn btn-primary btn-sm" to={creator ? '/app/campaigns/new' : '/app/campaigns'}>
              {creator ? <Plus size={14} /> : <Search size={14} />}
              <span>{creator ? 'New campaign' : 'Find work'}</span>
            </Link>
          </div>
        </header>

        <main className="app-content">
          {site.mail && !user?.verified && user?.role !== 'admin' && <div className="app-verify" role="status"><b>Confirm your email. The link is in your inbox.</b><button type="button" className="btn btn-secondary btn-sm" onClick={() => apiRequest('/api/auth/verify/send', { method: 'POST' }).then(() => push('We sent you a new link'), (e) => push(e.message, 'error'))}>Send it again</button></div>}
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
                placeholder="Go to a page"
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
