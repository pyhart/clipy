import React from 'react';
import { ArrowDown, Check, Heart, Link2, Lock, MessageCircle, Scissors, Send } from 'lucide-react';
import { site } from '../editable/site.js';
import { money, views } from '../lib/format.js';

/* Small drawings of the real screens, with example numbers. Used on How it works and the feature pages. */
const icon = (n) => `/icons/social/${n}.svg`;
const Bar = ({ v }) => <span className="sc-bar"><i style={{ width: `${v}%` }} /></span>;
const fee = Math.round(500 * site.feePercent) / 100;

const Find = () => (
  <div className="sc-list">{[['Clip my podcast stories', '$3', 62, ['tiktok', 'instagram']], ['Funny stream moments', '$2', 24, ['tiktok', 'youtube']], ['Tips from my talks', '$5', 81, ['linkedin']]].map(([t, p, v, apps], i) => (
    <div key={t} className={i === 0 ? 'on' : ''}><div><b>{t}</b><span className="sc-apps">{apps.map((a) => <img key={a} src={icon(a)} alt="" />)}</span></div><div><Bar v={v} /><strong>{p}</strong></div></div>
  ))}</div>
);
const Cut = () => (
  <div className="sc-cut"><div className="sc-shot" style={{ backgroundImage: 'url(/videos/clip-1.jpg)' }}><span>00:32</span></div>
    <div className="sc-track">{[1, 2, 3, 1, 2, 3, 1].map((n, i) => <i key={i} style={{ backgroundImage: `url(/videos/clip-${n}.jpg)` }} />)}<em /></div>
    <div className="sc-row"><span>Start 41:06</span><span>End 41:38</span></div></div>
);
const Post = () => (
  <div className="sc-post"><div className="sc-phone" style={{ backgroundImage: 'url(/videos/clip-1.jpg)' }}><span><Heart size={17} /><MessageCircle size={17} /><Send size={17} /></span><p><b>@yourpage</b>She quit her job on air</p></div>
    <div className="sc-pick">{['tiktok', 'instagram', 'youtube'].map((a, i) => <span key={a} className={i === 0 ? 'on' : ''}><img src={icon(a)} alt="" />{i === 0 && <Check size={14} />}</span>)}</div></div>
);
const SendLink = () => (
  <div className="sc-send"><div className="sc-input"><Link2 size={17} />tiktok.com/@yourpage/video/71</div><span className="sc-btn">Send clip</span>
    <ul><li><i />Waiting for review</li><li className="ok"><i />Approved, 50,000 views</li></ul></div>
);
const Earn = () => (
  <div className="sc-earn"><small>Your balance</small><b>$150</b><span className="sc-btn">Get paid</span>
    <ul><li><span>Podcast story</span><strong>$114</strong></li><li><span>Stream fail</span><strong>$36</strong></li></ul></div>
);
const Campaign = () => (
  <div className="sc-form"><label>Campaign title<span>Clip my podcast stories</span></label><div><label>Pay for 1,000 views<span>$3</span></label><label>Budget<span>$500</span></label></div>
    <div className="sc-pick">{['tiktok', 'instagram', 'youtube', 'x'].map((a, i) => <span key={a} className={i < 3 ? 'on' : ''}><img src={icon(a)} alt="" />{i < 3 && <Check size={14} />}</span>)}</div></div>
);
const Pay = () => (
  <div className="sc-earn sc-pay"><small>You pay</small><b>$500</b>
    <ul><li><span>Clipy keeps{site.feePercent ? ` ${site.feePercent}%` : ''}</span><strong>{money(fee)}</strong></li><li><span>For clippers</span><strong>{money(500 - fee)}</strong></li></ul><p><Check size={16} />Paid. Your campaign is open.</p></div>
);
const Review = () => (
  <div className="sc-review"><div className="sc-phone" style={{ backgroundImage: 'url(/videos/clip-2.jpg)' }} /><div><b>New clip from Sam</b><label>Views on the post<span>20,000</span></label><strong>{money(60)}</strong><span className="sc-btn">Approve</span><span className="sc-btn alt">Say no</span></div></div>
);
const Watch = () => <div className="sc-grid">{[[1, 'tiktok', '120K'], [2, 'instagram', '48K'], [3, 'youtube', '64K'], [3, 'facebook', '26K'], [1, 'x', '18K'], [2, 'threads', '12K']].map(([n, a, v]) => <span key={a} style={{ backgroundImage: `url(/videos/clip-${n}.jpg)` }}><img src={icon(a)} alt="" /><b>{v}</b></span>)}</div>;
const Budget = () => (
  <div className="sc-budget"><div className="sc-row"><b>$342 earned</b><span>$500 budget</span></div><Bar v={68} /><ul><li><Lock size={16} />Stops at $500</li><li><Check size={16} />One clip can earn $100 at most</li><li><Check size={16} />Pays from 1,000 views</li></ul></div>
);
const Fair = () => <div className="sc-fair">{[['Pay', '$3', 'can only go up'], ['Budget', '$500', 'paid before it opens'], ['A no', 'Reason', 'always shown']].map(([k, v, t]) => <div key={k}><Lock size={17} /><b>{v}</b><small>{k} {t}</small></div>)}</div>;

const SCENES = { find: Find, cut: Cut, post: Post, send: SendLink, earn: Earn, campaign: Campaign, pay: Pay, review: Review, watch: Watch, budget: Budget, fair: Fair };
export const MODULE_SCENE = { campaigns: 'campaign', budget: 'budget', review: 'review', 'find-campaigns': 'find', 'send-clips': 'send', earnings: 'earn', 'clip-editor': 'cut', 'fair-play': 'fair' };
export function Scene({ name }) {
  const View = SCENES[name];
  return <div className={`sc sc-${name}`} aria-hidden="true"><View /></div>;
}

/* Where one payment goes. The fee is the one set in the admin panel. */
export function MoneyFlow({ amount = 500 }) {
  const cut = Math.round(amount * site.feePercent) / 100;
  const left = amount - cut;
  return (
    <div className="mf">
      <div><small>Creator pays</small><b>{money(amount)}</b></div><ArrowDown className="mf-a" size={24} />
      <div className="mf-hold"><small>Clipy holds it</small><b><Scissors size={26} /></b>{site.feePercent > 0 && <span>Clipy keeps {money(cut)}</span>}</div><ArrowDown className="mf-a" size={24} />
      <div className="mf-out"><small>Clippers earn up to</small><b>{money(left)}</b><span>{views(Math.floor(left / 3) * 1000)} views at $3</span></div>
    </div>
  );
}
