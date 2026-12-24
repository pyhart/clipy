import React, { useEffect, useRef, useState } from 'react';
import { site } from '../editable/site.js';
import { apiRequest } from '../lib/api.js';
import { Link, Outlet, matchPath, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Check, ChevronDown, LogOut, Menu, Plus, Search, X } from 'lucide-react';
import { EDITOR, NAVS, PAGES } from '../data/dashboard.js';
import { Bell } from './Bell.jsx';
import { Logo } from './Logo.jsx';
import { Avatar } from './Avatar.jsx';
import { useTitle } from './PageKit.jsx';
import { ThemeButton } from './ThemeButton.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

/* The page that fits an address. Exact addresses win over ones with a changing part. */
function findPage(path) {
  const at = path.replace(/\/$/, '');
  const exact = PAGES.find((p) => p.to === at);
  if (exact) return [exact, {}];
  for (const p of PAGES) { const m = matchPath(p.to, at); if (m) return [p, m.params]; }
  return [PAGES[0], {}];
}
const inside = (path, to) => path === to || path.startsWith(to.endsWith('/') ? to : `${to}/`);
const isOn = (n, path) => (n.only ? path === n.to : inside(path, n.to)) || Boolean(n.also?.some((to) => inside(path, to)));

export function AppShell() {
  const { user, workspaces, activeWorkspace, switchWorkspace, logout } = useAuth();
  const { push } = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const path = location.pathname.replace(/\/$/, '');
  const role = user?.role === 'admin' ? 'admin' : user?.accountType === 'creator' ? 'creator' : 'clipper';
  const [here, params] = findPage(path);
  const back = typeof here.up === 'function' ? here.up(params) : typeof here.up === 'object' ? here.up[role] : here.up;
  useTitle(here.title);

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

  const inEditor = EDITOR.some((n) => inside(path, n.to));
  const found = PAGES.filter((p) => p.Icon && (!p.for || p.for.includes(role)) && p.title.toLowerCase().includes(cmdQuery.trim().toLowerCase()));
  const go = (to) => { navigate(to); setCmdOpen(false); };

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

        <nav className="app-nav" aria-label="Dashboard">
          {NAVS[role].map((n) => (
            <Link key={n.to} to={n.to} aria-current={isOn(n, path) ? 'page' : undefined} className={`app-nav-link${isOn(n, path) ? ' active' : ''}`} onClick={() => setSidebarOpen(false)}>
              <n.Icon size={18} strokeWidth={1.85} /><span>{n.label || n.title}</span>
            </Link>
          ))}
        </nav>

        <div className="app-me">
          <Avatar name={user?.name} src={user?.avatar} color={user?.avatarColor} size={40} className="nx-rev-av" />
          <div><b>{user?.name}</b><small>{user?.email}</small></div>
          <button type="button" className="btn btn-ghost btn-icon" aria-label="Sign out" title="Sign out" onClick={handleLogout}><LogOut size={18} strokeWidth={1.85} /></button>
        </div>
      </aside>

      {sidebarOpen && <button type="button" className="app-scrim" aria-label="Close sidebar" onClick={() => setSidebarOpen(false)} />}

      <div className="app-main">
        <header className="app-topbar">
          <div className="app-topbar-left">
            <button
              type="button"
              className={`btn btn-ghost btn-icon mobile-menu-btn${back ? ' has-back' : ''}`}
              aria-label="Open menu"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu size={18} />
            </button>
            {back && <Link className="btn btn-secondary btn-icon app-back" to={back} aria-label="Back"><ArrowLeft size={19} /></Link>}
            <h1 className="app-page-title">{here.title}</h1>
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
            {role !== 'admin' && <Link className="btn btn-primary btn-sm app-cta" to={role === 'creator' ? '/app/campaigns/new' : '/app/campaigns'}>
              {role === 'creator' ? <Plus size={16} /> : <Search size={16} />}
              <span>{role === 'creator' ? 'New campaign' : 'Find work'}</span>
            </Link>}
          </div>
        </header>

        <main className="app-content">
          {site.mail && !user?.verified && user?.role !== 'admin' && <div className="app-verify" role="status"><b>Confirm your email. The link is in your inbox.</b><button type="button" className="btn btn-secondary btn-sm" onClick={() => apiRequest('/api/auth/verify/send', { method: 'POST' }).then(() => push('We sent you a new link'), (e) => push(e.message, 'error'))}>Send it again</button></div>}
          {inEditor && <div className="ed-tabs">
            <nav aria-label="Clip editor">{EDITOR.map((n) => <Link key={n.to} to={n.to} aria-current={path === n.to ? 'page' : undefined}><n.Icon size={17} /><span>{n.tab}</span></Link>)}</nav>
            <div className="ws-switcher" ref={wsRef}>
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
            </div>
          </div>}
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
                onKeyDown={(e) => { if (e.key === 'Enter' && found[0]) go(found[0].to); }}
              />
            </div>
            <div className="cmd-list">
              {found.map((p) => <button key={p.to} type="button" className="ws-item" onClick={() => go(p.to)}><span className="row"><p.Icon size={16} /><span>{p.title}</span></span></button>)}
              {!found.length && <p className="mk-note">No page with that name</p>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
