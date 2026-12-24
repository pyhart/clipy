import React from 'react';
import { Workflow } from '../components/Workflow.jsx';
import { Cta, Faq, Heading, Page, PageHero, Steps } from '../components/PageKit.jsx';

const Sec = ({ children }) => <section className="po-sec"><div className="po-wrap">{children}</div></section>;
const Go = (props) => <div style={{ display: 'flex', justifyContent: 'center', marginTop: 32 }}><Cta {...props} /></div>;

export function HowItWorksPage() {
  return (
    <Page title="How it works">
      <PageHero title="How clipping" chip="pays" stickers />
      <Sec><Heading chip="clip">If you</Heading><Steps items={[['Find a campaign', 'Look at the pay, the rules and the budget left.'], ['Cut a clip', 'Use the free Clipy editor or any app you like.'], ['Post it', 'Put it on your own TikTok, Reels or Shorts page.'], ['Send the link', 'Paste it in the campaign and wait for a yes.'], ['Get paid', 'The creator pays you for the views.']]} /><Go /></Sec>
      <div className="po-wrap"><Workflow /></div>
      <Sec><Heading chip="make videos">If you</Heading><Steps items={[['Post a campaign', 'Link your videos and say what you want.'], ['Set the money', 'Choose the pay per 1,000 views and a total budget.'], ['Watch the clips', 'Open each post, then say yes or no.'], ['Enter the views', 'Clipy works out what the clip earned.'], ['Pay the clipper', 'Pay them directly and mark the clip as paid.']]} /><Go as="creator" /></Sec>
      <Sec><Heading>Questions</Heading><Faq items={[
        ['When does a clipper earn?', 'When the creator approves the clip. The amount is the views divided by 1,000, times the pay.'],
        ['Can the views be updated?', 'Yes. The creator can change the number until the clip is marked as paid.'],
        ['What if the budget runs out?', 'A clip can only earn what is left in the budget. Always check the bar on the campaign before you start.'],
        ['Does Clipy guarantee the payment?', 'No. The creator pays the clipper directly. Start with a small number of clips when you work with someone new.']
      ]} /></Sec>
    </Page>
  );
}
