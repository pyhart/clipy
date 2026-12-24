import { BookOpen, Calculator, CircleHelp, Clock3, Code2, DollarSign, Hash, Megaphone, Network, PiggyBank, Scale, Type, Wrench } from 'lucide-react';

const ico = (n) => `/icons/social/${n}.svg`;
const P = (slug, name, noun, length, works, tip, link) => ({ slug, name, noun, icon: ico(slug), length, works, tip, link });
export const PLATFORMS = [
  P('tiktok', 'TikTok', 'TikToks', '15 to 60 seconds', 'Funny, surprising or useful moments', 'Keep faces and words away from the right edge, where the buttons sit.', 'tiktok.com/@you/video/...'),
  P('instagram', 'Instagram', 'Reels', '15 to 90 seconds', 'Quotes, tips and good looking shots', 'Pick a clear cover so the Reel looks good on your page.', 'instagram.com/reel/...'),
  P('youtube', 'YouTube', 'Shorts', '20 to 60 seconds', 'Stories with a clear ending', 'Start with the best part. People decide in two seconds.', 'youtube.com/shorts/...'),
  P('facebook', 'Facebook', 'Reels', '15 to 90 seconds', 'Family, food, sport and feel good clips', 'Many people watch with the sound off, so add captions.', 'facebook.com/reel/...'),
  P('linkedin', 'LinkedIn', 'videos', '30 to 90 seconds', 'Work advice and business stories', 'Keep it to one idea and say it early.', 'linkedin.com/posts/...'),
  P('x', 'X', 'videos', '15 to 45 seconds', 'Hot takes, news and sport', 'Write one line above the clip that makes people want to watch.', 'x.com/you/status/...'),
  P('threads', 'Threads', 'videos', '15 to 60 seconds', 'Quotes and opinions', 'Ask a question. Replies help people see your clip.', 'threads.com/@you/post/...'),
  P('bluesky', 'Bluesky', 'videos', '15 to 60 seconds', 'News, art and tech', 'Use a few clear words so people can find the clip.', 'bsky.app/profile/you/post/...'),
  P('pinterest', 'Pinterest', 'Pins', '6 to 15 seconds', 'Recipes, homes, style and how to', 'Show the finished result in the first second.', 'pinterest.com/pin/...')
];
export const platform = (slug) => PLATFORMS.find((p) => p.slug === slug);

const conv = (from, fromIcon, to, short, moments) => ({ slug: `${from}-to-${to}`.toLowerCase().replace(/ /g, '-'), name: `${from} to ${to}`, from, to, fromIcon, toIcon: ico(to.toLowerCase()), short, moments });
export const CONVERSIONS = [
  conv('YouTube', ico('youtube'), 'TikTok', 'Long videos become TikToks', ['The boldest thing they say', 'A before and after', 'The answer to the title']),
  conv('YouTube', ico('youtube'), 'Instagram', 'Long videos become Reels', ['One tip that makes sense alone', 'The big reveal', 'A quick how to']),
  conv('Twitch', ico('twitch'), 'YouTube', 'Stream moments become Shorts', ['The play and two seconds before it', 'A funny chat message', 'A fail with a good ending']),
  conv('Twitch', ico('twitch'), 'TikTok', 'Stream moments become TikToks', ['A win in the last seconds', 'A funny talk with a friend', 'A rant that ends well']),
  conv('Podcast', null, 'Instagram', 'Episodes become Reels', ['A strong opinion', 'A story with an ending', 'Two people who disagree']),
  conv('Webinar', null, 'LinkedIn', 'Talks become posts', ['A clear answer to one question', 'A number that surprises people', 'The advice at the end'])
];

export const INTEGRATIONS = [
  { slug: 'claude', name: 'Claude', short: 'Find campaigns and cut clips in a chat', img: ico('claude'), chip: 'Claude', lead: 'Clip from',
    steps: [['Start Clipy', 'Run Clipy on your computer and make an account.'], ['Add it to Claude', 'Paste these settings into the Claude Desktop config file.'], ['Just ask', 'Restart Claude, then ask for open campaigns or for a clip.']],
    file: 'claude_desktop_config.json',
    code: `{\n  "mcpServers": {\n    "clipy": {\n      "command": "node",\n      "args": ["/path/to/clipy/scripts/mcp.mjs"],\n      "env": {\n        "CLIPY_URL": "http://localhost:4000",\n        "CLIPY_TOKEN": "your session token"\n      }\n    }\n  }\n}` },
  { slug: 'mcp', name: 'Other AI apps', short: 'Works with any app that supports MCP', Icon: Network, chip: 'your AI', lead: 'Clip from',
    steps: [['Point to the script', 'Use any AI app that can start a local MCP server.'], ['Add two settings', 'CLIPY_URL is the address. CLIPY_TOKEN is your login.'], ['Start asking', 'It can find campaigns, cut clips, send links and show earnings.']],
    file: 'terminal', code: 'CLIPY_URL=http://localhost:4000 \\\nCLIPY_TOKEN=your-session-token \\\nnpm run mcp' },
  { slug: 'rest-api', name: 'Clipy API', short: 'For developers who want to build on it', Icon: Code2, chip: 'your code', lead: 'Use Clipy from',
    steps: [['Log in', 'POST /api/auth/login gives you a token.'], ['Find a campaign', 'GET /api/campaigns lists every open one.'], ['Send a clip', 'Post the link to your clip and check your earnings.']],
    file: 'send-clip.sh', code: `curl -X POST http://localhost:4000/api/campaigns/cmp_123/submissions \\\n  -H "Authorization: Bearer $CLIPY_TOKEN" \\\n  -H "Content-Type: application/json" \\\n  -d '{ "url": "https://www.tiktok.com/@you/video/123" }'` }
];

