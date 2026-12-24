import { BookOpen, Calculator, CircleHelp, ClipboardList, Clock3, Code2, DollarSign, GraduationCap, Hash, Megaphone, Network, Newspaper, PiggyBank, Scissors, Type, UserRound, Wallet, Wrench } from 'lucide-react';
import { site } from '../editable/site.js';

const usd = (n) => `$${n.toLocaleString('en-US')}`;
/* The fee and the smallest payout come from the admin panel. */
export const feeText = site.feePercent ? `${site.feePercent}% of what you pay in` : 'Nothing right now';
export const feeAnswer = site.feePercent
  ? `Clipy keeps ${site.feePercent}% of each payment a creator makes. You see the exact amount before you pay. The rest goes to clippers.`
  : 'Right now Clipy keeps nothing. Everything a creator pays in goes to clippers.';

const ico = (n) => `/icons/social/${n}.svg`;
const P = (slug, name, length, works, tip, link, copy, good, bad) => ({ slug, name, icon: ico(slug), length, works, tip, link, copy, good, bad });
export const PLATFORMS = [
  P('tiktok', 'TikTok', '15 to 60 seconds', 'Funny, surprising or useful moments', 'Keep faces and words away from the right edge, where the buttons sit.', 'tiktok.com/@you/video/...', 'Open your video, tap the arrow, then tap Copy link.',
    ['Open on the best line', 'Add captions people can read', 'Reply to comments in the first hour'], ['A slow intro', 'Words under the caption area', 'A logo from another app on the video']),
  P('instagram', 'Instagram', '15 to 90 seconds', 'Quotes, tips and good looking shots', 'Pick a clear cover so the Reel looks good on your page.', 'instagram.com/reel/...', 'Open the Reel, tap the paper plane, then tap Copy link.',
    ['Choose the cover yourself', 'Keep the topic of your page clear', 'Use a few hashtags that fit'], ['Blurry video', 'Thirty hashtags at once', 'Posting to Stories only, since they vanish']),
  P('youtube', 'YouTube', '20 to 60 seconds', 'Stories with a clear ending', 'Start with the best part. People decide in two seconds.', 'youtube.com/shorts/...', 'Open the Short, tap Share, then tap Copy link.',
    ['Write a title that says what happens', 'End on the last strong word', 'Post tall videos so they count as Shorts'], ['A long goodbye', 'Titles that promise something else', 'Black bars on the sides']),
  P('facebook', 'Facebook', '15 to 90 seconds', 'Family, food, sport and feel good clips', 'Many people watch with the sound off, so add captions.', 'facebook.com/reel/...', 'Open the Reel, tap Share, then tap Copy link.',
    ['Add captions to every clip', 'Set the post to Public', 'Pick stories anyone can follow'], ['Inside jokes', 'Friends only posts, which creators cannot open', 'Tiny text']),
  P('linkedin', 'LinkedIn', '30 to 90 seconds', 'Work advice and business stories', 'Keep it to one idea and say it early.', 'linkedin.com/posts/...', 'Open the post, tap the three dots, then tap Copy link to post.',
    ['Write what you learned above the clip', 'Pick calm, clear moments', 'Post on a weekday'], ['Loud edits', 'Jokes that need context', 'Selling in the first line']),
  P('x', 'X', '15 to 45 seconds', 'Hot takes, news and sport', 'Write one line above the clip that makes people want to watch.', 'x.com/you/status/...', 'Open the post, tap Share, then tap Copy link.',
    ['Post while people talk about it', 'Say who is speaking', 'Keep it short'], ['Old news', 'Clips that need sound to make sense', 'Changing what someone meant']),
  P('threads', 'Threads', '15 to 60 seconds', 'Quotes and opinions', 'Ask a question. Replies help people see your clip.', 'threads.com/@you/post/...', 'Open the post, tap the paper plane, then tap Copy link.',
    ['Ask what people think', 'Reply to the first answers', 'Use a friendly tone'], ['A clip with no words above it', 'The same line every time', 'Private accounts']),
  P('bluesky', 'Bluesky', '15 to 60 seconds', 'News, art and tech', 'Use a few clear words so people can find the clip.', 'bsky.app/profile/you/post/...', 'Open the post, tap Share, then tap Copy link to post.',
    ['Name the topic in the text', 'Add a description to the video', 'Post in feeds that fit'], ['Too many tags', 'Clips with no context', 'Posting and leaving']),
  P('pinterest', 'Pinterest', '6 to 15 seconds', 'Recipes, homes, style and how to', 'Show the finished result in the first second.', 'pinterest.com/pin/...', 'Open the Pin, tap Share, then tap Copy link.',
    ['Show the result first', 'Write the title people would search for', 'Keep each step on screen'], ['Talking with nothing to see', 'Wide videos', 'Secret boards'])
];
export const platform = (slug) => PLATFORMS.find((p) => p.slug === slug);

