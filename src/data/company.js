/* Safety pages, topics, templates and company pages. Plain data, written the same way as docs.js. */

const p = (slug, title, icon, art, ...sections) => ({ slug, title, icon, art, sections });

export const TRUST = [
  p('house-rules', 'House rules', 'Scale', 'rules',
    ['For everyone', { ul: ['Be honest about who you are and what you did.', 'Speak to people the way you want to be spoken to.', 'Use one account. Do not share your login.', 'Keep payments inside Clipy, so both sides stay protected.'] }],
    ['For clippers', { ul: ['Post on pages that are yours.', 'Only clip videos from a campaign you joined.', 'Never change the meaning of what someone said.', 'Never buy views, likes or comments.'] }],
    ['For creators', { ul: ['Only offer videos you have the right to share.', 'Judge clips by the rules that were on the page.', 'Give a real reason with every no.', 'Answer the clips that wait.'] }],
    ['Never allowed', { ul: ['Hate, threats and bullying', 'Sexual content with or about anyone under 18', 'Private information about other people', 'Scams, and false claims about health or money', 'Clips that pretend someone said or did a thing they did not'] }],
    ['What we do about it', 'We can turn down a clip, pause or end a campaign, or block an account. For small mistakes we write to you first. For serious ones we act at once.']),
  p('fair-views', 'Fair views', 'Eye', 'views',
    ['What counts', 'A view counts when a real person saw your clip because the app showed it to them, or because someone shared it.'],
    ['What does not count', { ul: ['Views you paid for', 'Views from bots or click farms', 'Groups where everyone plays the clips of everyone else', 'Paid ads for your clip, unless the campaign says it is fine'] }],
    ['How creators spot it', { t: [['Sign', 'Real', 'Bought'], ['Likes and comments', 'Grow with the views', 'Almost none'], ['Speed', 'Slow, then fast, then slow', 'A jump in one hour'], ['Comments', 'About the clip', 'Single words from empty accounts']] }],
    ['If your views look strange', 'Tell the creator before they ask. A screenshot of the statistics page in the app usually clears it up.'],
    ['If someone cheats', 'The clip gets a no, and the account can be blocked. Money from bought views is not paid.']),
  p('who-owns-a-clip', 'Who owns a clip?', 'Copyright', 'owner',
    ['The short answer', 'The video belongs to the creator. By posting a campaign, the creator lets clippers cut it and post it for that campaign.'],
    ['What a clipper may do', { t: [['', ''], ['Cut the videos the campaign links to', 'Yes'], ['Post the clip on their own page', 'Yes'], ['Leave the post up after the campaign', 'Yes, unless the rules say something else'], ['Sell the clip to someone else', 'No'], ['Clip other videos of the creator', 'Ask first'], ['Use the face of the creator in an ad', 'No']] }],
    ['Music and other people', 'A creator can only allow what is theirs. A song in the background belongs to someone else, and so does a clip from a film. If you are not sure, leave it out.'],
    ['Your video is used without a yes', 'Write to us in the [help center](/help#ask). Send the link to the clip, a link to your own video and one line that says you own it. If the clip came through Clipy, we take it out of the campaign. For the post itself, use the report button of the app too, because only the app can remove it.'],
    ['Not legal advice', 'Laws differ in each country. For a big project, ask a lawyer.']),
  p('money-safety', 'How your money is kept safe', 'Landmark', 'safe',
    ['Paid before it opens', 'A campaign opens only after the budget has arrived. Clippers never work for money that is not there.'],
    ['Nobody pays a stranger', 'Creators pay Clipy. Clipy pays clippers. Creators never see the payment details of a clipper.'],
    ['We do not see card numbers', 'You pay on the page of the payment company. They tell us that it worked, and nothing about your card.'],
    ['Earned money stays earned', { ul: ['An approved clip cannot be turned back into a no.', 'The number of views on it can only go up.', 'The pay of a campaign cannot go down after the first clip arrives.'] }],
    ['People check each payout', 'A person sends each payout and writes down a reference. You can see every payout in My earnings.'],
    ['What we never do', { ul: ['Ask you to pay before you get paid', 'Ask for your password', 'Ask for a card number by email or chat'] }]),
  p('your-data', 'Your data in plain words', 'Fingerprint', 'lock',
    ['What we save', { t: [['What', 'Why'], ['Name and email', 'To run your account and write to you'], ['Payment details you type in', 'To send your payouts'], ['Campaigns, clips and views', 'To work out who earned what'], ['Videos you upload', 'So the editor can cut them'], ['Browser name and time of login', 'So you can see where you are logged in']] }],
    ['Who can see what', { t: [['', 'Other people', 'The Clipy team'], ['Your name', 'Yes, on your campaigns and clips', 'Yes'], ['Your email', 'No', 'Yes'], ['Your payment details', 'No', 'Yes'], ['Your uploaded videos', 'No', 'Only people who run the server'], ['Your password', 'No', 'No. It is saved in a form nobody can read']] }],
    ['Cookies', 'One cookie keeps you logged in. Your browser also remembers if you like the light or dark look and which pop-up you closed. We do not use cookies for ads.'],
    ['Clips and hidden details', 'Phones save the place and the camera inside a video. When our editor makes a clip, it leaves those out.'],
    ['Get or delete your data', 'Write to us in the [help center](/help#ask) from the email of your account. We may have to keep records of payments for as long as the law asks.']),
  p('spot-a-scam', 'Spot a scam', 'ShieldAlert', 'alert',
    ['It is a scam if someone', { ul: ['asks you to pay a fee before a payout', 'wants to pay you outside Clipy for more money', 'asks for your password, a login code or a backup code', 'sends a file you must open to see the campaign', 'says your account will close in an hour'] }],
    ['How to check a message', { ol: ['Do not press the link.', 'Open Clipy yourself.', 'Look at the bell. Real news is always there too.', 'Still not sure? Ask us in the [help center](/help#ask).'] }],
    ['You already answered', { ol: ['Change your password.', 'Press **Log out the others** in Settings, Login safety.', 'Turn on [two step login](/docs/two-step-login).', 'Look at your payment details and fix them if they changed.', 'Tell your bank if you shared a card number.', 'Tell us, so we can warn others.'] }]),
  p('report-a-problem', 'Report a problem', 'Flag', 'flag',
    ['What to send us', { t: [['Problem', 'Please add'], ['A clip that breaks the rules', 'The link to the clip and the name of the campaign'], ['Your video used without a yes', 'The link to the clip and to your own video'], ['A no you do not agree with', 'The link to the clip and what you think is wrong'], ['A person who behaves badly', 'Their name on Clipy and what happened'], ['A payment that is missing', 'The amount, the date and the code'], ['A hole in our security', 'The steps to see it, please before you tell others']] }],
    ['Where to send it', 'Use the form at the bottom of the [help center](/help#ask). The answer comes to your email.'],
    ['What happens then', { ol: ['A person reads your message.', 'We look at the clip, the campaign and both sides.', 'We decide and write back to you.'] }],
    ['Someone is in danger', 'Call the emergency number of your country first. We are a website and cannot send help.'])
];

