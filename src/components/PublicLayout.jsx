import React, { memo, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, ChevronDown, LogIn, Menu, Scissors, X, Zap } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { MODULES, USE_CASES } from '../data/catalog.js';
import { COMPARISONS, CONVERSIONS, INTEGRATIONS, PLATFORMS, RESOURCES, compareLink } from '../data/site.js';
import { ChatWidget } from './ChatWidget.jsx';

/* The offer ends at a fixed moment, so the countdown is the same for everyone and the bar removes itself. */
const OFFER_ENDS = Date.parse('2027-01-02T00:00:00Z');

const useCaseLink = (u) => ({ to: `/customers/${u.slug}`, name: u.title, short: u.shortDesc, Icon: u.Icon });
const MENUS = [
  {
    id: 'customers', label: 'Customers', width: 700,
    cols: [{ links: USE_CASES.slice(0, 4).map(useCaseLink) }, { links: USE_CASES.slice(4).map(useCaseLink) }],
    note: 'One workflow for each kind of video', all: ['/customers', 'All customers']
  },
  {
    id: 'product', label: 'Product', width: 1040,
    cols: [
      { title: 'Clip for', links: PLATFORMS.map((p) => ({ to: `/platforms/${p.slug}`, name: p.name, img: p.icon })), dense: true },
      { title: 'Features', links: MODULES.slice(0, 6).map((m) => ({ to: `/modules/${m.slug}`, name: m.name, short: m.shortDesc, Icon: m.Icon })) },
      { title: 'Popular routes', links: CONVERSIONS.map((c) => ({ to: `/convert/${c.slug}`, name: c.name, short: c.short, img: c.toIcon })) }
    ],
    note: 'Every feature works on your own files', all: ['/modules', 'All features']
  },
  {
    id: 'integrations', label: 'Integrations', width: 700,
    cols: [
      { title: 'Clip from your AI', links: INTEGRATIONS.slice(0, 2).map((i) => ({ to: `/integrations/${i.slug}`, ...i })) },
      { title: 'For developers', links: INTEGRATIONS.slice(2).map((i) => ({ to: `/integrations/${i.slug}`, ...i })) }
    ],
    note: 'Connect the tools you already use', all: ['/integrations', 'All integrations']
  },
  {
    id: 'resources', label: 'Resources', width: 740,
    cols: [{ title: 'Learn', links: RESOURCES }, { title: 'Compare', links: COMPARISONS.map(compareLink) }],
    note: 'Including when the other tool is better', all: ['/compare', 'All comparisons']
  }
];

const Tree = ({ x, s = 1 }) => (
  <g transform={`translate(${x} 0) scale(${s})`}>
    <path d="M12 4 21 20H3Z" fill="#1f7a55" /><path d="M12 12 24 32H0Z" fill="#17633f" /><path d="M12 4l4 7-4-2-4 2Z" fill="#fff" /><path d="M10 32h4v6h-4z" fill="#6b3d22" />
  </g>
);
const Grove = ({ side, house }) => (
  <svg className={`ck-grove ck-grove-${side}`} viewBox="0 0 150 40" aria-hidden="true">
    <Tree x={6} s={0.95} /><Tree x={34} s={0.75} />
    {house && <g><path d="M66 24h28v14H66z" fill="#8a4b2a" /><path d="M61 25 80 11l19 14Z" fill="#fff" /><path d="M76 29h8v9h-8z" fill="#ffd977" /></g>}
    <Tree x={104} /><Tree x={130} s={0.7} />
  </svg>
);

