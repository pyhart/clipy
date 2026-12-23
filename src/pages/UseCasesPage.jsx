import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout.jsx';
import { USE_CASES } from '../data/catalog.js';

export function UseCasesPage() {
  return (
    <PublicLayout>
      <section className="s-page-hero">
        <div className="s-wrap">
          <h1>Use cases</h1>
        </div>
      </section>

      <section className="s-sec">
        <div className="s-wrap">
          <div className="nx-ind-g">
            {USE_CASES.map(({ slug, title, shortDesc, Icon }) => (
              <Link className="nx-ind" key={slug} to={`/use-cases/${slug}`}>
                <span className="nx-ind-ico">
                  <Icon size={28} strokeWidth={1.7} />
                </span>
                <b>{title}</b>
                <span className="nx-ind-d" style={{ flex: 1 }}>{shortDesc}</span>
                <span style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--link)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  Explore workflow <ArrowRight size={14} />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
