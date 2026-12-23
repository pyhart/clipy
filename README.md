# Clipy

Clipy is a minimal video clipping platform built with Vite, React, Express, SQLite (`node:sqlite`), and FFmpeg.

## Features

- Clean homepage matching `home.html` with auto-centered rotating hero keyword, smooth rAF marquee, staggered scroll reveals, frosted megamenu header, dedicated pages (`/modules`, `/how-it-works`, `/use-cases`, `/pricing`), and light/dark/system themes.
- User authentication (signup, login, logout, profile management, password change, export defaults).
- Multiple workspaces with switcher and isolated sources/clips.
- Source video upload with drag and drop, automatic FFprobe metadata probing, thumbnail extraction, and one-click sample video generation.
- Interactive Clip Studio with HTML5 preview, timeline scrubber, draggable in/out handles, keyboard shortcuts (`Space`, `I`, `O`, `ArrowLeft`, `ArrowRight`), aspect ratio presets (`original`, `9:16`, `1:1`, `4:5`, `16:9`), output formats (`mp4`, `webm`, `gif`), quality, speed, audio mute, and fade in/out.
- Background FFmpeg render queue with live progress streaming over Server-Sent Events (SSE).
- Clip library and render history with search, filter, sort, preview modal, individual download, and bulk ZIP export.
- Optional modular WhatsApp webhook/Baileys adapter interface (disabled by default).

## Requirements

- Node.js 22.5 or newer (uses built-in `node:sqlite` with zero native build tools).
- FFmpeg and FFprobe available in `PATH` (or configured via `FFMPEG_PATH` / `FFPROBE_PATH`).

## Quick Start

### Windows PowerShell

```powershell
Copy-Item .env.example .env
npm install
npm run dev
```

### Linux and macOS

```bash
cp .env.example .env
npm install
npm run dev
```

### Android Termux

```bash
pkg update && pkg install nodejs-lts ffmpeg
cp .env.example .env
npm install
npm run build
npm start
```

## Scripts

- `npm run dev`: Starts both the Express API (`http://localhost:4000`) and Vite dev server (`http://localhost:5173`).
- `npm run build`: Builds the frontend into `dist/`.
- `npm start`: Starts the production server serving both API and built frontend on `http://localhost:4000`.
- `npm run check:ffmpeg`: Checks whether FFmpeg and FFprobe are detected.

## Environment Variables

See `.env.example` for all supported options (`PORT`, `HOST`, `DATA_DIR`, `FFMPEG_PATH`, `FFPROBE_PATH`, `MAX_UPLOAD_MB`, `RENDER_CONCURRENCY`, `SESSION_DAYS`, `WHATSAPP_ENABLED`, `WHATSAPP_VERIFY_TOKEN`).

## Licenses and Attributions

See `THIRD_PARTY_LICENSES.md` for credits and licenses of referenced and reused projects.
