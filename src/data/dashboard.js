import { AtSign, Bell, Clock, Film, FolderKanban, Globe, Image, KeyRound, LayoutDashboard, LifeBuoy, Mail, Megaphone, MessageSquare, PanelTop, PenLine, Percent, Plus, Scissors, Search, Send, Settings, Share2, ShieldCheck, Undo2, Upload, UserRound, Users, Wallet, CreditCard, FileText, Banknote, Hourglass } from 'lucide-react';

/* Every dashboard page: address, title, icon and the page the back arrow goes to. Menu, title and search all read this list.
   "for": who sees it in the search. Nothing means everyone. */
const A = '/app/admin';
const M = `${A}/money`;
const S = '/app/settings';
const admin = ['admin'];
const clips = ['admin', 'clipper'];
export const PAGES = [
  { to: '/app', title: 'Home', Icon: LayoutDashboard },
  { to: M, title: 'Money', Icon: Wallet, for: admin },
  { to: `${M}/payments`, title: 'Payments to confirm', Icon: Banknote, up: M, for: admin },
  { to: `${M}/payouts`, title: 'Payouts to send', Icon: Send, up: M, for: admin },
  { to: `${M}/refunds`, title: 'Budgets to send back', Icon: Undo2, up: M, for: admin },
  { to: `${M}/waiting`, title: 'Clips waiting too long', Icon: Hourglass, up: M, for: admin },
  { to: `${M}/history`, title: 'Money history', Icon: Clock, up: M, for: admin },
  { to: `${M}/ways`, title: 'Ways to pay', Icon: CreditCard, up: M, for: admin },
  { to: `${M}/ways/new`, title: 'Add a way to pay', Icon: Plus, up: `${M}/ways`, for: admin },
  { to: `${M}/ways/:way`, title: 'Way to pay', up: `${M}/ways` },
  { to: `${M}/fee`, title: 'Your fee and limits', Icon: Percent, up: M, for: admin },
  { to: `${A}/campaigns`, title: 'Campaigns', Icon: Megaphone, for: admin },
  { to: `${A}/people`, title: 'People', Icon: Users, for: admin },
  { to: `${A}/people/:id`, title: 'Person', up: `${A}/people` },
  { to: `${A}/messages`, title: 'Announcements', Icon: MessageSquare, for: admin },
  { to: `${A}/messages/bar`, title: 'Top bar', Icon: PanelTop, up: `${A}/messages`, for: admin },
  { to: `${A}/messages/popup`, title: 'Pop-up', Icon: Image, up: `${A}/messages`, for: admin },
  { to: `${A}/messages/send`, title: 'Send a notification', Icon: Bell, up: `${A}/messages`, for: admin },
  { to: `${A}/support`, title: 'Support', Icon: LifeBuoy, for: admin },
  { to: `${A}/site`, title: 'Edit site', Icon: PenLine, for: admin },
  { to: '/app/my-campaigns', title: 'My campaigns', Icon: Megaphone, for: ['admin', 'creator'], up: { admin: `${A}/campaigns` } },
  { to: '/app/campaigns', title: 'Find campaigns', Icon: Search, up: { admin: `${A}/campaigns` } },
  { to: '/app/campaigns/new', title: 'New campaign', Icon: Plus, for: ['admin', 'creator'], up: { admin: `${A}/campaigns`, creator: '/app/my-campaigns', clipper: '/app/campaigns' } },
  { to: '/app/campaigns/:id', title: 'Campaign', up: { admin: `${A}/campaigns`, creator: '/app/my-campaigns', clipper: '/app/campaigns' } },
  { to: '/app/campaigns/:id/edit', title: 'Edit campaign', up: (p) => `/app/campaigns/${p.id}` },
  { to: '/app/earnings', title: 'My earnings', Icon: Wallet, for: clips, up: { admin: `${A}/campaigns` } },
  { to: '/app/studio', title: 'Cut a clip', tab: 'Cut', Icon: Scissors, for: clips },
  { to: '/app/sources', title: 'Videos', tab: 'Videos', Icon: Upload, for: clips },
  { to: '/app/clips', title: 'Finished clips', tab: 'Clips', Icon: Film, for: clips },
  { to: '/app/history', title: 'History', tab: 'History', Icon: Clock, for: clips },
  { to: '/app/workspaces', title: 'Folders', tab: 'Folders', Icon: FolderKanban, for: clips },
  { to: S, title: 'Settings', Icon: Settings },
  { to: `${A}/settings/brand`, title: 'Site name and logo', Icon: Image, up: S, for: admin },
  { to: `${A}/settings/contact`, title: 'Support and sign ups', Icon: AtSign, up: S, for: admin },
  { to: `${A}/settings/home`, title: 'Home page example', Icon: Megaphone, up: S, for: admin },
  { to: `${A}/settings/email`, title: 'Email', Icon: Mail, up: S, for: admin },
  { to: `${A}/settings/google`, title: 'Google and sharing', Icon: Globe, up: S, for: admin },
  { to: `${A}/settings/social`, title: 'Social links', Icon: Share2, up: S, for: admin },
  { to: `${A}/settings/legal`, title: 'Terms and privacy', Icon: FileText, up: S, for: admin },
  { to: `${S}/profile`, title: 'Profile', Icon: UserRound, up: S },
  { to: `${S}/pay`, title: 'How you get paid', Icon: Wallet, up: S, for: clips },
  { to: `${S}/login`, title: 'Email and password', Icon: KeyRound, up: S },
  { to: `${S}/safety`, title: 'Login safety', Icon: ShieldCheck, up: S }
];
export const page = (to) => PAGES.find((p) => p.to === to);
export const EDITOR = PAGES.filter((p) => p.tab);

const item = (to, extra) => ({ ...page(to), ...extra });
const EDIT = item('/app/studio', { label: 'Clip editor', also: EDITOR.map((p) => p.to) });
const SET = item(S, { also: [`${A}/settings`] });
export const NAVS = {
  /* An admin can also do everything a creator and a clipper can. Those pages open from Campaigns. */
  admin: [item('/app', { only: true }), item(M), item(`${A}/campaigns`, { also: ['/app/campaigns', '/app/my-campaigns', '/app/earnings'] }), item(`${A}/people`), item(`${A}/messages`), item(`${A}/support`), item(`${A}/site`), EDIT, SET],
  clipper: [item('/app', { only: true }), item('/app/campaigns'), item('/app/earnings'), EDIT, SET],
  creator: [item('/app', { only: true }), item('/app/my-campaigns', { also: ['/app/campaigns/'] }), item('/app/campaigns', { only: true }), SET]
};
