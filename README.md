# Clipy

Clipy is a full-stack video clipping platform with a PostOnce-inspired landing experience, smooth Lenis inertia scrolling, Framer Motion interactions, interactive timeline editing, background FFmpeg rendering, multi-workspace isolation, and streaming bulk ZIP exports.

## Features

- **Landing Experience & Dedicated Pages**
  - Sticky promo bar with live countdown timer and floating frosted pill navbar with animated mega-menus.
  - Royal blue hero with cursor-driven and scroll-driven spring parallax (moves only when interacting, rests still when idle), border-beam shine CTAs with hover text swap, and soft gradient fade into the workflow card.
  - Overlapping 7-tab workflow showcase (`Reels`, `Shorts`, `Podcasts`, `Streams`, `Long videos`, `GIF loops`, `Bulk ZIP`) with animated SVG Bezier connectors and `layoutId` spring pill transitions.
  - Constrained infinite brand marquee strip with real SVG icons from `dheereshag/coloured-icons`.
  - Scroll-drawn interactive SVG area chart with hover scrubbing, CountUp KPIs, fanned preview cards, and spring-tracked horizontal ruler scrubber.
  - Standalone routes for every module (`/modules/:slug`), every use case (`/use-cases/:slug`), `/how-it-works`, and `/pricing`.
- **Clipping Platform & Workspace (`/app`)**
  - User authentication (signup, login, logout, profile defaults, password change) using `crypto.scrypt` and HTTP-only session cookies + Bearer tokens.
  - Multi-workspace switching with isolated sources, clips, and render history stored in SQLite WAL (`node:sqlite`, zero native C++ build tools required).
  - Source video upload with drag and drop, automatic FFprobe metadata probing, thumbnail extraction, and one-click sample video generation.
  - Interactive Clip Studio with byte-range video preview, draggable in/out handles, keyboard shortcuts (`Space`, `I`, `O`, `ArrowLeft`, `ArrowRight`), aspect ratio presets (`original`, `9:16`, `4:5`, `1:1`, `16:9`), output formats (`mp4`, `webm`, `gif`), quality tiers, speed (`0.5x` to `2x`), audio mute, and fade in/out.
  - Asynchronous background FFmpeg render queue streaming live progress over Server-Sent Events (SSE).
  - Clip library and render history with search, filter, sort, inline preview modal, individual download, bulk render/delete, and streaming bulk ZIP download.
  - Optional modular WhatsApp webhook/Baileys adapter interface (`server/integrations/whatsapp.js`), disabled by default.

## Tech Stack

- **Frontend**: React 19, Vite 6, React Router 7, Framer Motion, Lenis, Lucide React
- **Backend**: Node.js 22+, Express 5, built-in `node:sqlite` (WAL mode), Multer, Archiver
- **Media Processing**: FFmpeg and FFprobe (child process queue with `-progress pipe:1`)

## Project Structure

```text
clipy/
  public/
    fonts/               # Local variable Inter and Source Serif 4 fonts
    icons/social/        # Coloured social media SVGs (MIT)
    img/                 # Local avatar and backdrop images
    videos/              # Looping vertical preview clips
    _redirects           # SPA fallback rules for Cloudflare Pages / Netlify
  scripts/
    dev.mjs              # Cross-platform dev launcher (API + Vite)
    check-ffmpeg.mjs     # FFmpeg/FFprobe detection helper
    mcp.mjs              # MCP server for Claude and other AI clients
  server/
    config.js            # Env loading and storage directories
    db.js                # SQLite WAL schema and helpers
    auth.js              # scrypt hashing and session middleware
    index.js             # Express API and static production server
    integrations/
      whatsapp.js        # Optional decoupled WhatsApp adapter
    services/
      events.js          # SSE broadcaster
      ffmpeg.js          # FFmpeg probe, thumbnail, and render engine
      queue.js           # Background render worker queue
  src/
    components/          # PublicLayout, PageKit, Hero, Workflow, AppShell, Motion
    context/             # AuthContext, ToastContext
    data/                # catalog.js (features, customers), site.js (all other public pages)
    lib/                 # API client, formatters, theme helper
    pages/               # Home, ProductPages, ResourcePages, ToolViews, Pricing, Auth, App pages
    styles/              # tokens.css, home.css, pages.css, postonce.css, app.css, clipy-site.css
```

## Requirements

- **Node.js 22.5 or newer** (required for built-in `node:sqlite`)
- **FFmpeg and FFprobe** installed and available on `PATH` (or configured via `FFMPEG_PATH` / `FFPROBE_PATH`)

Verify FFmpeg detection after installing dependencies:

```bash
npm run check:ffmpeg
```

## Run Locally

### Windows PowerShell

```powershell
git clone https://github.com/pyhart/clipy.git
cd clipy
Copy-Item .env.example .env
npm install
npm run dev
```

### Linux and macOS

```bash
git clone https://github.com/pyhart/clipy.git
cd clipy
cp .env.example .env
npm install
npm run dev
```

### Android Termux

```bash
pkg update && pkg install nodejs-lts ffmpeg git
git clone https://github.com/pyhart/clipy.git
cd clipy
cp .env.example .env
npm install
npm run build
npm start
```

### Local URLs