const pad = (n) => String(n).padStart(2, '0');
const PromoBar = memo(function PromoBar({ onEnd }) {
  const [left, setLeft] = useState(() => OFFER_ENDS - Date.now());
  useEffect(() => {
    const id = setInterval(() => {
      const next = OFFER_ENDS - Date.now();
      if (next <= 0) onEnd();
      else setLeft(next);
    }, 1000);
    return () => clearInterval(id);
  }, [onEnd]);
  const units = [['d', left / 864e5], ['h', (left / 36e5) % 24], ['m', (left / 6e4) % 60], ['s', (left / 1000) % 60]];

  return (
    <div className="ck-promo">
      <span className="ck-lights" aria-hidden="true" /><span className="ck-lights ck-lights-b" aria-hidden="true" />
      <span className="ck-snow" aria-hidden="true">{Array.from({ length: 14 }, (_, i) => <i key={i} style={{ left: `${(i * 37 + 5) % 100}%`, animationDelay: `${-(i * 0.7)}s`, animationDuration: `${5 + (i % 4)}s` }} />)}</span>
      <Grove side="l" house /><Grove side="r" />
      <span className="ck-drift" aria-hidden="true" />
      <div className="ck-promo-in">
        <span className="ck-promo-tag">Christmas</span>
        <span className="ck-promo-text"><b>3 months free</b> <span>on yearly plans</span></span>
        <span className="ck-cd" role="timer" aria-label="Time left on the offer">
          <small className="ck-cd-ends">Ends in</small>
          {units.map(([u, v]) => (
            <span className="ck-cd-u" key={u}>{pad(Math.floor(v)).split('').map((d, i) => <b key={`${i}${d}`}>{d}</b>)}<small>{u}</small></span>
          ))}
        </span>
        <Link className="ck-claim" to="/pricing">Claim it <ArrowRight size={15} /></Link>
      </div>
    </div>
  );
});

export function LinkIcon({ img, Icon, size = 20 }) {
  return <span className="ck-ico">{img ? <img src={img} alt="" width={size} height={size} /> : <Icon size={size} strokeWidth={1.9} />}</span>;
}
const MenuLink = ({ l, onClick }) => (
  <Link className="ck-ml" to={l.to} onClick={onClick}><LinkIcon {...l} /><span><b>{l.name}</b>{l.short && <small>{l.short}</small>}</span></Link>
);
const Brand = () => (
  <Link to="/" className="ck-brand" aria-label="Clipy home"><span><Scissors size={18} strokeWidth={2.4} /></span>Clipy</Link>
);