const conv = (from, fromIcon, to, short, length, moments) => ({ slug: `${from}-to-${to}`.toLowerCase().replace(/ /g, '-'), name: `${from} to ${to}`, from, to, fromIcon, toIcon: ico(to.toLowerCase()), short, length, moments });
export const CONVERSIONS = [
  conv('YouTube', ico('youtube'), 'TikTok', 'Long videos become TikToks', '15 to 45 seconds', [['The boldest thing they say', 'Start on that sentence. People stay to hear why.'], ['A before and after', 'Show the after for one second, then go back to the start.'], ['The answer to the title', 'The title made people curious once. It will work again.']]),
  conv('YouTube', ico('youtube'), 'Instagram', 'Long videos become Reels', '20 to 60 seconds', [['One tip that makes sense alone', 'If it needs the rest of the video, pick another one.'], ['The big reveal', 'Leave two seconds of waiting before it. No more.'], ['A quick how to', 'Cut out every pause between the steps.']]),
  conv('Twitch', ico('twitch'), 'YouTube', 'Stream moments become Shorts', '15 to 40 seconds', [['The play and two seconds before it', 'People need to see what was at risk.'], ['A funny chat message', 'Keep the message on screen until everyone has read it.'], ['A fail with a good ending', 'The laugh at the end is the reason people share it.']]),
  conv('Twitch', ico('twitch'), 'TikTok', 'Stream moments become TikToks', '10 to 35 seconds', [['A win in the last seconds', 'Start when it looks lost.'], ['A funny talk with a friend', 'Keep both voices clear and cut the game sound down.'], ['A rant that ends well', 'Pick the last thirty seconds, not the first.']]),
  conv('Podcast', null, 'Instagram', 'Episodes become Reels', '30 to 60 seconds', [['A strong opinion', 'Start on the opinion. The reason comes after.'], ['A story with an ending', 'Skip how they met. Start where the trouble starts.'], ['Two people who disagree', 'Show both faces and let each one finish.']]),
  conv('Webinar', null, 'LinkedIn', 'Talks become posts', '30 to 90 seconds', [['A clear answer to one question', 'Put the question on screen as text.'], ['A number that surprises people', 'Show the slide with the number, not the speaker.'], ['The advice at the end', 'Speakers often save the best line for last.']])
];

