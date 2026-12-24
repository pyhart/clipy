import React, { useState } from 'react';

const RATIOS = { '9:16': 9 / 16, '4:5': 4 / 5, '1:1': 1, '16:9': 16 / 9 };
const pos = (v) => Math.max(0, Number(v) || 0);
const Num = ({ label, value, set, ...rest }) => <label className="ck-f"><span>{label}</span><input type="number" inputMode="decimal" min="0" value={value} onChange={(e) => set(e.target.value)} {...rest} /></label>;
const Pick = ({ label, value, set, options }) => <div className="ck-f"><span>{label}</span><div className="ck-seg" role="group" aria-label={label}>{options.map((o) => <button key={o} type="button" aria-pressed={o === value} className={o === value ? 'on' : ''} onClick={() => set(o)}>{o}</button>)}</div></div>;
const Out = ({ rows }) => <div className="ck-res" aria-live="polite">{rows.map(([k, v]) => <div key={k}><small>{k}</small><b>{v}</b></div>)}</div>;
export const clock = (s) => [s / 3600, (s / 60) % 60, s % 60].map((n) => String(Math.floor(n)).padStart(2, '0')).join(':');

function CopyBtn({ text }) {
  const [ok, setOk] = useState(false);
  return <button type="button" className="po-btn-blue" disabled={!text} onClick={() => navigator.clipboard?.writeText(text).then(() => { setOk(true); setTimeout(() => setOk(false), 1500); }, () => {})}>{ok ? 'Copied' : 'Copy'}</button>;
}

function Aspect() {
  const [w, setW] = useState(1920); const [h, setH] = useState(1080); const [r, setR] = useState('9:16');
  const W = pos(w); const HH = pos(h); const t = RATIOS[r];
  const even = (n) => Math.floor(n / 2) * 2;
  const ok = W > 0 && HH > 0;
  const cw = ok ? even(Math.min(W, HH * t)) : 0; const ch = ok ? even(Math.min(HH, W / t)) : 0;
  return <>
    <div className="ck-fs"><Num label="Width" value={w} set={setW} /><Num label="Height" value={h} set={setH} /><Pick label="Crop to" value={r} set={setR} options={Object.keys(RATIOS)} /></div>
    {ok && <div className="ck-aspect" style={{ aspectRatio: W / HH, maxWidth: `min(100%, ${(320 * W) / HH}px)` }}><span style={{ width: `${(cw / W) * 100}%`, height: `${(ch / HH) * 100}%` }}>{r}</span></div>}
    <Out rows={[['Kept area', `${cw} x ${ch}`], ['Picture kept', ok ? `${Math.round((cw * ch * 100) / (W * HH))}%` : '0%']]} />
  </>;
}

function Size() {
  const [s, setS] = useState(45); const [v, setV] = useState(8); const [a, setA] = useState(128);
  const mb = (pos(s) * (pos(v) * 1000 + pos(a))) / 8000;
  return <>
    <div className="ck-fs"><Num label="Length in seconds" value={s} set={setS} /><Num label="Video Mbps" value={v} set={setV} step="0.5" /><Num label="Audio kbps" value={a} set={setA} /></div>
    <Out rows={[['Estimated size', `${mb.toFixed(1)} MB`], ['Ten clips', `${(mb * 10).toFixed(0)} MB`]]} />
  </>;
}

function Timecode() {
  const [t, setT] = useState('00:01:23.5'); const [fps, setFps] = useState('30');
  const parts = t.trim().split(':');
  const ok = parts.length <= 3 && parts.every((p) => /^\d+(\.\d+)?$/.test(p));
  const sec = ok ? parts.reduce((n, p) => n * 60 + Number(p), 0) : 0;
  return <>
    <div className="ck-fs"><label className="ck-f"><span>Timecode or seconds</span><input value={t} aria-invalid={!ok} onChange={(e) => setT(e.target.value)} /></label><Pick label="Frame rate" value={fps} set={setFps} options={['24', '25', '30', '60']} /></div>
    <Out rows={ok ? [['Seconds', String(Math.round(sec * 1000) / 1000)], ['Timecode', clock(sec)], ['Frame', Math.round(sec * fps).toLocaleString()]] : [['Try', '01:23 or 83.5']]} />
  </>;
}

const LIMITS = [['Bluesky', 'bluesky', 300], ['X', 'x', 280], ['Threads', 'threads', 500], ['Pinterest', 'pinterest', 500], ['Instagram', 'instagram', 2200], ['LinkedIn', 'linkedin', 3000]];
function Caption() {
  const [t, setT] = useState('');
  const n = [...t].length;
  return <>
    <label className="ck-f"><span>Caption</span><textarea rows={5} value={t} placeholder="Paste your caption" onChange={(e) => setT(e.target.value)} /></label>
    <div className="ck-limits">{LIMITS.map(([name, icon, max]) => <div key={name} className={n > max ? 'over' : ''}><img src={`/icons/social/${icon}.svg`} alt="" /><b>{name}</b><span><i style={{ transform: `scaleX(${Math.min(1, n / max)})` }} /></span><small>{n} / {max}</small></div>)}</div>
  </>;
}

function Tags() {
  const [t, setT] = useState('video editing, podcast clips, behind the scenes');
  const list = [...new Set(t.split(/[,\n]/).map((s) => s.replace(/[^\p{L}\p{N}\s_]/gu, '').trim().split(/\s+/).map((w, i) => (i ? w.charAt(0).toUpperCase() + w.slice(1) : w)).join('')).filter(Boolean))].map((s) => `#${s}`);
  return <>
    <label className="ck-f"><span>Words, split by commas or lines</span><textarea rows={4} value={t} onChange={(e) => setT(e.target.value)} /></label>
    <div className="ck-tags">{list.map((x) => <span key={x}>{x}</span>)}</div><CopyBtn text={list.join(' ')} />
  </>;
}

function Planner() {
  const [m, setM] = useState(30); const [s, setS] = useState(45); const [g, setG] = useState(0);
  const total = Math.min(pos(m) * 60, 86400); const len = Math.max(1, pos(s)); const step = len + pos(g);
  const count = Math.floor((total + pos(g)) / step);
  const rows = Array.from({ length: Math.min(count, 60) }, (_, i) => [i * step, i * step + len]);
  return <>
    <div className="ck-fs"><Num label="Video length in minutes" value={m} set={setM} /><Num label="Clip length in seconds" value={s} set={setS} /><Num label="Gap in seconds" value={g} set={setG} /></div>
    <Out rows={[['Clips', count.toLocaleString()]]} />
    <ol className="ck-plan" data-lenis-prevent>{rows.map(([a, b], i) => <li key={a}><b>Clip {i + 1}</b><span>{clock(a)} to {clock(b)}</span></li>)}</ol>
    <CopyBtn text={rows.map(([a, b], i) => `Clip ${i + 1}\t${clock(a)}\t${clock(b)}`).join('\n')} />
  </>;
}

export const TOOL_VIEWS = { 'aspect-ratio-calculator': Aspect, 'file-size-calculator': Size, 'timecode-converter': Timecode, 'caption-counter': Caption, 'hashtag-formatter': Tags, 'clip-planner': Planner };
