import { BookOpen, Calculator, CircleHelp, Clock3, Code2, Crop, DollarSign, FileVideo, Hash, Network, Scale, Star, Terminal, Type, Wrench } from 'lucide-react';

const ico = (n) => `/icons/social/${n}.svg`;

export const PLATFORMS = [
  { slug: 'tiktok', name: 'TikTok', noun: 'TikToks', icon: ico('tiktok'), ratio: '9:16', size: '1080 x 1920', format: 'MP4', length: '15 to 60 sec', tip: 'Keep faces and captions away from the right edge, where the buttons sit.' },
  { slug: 'instagram', name: 'Instagram', noun: 'Reels', icon: ico('instagram'), ratio: '9:16', size: '1080 x 1920', format: 'MP4', length: '15 to 90 sec', tip: 'Use 4:5 when the clip is meant for the feed instead of Reels.' },
  { slug: 'youtube', name: 'YouTube', noun: 'Shorts', icon: ico('youtube'), ratio: '9:16', size: '1080 x 1920', format: 'MP4', length: 'Up to 3 min', tip: 'Start on the payoff, then loop the last frame into the first.' },
  { slug: 'facebook', name: 'Facebook', noun: 'Reels', icon: ico('facebook'), ratio: '9:16', size: '1080 x 1920', format: 'MP4', length: '15 to 90 sec', tip: 'Many people watch muted, so choose moments that read without sound.' },
  { slug: 'linkedin', name: 'LinkedIn', noun: 'videos', icon: ico('linkedin'), ratio: '4:5', size: '1080 x 1350', format: 'MP4', length: '30 to 90 sec', tip: 'One idea per clip. 4:5 takes more of the feed than widescreen.' },
  { slug: 'x', name: 'X', noun: 'videos', icon: ico('x'), ratio: '1:1', size: '1080 x 1080', format: 'MP4', length: 'Under 2:20', tip: 'Square clips hold up on both phone and desktop timelines.' },
  { slug: 'threads', name: 'Threads', noun: 'videos', icon: ico('threads'), ratio: '9:16', size: '1080 x 1920', format: 'MP4', length: 'Up to 5 min', tip: 'Short reactions and quotes fit the pace of replies.' },
  { slug: 'bluesky', name: 'Bluesky', noun: 'videos', icon: ico('bluesky'), ratio: '16:9', size: '1280 x 720', format: 'MP4', length: 'Under 3 min', tip: 'Use the Medium quality tier to keep the file small.' },
  { slug: 'pinterest', name: 'Pinterest', noun: 'Pins', icon: ico('pinterest'), ratio: '9:16', size: '1080 x 1920', format: 'MP4', length: '6 to 15 sec', tip: 'Show the finished result in the first second.' }
];
export const platform = (slug) => PLATFORMS.find((p) => p.slug === slug);

const conv = (from, fromIcon, to, fromRatio, toRatio, short, moments) => ({
  slug: `${from}-to-${to}`.toLowerCase().replace(/ /g, '-'),
  name: `${from} to ${to}`, from, to, fromIcon, toIcon: ico(to.toLowerCase()), fromRatio, toRatio, short, moments
});
export const CONVERSIONS = [
  conv('YouTube', ico('youtube'), 'TikTok', '16:9', '9:16', 'Long uploads become TikToks', ['The strongest claim in the intro', 'A before and after', 'The answer to the title question']),
  conv('YouTube', ico('youtube'), 'Instagram', '16:9', '9:16', 'Long uploads become Reels', ['A single tip that stands alone', 'The reveal', 'A quick demo']),
  conv('Twitch', ico('twitch'), 'YouTube', '16:9', '9:16', 'Stream moments become Shorts', ['The play and two seconds before it', 'A chat reaction', 'A fail with a clean ending']),
  conv('Twitch', ico('twitch'), 'TikTok', '16:9', '9:16', 'Stream moments become TikToks', ['A win from the final seconds', 'A funny exchange', 'A rant that ends well']),
  conv('Podcast', null, 'Instagram', '16:9', '4:5', 'Episodes become feed clips', ['A quote with a clear point of view', 'A story with an ending', 'A disagreement']),
  conv('Webinar', null, 'LinkedIn', '16:9', '1:1', 'Sessions become posts', ['A chart being explained', 'One question and its answer', 'The closing advice'])
];