export const INTEGRATIONS = [
  { slug: 'claude', name: 'Claude', short: 'Find campaigns and cut clips in a chat', img: ico('claude'), chip: 'Claude', lead: 'Clip from', time: 'About 5 minutes', need: 'Claude Desktop and Node.js',
    steps: [['Start Clipy', 'Run Clipy on your computer and make an account.'], ['Add it to Claude', 'Paste these settings into the Claude Desktop config file.'], ['Just ask', 'Restart Claude, then ask for open campaigns or for a clip.']],
    ask: ['Which campaigns pay more than $2?', 'Cut 00:41 to 01:12 from my last video, tall.', 'Send this link to the podcast campaign.', 'How much did I earn this month?'],
    file: 'claude_desktop_config.json',
    code: `{\n  "mcpServers": {\n    "clipy": {\n      "command": "node",\n      "args": ["/path/to/clipy/scripts/mcp.mjs"],\n      "env": {\n        "CLIPY_URL": "http://localhost:4000",\n        "CLIPY_TOKEN": "your session token"\n      }\n    }\n  }\n}` },
  { slug: 'mcp', name: 'Other AI apps', short: 'Works with any app that supports MCP', Icon: Network, chip: 'your AI', lead: 'Clip from', time: 'About 5 minutes', need: 'An app that can start a local MCP server',
    steps: [['Point to the script', 'Use any AI app that can start a local MCP server.'], ['Add two settings', 'CLIPY_URL is the address. CLIPY_TOKEN is your login.'], ['Start asking', 'It can find campaigns, cut clips, send links and show earnings.']],
    ask: ['Show me open campaigns for TikTok.', 'Make three clips from my latest video.', 'Did the creator accept my clip?'],
    file: 'terminal', code: 'CLIPY_URL=http://localhost:4000 \\\nCLIPY_TOKEN=your-session-token \\\nnpm run mcp' },
  { slug: 'rest-api', name: 'Clipy API', short: 'For developers who want to build on it', Icon: Code2, chip: 'your code', lead: 'Use Clipy from', time: 'About 10 minutes', need: 'Anything that can send a web request',
    steps: [['Log in', 'POST /api/auth/login gives you a token.'], ['Find a campaign', 'GET /api/campaigns lists every open one.'], ['Send a clip', 'Post the link to your clip and check your earnings.']],
    calls: [['GET', '/api/campaigns', 'Every open campaign. No login needed.'], ['POST', '/api/campaigns/:id/submissions', 'Send the link to a clip.'], ['GET', '/api/my/submissions', 'Your clips, earnings and payouts.'], ['POST', '/api/my/payouts', 'Ask for your money.'], ['GET', '/api/notifications', 'What happened since you last looked.']],
    file: 'send-clip.sh', code: `curl -X POST http://localhost:4000/api/campaigns/cmp_123/submissions \\\n  -H "Authorization: Bearer $CLIPY_TOKEN" \\\n  -H "Content-Type: application/json" \\\n  -d '{ "url": "https://www.tiktok.com/@you/video/123" }'` }
];

export const COMPARISONS = [
  { slug: 'hiring-an-editor-vs-clipy', name: 'Hiring an editor', kind: 'One person, paid by the month',
    truth: 'An editor learns your style and gets better every month. Clippers bring many styles and many pages. Some creators use both: an editor for the main channel, clippers for everything else.',
    rows: [['What you pay for', 'Their time', 'Views'], ['How many people help', 'One', 'As many as join'], ['Who posts the clips', 'You', 'The clippers'], ['You check each clip', true, true], ['Same style every time', true, false], ['Set a hard budget', 'You agree on a price', true]],
    them: ['You want one style for everything', 'You need long videos edited', 'You want one person to talk to'], us: ['You want lots of clips on lots of pages', 'You only want to pay for views', 'You want to start small'] },
  { slug: 'paid-ads-vs-clipy', name: 'Paid ads', kind: 'Pay an app to show your video',
    truth: 'Ads are the better pick when you must reach one exact group by Friday. Clips are the better pick when you want people to find you, like you and come back.',
    rows: [['What people see', 'An ad', 'A normal post'], ['Who makes the video', 'You', 'Clippers'], ['Pick who sees it', true, false], ['Set a hard budget', true, true], ['Posts stay up after', 'The ad stops', 'As long as the clipper keeps them'], ['How fast it starts', 'Often the same day', 'When clippers join']],
    them: ['You need to reach one exact group', 'You are selling something this week', 'You already have a good ad'], us: ['You want people to know your name', 'You have long videos to clip', 'You want posts that feel real'] },
  { slug: 'doing-it-yourself-vs-clipy', name: 'Doing it yourself', kind: 'You cut and post every clip',
    truth: 'Nobody knows your videos like you do. If you enjoy cutting and have the hours, keep doing it. Clippers help when the hours run out.',
    rows: [['Cost', 'Your time', 'What you choose to pay'], ['Who finds the moments', 'You', 'Clippers'], ['Pages the clips go on', 'Yours', 'Pages of many clippers'], ['Full control of each cut', true, false], ['You check each clip', true, true], ['Works while you sleep', false, true]],
    them: ['You enjoy editing', 'You have more time than money', 'Every cut must be exact'], us: ['You would rather make your next video', 'You want to be on more pages', 'You are fine with other people cutting'] }
];
/* One table for the main compare page. Columns: Clipy, editor, ads, yourself. */
export const MATRIX = [
  ['You pay for', 'Views', 'Hours', 'Being shown', 'Nothing'],
  ['Your work', 'Say yes or no', 'Give feedback', 'Make the ad', 'Everything'],
  ['Pages it goes on', 'Many', 'Yours', 'None', 'Yours'],
  ['Hard budget', true, false, true, true],
  ['You control each cut', false, true, true, true],
  ['You pick who sees it', false, false, true, false]
];
/* What matters most to you? Each answer points to the better choice. Empty means Clipy. */
export const QUIZ = [['I want many pages to post me', ''], ['I want one steady style', 'hiring-an-editor-vs-clipy'], ['I must reach one exact group', 'paid-ads-vs-clipy'], ['I have time and like editing', 'doing-it-yourself-vs-clipy']];

