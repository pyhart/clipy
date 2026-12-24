import {
  Archive,
  Clock,
  Film,
  FolderKanban,
  Gauge,
  Layers,
  Mic,
  MonitorPlay,
  Radio,
  Scissors,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Upload,
  Video,
  Webhook
} from 'lucide-react';

export const MODULES = [
  {
    slug: 'upload',
    name: 'Upload',
    category: 'Capture',
    kind: 'bars',
    Icon: Upload,
    shortDesc: 'Drop video files and probe metadata automatically',
    headline: 'Drop any video and start cutting right away',
    summary: 'Stream source video files directly to workspace storage while FFprobe extracts duration, resolution, frame rate, codec, and audio channels.',
    highlights: [
      { title: 'Drag and drop intake', desc: 'Drop MP4, MOV, WebM, MKV, or AVI files right into Sources or Studio.' },
      { title: 'Automatic FFprobe scan', desc: 'Reads width, height, fps, codec, audio presence, and exact duration.' },
      { title: 'Instant thumbnail', desc: 'Extracts a crisp preview JPEG frame so libraries stay easy to scan.' },
      { title: 'Sample video generator', desc: 'Generate a real test clip with FFmpeg in one click to test workflows.' }
    ],
    specs: [
      { k: 'Accepted formats', v: 'MP4, MOV, WebM, MKV, AVI' },
      { k: 'Max upload size', v: 'Configurable (default 2 GB)' },
      { k: 'Metadata engine', v: 'FFprobe JSON inspection' },
      { k: 'Thumbnail output', v: '640px JPEG frame' }
    ],
    snippet: 'POST /api/sources/upload\nContent-Type: multipart/form-data\n\n-> 201 Created { id, duration, width, height, fps, codec, thumbUrl }'
  },
  {
    slug: 'timeline',
    name: 'Timeline',
    category: 'Edit',
    kind: 'track',
    Icon: SlidersHorizontal,
    shortDesc: 'Interactive ruler with draggable in and out handles',
    headline: 'Scrub long videos with zero lag',
    summary: 'Preview byte-range streamed footage with an interactive timeline ruler, draggable start and end handles, playhead scrubbing, and keyboard bounds.',
    highlights: [
      { title: 'HTTP 206 seeking', desc: 'Jump to any timestamp without downloading the entire source file first.' },
      { title: 'Draggable handles', desc: 'Pull In and Out markers directly on the timeline track.' },
      { title: 'Range playback', desc: 'Playback automatically stops at your Out marker to verify the cut.' },
      { title: 'Keyboard shortcuts', desc: 'Use Space, I, O, and arrow keys for rapid editing.' }
    ],
    specs: [
      { k: 'Streaming protocol', v: 'HTTP 206 byte-range' },
      { k: 'Shortcuts', v: 'Space, I, O, Left, Right' },
      { k: 'Trim step', v: '0.1 second increments' },
      { k: 'Waveform guide', v: 'Visual bar track overlay' }
    ],
    snippet: 'Key I  -> Set In point at current playhead\nKey O  -> Set Out point at current playhead\nSpace  -> Play or pause inside active range'
  },
  {
    slug: 'trim',
    name: 'Trim',
    category: 'Edit',
    kind: 'track',
    Icon: Scissors,
    shortDesc: 'Frame accurate start, end, speed, and fade controls',
    headline: 'Cut cleanly with speed and fade controls',
    summary: 'Dial in exact start and end timestamps, speed video from 0.5x to 2x with pitch-safe audio, add fade in/out transitions, or mute audio in one click.',
    highlights: [
      { title: 'Exact timestamps', desc: 'Type numeric seconds or drag handles directly on the ruler.' },
      { title: 'Speed adjustment', desc: 'Slow down to 0.5x or speed up to 2x using chained atempo filters.' },
      { title: 'Smooth fades', desc: 'Apply matching video and audio fade in/out durations.' },
      { title: 'Draft or render', desc: 'Save ranges as drafts or queue immediately for FFmpeg output.' }
    ],
    specs: [
      { k: 'Speed range', v: '0.5x to 2.0x' },
      { k: 'Fade range', v: '0.0s to 5.0s' },
      { k: 'Audio control', v: 'Include AAC/Opus or mute' },
      { k: 'Edit reuse', v: 'Reload any clip into Studio' }
    ],
    snippet: 'ffmpeg -ss 12.4 -t 18.0 -i source.mp4\n  -vf "fade=t=in:st=0:d=0.4,fade=t=out:st=17.6:d=0.4"\n  -af "afade=t=in:st=0:d=0.4,afade=t=out:st=17.6:d=0.4"\n  clip.mp4'
  },
  {
    slug: 'aspect-presets',
    name: 'Aspect Presets',
    category: 'Render',
    kind: 'grid',
    Icon: Smartphone,
    shortDesc: 'Export in original, 9:16, 1:1, 4:5, or 16:9',
    headline: 'One source, every social ratio',
    summary: 'Reframe widescreen recordings cleanly into vertical 9:16, portrait 4:5, square 1:1, or standard 16:9 outputs with consistent scaling and center crop.',
    highlights: [
      { title: '9:16 Vertical', desc: 'Built for Reels, Shorts, and mobile feeds at 1080x1920.' },
      { title: '4:5 Portrait', desc: 'Optimized feed framing at 1080x1350.' },
      { title: '1:1 Square', desc: 'Balanced square export at 1080x1080.' },
      { title: 'Original ratio', desc: 'Preserve the exact source width and height with zero cropping.' }
    ],
    specs: [
      { k: 'Vertical (9:16)', v: '1080 x 1920' },
      { k: 'Portrait (4:5)', v: '1080 x 1350' },
      { k: 'Square (1:1)', v: '1080 x 1080' },
      { k: 'Landscape (16:9)', v: '1280 x 720' }
    ],
    snippet: 'scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920'
  },
  {
    slug: 'render-queue',
    name: 'Render Queue',
    category: 'Render',
    kind: 'bars',
    Icon: Gauge,
    shortDesc: 'Background FFmpeg jobs with live progress',
    headline: 'Never wait on a blocked browser',
    summary: 'Every clip renders in a managed background FFmpeg worker queue and streams live percentage updates to the browser via Server-Sent Events.',
    highlights: [
      { title: 'Parallel workers', desc: 'Configure how many FFmpeg encodes run simultaneously.' },
      { title: 'Live SSE progress', desc: 'Watch exact percentage bars update without polling.' },
      { title: 'Non-blocking UI', desc: 'Keep trimming and queueing new clips while renders run.' },
      { title: 'One-click retry', desc: 'Re-render completed or failed clips directly from the table.' }
    ],
    specs: [
      { k: 'Concurrency', v: 'Configurable RENDER_CONCURRENCY' },
      { k: 'Transport', v: 'Server-Sent Events (/api/events)' },
      { k: 'States', v: 'Draft, Queued, Rendering, Done, Failed' },
      { k: 'Progress source', v: 'FFmpeg -progress pipe:1' }
    ],
    snippet: 'event: job:progress\ndata: {"jobId":"job_a1f3","clipId":"clip_90bc","progress":64}'
  },
  {
    slug: 'formats',
    name: 'Formats',
    category: 'Render',
    kind: 'grid',
    Icon: Film,
    shortDesc: 'Output MP4, WebM, or looping GIF files',
    headline: 'Choose the right output format every time',
    summary: 'Export universally compatible H.264 MP4 files with faststart headers, lightweight VP9 WebM videos, or crisp looping GIF snippets.',
    highlights: [
      { title: 'H.264 MP4', desc: 'Faststart web playback with broad player and mobile support.' },
      { title: 'VP9 WebM', desc: 'Modern open codec with Opus audio for lightweight web embeds.' },
      { title: 'Looping GIF', desc: 'Clean 12 fps Lanczos-scaled animations for docs and chat.' },
      { title: 'Quality tiers', desc: 'Switch between High, Medium, and Fast draft presets.' }
    ],
    specs: [
      { k: 'MP4', v: 'libx264 + AAC +faststart' },
      { k: 'WebM', v: 'libvpx-vp9 + libopus' },
      { k: 'GIF', v: '12 fps Lanczos loop' },
      { k: 'Quality presets', v: 'CRF 19 / 23 / 28' }
    ],
    snippet: 'quality=high   -> -preset fast -crf 19\nquality=medium -> -preset veryfast -crf 23\nquality=draft  -> -preset ultrafast -crf 28'
  },
  {
    slug: 'bulk-export',
    name: 'Bulk Export',
    category: 'Manage',
    kind: 'grid',
    Icon: Archive,
    shortDesc: 'Select completed clips and download as one ZIP',
    headline: 'Deliver whole batches in a single download',
    summary: 'Use individual checkboxes or select-all in the Clips library to stream completed clips together as one ZIP archive with safe unique filenames.',
    highlights: [
      { title: 'Multi-select bar', desc: 'Shows selected count and enables ZIP, Render, and Delete.' },
      { title: 'Streaming ZIP', desc: 'Uses archiver streaming directly to the HTTP response.' },
      { title: 'Safe filenames', desc: 'Automatically deduplicates clip titles inside the archive.' },
      { title: 'Zero temp clutter', desc: 'Streams files straight from disk without buffering huge zips.' }
    ],
    specs: [
      { k: 'Archive engine', v: 'archiver streaming ZIP' },
      { k: 'Content type', v: 'application/zip' },
      { k: 'Deduplication', v: 'Automatic -2, -3 suffixes' },
      { k: 'Endpoint', v: 'POST /api/clips/bulk-download' }
    ],
    snippet: 'POST /api/clips/bulk-download\n{ "ids": ["clip_01", "clip_02", "clip_03"] }\n\n-> application/zip'
  },
  {
    slug: 'clip-history',
    name: 'Clip History',
    category: 'Manage',
    kind: 'bars',
    Icon: Clock,
    shortDesc: 'Search, filter, preview, edit, or re-render clips',
    headline: 'Every cut tracked and ready to revisit',
    summary: 'Browse your workspace clip library and render job history with live search, status filtering, sorting, inline preview modals, and studio reload.',
    highlights: [
      { title: 'Fast search', desc: 'Filter across clip titles, source names, and editor notes.' },
      { title: 'Status filters', desc: 'Isolate Done, Rendering, Queued, Draft, or Failed items.' },
      { title: 'Inline preview', desc: 'Play completed MP4, WebM, or GIF clips without leaving the page.' },
      { title: 'Job audit log', desc: 'Inspect timestamps, progress, and errors in History.' }
    ],
    specs: [
      { k: 'Sort modes', v: 'Newest, Oldest, Duration, Title' },
      { k: 'Search fields', v: 'Title, source, notes' },
      { k: 'History limit', v: 'Last 100 render jobs' },
      { k: 'Studio link', v: 'Re-open any clip directly' }
    ],
    snippet: 'GET /api/clips?status=done&sort=duration_desc&q=highlight'
  },
  {
    slug: 'workspaces',
    name: 'Workspaces',
    category: 'Manage',
    kind: 'grid',
    Icon: FolderKanban,
    shortDesc: 'Organize shows, clients, and projects separately',
    headline: 'Separate libraries for every show and client',
    summary: 'Create multiple workspaces inside one account, switch from the sidebar in one click, and keep uploads, clips, and history cleanly isolated.',
    highlights: [
      { title: 'Instant switching', desc: 'Change active workspace right from the top of the sidebar.' },
      { title: 'Strict isolation', desc: 'Sources, clips, and render jobs are scoped per workspace.' },
      { title: 'Quick creation', desc: 'Spin up a new workspace for each client or podcast season.' },
      { title: 'Clean deletion', desc: 'Removing a workspace cleans up its database rows and disk files.' }
    ],
    specs: [
      { k: 'Storage engine', v: 'SQLite WAL (node:sqlite)' },
      { k: 'Scoping key', v: 'workspace_id foreign keys' },
      { k: 'Counts', v: 'Live source and clip totals' },
      { k: 'API routes', v: 'GET/POST/PATCH/DELETE /api/workspaces' }
    ],
    snippet: 'POST /api/workspaces/switch\n{ "workspaceId": "ws_client_a" }'
  },
  {
    slug: 'integrations',
    name: 'Integrations',
    category: 'Manage',
    kind: 'bars',
    Icon: Webhook,
    shortDesc: 'Modular webhook and optional WhatsApp hooks',
    headline: 'Extensible automation without core bloat',
    summary: 'Connect future workflows cleanly through Clipy’s modular integration layer, including an optional Baileys or Cloud API WhatsApp adapter disabled by default.',
    highlights: [
      { title: 'Decoupled adapter', desc: 'Core video clipping runs with zero messaging dependencies.' },
      { title: 'Webhook verification', desc: 'Includes HMAC-SHA256 signature verification helper.' },
      { title: 'Per-workspace config', desc: 'Enable or disable hooks independently for each workspace.' },
      { title: 'Extensible base', desc: 'Add custom destinations without rewriting the render queue.' }
    ],
    specs: [
      { k: 'Adapter modes', v: 'Baileys / Cloud API' },
      { k: 'Verification', v: 'HMAC-SHA256 timingSafeEqual' },
      { k: 'Default state', v: 'Disabled by default' },
      { k: 'Config route', v: 'GET/PUT /api/integrations/whatsapp' }
    ],
    snippet: 'verifyMetaWebhookSignature(rawBody, signatureHeader, appSecret)'
  }
];