export { TOPICS } from './topics.js';

/* Texts people can fill in and copy. {{words}} become a field. */
const c = (slug, title, side, icon, use, fields, text, tips) => ({ slug, title, side, icon, use, fields, text, tips });
export const TEMPLATES = [
  c('podcast-campaign', 'Podcast campaign rules', 'Creators', 'Mic', 'Your first podcast campaign', [['show', 'Name of your show', 'The Late Table'], ['tag', 'Your tag', '@latetable'], ['avoid', 'Topic to leave out', 'politics']],
    'Clip the best moments from {{show}}.\n\nWhat I like:\n- Stories with a surprise\n- Honest answers\n- Strong opinions that stand alone\n\nPlease:\n- Start on the best line, not on hello\n- Add captions\n- Write {{tag}} in the post\n\nPlease leave out {{avoid}}.', ['Add a link to one clip you love.', 'Five lines of rules are enough.']),
  c('stream-campaign', 'Stream campaign rules', 'Creators', 'Gamepad2', 'Streams and gaming videos', [['name', 'Your channel', 'NightOwlPlays'], ['game', 'The game', 'racing games'], ['days', 'Post within how many days', '2']],
    'Clip funny and close moments from my streams of {{game}}.\n\nWhat I like:\n- Close wins and big fails\n- Funny chat messages\n- Real reactions\n\nPlease:\n- Keep my face and the game on screen\n- Post within {{days}} days of the stream\n- Write {{name}} in the post\n\nNo story spoilers.', ['Say which days you stream.', 'A small limit for one clip keeps money for many clippers.']),
  c('song-campaign', 'Song campaign rules', 'Creators', 'Music', 'A new song or album', [['song', 'Song name', 'Slow Lights'], ['artist', 'Your artist name', 'Mara Lane'], ['part', 'Part of the song to use', 'the first chorus']],
    'Use {{part}} of {{song}} in your clip.\n\nAny style is fine: dance, travel, cooking, a day in your life.\n\nPlease:\n- Let the song start in the first second\n- Write {{song}} by {{artist}} in the post\n- No other music on top\n\nMake it yours. I would love to be surprised.', ['Choose the part people sing along to.', 'Allow many styles. You cannot guess which one will work.']),
  c('business-campaign', 'Talk or course campaign rules', 'Creators', 'BriefcaseBusiness', 'Talks, courses and brands', [['name', 'Your name or brand', 'Bright Desk'], ['topic', 'Main topic', 'saving time at work'], ['tag', 'Your tag', '@brightdesk']],
    'Share one tip about {{topic}} from my talks.\n\nPlease:\n- One tip for each clip\n- Add captions, because many people watch at work\n- Write {{tag}} in the post\n\nPlease do not:\n- Promise results or income\n- Cut a sentence so it means something else\n- Use the {{name}} logo as your profile picture', ['List claims you may not make by law.', 'LinkedIn and Instagram often fit best.']),
  c('kind-no', 'A kind way to say no', 'Creators', 'MessageSquareX', 'When a clip is not right', [['what', 'What is wrong', 'the tag is missing in the post'], ['fix', 'What to do next time', 'add it before you send the link']],
    'Thank you for the clip. I cannot approve this one because {{what}}. Next time, please {{fix}}. I would be happy to see another one from you.', ['Name one thing, not five.', 'Write it soon after the clip arrives.']),
  c('clip-captions', 'Captions for your clips', 'Clippers', 'Captions', 'The words under a clip', [['who', 'Who speaks', 'Sam from The Late Table'], ['topic', 'What it is about', 'quitting a safe job'], ['tag', 'The tag from the rules', '@latetable']],
    '1. {{who}} on {{topic}}. {{tag}}\n\n2. Would you do the same? {{who}} tells the truth about {{topic}}. {{tag}}\n\n3. Nobody talks about this part of {{topic}}. {{tag}}\n\n4. Send this to someone who thinks about {{topic}}. {{tag}}', ['Use the first one if you are not sure.', 'Check the length with the Caption Counter.']),
  c('page-bio', 'Bio for a clip page', 'Clippers', 'UserRound', 'A new page on any app', [['topic', 'Your topic', 'podcast'], ['often', 'How often you post', 'every day'], ['contact', 'How to reach you', 'send me a message']],
    'The best {{topic}} moments in under a minute.\nNew clips {{often}}.\nCreators: {{contact}}.', ['Say the topic in the first three words.', 'Use the same name and picture on every app.']),
  c('ask-for-a-check', 'Ask about a waiting clip', 'Clippers', 'MessageCircleQuestion', 'When a creator is slow', [['campaign', 'Campaign name', 'Clip my podcast stories'], ['link', 'Link to your clip', 'https://'], ['date', 'The day you sent it', 'Monday']],
    'Hello, I sent a clip for the campaign {{campaign}} on {{date}} and it is still waiting.\n\nThe clip: {{link}}\n\nThe post is public and follows the rules on the page. Could you please have a look? Thank you.', ['Wait three days first. The Clipy team sees the clip by then.', 'Send it through the form in the help center.'])
];

