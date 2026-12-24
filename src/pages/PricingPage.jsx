import React from 'react';
import { Faq, Heading, Page, PageHero } from '../components/PageKit.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { Plans } from './HomePage.jsx';

export function PricingPage() {
  const { user } = useAuth();
  return (
    <Page title="Pricing">
      <PageHero title="Pay only for" chip="views." />
      <section className="po-sec" style={{ paddingTop: 40 }}><div className="po-wrap"><Plans user={user} /></div></section>
      <section className="po-sec"><div className="po-wrap"><Heading>Questions</Heading><Faq items={[
        ['Is it really free for clippers?', 'Yes. Joining, clipping and sending links costs nothing, and Clipy takes nothing from your pay.'],
        ['How much should a creator pay?', 'That is up to you. Look at the open campaigns to see what others pay, then use the budget calculator to plan.'],
        ['Can I go over my budget?', 'No. The campaign stops when the budget is used up. You can add more at any time.'],
        ['What if a clip gets very big?', 'Set the most one clip can earn. The clip can keep growing, but you will not pay more than that.'],
        ['Do I pay for bad clips?', 'No. You pay only for clips you approve.']
      ]} /></div></section>
    </Page>
  );
}