export const USE_CASES = [
  {
    slug: 'podcasts',
    title: 'Podcasts & shows',
    shortDesc: 'Turn long episodes into crisp vertical and square highlights.',
    Icon: Mic,
    headline: 'Turn long episodes into a week of clips',
    summary: 'Drop full video episodes into a dedicated show workspace, mark standout moments with I and O, convert to 9:16, and download the entire batch together.',
    steps: [
      'Upload the full episode into your show workspace.',
      'Scrub to strong answers and press I and O to bound each clip.',
      'Queue all segments in 9:16 MP4 with gentle audio fade in/out.',
      'Select every completed clip and download one ZIP archive.'
    ],
    presets: [
      { k: 'Aspect ratio', v: '9:16 Vertical' },
      { k: 'Format', v: 'MP4 (H.264)' },
      { k: 'Quality', v: 'High (CRF 19)' },
      { k: 'Typical length', v: '30 to 60 seconds' },
      { k: 'Audio fade', v: '0.4s in / 0.4s out' }
    ],
    relatedModules: ['upload', 'timeline', 'aspect-presets', 'bulk-export']
  },
  {
    slug: 'live-streams',
    title: 'Live streams',
    shortDesc: 'Pull key reactions, plays, and announcements right after broadcast.',
    Icon: Radio,
    headline: 'Capture highlights right after going offline',
    summary: 'Seek straight into multi-hour stream VODs via byte-range streaming, save quick draft ranges as you review, and batch-export vertical cuts or GIF loops.',
    steps: [
      'Upload your recorded VOD to your stream workspace.',
      'Jump through timestamps using byte-range seeking and arrow keys.',
      'Save multiple ranges quickly, then trigger bulk render.',
      'Export MP4 reels and looping GIF reaction clips together.'
    ],
    presets: [
      { k: 'Aspect ratio', v: '9:16 or 1:1' },
      { k: 'Format', v: 'MP4 / GIF' },
      { k: 'Quality', v: 'Medium (CRF 23)' },
      { k: 'Speed', v: '1x' },
      { k: 'Batch export', v: 'Streaming ZIP' }
    ],
    relatedModules: ['timeline', 'render-queue', 'formats', 'bulk-export']
  },
  {
    slug: 'short-form-creators',
    title: 'Short-form creators',
    shortDesc: 'Reframe widescreen footage to 9:16 and export batches quickly.',
    Icon: Smartphone,
    headline: 'Consistent vertical cuts without heavy editors',
    summary: 'Save your preferred aspect ratio, format, and quality defaults in Settings so every clip starts configured for mobile feeds.',
    steps: [
      'Set 9:16 MP4 High as your default export preset in Settings.',
      'Open any source recording and pull handles around the hook.',
      'Queue renders in the background while marking the next cut.',
      'Preview inside the modal and export finished videos.'
    ],
    presets: [
      { k: 'Aspect ratio', v: '9:16 / 4:5' },
      { k: 'Format', v: 'MP4 (faststart)' },
      { k: 'Quality', v: 'High' },
      { k: 'Typical length', v: '15 to 45 seconds' },
      { k: 'Audio', v: 'AAC 128k' }
    ],
    relatedModules: ['aspect-presets', 'trim', 'render-queue', 'clip-history']
  },
  {
    slug: 'product-demos',
    title: 'Product demos',
    shortDesc: 'Cut walkthroughs into clean feature clips for docs and launches.',
    Icon: MonitorPlay,
    headline: 'Crisp feature clips for launches and docs',
    summary: 'Slice long screen recordings into focused, silent MP4, WebM, or looping GIF snippets sized cleanly for documentation and landing pages.',
    steps: [
      'Upload a full screen recording walkthrough.',
      'Mute microphone audio with a single toggle.',
      'Speed up slow transitions to 1.25x or 1.5x.',
      'Export as WebM or looping GIF for instant web embeds.'
    ],
    presets: [
      { k: 'Aspect ratio', v: 'Original / 16:9' },
      { k: 'Format', v: 'WebM or GIF' },
      { k: 'Speed', v: '1.25x to 1.5x' },
      { k: 'Audio', v: 'Muted' },
      { k: 'Typical length', v: '8 to 25 seconds' }
    ],
    relatedModules: ['trim', 'formats', 'clip-history', 'upload']
  },
  {
    slug: 'tutorials-courses',
    title: 'Tutorials & courses',
    shortDesc: 'Break long recordings into focused lessons and GIF snippets.',
    Icon: Layers,
    headline: 'Split long lectures into structured chapters',
    summary: 'Turn continuous recordings into clearly titled, lightweight lessons organized neatly inside a course-specific workspace.',
    steps: [
      'Create a dedicated workspace for the course.',
      'Upload each raw recording session.',
      'Mark start and end points for each lesson module.',
      'Export lightweight MP4 files and download the whole unit as a ZIP.'
    ],
    presets: [
      { k: 'Aspect ratio', v: '16:9 Landscape' },
      { k: 'Format', v: 'MP4 (H.264)' },
      { k: 'Quality', v: 'Medium' },
      { k: 'Audio', v: 'Included' },
      { k: 'Typical length', v: '2 to 8 minutes' }
    ],
    relatedModules: ['workspaces', 'timeline', 'formats', 'bulk-export']
  },
  {
    slug: 'agencies-teams',
    title: 'Agencies & teams',
    shortDesc: 'Keep every client source video and clip set inside its own workspace.',
    Icon: FolderKanban,
    headline: 'Clean client separation at scale',
    summary: 'Organize every client inside an isolated workspace, run parallel FFmpeg renders, and deliver clean ZIP archives with deduplicated filenames.',
    steps: [
      'Spin up one workspace per client account.',
      'Switch between clients instantly from the sidebar.',
      'Batch render campaign variations in the background queue.',
      'Download finalized ZIP deliveries directly from Clips.'
    ],
    presets: [
      { k: 'Workspaces', v: 'Unlimited' },
      { k: 'Aspect ratios', v: 'All presets' },
      { k: 'Queue', v: 'Parallel workers' },
      { k: 'Delivery', v: 'Bulk ZIP archive' },
      { k: 'Integrations', v: 'Optional hooks' }
    ],
    relatedModules: ['workspaces', 'bulk-export', 'render-queue', 'integrations']
  },
  {
    slug: 'interviews-panels',
    title: 'Interviews & panels',
    shortDesc: 'Trim answers cleanly with smooth audio fade in and fade out.',
    Icon: Video,
    headline: 'Polish every answer with smooth transitions',
    summary: 'Isolate standalone Q&A segments from multi-guest conversations and apply subtle video and audio fades so every clip starts and ends cleanly.',
    steps: [
      'Upload the interview recording.',
      'Use keyboard shortcuts to isolate each question and answer.',
      'Add 0.3s to 0.5s fade in and fade out transitions.',
      'Store notes alongside each clip for quick editorial review.'
    ],
    presets: [
      { k: 'Aspect ratio', v: '16:9 or 1:1' },
      { k: 'Format', v: 'MP4 (H.264)' },
      { k: 'Audio fade', v: '0.4s in / out' },
      { k: 'Quality', v: 'High' },
      { k: 'Notes', v: 'Saved per clip' }
    ],
    relatedModules: ['trim', 'timeline', 'clip-history', 'aspect-presets']
  },
  {
    slug: 'social-campaigns',
    title: 'Social campaigns',
    shortDesc: 'Queue multiple exports in parallel and download everything together.',
    Icon: Sparkles,
    headline: 'Batch variations ready for every channel',
    summary: 'Reuse the same source clip range across 9:16, 1:1, 4:5, and 16:9 outputs, render them concurrently, and export one clean campaign bundle.',
    steps: [
      'Load your master campaign video once.',
      'Save one clip per channel ratio you need.',
      'Queue all variations together in parallel.',
      'Download the entire set as one ZIP file.'
    ],
    presets: [
      { k: 'Aspect ratios', v: '9:16, 4:5, 1:1, 16:9' },
      { k: 'Format', v: 'MP4 (H.264)' },
      { k: 'Queue', v: 'Parallel render' },
      { k: 'Quality', v: 'High' },
      { k: 'Export', v: 'Single ZIP bundle' }
    ],
    relatedModules: ['aspect-presets', 'render-queue', 'bulk-export', 'clip-history']
  }
];
