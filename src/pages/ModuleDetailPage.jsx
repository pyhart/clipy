import React from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout.jsx';
import { MODULES } from '../data/catalog.js';
import { useAuth } from '../context/AuthContext.jsx';

export function ModuleDetailPage() {
  const { slug } = useParams();
  const { user } = useAuth();
  const idx = MODULES.findIndex((m) => m.slug === slug);
  if (idx === -1) return <Navigate to="/modules" replace />;

  const mod = MODULES[idx];
  const Icon = mod.Icon;
  const related = MODULES.filter((m) => m.slug !== mod.slug).slice(0, 4);

  return (
    <PublicLayout>
      <section className="s-page-hero">
        <div className="s-wrap">
          <div style={{ marginBottom: 18 }}>
            <Link to="/modules" className="muted" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 14, fontWeight: 500 }}>
              <ArrowLeft size={14} /> All modules
            </Link>
          </div>
          <div className="row" style={{ gap: 18, marginBottom: 20 }}>
            <span className="nx-ind-ico" style={{ width: 64, height: 64 }}>
              <Icon size={28} strokeWidth={1.8} />
            </span>
            <div>
              <div className="s-label" style={{ marginBottom: 4 }}>{mod.category}</div>
              <h1 style={{ fontSize: 'clamp(34px, 4.8vw, 60px)' }}>{mod.name}</h1>
            </div>
          </div>
          <p style={{ maxWidth: '62ch', fontSize: 19, color: 'var(--text)', margin: '0 0 28px' }}>
            {mod.headline}
          </p>
          <div className="s-row">
            <Link className="s-btn s-btn-lg" to={user ? '/app/studio' : '/signup'}>
              {user ? 'Open in studio' : 'Start free'}
            </Link>
            <Link className="nx-help-l" to="/how-it-works">
              How it works <span className="s-arr" aria-hidden="true">&rarr;</span>
            </Link>
          </div>
        </div>
      </section>

      <section className="s-sec">
        <div className="s-wrap">
          <div className="nx-ind-g" data-fx>
            {mod.highlights.map((h) => (
              <div className="nx-ind" key={h.title}>
                <Check size={20} strokeWidth={2.2} style={{ color: 'var(--ok)' }} />
                <b>{h.title}</b>
                <span className="nx-ind-d">{h.desc}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="s-sec" style={{ borderTop: '1px solid var(--line)' }}>
        <div className="s-wrap">
          <div className="uc-shell">
            <div className="uc-panel stack" style={{ gap: 18 }}>
              <h2 style={{ margin: 0, fontSize: 28, letterSpacing: '-0.03em', color: 'var(--ink)' }}>
                Overview
              </h2>
              <p style={{ margin: 0, fontSize: 16.5, color: 'var(--text)' }}>{mod.summary}</p>
              <div className="mod-spec-grid">
                {mod.specs.map((s) => (
                  <div className="mod-spec" key={s.k}>
                    <span>{s.k}</span>
                    <b>{s.v}</b>
                  </div>
                ))}
              </div>
            </div>
            <div className="uc-panel stack" style={{ gap: 14, justifyContent: 'center' }}>
              <div className="s-label">Technical reference</div>
              <pre className="mod-code">{mod.snippet}</pre>
            </div>
          </div>
        </div>
      </section>

      <section className="s-sec" style={{ borderTop: '1px solid var(--line)' }}>
        <div className="s-wrap">
          <div className="row-between" style={{ marginBottom: 24 }}>
            <h2 style={{ margin: 0, fontSize: 'clamp(24px, 3vw, 34px)', letterSpacing: '-0.03em', color: 'var(--ink)' }}>
              More modules
            </h2>
            <Link to="/modules" className="nx-help-l">
              View all <ArrowRight size={15} style={{ display: 'inline', verticalAlign: '-3px' }} />
            </Link>
          </div>
          <div className="nx-ind-g" data-fx>
            {related.map(({ slug: s, name, shortDesc, Icon: RelIcon }) => (
              <Link className="nx-ind" key={s} to={`/modules/${s}`}>
                <span className="nx-ind-ico" style={{ width: 52, height: 52 }}>
                  <RelIcon size={22} strokeWidth={1.8} />
                </span>
                <b>{name}</b>
                <span className="nx-ind-d">{shortDesc}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