const H = '$CLIPY_TOKEN';
export const INTEGRATIONS = [
  {
    slug: 'claude', name: 'Claude', short: 'Cut clips from a Claude chat', img: ico('claude'), chip: 'Claude', lead: 'Clip from',
    steps: [['Start Clipy', 'Run Clipy on your computer and create an account.'], ['Add the server', 'Paste the settings into the Claude Desktop config file.'], ['Ask for a clip', 'Restart Claude Desktop, then name a video and a time range.']],
    file: 'claude_desktop_config.json',
    code: `{\n  "mcpServers": {\n    "clipy": {\n      "command": "node",\n      "args": ["/path/to/clipy/scripts/mcp.mjs"],\n      "env": {\n        "CLIPY_URL": "http://localhost:4000",\n        "CLIPY_TOKEN": "your session token"\n      }\n    }\n  }\n}`
  },
  {
    slug: 'mcp', name: 'Any MCP client', short: 'Give any agent clipping tools', Icon: Network, chip: 'any agent', lead: 'Clip from',
    steps: [['Point at the script', 'Any client that can launch a local MCP server works.'], ['Set two variables', 'CLIPY_URL and CLIPY_TOKEN tell it where to go.'], ['Use the tools', 'list_sources, create_clip, list_clips and get_clip.']],
    file: 'terminal',
    code: `CLIPY_URL=http://localhost:4000 \\\nCLIPY_TOKEN=your-session-token \\\nnpm run mcp`
  },
  {
    slug: 'rest-api', name: 'Clipping API', short: 'Cut, render and export from your code', Icon: Code2, chip: 'your code', lead: 'Clip from',
    steps: [['Log in', 'POST /api/auth/login returns a bearer token.'], ['Create a clip', 'Send a source id with start and end times.'], ['Download it', 'Fetch the file once its status is done.']],
    file: 'create-clip.sh',
    code: `curl -X POST http://localhost:4000/api/clips \\\n  -H "Authorization: Bearer ${H}" \\\n  -H "Content-Type: application/json" \\\n  -d '{\n    "sourceId": "src_123",\n    "startTime": 12.4,\n    "endTime": 46.2,\n    "aspectRatio": "9:16",\n    "renderNow": true\n  }'`
  },
  {
    slug: 'ffmpeg', name: 'FFmpeg', short: 'The render engine under every clip', Icon: Terminal, chip: 'FFmpeg', lead: 'Powered by',
    steps: [['Install FFmpeg', 'Clipy finds it on your PATH.'], ['Check it', 'Run npm run check:ffmpeg to confirm.'], ['Tune it', 'RENDER_CONCURRENCY sets how many clips render at once.']],
    file: '.env',
    code: `FFMPEG_PATH=ffmpeg\nFFPROBE_PATH=ffprobe\nRENDER_CONCURRENCY=2\nMAX_UPLOAD_MB=2048`
  }
];

export const COMPARISONS = [
  {
    slug: 'opus-clip-vs-clipy', name: 'Opus Clip', kind: 'AI clip finder',
    rows: [['Who picks the moment', 'AI suggests clips', 'You mark the range'], ['Where video is processed', 'Their cloud', 'Your own machine or server'], ['Automatic captions', true, false], ['Self hosted', false, true], ['GIF and WebM export', 'MP4 focused', true], ['Bulk ZIP download', 'Varies by plan', true]],
    them: ['You want AI to find the moments for you', 'You need captions burned in', 'You would rather not run any software'],
    us: ['You already know which moments matter', 'Footage has to stay on your own machine', 'You want exact in and out points']
  },
  {
    slug: 'capcut-vs-clipy', name: 'CapCut', kind: 'Full video editor',
    rows: [['Best at', 'Editing one video in depth', 'Cutting many clips from one video'], ['Effects, text and music', true, false], ['Batch render queue', 'Varies by version', true], ['Bulk ZIP download', false, true], ['REST API', false, true], ['Self hosted', false, true]],
    them: ['You add effects, text and music', 'You edit mainly on your phone', 'Every video gets its own look'],
    us: ['You cut the same way every week', 'You export in batches', 'You want to automate it from code']
  },
  {
    slug: 'descript-vs-clipy', name: 'Descript', kind: 'Transcript editor',
    rows: [['How you edit', 'By editing the transcript', 'On a timeline'], ['Transcription', true, false], ['Render queue with live progress', 'Cloud export', true], ['Workspaces per client', true, true], ['Self hosted', false, true], ['Bulk ZIP download', false, true]],
    them: ['You edit talking videos by reading', 'You need a transcript', 'You record inside the same app'],
    us: ['You work from timestamps', 'Your video has little speech', 'You want files on your own disk']
  }
];

export const TOOLS = [
  { slug: 'aspect-ratio-calculator', name: 'Aspect Ratio Calculator', short: 'See what gets cropped before you export', cta: 'Check a crop', Icon: Crop, wide: true },
  { slug: 'file-size-calculator', name: 'File Size Calculator', short: 'Estimate a clip size from its bitrate', cta: 'Estimate a size', Icon: FileVideo },
  { slug: 'timecode-converter', name: 'Timecode Converter', short: 'Timecode, seconds and frames', cta: 'Convert a time', Icon: Clock3 },
  { slug: 'caption-counter', name: 'Caption Counter', short: 'Check a caption against each app limit', cta: 'Count a caption', Icon: Type },
  { slug: 'hashtag-formatter', name: 'Hashtag Formatter', short: 'Turn any word list into clean hashtags', cta: 'Format hashtags', Icon: Hash },
  { slug: 'clip-planner', name: 'Clip Planner', short: 'Split a long video into even segments', cta: 'Plan clips', Icon: Calculator, wide: true }
];

