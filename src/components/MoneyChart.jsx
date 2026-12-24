import React, { useState } from 'react';
import { money } from '../lib/format.js';

const day = (t) => new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
/* The next round number, so the lines on the left read 0, 500, 1,000. */
const top = (n) => { const p = 10 ** Math.floor(Math.log10(n)); return [1, 2, 4, 5, 10].find((m) => m * p >= n) * p; };

/* Money in and out for the last 12 weeks. */
export function MoneyChart({ weeks }) {
  const [on, setOn] = useState(null);
  const [table, setTable] = useState(false);
  const most = Math.max(...weeks.map((w) => Math.max(w.in, w.out)));
  const max = top(Math.max(most, 10));
  return (
    <section className="panel mc">
      <div className="panel-head"><h2>Money by week</h2><button type="button" className="btn btn-secondary btn-sm" onClick={() => setTable(!table)}>{table ? 'Show chart' : 'Show numbers'}</button></div>
      <div className="panel-body">
        {table ? <div className="mc-table"><table><thead><tr><th>Week from</th><th>In</th><th>Out</th></tr></thead><tbody>{weeks.map((w) => <tr key={w.start}><th scope="row">{day(w.start)}</th><td>{money(w.in)}</td><td>{money(w.out)}</td></tr>)}</tbody></table></div> : <>
          <div className="mc-key"><span><i className="in" />From creators</span><span><i className="out" />To clippers</span></div>
          {most === 0 ? <p className="mk-note">Money will show here after the first payment.</p> : <div className="mc-plot" onPointerLeave={() => setOn(null)}>
            {[1, 0.5, 0].map((f) => <div className="mc-line" key={f} style={{ bottom: `${f * 100}%` }}><span>{money(max * f)}</span></div>)}
            <div className="mc-cols">{weeks.map((w, i) => (
              <button type="button" key={w.start} className={on === i ? 'on' : ''} aria-label={`Week from ${day(w.start)}: ${money(w.in)} from creators, ${money(w.out)} to clippers`} onPointerEnter={() => setOn(i)} onFocus={() => setOn(i)} onBlur={() => setOn(null)} onClick={() => setOn(i)}>
                <i className="in" style={{ height: `${(w.in / max) * 100}%` }} /><i className="out" style={{ height: `${(w.out / max) * 100}%` }} />
                {i % 3 === 2 && <small>{day(w.start)}</small>}
                {on === i && <span className={`mc-tip${i > 7 ? ' r' : i < 4 ? ' l' : ''}`}><small>Week from {day(w.start)}</small><b><i className="in" />{money(w.in)}</b><b><i className="out" />{money(w.out)}</b></span>}
              </button>
            ))}</div>
          </div>}
        </>}
      </div>
    </section>
  );
}