export const TOOLS = [
  { slug: 'clip-earnings-calculator', name: 'Clip Earnings Calculator', short: 'See what your views could pay', cta: 'Work it out', Icon: DollarSign,
    how: ['Type the views you think one clip will get.', 'Copy the pay from the campaign.', 'Add the most one clip can earn, if the campaign has a limit.'], example: '50,000 views at $3 for 1,000 views pays $150.', note: 'Be careful with your guess. Most clips get fewer views than the best one. Use a normal clip, not your luckiest.' },
  { slug: 'campaign-budget-calculator', name: 'Campaign Budget Calculator', short: 'See how many views your money buys', cta: 'Plan a budget', Icon: PiggyBank,
    how: ['Type how much you want to spend.', 'Choose what you pay for 1,000 views.', 'Guess how many views one clip gets.'], example: '$500 at $4 for 1,000 views buys 125,000 views.', note: 'You only pay for clips you approve. Money you do not use comes back when the campaign ends.' },
  { slug: 'caption-counter', name: 'Caption Counter', short: 'Check if your caption fits each app', cta: 'Count a caption', Icon: Type,
    how: ['Paste your caption.', 'Look for red bars. Those apps will cut it off.', 'Shorten it until every app you use is blue.'], example: 'A 300 letter caption fits Instagram and Threads, but is too long for X.', note: 'Put the important words first. Most apps hide the rest behind a More button.' },
  { slug: 'hashtag-formatter', name: 'Hashtag Maker', short: 'Turn plain words into hashtags', cta: 'Make hashtags', Icon: Hash,
    how: ['Write words the way you say them.', 'Split them with commas or new lines.', 'Copy the hashtags into your post.'], example: 'behind the scenes becomes #behindTheScenes', note: 'Three to five tags that fit are better than thirty that do not.' },
  { slug: 'time-converter', name: 'Time Converter', short: 'Turn video time into seconds', cta: 'Convert a time', Icon: Clock3,
    how: ['Copy the time from your video player.', 'Pick the frames per second of the video.', 'Use the result in your editor.'], example: '1:23 is 83 seconds, or frame 2,490 at 30 frames per second.', note: 'Not sure about the frames? Most phone and web videos use 30.' },
  { slug: 'clip-planner', name: 'Clip Planner', short: 'Split a long video into clips', cta: 'Plan clips', Icon: Calculator,
    how: ['Type how long the video is.', 'Choose how long each clip should be.', 'Copy the list and use it while you watch.'], example: 'A 30 minute video holds 40 clips of 45 seconds.', note: 'This is a map, not a rule. Skip the boring parts and keep the ones that made you smile.' }
];