export const WORDS = [
  ['1,000 views', 'What the pay is counted in. $3 for 1,000 views means 10,000 views earn $30.'],
  ['Approve', 'When a creator says yes to a clip. The money then belongs to the clipper.'],
  ['Backup code', 'A code you save when you turn on two step login. It gets you in if you lose your phone.'],
  ['Balance', 'Money you earned that has not been paid out yet.'],
  ['Budget', 'All the money a creator puts into a campaign.'],
  ['Campaign', 'An offer from a creator: these are my videos, these are my rules, this is what I pay.'],
  ['Caption', 'The spoken words shown on the video. People also use it for the text under a post.'],
  ['Clip', 'A short part of a longer video.'],
  ['Clipper', 'A person who cuts clips and posts them to earn money.'],
  ['Creator', 'A person or company that makes the long videos.'],
  ['Draft', 'A quick, lower quality version to check a clip.'],
  ['Fee', 'The part Clipy keeps from what a creator pays in.'],
  ['Fewest views', 'The number a clip must reach before it earns anything.'],
  ['Hook', 'The first two seconds of a clip. They decide if people stay.'],
  ['Most one clip can earn', 'A limit on a campaign. It keeps one big clip from using the whole budget.'],
  ['Payout', 'Money we send from your balance to you.'],
  ['Payment code', 'A short code a creator writes on a bank transfer so we can match it.'],
  ['Reel, Short, TikTok', 'Short tall videos on Instagram, YouTube and TikTok.'],
  ['Review', 'When a creator looks at a clip and says yes or no.'],
  ['Shape', 'How wide and tall a clip is: tall, square, portrait or wide.'],
  ['Tag', 'The name of the creator with an @ in front, so people can find them.'],
  ['Token', 'A long secret code that programs use in place of your password.'],
  ['Two step login', 'A password plus a code from your phone.'],
  ['View', 'One time that a person sees a clip in an app.']
];