export const COMPARISONS = [
  { slug: 'hiring-an-editor-vs-clipy', name: 'Hiring an editor', kind: 'One person, paid by the month',
    rows: [['What you pay for', 'Their time', 'Views'], ['How many people help', 'One', 'As many as join'], ['Who posts the clips', 'You', 'The clippers'], ['You check each clip', true, true], ['Same style every time', true, false], ['Set a hard budget', 'You agree on a price', true]],
    them: ['You want one style for everything', 'You need long videos edited', 'You want one person to talk to'], us: ['You want lots of clips on lots of pages', 'You only want to pay for views', 'You want to start small'] },
  { slug: 'paid-ads-vs-clipy', name: 'Paid ads', kind: 'Pay an app to show your video',
    rows: [['What people see', 'An ad', 'A normal post'], ['Who makes the video', 'You', 'Clippers'], ['Pick who sees it', true, false], ['Set a hard budget', true, true], ['Posts stay up after', 'The ad stops', 'As long as the clipper keeps them'], ['How fast it starts', 'Often the same day', 'When clippers join']],
    them: ['You need to reach one exact group', 'You are selling something this week', 'You already have a good ad'], us: ['You want people to know your name', 'You have long videos to clip', 'You want posts that feel real'] },
  { slug: 'doing-it-yourself-vs-clipy', name: 'Doing it yourself', kind: 'You cut and post every clip',
    rows: [['Cost', 'Your time', 'What you choose to pay'], ['Who finds the moments', 'You', 'Clippers'], ['Pages the clips go on', 'Yours', 'Pages of many clippers'], ['Full control of each cut', true, false], ['You check each clip', true, true], ['Works while you sleep', false, true]],
    them: ['You enjoy editing', 'You have more time than money', 'Every cut must be exact'], us: ['You would rather make your next video', 'You want to be on more pages', 'You are fine with other people cutting'] }
];

export const TOOLS = [
  { slug: 'clip-earnings-calculator', name: 'Clip Earnings Calculator', short: 'See what your views could pay', cta: 'Work it out', Icon: DollarSign, wide: true },
  { slug: 'campaign-budget-calculator', name: 'Campaign Budget Calculator', short: 'See how many views your money buys', cta: 'Plan a budget', Icon: PiggyBank },
  { slug: 'caption-counter', name: 'Caption Counter', short: 'Check if your caption fits each app', cta: 'Count a caption', Icon: Type },
  { slug: 'hashtag-formatter', name: 'Hashtag Maker', short: 'Turn plain words into hashtags', cta: 'Make hashtags', Icon: Hash },
  { slug: 'time-converter', name: 'Time Converter', short: 'Turn video time into seconds', cta: 'Convert a time', Icon: Clock3 },
  { slug: 'clip-planner', name: 'Clip Planner', short: 'Split a long video into clips', cta: 'Plan clips', Icon: Calculator, wide: true }
];

