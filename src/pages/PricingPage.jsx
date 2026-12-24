import React, { useState } from 'react';
import { Check } from 'lucide-react';
import { Cta, Faq, Heading, Page, PageHero, Sec } from '../components/PageKit.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { feeAnswer, feeText } from '../data/site.js';
import { site } from '../editable/site.js';
import { money, views } from '../lib/format.js';
import { Plans } from './HomePage.jsx';

const MARKS = [100, 250, 500, 1000, 2500, 5000];
function Split() {
  const [i, setI] = useState(2);
  const [rate, setRate] = useState(3);
  const pay = MARKS[i];
  const fee = Math.round(pay * site.feePercent) / 100;
  return (
    <div className="pr-split">
      <div>
        <label htmlFor="pr-b">You pay<b>{money(pay)}</b></label>
        <input id="pr-b" type="range" min="0" max={MARKS.length - 1} value={i} aria-valuetext={money(pay)} onChange={(e) => setI(Number(e.target.value))} />
        <span className="pr-lab">Pay for 1,000 views</span>
        <div className="ck-seg" role="group" aria-label="Pay for 1,000 views">{[1, 3, 5, 10].map((r) => <button key={r} type="button" aria-pressed={r === rate} className={r === rate ? 'on' : ''} onClick={() => setRate(r)}>${r}</button>)}</div>
      </div>
      <dl aria-live="polite"><div><dt>Clipy keeps</dt><dd>{money(fee)}</dd></div><div><dt>For clippers</dt><dd>{money(pay - fee)}</dd></div><div className="big"><dt>You can get up to</dt><dd>{views(Math.floor(((pay - fee) / rate) * 1000))} views</dd></div></dl>
    </div>
  );
}

const ROWS = [['Join', 'Free', 'Free'], ['Clip editor', 'Free', 'Free'], ['Watermark', 'None', 'None'], ['Clipy keeps', 'Nothing from your pay', feeText], ['Money you do not use', 'Does not apply', 'Comes back to you'], ['Smallest payment', `Payout from $${site.minPayout}`, `Budget from $${site.minBudget}`]];
export function PricingPage() {
  const { user } = useAuth();
  return (
    <Page title="Pricing" cta={['Try a small', 'budget first.']}>
      <PageHero title="Pay only for" chip="views." />
      <section className="ck-lift"><div className="po-wrap"><Plans user={user} /></div></section>
      <Sec><Heading chip="your money buys">See what</Heading><Split /></Sec>
      <Sec tone><Heading chip="you get">What</Heading>
        <div className="ck-table"><table><thead><tr><th /><th>Clippers</th><th>Creators</th></tr></thead><tbody>{ROWS.map(([k, a, b]) => <tr key={k}><th scope="row">{k}</th><td>{a}</td><td>{b}</td></tr>)}</tbody></table></div>
        <ul className="pr-no">{['No monthly plan', 'No card needed to join', 'No limit on campaigns'].map((t) => <li key={t}><Check size={18} />{t}</li>)}</ul>
      </Sec>
      <Sec><Heading>Questions</Heading><Faq items={[
        ['What does Clipy keep?', feeAnswer],
        ['Is it really free for clippers?', 'Yes. Joining, clipping and sending links costs nothing, and Clipy takes nothing from your pay.'],
        ['When do I pay as a creator?', 'Once, right after you post a campaign. The campaign opens when the money arrives.'],
        ['Can I go over my budget?', 'No. The campaign stops when the budget is used up. You can add more at any time.'],
        ['What if a clip gets very big?', 'Set the most one clip can earn. The clip can keep growing, but it will not use up all your money.'],
        ['Do I get back what I do not use?', 'Yes. End the campaign and answer the last clips. The rest of the budget is sent back to you.']
      ]} /><div className="ck-center"><Cta as="creator" /></div></Sec>
    </Page>
  );
}
