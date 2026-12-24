import React, { Suspense, lazy } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Megaphone, Plus, Search, Wallet } from 'lucide-react';
import { money, views } from '../lib/format.js';
import { useAuth } from '../context/AuthContext.jsx';
import { CampaignCard, ClipList, Empty, Kpis, useApi } from './MarketPages.jsx';

const AdminHome = lazy(() => import('./AdminPages.jsx').then((m) => ({ default: m.AdminHome })));
const More = ({ to, children }) => <Link to={to} className="btn btn-ghost btn-sm">{children}<ArrowRight size={14} /></Link>;
const Hello = ({ name, children }) => (
  <section className="app-hello"><h2>Welcome, <span className="ck-glass">{(name || 'there').split(' ')[0]}</span></h2><div className="app-hello-act">{children}</div></section>
);

function CreatorHome({ user }) {
  const { data } = useApi('/api/my/campaigns');
  const list = data?.campaigns || [];
  const sum = (k) => list.reduce((n, c) => n + c[k], 0);
  return <>
    <Hello name={user.name}><Link className="btn btn-white" to="/app/campaigns/new"><Plus size={18} />New campaign</Link><Link className="btn btn-deep" to="/app/my-campaigns"><Megaphone size={18} />My campaigns</Link></Hello>
    <Kpis items={[['Views from clips', views(sum('views'))], ['Earned by clippers', money(sum('spent'))], ['Clips to review', views(sum('pending'))], ['Open campaigns', list.filter((c) => c.status === 'active').length]]} />
    {list.filter((c) => c.due).map((c) => <div className="mk-alert" key={c.id}><Wallet size={20} /><span>{c.title} is waiting for your payment of {money(c.due.amount)}.</span><Link className="btn btn-primary btn-sm" to={`/app/campaigns/${c.id}`}>Pay now</Link></div>)}
    <section className="panel"><div className="panel-head"><h2>My campaigns</h2><More to="/app/my-campaigns">View all</More></div>
      {list.length ? <div className="panel-body mk-grid">{list.slice(0, 6).map((c) => <CampaignCard key={c.id} c={c} cta="Open" />)}</div> : <Empty Icon={Megaphone} text="Post a campaign and clippers can start"><Link className="btn btn-primary btn-sm" to="/app/campaigns/new">New campaign</Link></Empty>}
    </section>
  </>;
}

function ClipperHome({ user }) {
  const { data } = useApi('/api/my/submissions');
  const { data: open } = useApi('/api/campaigns');
  const t = data?.totals || {};
  const clips = data?.submissions || [];
  const list = open?.campaigns || [];
  return <>
    <Hello name={user.name}><Link className="btn btn-white" to="/app/campaigns"><Search size={18} />Find campaigns</Link><Link className="btn btn-deep" to="/app/earnings"><Wallet size={18} />My earnings</Link></Hello>
    <Kpis items={[['Total earned', money(t.earned)], ['Your balance', money(t.balance)], ['Views', views(t.views)], ['Clips in review', views(t.pending)]]} />
    <section className="panel"><div className="panel-head"><h2>New campaigns</h2><More to="/app/campaigns">View all</More></div>
      {list.length ? <div className="panel-body mk-grid">{list.slice(0, 3).map((c) => <CampaignCard key={c.id} c={c} />)}</div> : <Empty Icon={Megaphone} text="No open campaigns right now" />}
    </section>
    <section className="panel"><div className="panel-head"><h2>My clips</h2><More to="/app/earnings">View all</More></div>
      {clips.length ? <ClipList rows={clips.slice(0, 5)} /> : <Empty Icon={Wallet} text="Send a clip to start earning" />}
    </section>
  </>;
}

export function DashboardPage() {
  const { user } = useAuth();
  if (user.role === 'admin') return <Suspense fallback={null}><AdminHome Hello={Hello} /></Suspense>;
  const Home = user.accountType === 'creator' ? CreatorHome : ClipperHome;
  return <div className="stack" style={{ gap: 22 }}><Home user={user} /></div>;
}