export const POSTS = [
  { slug: 'how-clipping-pays', title: 'How do clippers get paid?', tag: 'Clippers', mins: 3, img: '/videos/clip-1.jpg', body: [
    ['You get paid for views', 'A creator sets a price for every 1,000 views. If the price is $3 and your clip gets 50,000 views, you earn $150. More views means more money, up to any limit the creator has set.'],
    ['Check three things first', 'Before you start, look at the pay, the budget that is left and the fewest views you need. A high price is no use if the budget is nearly gone.'],
    ['Not every clip will work', 'Some clips get almost no views, and those earn little or nothing. Post often, watch what works and do more of that.'],
    ['How the money reaches you', 'Add your payment details in Settings. When a creator approves your clip, they see those details and pay you directly. Clipy does not hold the money.']
  ] },
  { slug: 'write-a-good-campaign', title: 'Write a campaign clippers want to join', tag: 'Creators', mins: 3, img: '/videos/clip-2.jpg', body: [
    ['Say what a good clip looks like', 'Name two or three moments you would love to see clipped. Clippers work faster when they can picture the result.'],
    ['Keep the rules short', 'Three clear rules beat twenty. Say what must be there, what to avoid and how to tag you.'],
    ['Pay enough to be noticed', 'Clippers can sort by pay. Look at the other open campaigns before you choose your price.'],
    ['Answer quickly', 'Clippers stay with creators who check clips soon. Try to look every day while your campaign is open.']
  ] },
  { slug: 'find-the-hook', title: 'Find the moment people stop for', tag: 'Clippers', mins: 3, img: '/videos/clip-3.jpg', body: [
    ['Start from the best line', 'Find the line people will repeat. Then go back just far enough for it to make sense. Most weak clips start ten seconds too early.'],
    ['Cut the silence', 'Start right before the first word and stop right after the last one. Empty seconds make people scroll away.'],
    ['Watch it with no sound', 'Play the first two seconds on mute. If nothing makes you curious, start somewhere else.']
  ] },
  { slug: 'weekly-clip-routine', title: 'A simple week for a clipper', tag: 'Clippers', mins: 3, img: '/videos/clip-1.jpg', body: [
    ['Pick two campaigns', 'Choose creators you already like to watch. You will find good moments faster, and it will not feel like work.'],
    ['Mark first, cut later', 'Watch the whole video once and note the good parts. Then cut them all in one go.'],
    ['Post, then send', 'Post each clip on your page and paste the link into Clipy the same day.'],
    ['Look back on Sunday', 'Check which clips got views. Make more like the best one and drop what did not work.']
  ] }
];

export const HELP = [
  { group: 'For clippers', items: [
    ['How do I start earning?', 'Sign up, pick Earn by clipping and open Find campaigns. Choose one, cut a clip, post it on your page and paste the link.'],
    ['How much can I earn?', 'It depends on the pay in the campaign and how many views you get. At $3 for 1,000 views, a clip with 50,000 views earns $150. Views are never promised.'],
    ['Do I need a lot of followers?', 'No. You can start with a new page. You are paid for views on the clip, not for followers.'],
    ['How do I get paid?', 'Add your payment details in Settings. The creator sees them after approving your clip and pays you directly.'],
    ['Why was my clip not accepted?', 'Open My earnings. The reason from the creator is shown next to the clip.'],
    ['Can I use my own editing app?', 'Yes. Use any app you like. Clipy also has a free clip editor.']
  ] },
  { group: 'For creators', items: [
    ['How do I get my videos clipped?', 'Sign up, pick Get my videos clipped and post a campaign. Add a link to your videos, your rules, your pay and your budget.'],
    ['What does it cost?', 'You pay clippers the price you set for every 1,000 views. You choose the total budget and it cannot go over.'],
    ['How are views counted?', 'You open the post and type in the views it shows when you approve the clip. You can update the number until you mark it as paid.'],
    ['How do I pay a clipper?', 'After you approve a clip you see how the clipper wants to be paid. Send the money, then press the button that says you paid.'],
    ['Can I say no to a clip?', 'Yes. You need to give a reason so the clipper can do better next time.'],
    ['Can I change the pay later?', 'You can always raise it. Once clips have come in you cannot lower it.']
  ] },
  { group: 'Clip editor', items: [
    ['Which videos can I upload?', 'Most video files work, such as MP4, MOV, WebM, MKV and AVI. Files can be up to 2 GB.'],
    ['Are there shortcuts?', 'Yes. Space plays and pauses, I marks the start, O marks the end, and the arrow keys move one second.'],
    ['Can I download many clips at once?', 'Yes. Open Finished clips, select the ones you want and download them in one ZIP file.']
  ] },
  { group: 'Account', items: [
    ['Can I be a creator and a clipper?', 'Yes. Change it in Settings at any time. Your campaigns and earnings stay safe.'],
    ['How do I change my password?', 'Open Settings and use the Password box.']
  ] }
];

export const RESOURCES = [
  { to: '/how-it-works', name: 'How it works', short: 'From campaign to payment', Icon: Megaphone },
  { to: '/blog', name: 'Blog', short: 'Tips for clippers and creators', Icon: BookOpen },
  { to: '/tools', name: 'Free tools', short: 'Work out pay, budgets and captions', Icon: Wrench },
  { to: '/help', name: 'Help center', short: 'Answers to common questions', Icon: CircleHelp },
  { to: '/campaigns', name: 'Open campaigns', short: 'See who is paying right now', Icon: DollarSign }
];
export const compareLink = (c) => ({ to: `/compare/${c.slug}`, name: `${c.name} or Clipy`, short: c.kind, Icon: Scale });