function Nav() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(null);
  const [mobile, setMobile] = useState(false);
  const [section, setSection] = useState(null);
  const timer = useRef(null);
  const ref = useRef(null);

  useEffect(() => { setOpen(null); setMobile(false); setSection(null); }, [pathname]);
  useEffect(() => {
    const away = (e) => { if (!ref.current?.contains(e.target)) { setOpen(null); setMobile(false); } };
    const esc = (e) => { if (e.key === 'Escape') { setOpen(null); setMobile(false); } };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', esc);
    return () => { clearTimeout(timer.current); document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', esc); };
  }, []);

  const mouse = (fn) => (e) => { if (e.pointerType === 'mouse') fn(); };
  const enter = (id) => mouse(() => { clearTimeout(timer.current); setOpen(id); });
  const leave = mouse(() => { timer.current = setTimeout(() => setOpen(null), 150); });
  const menu = MENUS.find((m) => m.id === open);
  const start = user ? ['/app', 'Open studio'] : ['/signup', 'Start free'];

  return (
    <div className="ck-nav-wrap" ref={ref} onPointerLeave={leave}>
      <header className="ck-nav">
        <Brand />
        <nav aria-label="Main">
          {MENUS.map((m) => (
            <button key={m.id} type="button" className={open === m.id ? 'on' : ''} aria-expanded={open === m.id} onPointerEnter={enter(m.id)} onClick={() => setOpen(m.id)}>
              {m.label}<ChevronDown size={16} />
            </button>
          ))}
          <Link to="/pricing" onPointerEnter={enter(null)}>Pricing</Link>
        </nav>
        <div className="ck-nav-act">
          {!user && <Link to="/login" className="ck-login"><LogIn size={18} />Log in</Link>}
          <Link to={start[0]} className="ck-start"><Zap size={15} fill="currentColor" />{start[1]}</Link>
          <button type="button" className="ck-burger" aria-label={mobile ? 'Close menu' : 'Open menu'} aria-expanded={mobile} onClick={() => setMobile(!mobile)}>{mobile ? <X size={22} /> : <Menu size={22} />}</button>
        </div>
        {menu && (
          <div className="ck-mega-pos" onPointerEnter={enter(menu.id)}>
            <div className="ck-mega" key={menu.id} style={{ '--w': `${menu.width}px` }}>
              <div className="ck-mega-cols" style={{ gridTemplateColumns: `repeat(${menu.cols.length}, minmax(0, 1fr))` }}>
                {menu.cols.map((c, i) => (
                  <div key={i} className={c.dense ? 'ck-dense' : ''}>{c.title && <p>{c.title}</p>}{c.links.map((l) => <MenuLink key={l.to} l={l} onClick={() => setOpen(null)} />)}</div>
                ))}
              </div>
              <div className="ck-mega-foot"><span>{menu.note}</span><Link to={menu.all[0]} onClick={() => setOpen(null)}>{menu.all[1]}<ArrowRight size={16} /></Link></div>
            </div>
          </div>
        )}
      </header>

      <div className={`ck-sheet${mobile ? ' on' : ''}`} inert={!mobile} data-lenis-prevent>
        {MENUS.map((m) => (
          <div key={m.id} className={`ck-acc${section === m.id ? ' on' : ''}`}>
            <button type="button" aria-expanded={section === m.id} onClick={() => setSection(section === m.id ? null : m.id)}>{m.label}<ChevronDown size={20} /></button>
            <div className="ck-acc-body"><div inert={section !== m.id}>
              {m.cols.map((c, i) => <React.Fragment key={i}>{c.title && <p>{c.title}</p>}<div className={c.dense ? 'ck-dense' : ''}>{c.links.map((l) => <MenuLink key={l.to} l={l} onClick={() => setMobile(false)} />)}</div></React.Fragment>)}
              <Link className="ck-all" to={m.all[0]} onClick={() => setMobile(false)}>{m.all[1]}<ArrowRight size={16} /></Link>
            </div></div>
          </div>
        ))}
        <Link className="ck-sheet-link" to="/pricing">Pricing</Link>
        <div className="ck-sheet-act">
          {!user && <Link to="/login" className="ck-login"><LogIn size={18} />Log in</Link>}
          <Link to={start[0]} className="ck-start"><Zap size={15} fill="currentColor" />{start[1]}</Link>
        </div>
      </div>
    </div>
  );
}

const FOOT = [
  ['Clip for', PLATFORMS.map((p) => [`/platforms/${p.slug}`, p.name])],
  ['Features', MODULES.map((m) => [`/modules/${m.slug}`, m.name])],
  ['Customers', USE_CASES.map((u) => [`/customers/${u.slug}`, u.title])],
  ['Routes', CONVERSIONS.map((c) => [`/convert/${c.slug}`, c.name])],
  ['Resources', [...INTEGRATIONS.map((i) => [`/integrations/${i.slug}`, i.name]), ...RESOURCES.slice(0, 4).map((r) => [r.to, r.name]), ['/compare', 'Compare'], ['/how-it-works', 'How it works'], ['/pricing', 'Pricing']]]
];

export function PublicLayout({ children }) {
  const [promo, setPromo] = useState(() => OFFER_ENDS > Date.now());
  const endPromo = useRef(() => setPromo(false)).current;
  return (
    <div className={`po-page ck${promo ? ' has-promo' : ''}`}>
      {promo && <PromoBar onEnd={endPromo} />}
      <Nav />
      <main id="main">{children}</main>
      <footer className="ck-footer">
        <div className="po-wrap">
          <div className="ck-foot-grid">
            {FOOT.map(([title, links]) => (
              <div key={title}><h4>{title}</h4>{links.map(([to, name]) => <Link key={to} to={to}>{name}</Link>)}</div>
            ))}
          </div>
          <div className="ck-foot-end"><Brand /><span>&copy; 2026 Clipy</span></div>
        </div>
        <div className="ck-word" aria-hidden="true">{'Clipy'.split('').map((c, i) => <span key={i} style={{ animationDelay: `${i * 0.18}s` }}>{c}</span>)}</div>
      </footer>
      <ChatWidget />
    </div>
  );
}