const post = (slug, title, tag, mins, n, intro, body, take) => ({ slug, title, tag, mins, img: `/videos/clip-${n}.jpg`, intro, body, take });
export const POSTS = [
  post('how-clipping-pays', 'How do clippers get paid?', 'Money', 3, 1, 'You post a clip, people watch it, and you are paid for the views. Here is every step the money takes.', [
    ['You get paid for views', 'A creator sets a price for every 1,000 views. If the price is $3 and your clip gets 50,000 views, you earn $150. More views means more money, up to any limit the creator has set.'],
    ['The money is there before you start', 'A creator pays Clipy before the campaign opens. So when you see an open campaign, the budget on the page has already been paid.'],
    ['Check three things first', ['The pay for 1,000 views', 'The budget that is left', 'The fewest views you need before a clip earns']],
    ['Not every clip will work', 'Some clips get almost no views, and those earn little or nothing. Post often, watch what works and do more of that.'],
    ['How the money reaches you', `When a creator approves your clip, the money is added to your balance. From ${usd(site.minPayout)} you can ask for a payout, and Clipy sends it the way you chose in Settings.`]
  ], 'Look at the pay, the budget left and the fewest views before you cut anything.'),
  post('write-a-good-campaign', 'Write a campaign clippers want to join', 'Creators', 4, 2, 'Clippers choose where to spend their evening. A clear campaign makes that choice easy.', [
    ['Say what a good clip looks like', 'Name two or three moments you would love to see clipped. Clippers work faster when they can picture the result.'],
    ['Keep the rules short', ['What must be there, such as your name or a tag', 'What to avoid, such as private topics or old music', 'Where to post it']],
    ['Give an example', 'Paste a link to one clip you like. One link explains more than a page of rules.'],
    ['Pay enough to be noticed', 'Clippers can sort by pay. Look at the other open campaigns before you choose your price. You can raise it later, but you cannot lower it once clips arrive.'],
    ['Answer quickly', 'Clippers stay with creators who check clips soon. Try to look every day while your campaign is open.']
  ], 'Three clear rules, one example and a quick answer beat a long list.'),
  post('find-the-hook', 'Find the moment people stop for', 'Clipping', 4, 3, 'The first two seconds decide everything. This is how to find them in an hour of video.', [
    ['Start from the best line', 'Find the line people will repeat. Then go back just far enough for it to make sense. Most weak clips start ten seconds too early.'],
    ['Listen for these signs', ['Someone laughs or goes quiet', 'A sentence starts with "Nobody tells you" or "The truth is"', 'A number that sounds too big or too small', 'Two people talk at the same time']],
    ['Cut the silence', 'Start right before the first word and stop right after the last one. Empty seconds make people scroll away.'],
    ['Watch it with no sound', 'Play the first two seconds on mute. If nothing makes you curious, start somewhere else.']
  ], 'If the first two seconds work on mute, you have a clip.'),
  post('weekly-clip-routine', 'A simple week for a clipper', 'Clipping', 3, 1, 'Clipping works best as a small habit. This plan needs about an hour on most days.', [
    ['Monday: pick two campaigns', 'Choose creators you already like to watch. You will find good moments faster, and it will not feel like work.'],
    ['Tuesday: mark, do not cut', 'Watch the whole video once and write down the times of the good parts. Then stop.'],
    ['Wednesday and Thursday: cut and post', 'Cut everything you marked. Post one or two a day so you can see how each one does.'],
    ['Friday: send the links', 'Paste each link in its campaign. Check that every post is public first.'],
    ['Sunday: look back', 'Check which clips got views. Make more like the best one and drop what did not work.']
  ], 'Watch once, mark everything, then cut in one go.'),
  post('start-a-clip-page', 'Start a clip page from zero', 'Clipping', 4, 2, 'You do not need followers to earn. You do need a page that makes sense to a stranger.', [
    ['Pick one topic', 'A page about football clips grows faster than a page about everything. The app learns who to show it to, and so do people.'],
    ['Set it up in ten minutes', ['A name that says the topic', 'A simple picture people can see at a small size', 'One line that says what you post', 'A public account, so creators can open your links']],
    ['Post before you judge', 'Give it twenty clips before you decide if the page works. The first few are practice for you and for the app.'],
    ['Stay honest', 'Post on your own accounts and never buy views. Creators look at each post before they approve it, and fake views are easy to spot.']
  ], 'One topic, a public account and twenty clips before you judge.'),
  post('set-the-right-price', 'How much should you pay for 1,000 views?', 'Creators', 4, 3, 'There is no perfect number. There is a simple way to find yours.', [
    ['Start from what a view is worth', 'Ask what you would pay for a stranger to see your best moment. If you sell something, look at what one new customer brings you.'],
    ['Look around first', 'Open the campaigns page and sort by best pay. If you are far below the others, good clippers will skip you.'],
    ['Start small', 'Run a small budget for two weeks. You learn which clips work before you spend more.'],
    ['Use the two safety limits', ['Most one clip can earn: stops one huge clip from using all the money', 'Fewest views: you do not pay for clips almost nobody saw']],
    ['Raise it when it works', 'You can always raise the pay or add money. Lowering the pay is blocked once clips arrive, because clippers already did the work.']
  ], 'Test with a small budget, set both limits, then raise what works.'),
  post('captions-that-help', 'Captions that keep people watching', 'Clipping', 3, 1, 'Many people watch without sound. Good captions are the difference between a view and a scroll.', [
    ['Make them easy to read', ['Two lines at most', 'Large letters with a dark edge', 'In the middle third of the screen, away from buttons']],
    ['Show words when they are said', 'If the caption gives away the joke early, nobody waits for it. Match the words to the voice.'],
    ['Check names and numbers', 'Automatic captions often get names wrong. Creators notice. Read the whole caption once before you post.'],
    ['Write the post text too', 'The words above or below the video help people find it. Say who is speaking and what it is about in one line.']
  ], 'Big, short, on time and checked once by a person.'),
  post('why-clips-get-a-no', 'Why creators say no to a clip', 'Clipping', 3, 2, 'A no always comes with a reason. These are the common ones, and how to avoid them.', [
    ['The rules were missed', 'A forgotten tag or the wrong app is the easiest no to avoid. Read the campaign again right before you post.'],
    ['The meaning changed', 'Cutting out half a sentence can make someone say the opposite. If a clip needs a warning, do not post it.'],
    ['The post cannot be opened', ['The account is private', 'The post was deleted', 'The link goes to a page and not to the clip']],
    ['The views look wrong', 'If a clip has many views and no likes or comments, a creator will ask questions. Real views come with real people.'],
    ['What to do next', 'Read the reason in My earnings, fix it in the next clip and move on. One no does not count against you.']
  ], 'Read the rules twice, keep the meaning and keep the post public.'),
  post('clip-a-podcast', 'How to clip a two hour podcast in one evening', 'Clipping', 4, 1, 'You do not have to hear every minute twice. This order saves you half the time.', [
    ['Read before you listen', 'Look at the title, the guest and the chapters. Mark the chapters that promise a story. Start there and leave the ads for last.'],
    ['Listen once at 1.5x', 'Do something else with your hands, such as the dishes. When you stop what you are doing to listen, write down the time.'],
    ['Pick only the best six', ['Can a stranger follow it?', 'Does it end on a strong word?', 'Would you send it to a friend?']],
    ['Cut all six, then rest', 'Cut them in one go and look at them again an hour later. Two of the six will feel weak by then. Drop those.'],
    ['Post them on different days', 'Four good clips cover most of a week. Start with the best one, because it brings people to the others.']
  ], 'Listen once, write down times, cut six and keep four.'),
  post('first-campaign-mistakes', 'Seven mistakes in a first campaign', 'Creators', 4, 2, 'Most first campaigns are slow for the same reasons. All of them are easy to fix.', [
    ['The link is hard to use', 'A page with 400 videos scares people. Link to a playlist with your ten best ones.'],
    ['The rules are too long', 'If the rules need scrolling, clippers move on. Keep what would make you say no and delete the rest.'],
    ['The pay is far below the others', 'Sort the open campaigns by best pay before you choose. You can raise yours at any time.'],
    ['The budget is gone after one clip', 'Set the most one clip can earn. A tenth of the budget is a fair start.'],
    ['Only one app is allowed', 'Many clippers are strong on one app only. Open at least two.'],
    ['Nobody answers', 'Clips that wait for days tell people to go somewhere else. Ten minutes a day is enough.'],
    ['It ends too soon', 'Give it two weeks. The first clips teach people what you like, and the later ones are better.']
  ], 'A short list of good videos, short rules, fair pay and a quick answer.'),
  post('clip-length', 'How long should a clip be?', 'Clipping', 3, 3, 'As long as it stays good, and not one second more. Here is how to find that point.', [
    ['Start from the moment', 'Do not pick a length first. Find where the moment starts and ends, then look at the clock.'],
    ['What usually works', ['A joke: 10 to 25 seconds', 'A tip: 20 to 45 seconds', 'A story: 40 to 75 seconds', 'A song: 10 to 30 seconds']],
    ['Why short clips have an edge', 'People watch a short clip to the end, and some watch it twice. Apps notice both.'],
    ['When long is better', 'A story that keeps getting better can run past a minute. If you never want to skip while you watch it, others will stay too.'],
    ['Test it', 'Make one long and one short cut of the same moment. Post them a week apart and compare.']
  ], 'Cut until it hurts, then stop.'),
  post('work-with-one-creator', 'Why clippers do better with a few creators', 'Money', 3, 1, 'Jumping between ten campaigns feels busy. Staying with two or three usually pays more.', [
    ['You get faster', 'After five videos you know when the good parts come. A clip that took an hour now takes twenty minutes.'],
    ['You get fewer noes', 'You learn what the creator likes, and they learn that they can trust you.'],
    ['Your page makes sense', 'People follow a page that is about something. Three creators on one topic beat ten on ten topics.'],
    ['How to choose them', ['You like to watch them', 'They post new videos every week', 'They answer clips within a day or two', 'There is money left in the budget']],
    ['Keep one door open', 'Campaigns end. Try one new creator each month so you never start from zero.']
  ], 'Two or three creators you enjoy, on one topic.'),
  post('budget-for-small-creators', 'What a small budget can do', 'Creators', 3, 3, 'You do not need thousands to start. You need a clear goal and one good video.', [
    ['Choose one goal', 'More people on your channel, more listeners or more names on your list. With a small budget, pick one.'],
    ['Pick your best video', 'Do not spread the money over everything. Offer the video people already liked the most.'],
    ['Do the math first', 'Take off the fee, then divide what is left by your pay. $90 at $3 for 1,000 views buys 30,000 views.'],
    ['Use both limits', 'Set the fewest views so tiny clips do not add up, and the most one clip can earn so ten people can win, not one.'],
    ['Learn, then grow', 'Look at the three best clips. What do they share? Put that into the rules of your next campaign.']
  ], 'One goal, one video and both limits.'),
  post('stay-safe-as-a-clipper', 'Stay safe when you earn online', 'Money', 3, 2, 'Where people earn money, others try to take it. A few habits keep you out of trouble.', [
    ['You never pay to get paid', 'No honest site asks for a fee, a gift card or a deposit before a payout. If someone does, stop.'],
    ['Keep it inside Clipy', 'If a person offers more money for a deal outside, nobody can help you when they disappear.'],
    ['Lock your account', ['Use a password you use nowhere else', 'Turn on two step login', 'Log out on shared computers']],
    ['Look after your pages', 'Your pages are how you earn. Turn on two step login there too, and never give someone else the login.'],
    ['Write down what you earn', 'A simple list with the date, the campaign and the amount saves you a bad week at tax time.']
  ], 'Never pay to get paid, and never share a code.')
];

