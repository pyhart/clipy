import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Minus } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const PLANS = [
  {
    name: 'Personal',
    monthly: 0,
    annual: 0,
    subtitle: 'Self-hosted',
    features: [
      'Local FFmpeg rendering',
      'Timeline trim editor',
      'MP4, WebM, and GIF exports',
      'Bulk ZIP download'
    ]
  },
  {
    name: 'Creator',
    monthly: 19,
    annual: 15,
    subtitle: 'For solo editors',
    featured: true,
    features: [
      'Unlimited workspaces',
      'Parallel render queue',
      '9:16, 1:1, 4:5, 16:9 presets',
      'Optional webhook hooks'
    ]
  },
  {
    name: 'Team',
    monthly: 49,
    annual: 39,
    subtitle: 'For studios and agencies',
    features: [
      'Shared client workspaces',
      'Full render job history',
      'Priority queue tuning',
      'Optional WhatsApp adapter'
    ]
  }
];

const MATRIX = [
  { label: 'Interactive timeline editor', a: true, b: true, c: true },
  { label: 'Aspect ratio presets (9:16, 1:1, 4:5, 16:9)', a: true, b: true, c: true },
  { label: 'Bulk ZIP multi-clip download', a: true, b: true, c: true },
  { label: 'Multiple workspaces', a: true, b: true, c: true },
  { label: 'Background SSE render progress', a: true, b: true, c: true },
  { label: 'Optional webhook integrations', a: false, b: true, c: true },
  { label: 'Optional WhatsApp adapter', a: false, b: false, c: true }
];

function Cell({ val }) {
  return val ? (
    <Check size={17} style={{ color: 'var(--ok)' }} />
  ) : (
    <Minus size={17} style={{ color: 'var(--muted)' }} />
  );
}

export function PricingPage() {
  const { user } = useAuth();
  const [annual, setAnnual] = useState(true);

  return (
    <PublicLayout>
      <section className="s-page-hero">
        <div className="s-wrap">
          <h1>Pricing</h1>
          <div className="bill-toggle" role="group" aria-label="Billing cycle">
            <button type="button" className={!annual ? 'active' : ''} onClick={() => setAnnual(false)}>
              Monthly
            </button>
            <button type="button" className={annual ? 'active' : ''} onClick={() => setAnnual(true)}>
              Annual
            </button>
          </div>
        </div>
      </section>

      <section className="s-sec">
        <div className="s-wrap">
          <div className="price-grid" data-fx>
            {PLANS.map((plan) => (
              <div className={`price-card${plan.featured ? ' featured' : ''}`} key={plan.name}>
                <div>
                  <div style={{ fontSize: 16, fontWeight: 600, color: 'var(--ink)' }}>{plan.name}</div>
                  <div className="price-amount" style={{ marginTop: 12 }}>
                    ${annual ? plan.annual : plan.monthly}
                  </div>
                  <div className="muted" style={{ fontSize: 14, marginTop: 6 }}>{plan.subtitle}</div>
                </div>
                <ul className="price-list">
                  {plan.features.map((f) => (
                    <li key={f}>
                      <Check size={16} strokeWidth={2.2} style={{ color: 'var(--ok)', flexShrink: 0 }} />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <Link
                  className={plan.featured ? 's-btn s-btn-lg' : 'btn btn-secondary'}
                  style={{ width: '100%', padding: '13px 20px' }}
                  to={user ? '/app/studio' : '/signup'}
                >
                  {user ? 'Open studio' : 'Get started'}
                </Link>
              </div>
            ))}
          </div>

          <div style={{ marginTop: 56 }}>
            <h2 style={{ margin: '0 0 20px', fontSize: 'clamp(24px, 3vw, 34px)', letterSpacing: '-0.03em', color: 'var(--ink)' }}>
              Compare features
            </h2>
            <div style={{ overflowX: 'auto' }}>
              <table className="cmp-table">
                <thead>
                  <tr>
                    <th>Capability</th>
                    <th>Personal</th>
                    <th>Creator</th>
                    <th>Team</th>
                  </tr>
                </thead>
                <tbody>
                  {MATRIX.map((row) => (
                    <tr key={row.label}>
                      <td>{row.label}</td>
                      <td><Cell val={row.a} /></td>
                      <td><Cell val={row.b} /></td>
                      <td><Cell val={row.c} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