/* The newest first. Add a new block here when something changes. */
export const CHANGES = [
  ['December 2026', 'Pages for everything', ['Guides for clippers, creators and developers', 'A free course with ten lessons', 'Templates you can fill in and copy', 'A page for each topic, with its open campaigns', 'Safety pages, a word list and this page']],
  ['December 2026', 'A calmer dashboard', ['A short menu that never needs to scroll', 'Each setting has its own page', 'Pages use the whole screen', 'A preview next to every announcement']],
  ['December 2026', 'Safer accounts', ['Two step login with backup codes', 'See where you are logged in and log out other devices', 'Reset a forgotten password by email']],
  ['December 2026', 'Clipy becomes a marketplace', ['Creators post campaigns with a budget', 'Clippers send links and get paid for views', 'Pay by card, PayPal, Razorpay or bank transfer']],
  ['December 2026', 'The first version', ['A clip editor in your browser', 'Tall, square, portrait and wide clips', 'Many clips in one download']]
];

export const PAGES = [
  ['/about', 'About Clipy'], ['/contact', 'Contact'], ['/brand', 'Logo and colors'], ['/status', 'Is Clipy up?'], ['/whats-new', "What's new"],
  ['/accessibility', 'Clipy for everyone'], ['/words', 'Word list'], ['/all-pages', 'All pages']
];
