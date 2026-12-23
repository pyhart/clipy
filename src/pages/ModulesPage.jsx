import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout.jsx';
import { MODULES } from '../data/catalog.js';

const CATEGORIES = ['All', 'Capture', 'Edit', 'Render', 'Manage'];

export function ModulesPage() {
  const [cat, setCat] = useState('All');
  const filtered = cat === 'All' ? MODULES : MODULES.filter((m) => m.category === cat);

  return (
    <PublicLayout>
      <section className="s-page-hero">
        <div className="s-wrap">
          <h1>Modules</h1>
        </div>
      </section>

      <section className="s-sec">
        <div className="s-wrap">
          <div className="pg-tabs" role="tablist" aria-label="Categories">
            {CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                role="tab"
                aria-selected={cat === c}
                className={`pg-tab${cat === c ? ' active' : ''}`}
                onClick={() => setCat(c)}
              >
                {c}
              </button>
            ))}
          </div>

          <div className="nx-ind-g" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))' }}>
            {filtered.map(({ slug, name, category, shortDesc, Icon }) => (
              <Link className="nx-ind" key={slug} to={`/modules/${slug}`}>
                <div className="row-between">
                  <span className="nx-ind-ico" style={{ width: 52, height: 52 }}>
                    <Icon size={24} strokeWidth={1.8} />
                  </span>
                  <span className="muted" style={{ fontSize: 12.5, fontWeight: 500 }}>{category}</span>
                </div>
                <b>{name}</b>
                <span className="nx-ind-d" style={{ flex: 1 }}>{shortDesc}</span>
                <span style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--link)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  Open page <ArrowRight size={14} />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