export const HELP = [
  { id: 'clippers', group: 'For clippers', Icon: DollarSign, items: [
    ['How do I start earning?', 'Sign up, pick Earn by clipping and open Find campaigns. Choose one, cut a clip, post it on your page and paste the link.'],
    ['How much can I earn?', 'It depends on the pay in the campaign and how many views you get. At $3 for 1,000 views, a clip with 50,000 views earns $150. Views are never promised.'],
    ['Do I need a lot of followers?', 'No. You can start with a new page. You are paid for views on the clip, not for followers.'],
    ['Why was my clip not accepted?', 'Open My earnings. The reason from the creator is shown next to the clip.'],
    ['What if the creator never answers?', 'If a clip waits for more than three days, the Clipy team sees it and can check the clip instead.'],
    ['Can I use my own editing app?', 'Yes. Use any app you like. Clipy also has a free clip editor.'],
    ['Can I send the same clip twice?', 'Each post can be sent once. If you put the same clip on two apps and the campaign takes both, send both links.']
  ] },
  { id: 'creators', group: 'For creators', Icon: Megaphone, items: [
    ['How do I get my videos clipped?', 'Sign up, pick Get my videos clipped and post a campaign. Add a link to your videos, your rules, your pay and your budget. Pay the budget and the campaign opens.'],
    ['How are views counted?', 'You open the post and type in the views it shows when you approve the clip. If the clip grows, you can raise the number later.'],
    ['Can I say no to a clip?', 'Yes. You need to give a reason so the clipper can do better next time. You cannot say no after you approved it.'],
    ['Can I change the pay later?', 'You can always raise it. Once clips have come in you cannot lower it.'],
    ['Can I pause my campaign?', 'Yes. Open it and press Pause. Clips that are already sent still wait for your answer.']
  ] },
  { id: 'money', group: 'Money', Icon: Wallet, items: [
    ['How do I pay for a campaign?', 'After you post it you see the ways to pay and a short code. Send the money with that code. When it arrives, your campaign opens and you get a message.'],
    ['What does Clipy keep?', feeAnswer],
    ['How do clippers get their money?', `Approved clips add to your balance. From ${usd(site.minPayout)} you can press Get paid. Clipy sends the money the way you wrote in Settings.`],
    ['Do creators pay clippers themselves?', 'No. Creators pay Clipy, and Clipy pays clippers. Nobody has to share payment details with a stranger.'],
    ['What happens to money I do not use?', 'End the campaign and answer every clip that is waiting. Clipy then sends the rest of the budget back to you.'],
    ['Where do I change how I get paid?', 'Open Settings, then How you get paid. A payout you already asked for still goes to the old details.']
  ] },
  { id: 'editor', group: 'Clip editor', Icon: Scissors, items: [
    ['Which videos can I upload?', 'Most video files work, such as MP4, MOV, WebM, MKV and AVI. Files can be up to 2 GB.'],
    ['Are there shortcuts?', 'Yes. Space plays and pauses, I marks the start, O marks the end, and the arrow keys move one second.'],
    ['Can I download many clips at once?', 'Yes. Open Finished clips, select the ones you want and download them in one ZIP file.'],
    ['Do clips have a watermark?', 'No. The file is yours to post.']
  ] },
  { id: 'account', group: 'Account', Icon: UserRound, items: [
    ['Can I be a creator and a clipper?', 'Yes. Change it in Settings, Profile at any time. Your campaigns and earnings stay safe.'],
    ['How do I change my password?', 'Open Settings, then Email and password.'],
    ['I forgot my password. What now?', 'Press Forgot password? on the log in page. We email you a link that works for one hour. If no email comes, write to us below.'],
    ['Why does it say too many tries?', 'After ten wrong passwords we stop for 15 minutes. This keeps other people out of your account.']
  ] }
];

export const RESOURCES = [
  { to: '/docs', name: 'Guides', short: 'Every screen, step by step', Icon: BookOpen },
  { to: '/learn', name: 'Free course', short: 'Learn to clip in ten lessons', Icon: GraduationCap },
  { to: '/templates', name: 'Templates', short: 'Fill in, copy, done', Icon: ClipboardList },
  { to: '/tools', name: 'Free tools', short: 'Work out pay, budgets and captions', Icon: Wrench },
  { to: '/blog', name: 'Blog', short: 'Short reads for better clips', Icon: Newspaper },
  { to: '/help', name: 'Help center', short: 'Answers to common questions', Icon: CircleHelp }
];
