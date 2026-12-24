import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Monitor, MousePointerClick, Smartphone, Undo2, X } from 'lucide-react';
import { apiRequest } from '../lib/api.js';
import { MODULES, USE_CASES } from '../data/catalog.js';
import { COMPARISONS, CONVERSIONS, INTEGRATIONS, PLATFORMS, POSTS, TOOLS } from '../data/site.js';
import { Empty, useApi } from './MarketPages.jsx';
import { Field, FilePick, Panel, useAct } from './AdminPages.jsx';

const sub = (base, list, name = 'name') => list.map((x) => [`${base}/${x.slug}`, x[name]]);
const PAGES = [
  ['Main', [['/', 'Home'], ['/how-it-works', 'How it works'], ['/pricing', 'Pricing'], ['/campaigns', 'Open campaigns'], ['/customers', 'Customers'], ['/platforms', 'Apps'], ['/convert', 'What to clip'], ['/modules', 'Features'], ['/integrations', 'Integrations'], ['/blog', 'Blog'], ['/tools', 'Free tools'], ['/help', 'Help center'], ['/compare', 'Compare'], ['/signup', 'Sign up'], ['/login', 'Log in']]],
  ['Customers', sub('/customers', USE_CASES, 'title')], ['Apps', sub('/platforms', PLATFORMS)], ['What to clip', sub('/convert', CONVERSIONS)], ['Features', sub('/modules', MODULES)],
  ['Integrations', sub('/integrations', INTEGRATIONS)], ['Blog', sub('/blog', POSTS, 'title')], ['Tools', sub('/tools', TOOLS)], ['Compare', sub('/compare', COMPARISONS)]
];
const NAMES = { text: 'Text', link: 'Link', media: 'Picture or video' };

/* One thing that was clicked. "k" is the original value, which is how the edit is stored. */
function Edit({ kind, k, now, video, save, busy }) {
  const changed = now !== undefined;
  const first = changed ? now : kind === 'link' ? k.slice(0, k.indexOf('|')) : k;
  const [v, setV] = useState(first);
  useEffect(() => setV(first), [first]);
  const id = `e-${kind}-${k}`;
  return (
    <form className="se-item" onSubmit={(e) => { e.preventDefault(); save(kind, k, v); }}>
      {kind === 'text' && <Field id={id} label="Text"><textarea id={id} className="textarea" rows={Math.min(7, Math.ceil(v.length / 34) + 1)} value={v} onChange={(e) => setV(e.target.value)} /></Field>}
      {kind === 'link' && <Field id={id} label="Where it goes" list="se-pages" required value={v} onChange={(e) => setV(e.target.value)} />}
      {kind === 'media' && <div className="field"><label>{video ? 'Video' : 'Picture'}</label><FilePick label={video ? 'Upload video' : 'Upload picture'} accept={video ? 'video/mp4,video/webm' : 'image/*'} value={first} set={(url) => save(kind, k, url)} /></div>}
      <div className="row" style={{ gap: 8 }}>{kind !== 'media' && <button className="btn btn-primary btn-sm" disabled={busy || v === first}>Save</button>}{changed && <button type="button" className="btn btn-secondary btn-sm" disabled={busy} onClick={() => save(kind, k, null)}><Undo2 size={15} />Undo</button>}</div>
    </form>
  );
}