export const POSTS = [
  { slug: 'best-clipping-tools', title: 'How to pick a clipping tool', tag: 'Guides', mins: 4, img: '/videos/clip-1.jpg', body: [
    ['Start with who finds the moment', 'Clipping tools split into two groups. AI tools scan a video and suggest moments. Manual tools give you a fast timeline and leave the choice to you. If you watch your footage anyway, manual is usually quicker, because you never have to review bad suggestions.'],
    ['Count exports, not features', 'If you publish one video a week, a full editor is fine. If one recording turns into ten clips, the time goes into exporting, renaming and downloading. Look for a render queue and a bulk download before you look at effects.'],
    ['Check where the video goes', 'Cloud tools upload your source file. That is slow for long recordings and may not be allowed for client work. A self hosted tool keeps the file on your disk.'],
    ['Where Clipy fits', 'Clipy is a manual, self hosted clipper. It does not find moments for you and it does not write captions. It is built for people who know the moment and want many clean exports from it.']
  ] },
  { slug: 'find-the-hook', title: 'Find the hook before you cut', tag: 'Editing', mins: 3, img: '/videos/clip-2.jpg', body: [
    ['Work backwards from the payoff', 'Find the line people will repeat, then move back to the shortest setup that makes it land. That is your in point. Most weak clips simply start ten seconds too early.'],
    ['Cut on the breath', 'Set the in point just before the first word and the out point right after the last one. Dead air at either end makes a clip feel unfinished, and it breaks the loop.'],
    ['Watch it muted', 'Play the first two seconds with no sound. If nothing on screen makes you curious, try starting on the next shot.']
  ] },
  { slug: 'widescreen-to-vertical', title: 'Turn widescreen into vertical', tag: 'Formats', mins: 3, img: '/videos/clip-3.jpg', body: [
    ['Know what you lose', 'A centered 9:16 crop keeps about a third of a 16:9 frame. One centered person works well. Two people at opposite sides of a table do not.'],
    ['Pick the ratio per shot', 'Use 9:16 for a single speaker, 4:5 for two people close together and 1:1 for screens and slides.'],
    ['Record with the crop in mind', 'Keep the subject in the middle third and leave space above the head. You can then export every ratio from the same take.']
  ] },
  { slug: 'weekly-clip-routine', title: 'A weekly clip routine that lasts', tag: 'Workflow', mins: 4, img: '/videos/clip-1.jpg', body: [
    ['Mark first, export later', 'Go through the whole recording once and save drafts with I and O. Do not stop to polish. Marking and polishing are different jobs, and switching between them is what makes clipping slow.'],
    ['Queue everything together', 'Pick the presets once, send every draft to the render queue and walk away. Clips render in the background.'],
    ['Name for next month', 'Put the show, the episode and the topic in each title. The names carry through to the ZIP, so the files still make sense later.']
  ] }
];

export const HELP = [
  { group: 'Getting started', items: [
    ['Which files can I upload?', 'MP4, MOV, WebM, MKV and AVI. The default limit is 2 GB per file and you can change it with MAX_UPLOAD_MB.'],
    ['Can I try it without a video?', 'Yes. Open Sources and generate a sample video. It is a real file, so every feature works on it.'],
    ['Can I run it on an Android phone?', 'Yes, with Termux. Install Node.js and FFmpeg, then build and start Clipy as described in the README.']
  ] },
  { group: 'Cutting', items: [
    ['What are the keyboard shortcuts?', 'Space plays and pauses, I sets the start, O sets the end, and the arrow keys move by one second.'],
    ['Can I change the speed?', 'Yes, from 0.5x to 2x. Audio keeps its pitch.'],
    ['Why is part of my picture missing?', 'Ratios other than Original crop from the center. Pick Original to keep the full frame.']
  ] },
  { group: 'Rendering', items: [
    ['Can I close the tab while clips render?', 'Yes. Rendering happens on the server, so it carries on without the tab.'],
    ['A render failed. What now?', 'Open History to read the error, then retry the clip. Run npm run check:ffmpeg if every render fails.'],
    ['How do I render more clips at once?', 'Raise RENDER_CONCURRENCY in your .env file and restart Clipy.'],
    ['How do I download many clips together?', 'Open Clips, select the finished ones and download them as one ZIP file.']
  ] },
  { group: 'Account', items: [
    ['How do I keep clients apart?', 'Create one workspace per client. Sources, clips and history never mix between workspaces.'],
    ['How do I change my password?', 'Open Settings inside the app.']
  ] }
];

export const RESOURCES = [
  { to: '/blog', name: 'Blog', short: 'Guides on cutting and formats', Icon: BookOpen },
  { to: '/tools', name: 'Free tools', short: 'Calculators, counters, planners', Icon: Wrench },
  { to: '/help', name: 'Help center', short: 'Setup guides and answers', Icon: CircleHelp },
  { to: '/affiliate', name: 'Affiliate program', short: 'See what referrals could earn', Icon: DollarSign },
  { to: '/blog/best-clipping-tools', name: 'Picking a clipping tool', short: 'What to look for', Icon: Star }
];
export const compareLink = (c) => ({ to: `/compare/${c.slug}`, name: `${c.name} vs Clipy`, short: 'Side by side, feature by feature', Icon: Scale });
