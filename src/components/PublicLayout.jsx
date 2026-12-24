import React, { memo, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, ChevronDown, Gift, Info, Landmark, LogIn, Mail, Menu, Scale, Scissors, ShieldAlert, ShieldCheck, X, Zap } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { MODULES, USE_CASES } from '../data/catalog.js';
import { TOPICS } from '../data/topics.js';
import { INTEGRATIONS, PLATFORMS, RESOURCES } from '../data/site.js';
import { EDITING, running, site } from '../editable/site.js';
import { ChatWidget } from './ChatWidget.jsx';

const useCaseLink = (u) => ({ to: `/customers/${u.slug}`, name: u.title, short: u.shortDesc, Icon: u.Icon });
const side = (s) => USE_CASES.filter((u) => u.side === s).map(useCaseLink);
const features = (c) => MODULES.filter((m) => m.category === c).map((m) => ({ to: `/modules/${m.slug}`, name: m.name, short: m.shortDesc, Icon: m.Icon }));
const SAFE = [
  { to: '/trust', name: 'Safety', short: 'How both sides are protected', Icon: ShieldCheck }, { to: '/trust/money-safety', name: 'Your money', short: 'Paid before a campaign opens', Icon: Landmark },
  { to: '/trust/house-rules', name: 'House rules', short: 'What is fine and what is not', Icon: Scale }, { to: '/trust/spot-a-scam', name: 'Spot a scam', short: 'Signs to look out for', Icon: ShieldAlert }
];
const ABOUT = [
  { to: '/about', name: 'About', short: 'Why Clipy exists', Icon: Info }, { to: '/whats-new', name: "What's new", short: 'The latest changes', Icon: Gift },
  { to: '/compare', name: 'Compare', short: 'Clipy next to other ways', Icon: Scale }, { to: '/contact', name: 'Contact', short: 'Write to a person', Icon: Mail }
];
const MENUS = [
  { id: 'customers', label: 'Customers', width: 700, cols: [{ title: 'Creators', links: side('creator') }, { title: 'Clippers', links: side('clipper') }], note: 'Podcasts, gaming, music and more', all: ['/topics', 'Pick a topic'] },
  { id: 'product', label: 'Product', width: 1040,
    cols: [
      { title: 'Post clips on', links: PLATFORMS.map((p) => ({ to: `/platforms/${p.slug}`, name: p.name, img: p.icon })), dense: true },
      { title: 'For clippers', links: features('For clippers') },
      { title: 'For creators', links: [...features('For creators'), ...features('For everyone')] }
    ],
    note: 'See who is paying right now', all: ['/campaigns', 'Open campaigns'] },
  { id: 'integrations', label: 'Integrations', width: 700, cols: [{ title: 'Use it from your AI', links: INTEGRATIONS.slice(0, 2).map((i) => ({ to: `/integrations/${i.slug}`, ...i })) }, { title: 'For developers', links: INTEGRATIONS.slice(2).map((i) => ({ to: `/integrations/${i.slug}`, ...i })) }], note: 'Find work and send clips from a chat', all: ['/integrations', 'All integrations'] },
  { id: 'resources', label: 'Resources', width: 1040, cols: [{ title: 'Learn', links: RESOURCES }, { title: 'Safety', links: SAFE }, { title: 'Clipy', links: ABOUT }], note: 'Looking for something else?', all: ['/all-pages', 'All pages'] }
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

/* A link from the admin panel can point inside or outside the site. */
export const Go = ({ to, ...rest }) => (/^(https?:|mailto:)/.test(to) ? <a href={to} {...rest} /> : <Link to={to || '/'} {...rest} />);

const falling = (n) => Array.from({ length: n }, (_, i) => <i key={i} style={{ left: `${(i * 37 + 5) % 100}%`, animationDelay: `${-(i * 0.7)}s`, animationDuration: `${5 + (i % 4)}s` }} />);
/* Text, colors, link and last day are set in the admin panel. */
export const PromoBar = memo(function PromoBar({ b = site.banner }) {
  const xmas = b.style === 'christmas';
  return (
    <div className={`ck-promo ck-promo-${b.style}`} style={b.color ? { background: b.color } : undefined}>
      {xmas && <><span className="ck-lights" aria-hidden="true" /><span className="ck-lights ck-lights-b" aria-hidden="true" /></>}
      {(xmas || b.style === 'snow') && <span className="ck-snow" aria-hidden="true">{falling(14)}</span>}
      {b.style === 'party' && <span className="ck-snow ck-conf" aria-hidden="true">{falling(16)}</span>}
      {xmas && <><Grove side="l" house /><Grove side="r" /></>}
      {(xmas || b.style === 'snow') && <span className="ck-drift" aria-hidden="true" />}
      <div className="ck-promo-in">
        {b.tag && <span className="ck-promo-tag">{b.tag}</span>}
        <span className="ck-promo-text"><b>{b.text}</b> {b.extra && <span>{b.extra}</span>}</span>
        {b.button && <Go className="ck-claim" to={b.link}>{b.button} <ArrowRight size={15} /></Go>}
      </div>
    </div>
  );
});

/* The inside of the pop-up. The admin panel shows the same one as a preview. */
export const PopCard = ({ p, close, focus }) => <>
  {p.image && <img src={p.image} alt="" />}<button type="button" aria-label="Close" autoFocus={focus} onClick={close}><X size={20} /></button>
  <section><h2>{p.title}</h2>{p.text && <p>{p.text}</p>}{p.button && <Go className="ck-start" to={p.link} onClick={close}>{p.button}</Go>}</section>
</>;
/* Shown once to each visitor. Changing the text shows it again. */
function PopUp() {
  const p = site.popup;
  const key = `clipy-popup:${p.title}|${p.text}`.slice(0, 200);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!running(p) || !p.title || EDITING) return undefined;
    try { if (localStorage.getItem(key)) return undefined; } catch { /* Private mode: show it. */ }
    const t = setTimeout(() => setOpen(true), 1800);
    return () => clearTimeout(t);
  }, [p, key]);
  const close = () => { setOpen(false); try { localStorage.setItem(key, '1'); } catch { /* Shown again next time. */ } };
  useEffect(() => {
    if (!open) return undefined;
    const esc = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  });
  if (!open) return null;
  return (
    <div className="pu" onClick={close}><div role="dialog" aria-modal="true" aria-label={p.title} onClick={(e) => e.stopPropagation()}>
      <PopCard p={p} close={close} focus />
    </div></div>
  );
}