export function SiteEditorPage() {
  const { data, load } = useApi('/api/site');
  const [act, busy] = useAct(load);
  const [page, setPage] = useState('/');
  const [phone, setPhone] = useState(() => window.innerWidth < 1200);
  const [editing, setEditing] = useState(true);
  const [pick, setPick] = useState(null);
  const [room, setRoom] = useState(() => Math.min(800, window.innerWidth - 24));
  const frame = useRef(null);
  const box = useRef(null);
  const tell = useCallback((msg) => frame.current?.contentWindow?.postMessage(msg, window.location.origin), []);

  useEffect(() => {
    const on = (e) => {
      if (e.origin !== window.location.origin || e.source !== frame.current?.contentWindow || e.data?.from !== 'clipy-preview') return;
      if (e.data.ready) tell({ do: 'mode', edit: editing });
      else setPick(e.data);
    };
    window.addEventListener('message', on);
    return () => window.removeEventListener('message', on);
  }, [editing, tell]);
  useEffect(() => { tell({ do: 'mode', edit: editing }); if (!editing) setPick(null); }, [editing, tell]);
  useEffect(() => {
    const ro = new ResizeObserver(([x]) => setRoom(x.contentRect.width));
    ro.observe(box.current);
    return () => ro.disconnect();
  }, []);

  const save = async (kind, key, value) => { if (await act('/api/admin/edits', 'PUT', { kind, key, value }, value === null ? 'The original is back' : 'Saved')) tell({ do: 'refresh' }); };
  const edits = data?.edits || { text: {}, link: {}, media: {} };
  const all = Object.entries(edits).flatMap(([kind, set]) => Object.entries(set).map(([k, v]) => [kind, k, v]));
  const width = phone ? 390 : 1280;
  const scale = Math.min(1, room / width);
  const height = phone ? 740 : 820;
  return (
    <div className="stack" style={{ gap: 18 }}>
      <div className="se-bar">
        <select className="select" aria-label="Page" value={page} onChange={(e) => { setPage(e.target.value); setPick(null); }}>{PAGES.map(([g, list]) => <optgroup key={g} label={g}>{list.map(([to, name]) => <option key={to} value={to}>{name}</option>)}</optgroup>)}</select>
        <div className="se-seg" role="group" aria-label="Screen size"><button type="button" aria-pressed={phone} onClick={() => setPhone(true)}><Smartphone size={17} />Phone</button><button type="button" aria-pressed={!phone} onClick={() => setPhone(false)}><Monitor size={17} />Computer</button></div>
        <div className="se-seg" role="group" aria-label="What a click does"><button type="button" aria-pressed={editing} onClick={() => setEditing(true)}>Edit</button><button type="button" aria-pressed={!editing} onClick={() => setEditing(false)}>Look around</button></div>
      </div>
      <div className="se">
        <div className="se-view" ref={box}><div style={{ width: width * scale, height: height * scale }}><iframe ref={frame} key={page} title="Your site" src={`${page}?edit=1`} style={{ width, height, transform: `scale(${scale})` }} /></div></div>
        <aside className={`panel se-side${pick ? ' open' : ''}`}>
          <div className="panel-head"><h2>{pick ? 'Change this' : 'Edit the site'}</h2>{pick && <button type="button" className="btn btn-ghost btn-icon" aria-label="Close" onClick={() => setPick(null)}><X size={18} /></button>}</div>
          {!pick ? <Empty Icon={MousePointerClick} text="Click any text, button, picture or video in the page" />
            : <div className="panel-body stack" style={{ gap: 18 }}>
              {pick.text.map((k) => <Edit key={`t${k}`} kind="text" k={k} now={edits.text[k]} save={save} busy={busy} />)}
              {pick.link.map((k) => <Edit key={`l${k}`} kind="link" k={k} now={edits.link[k]} save={save} busy={busy} />)}
              {pick.media.map((m) => <Edit key={`m${m.src}`} kind="media" k={m.src} video={m.video} now={edits.media[m.src]} save={save} busy={busy} />)}
              <p className="mk-small">If the same text or picture is used in more than one place, it changes in all of them.</p>
            </div>}
        </aside>
      </div>
      <datalist id="se-pages">{PAGES.flatMap(([, l]) => l).map(([to, name]) => <option key={to} value={to}>{name}</option>)}</datalist>
      {all.length > 0 && <Panel title="Everything you changed"><ul className="mk-subs">{all.map(([kind, k, v]) => <li className="mk-sub bo-line" key={kind + k}><div><small>{NAMES[kind]}</small><b>{kind === 'link' ? k.slice(k.indexOf('|') + 1) || k : k}</b><small>Now: {v || 'hidden'}</small></div><button className="btn btn-secondary btn-sm" disabled={busy} onClick={() => save(kind, k, null)}><Undo2 size={15} />Undo</button></li>)}</ul></Panel>}
    </div>
  );
}
