import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell as Icon } from 'lucide-react';
import { apiRequest } from '../lib/api.js';
import { formatDate } from '../lib/format.js';

/* "tick" goes up whenever the server sends a new notice. */
export function Bell({ tick }) {
  const [data, setData] = useState({ unread: 0, items: [] });
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const navigate = useNavigate();
  const load = useCallback(() => apiRequest('/api/notifications').then(setData, () => {}), []);
  useEffect(() => { load(); }, [load, tick]);
  useEffect(() => {
    if (!open) return undefined;
    const out = (e) => { if (e.type === 'keydown' ? e.key === 'Escape' : !box.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('pointerdown', out);
    document.addEventListener('keydown', out);
    return () => { document.removeEventListener('pointerdown', out); document.removeEventListener('keydown', out); };
  }, [open]);
  const show = () => {
    setOpen(!open);
    if (!open && data.unread) apiRequest('/api/notifications/read', { method: 'POST' }).then(() => setData((d) => ({ ...d, unread: 0 })), () => {});
  };
  const go = (link) => { setOpen(false); if (link.startsWith('/')) navigate(link); else window.open(link, '_blank', 'noopener'); };
  return (
    <div className="bell" ref={box}>
      <button type="button" className="btn btn-ghost btn-icon" aria-expanded={open} aria-label={data.unread ? `Notifications, ${data.unread} new` : 'Notifications'} onClick={show}><Icon size={19} />{data.unread > 0 && <i>{data.unread > 9 ? '9+' : data.unread}</i>}</button>
      {open && <div className="bell-menu"><b>Notifications</b>{data.items.length ? <ul>{data.items.map((n) => <li key={n.id}>{n.link ? <button type="button" className={n.read ? '' : 'new'} onClick={() => go(n.link)}><span>{n.text}</span><small>{formatDate(n.createdAt)}</small></button> : <div className={n.read ? '' : 'new'}><span>{n.text}</span><small>{formatDate(n.createdAt)}</small></div>}</li>)}</ul> : <p>Nothing here yet</p>}</div>}
    </div>
  );
}