- **Development (`npm run dev`)**:
  - Frontend (Vite): `http://localhost:5173`
  - Backend API: `http://localhost:4000` (proxied automatically by Vite on `/api`)
- **Production (`npm run build && npm start`)**:
  - Unified app + API: `http://localhost:4000`

## Environment Variables

Copy `.env.example` to `.env` and adjust as needed:

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `4000` | HTTP server port for API and production static files |
| `HOST` | `0.0.0.0` | Bind address (`0.0.0.0` allows LAN and Termux access) |
| `DATA_DIR` | `./data` | Storage folder for SQLite DB, uploads, rendered clips, and thumbnails |
| `FFMPEG_PATH` | `ffmpeg` | Custom path to `ffmpeg` binary |
| `FFPROBE_PATH` | `ffprobe` | Custom path to `ffprobe` binary |
| `MAX_UPLOAD_MB` | `2048` | Maximum video upload size in MB |
| `RENDER_CONCURRENCY` | `2` | Number of simultaneous FFmpeg render jobs |
| `SESSION_DAYS` | `30` | Session cookie/token lifetime in days |
| `WHATSAPP_ENABLED` | `false` | Optional WhatsApp adapter toggle |
| `WHATSAPP_VERIFY_TOKEN` | empty | Optional webhook verification token |

## Deployment

### Important Note About FFmpeg and SQLite

Clipy has two parts:
1. **Static Frontend (`dist/`)**: Can be deployed anywhere static sites run, including **Cloudflare Pages**, **Netlify**, or **Vercel**.
2. **Backend API (`server/`)**: Requires **Node.js 22+**, persistent disk storage (for SQLite and video files), and **FFmpeg**. It cannot run directly inside serverless edge-only Workers without an external Node host.

### Option 1: Cloudflare Pages (Frontend) + Node Host / Tunnel (Backend)

1. Push this repository to GitHub.
2. Open the **Cloudflare Dashboard** -> **Workers & Pages** -> **Create** -> **Pages** -> **Connect to Git**.
3. Select your `clipy` repository and configure:
   - **Framework preset**: `Vite`
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
4. Click **Save and Deploy**. The included `public/_redirects` file handles SPA routing for all `/modules/*`, `/use-cases/*`, and `/app/*` routes automatically.
5. For the **API backend**, run the Node server on a VPS, Railway, Render, Fly.io, or your own machine exposed securely with **Cloudflare Tunnel (`cloudflared`)**:

```bash
# On the machine running Clipy (npm start on port 4000)
cloudflared tunnel --url http://localhost:4000
```

You can also route `/api/*` from your Cloudflare custom domain directly to the backend tunnel or reverse proxy so frontend and API share the same origin with HTTP-only cookies.

### Option 2: Single VPS (Ubuntu / Debian)

```bash
sudo apt update && sudo apt install -y ffmpeg git curl
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs

git clone https://github.com/pyhart/clipy.git
cd clipy
cp .env.example .env
npm ci
npm run build

# Run with PM2
sudo npm install -g pm2
pm2 start server/index.js --name clipy --node-args="--no-warnings"
pm2 save
pm2 startup
```

Put Nginx, Caddy, or Cloudflare Tunnel in front of `http://127.0.0.1:4000` with HTTPS enabled.

### Option 3: Railway / Render / Fly.io

1. Use **Node 22** runtime and ensure **FFmpeg** is installed in the container/environment.
2. Set build command to `npm ci && npm run build`.
3. Set start command to `npm start`.
4. Attach a persistent volume mounted to `/app/data` (or set `DATA_DIR` to your volume path).
5. Set `PORT` and `RENDER_CONCURRENCY` environment variables as appropriate for your instance CPU/RAM.

## Available npm Scripts

- `npm run dev`: Starts both the Express API (`:4000`) and Vite dev server (`:5173`).
- `npm run dev:client`: Starts only the Vite frontend.
- `npm run dev:server`: Starts only the Express backend.
- `npm run build`: Builds the production frontend bundle into `dist/`.
- `npm run preview`: Previews the built `dist/` bundle locally.
- `npm start`: Starts the production server serving both `/api` and `dist/`.
- `npm run check:ffmpeg`: Prints FFmpeg and FFprobe detection status.

- `npm run mcp`: Starts the MCP server over stdio.

## Public Pages

| Menu | Routes |
| --- | --- |
| Customers | `/customers`, `/customers/:slug` |
| Product | `/platforms`, `/convert`, `/modules`, each with `/:slug` pages |
| Integrations | `/integrations`, `/integrations/:slug` |
| Resources | `/blog`, `/tools`, `/help`, `/affiliate`, `/compare` |
| Pricing | `/pricing` |

Edit the text in `src/data/site.js` and `src/data/catalog.js`. Adding an entry there creates its page and its card.

## MCP Server

`scripts/mcp.mjs` lets an AI client list sources, cut clips and check renders. Set `CLIPY_URL` and either `CLIPY_TOKEN` or `CLIPY_EMAIL` with `CLIPY_PASSWORD`. The setup file for Claude is shown at `/integrations/claude`.

## Author

Built by **pyhart**.

## Licenses and Attributions

See `THIRD_PARTY_LICENSES.md` for credits and license notices for all referenced projects and icon assets.
