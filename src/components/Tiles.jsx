import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { page } from '../data/dashboard.js';

/* Cards that open another page. "info" is one short live fact, "hot" makes it stand out, "view" is an optional small preview. */
export function Tiles({ items, label }) {
  const list = items.filter(Boolean);
  return (
    <nav className={`tiles n${list.length}`} aria-label={label}>
      {list.map(({ to, title, Icon = page(to)?.Icon, info, hot, view }) => (
        <Link className={`tile${view ? ' has-view' : ''}`} to={to} key={to}>
          {view && <span className="tile-view" aria-hidden="true" inert>{view}</span>}
          <span className="tile-row">
            <span className="tile-icon"><Icon size={21} strokeWidth={1.9} /></span>
            <span className="tile-text"><b>{title || page(to)?.title}</b>{info !== undefined && <small className={hot ? 'hot' : ''}>{info}</small>}</span>
            <ChevronRight className="tile-go" size={19} />
          </span>
        </Link>
      ))}
    </nav>
  );
}

/* Two boxes next to each other. They go under each other on small screens. */
export const Pair = ({ children, wide }) => <div className={`pair${wide ? ` ${wide}` : ''}`}>{children}</div>;
export const Group = ({ title, children }) => <section className="tiles-group"><h2>{title}</h2>{children}</section>;
