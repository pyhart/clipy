import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Cta, Faq, Heading, LightHero, Page, Sec, Tabs } from '../components/PageKit.jsx';
import { Reveal } from '../components/Motion.jsx';
import { MoneyFlow, Scene } from '../components/Scenes.jsx';
import { feeAnswer } from '../data/site.js';
import { site } from '../editable/site.js';

const WALK = {
  clipper: [
    ['find', 'Pick a campaign you like', 'Every campaign shows the pay, the rules and how much budget is left. Pick one you would watch anyway.', ['/campaigns', 'See open campaigns']],
    ['cut', 'Cut the best moment', 'Mark the start and the end. Use the free Clipy editor or the app you already know.', ['/blog/find-the-hook', 'How to find a good moment']],
    ['post', 'Post it on your own page', 'The clip goes on your TikTok, Reels, Shorts or another app the campaign takes. The post stays yours.', ['/platforms', 'Tips for each app']],
    ['send', 'Paste the link', 'Send the link to your post. The creator watches it and says yes or no. A no always comes with a reason.', ['/blog/why-clips-get-a-no', 'Why creators say no']],
    ['earn', 'Get paid by Clipy', `Approved views turn into money in your balance. From $${site.minPayout} you can press Get paid.`, ['/tools/clip-earnings-calculator', 'Work out your pay']]
  ],
  creator: [
    ['campaign', 'Say what you want', 'Link your videos, write a few rules, choose the apps and set the pay for 1,000 views.', ['/blog/write-a-good-campaign', 'Write a good campaign']],
    ['pay', 'Pay your budget once', 'You pay Clipy, not strangers. When the money arrives, your campaign opens to every clipper.', ['/pricing', 'See what it costs']],
    ['watch', 'Clippers post your best parts', 'Many people cut your videos and post them on their own pages, so new people find you.', ['/customers', 'Who uses Clipy']],
    ['review', 'Say yes or no', 'Open each post, type in the views and approve it. If it is not right, say why.', ['/modules/review', 'How review works']],
    ['budget', 'Stay inside your budget', 'The campaign stops when the budget is used. End it early and the rest comes back to you.', ['/tools/campaign-budget-calculator', 'Plan a budget']]
  ]
};

export function HowItWorksPage() {
  const [side, setSide] = useState('clipper');
  return (
    <Page title="How it works" cta={side === 'creator' ? ['Your videos.', 'More people.'] : ['Your turn.', 'Pick a clip.']}>
      <LightHero title="Follow one clip from" chip="start to paid."><Tabs label="Who are you?" value={side} set={setSide} options={[['clipper', 'I clip'], ['creator', 'I make videos']]} /></LightHero>
      <div className="po-wrap"><ol className="hw" key={side}>
        {WALK[side].map(([scene, title, text, [to, more]], i) => (
          <li key={title}><Reveal className="hw-text"><i>{i + 1}</i><h2>{title}</h2><p>{text}</p><Link to={to}>{more}<ArrowRight size={16} /></Link></Reveal><Reveal className="hw-scene" delay={0.06}><Scene name={scene} /></Reveal></li>
        ))}
      </ol><div className="ck-center"><Cta as={side} /></div></div>
      <Sec tone><Heading chip="money goes">Where the</Heading><Reveal><MoneyFlow /></Reveal></Sec>
      <Sec><Heading chip="goes wrong?">What if something</Heading>
        <Faq items={[
          ['The creator does not answer', 'After three days the Clipy team sees the clip in its list and can check it instead.'],
          ['The clip gets a no', 'You see the reason next to the clip in My earnings. Fix it in the next one. A no does not count against you.'],
          ['The budget runs out', 'A clip can only earn what is left in the budget. Look at the bar on the campaign before you start.'],
          ['The clip grows after it was approved', 'The creator can raise the number of views, and you earn the difference. The number can never go down.'],
          ['The creator ends the campaign', 'Clips that were already sent still get an answer, and money you earned stays yours.'],
          ['What does Clipy keep?', feeAnswer]
        ]} /></Sec>
    </Page>
  );
}