export function LinkIcon({ img, Icon, size = 20 }) {
  return <span className="ck-ico">{img ? <img src={img} alt="" width={size} height={size} /> : <Icon size={size} strokeWidth={1.9} />}</span>;
}
const MenuLink = ({ l, onClick }) => (
  <Link className="ck-ml" to={l.to} onClick={onClick}><LinkIcon {...l} /><span><b>{l.name}</b>{l.short && <small>{l.short}</small>}</span></Link>
);
const Brand = () => (
  <Link to="/" className="ck-brand" aria-label="Clipy home"><span>{site.logo ? <img src={site.logo} alt="" /> : <Scissors size={18} strokeWidth={2.4} />}</span>Clipy</Link>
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
  const start = user ? ['/app', 'Dashboard'] : ['/signup', 'Start free'];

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
  ['Clippers', [['/campaigns', 'Open campaigns'], ...USE_CASES.filter((u) => u.side === 'clipper').map((u) => [`/customers/${u.slug}`, u.title])]],
  ['Creators', USE_CASES.filter((u) => u.side === 'creator').map((u) => [`/customers/${u.slug}`, u.title])],
  ['Product', MODULES.map((m) => [`/modules/${m.slug}`, m.name])],
  ['Post clips on', [...PLATFORMS.map((p) => [`/platforms/${p.slug}`, p.name]), ['/convert', 'What to clip']]],
  ['Resources', [...RESOURCES.map((r) => [r.to, r.name]), ['/words', 'Word list'], ['/integrations', 'Integrations'], ['/compare', 'Compare']]],
  ['Topics', TOPICS.map((t) => [`/topics/${t.slug}`, t.title])],
  ['Clipy', [['/about', 'About'], ['/how-it-works', 'How it works'], ['/pricing', 'Pricing'], ['/trust', 'Safety'], ['/whats-new', "What's new"], ['/status', 'Is Clipy up?'], ['/brand', 'Logo and colors'], ['/accessibility', 'Clipy for everyone'], ['/all-pages', 'All pages']]]
];

export const SOCIAL = [['instagram', 'Instagram'], ['tiktok', 'TikTok'], ['youtube', 'YouTube'], ['x', 'X'], ['facebook', 'Facebook'], ['linkedin', 'LinkedIn']];

export function PublicLayout({ children }) {
  const promo = running(site.banner) && Boolean(site.banner.text);
  return (
    <div className={`po-page ck${promo ? ' has-promo' : ''}`}>
      {promo && <PromoBar />}
      <Nav />
      <main id="main">{children}</main>
      <footer className="ck-footer">
        <div className="po-wrap">
          <div className="ck-foot-grid">
            {FOOT.map(([title, links]) => (
              <div key={title}><h4>{title}</h4>{links.map(([to, name]) => <Link key={to} to={to}>{name}</Link>)}</div>
            ))}
          </div>
          <div className="ck-foot-end"><Brand />
            {SOCIAL.some(([k]) => site.social[k]) && <div className="ck-foot-social">{SOCIAL.filter(([k]) => site.social[k]).map(([k, label]) => <a key={k} href={site.social[k]} target="_blank" rel="noreferrer" aria-label={label}><img src={`/icons/social/${k}.svg`} alt="" /></a>)}</div>}
            <nav className="ck-foot-legal" aria-label="More"><Link to="/contact">Contact</Link>{site.terms && <Link to="/terms">Terms</Link>}{site.privacy && <Link to="/privacy">Privacy</Link>}</nav><span>&copy; {new Date().getFullYear()} Clipy</span></div>
        </div>
        <div className="ck-word" aria-hidden="true" style={site.brand.length > 6 ? { fontSize: `${150 / site.brand.length}vw` } : undefined}>{site.brand.split('').map((c, i) => <span key={i} style={{ animationDelay: `${i * 0.18}s` }}>{c}</span>)}</div>
      </footer>
      <ChatWidget />
      <PopUp />
    </div>
  );
}
