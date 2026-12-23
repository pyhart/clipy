import React from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout.jsx';
import { MODULES, USE_CASES } from '../data/catalog.js';
import { useAuth } from '../context/AuthContext.jsx';

export function UseCaseDetailPage() {
  const { slug } = useParams();
  const { user } = useAuth();
  const uc = USE_CASES.find((u) => u.slug === slug);
  if (!uc) return <Navigate to="/use-cases" replace />;

  const Icon = uc.Icon;
  const relatedMods = uc.relatedModules
    .map((mSlug) => MODULES.find((m) => m.slug === mSlug))
    .filter(Boolean);

  return (
    <PublicLayout>
      <section className="s-page-hero">
        <div className="s-wrap">
          <div style={{ marginBottom: 18 }}>
            <Link to="/use-cases" className="muted" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 14, fontWeight: 500 }}>
              <ArrowLeft size={14} /> All use cases
            </Link>
          </div>
          <div className="row" style={{ gap: 18, marginBottom: 20 }}>
            <span className="nx-ind-ico" style={{ width: 64, height: 64 }}>
              <Icon size={28} strokeWidth={1.8} />
            </span>
            <div>
              <div className="s-label" style={{ marginBottom: 4 }}>Use case</div>
              <h1 style={{ fontSize: 'clamp(34px, 4.8vw, 60px)' }}>{uc.title}</h1>
            </div>
          </div>
          <p style={{ maxWidth: '62ch', fontSize: 19, color: 'var(--text)', margin: '0 0 28px' }}>
            {uc.headline}
          </p>
          <div className="s-row">
            <Link className="s-btn s-btn-lg" to={user ? '/app/studio' : '/signup'}>
              {user ? 'Open studio' : 'Start free'}
            </Link>
          </div>
        </div>
      </section>

      <section className="s-sec">
        <div className="s-wrap">
          <div className="uc-shell">
            <div className="uc-panel stack" style={{ gap: 20 }}>
              <h2 style={{ margin: 0, fontSize: 28, letterSpacing: '-0.03em', color: 'var(--ink)' }}>Workflow</h2>
              <p style={{ margin: 0, fontSize: 16.5, color: 'var(--text)' }}>{uc.summary}</p>
              <div className="stack" style={{ gap: 12 }}>
                {uc.steps.map((step, i) => (
                  <div key={step} className="row" style={{ gap: 14, alignItems: 'flex-start' }}>
                    <span className="nx-rev-av" style={{ width: 30, height: 30, fontSize: 12 }}>
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span style={{ fontSize: 15.5, color: 'var(--ink)', paddingTop: 2 }}>{step}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="uc-panel">
              <div className="s-label" style={{ marginBottom: 14 }}>Recommended export preset</div>
              <table className="uc-preset-table">
                <tbody>
                  {uc.presets.map((p) => (
                    <tr key={p.k}>
                      <td className="muted">{p.k}</td>
                      <td>{p.v}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      <section className="s-sec" style={{ borderTop: '1px solid var(--line)' }}>
        <div className="s-wrap">
          <h2 style={{ margin: '0 0 24px', fontSize: 'clamp(24px, 3vw, 34px)', letterSpacing: '-0.03em', color: 'var(--ink)' }}>
            Modules used in this workflow
          </h2>
          <div className="nx-ind-g" data-fx>
            {relatedMods.map(({ slug: mSlug, name, shortDesc, Icon: MIcon }) => (
              <Link className="nx-ind" key={mSlug} to={`/modules/${mSlug}`}>
                <span className="nx-ind-ico" style={{ width: 52, height: 52 }}>
                  <MIcon size={22} strokeWidth={1.8} />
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
