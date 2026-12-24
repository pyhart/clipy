# Admin and developer guide

There is no admin screen in the browser. The person who runs the server uses the commands below.

## Admin commands

Run these in the project folder on the server.

| Command | What it does |
| --- | --- |
| `npm run admin` | Lists every command |
| `npm run admin -- users` | Shows accounts, their type, campaigns and clips |
| `npm run admin -- create-user <email> <name>` | Makes an account and prints a temporary password |
| `npm run admin -- reset-password <email>` | Prints a new temporary password and signs out every device |
| `npm run admin -- delete-user <email>` | Shows what would be deleted. Add `--yes` to do it |
| `npm run admin -- stats` | Open campaigns, clips to review, clips to pay, storage used |
| `npm run admin -- backup` | Copies the database while Clipy is running |

Deleting a creator also deletes their campaigns and every clip clippers sent to them, including unpaid ones.

With Docker, put `docker compose exec clipy` in front, for example `docker compose exec clipy npm run admin -- users`.

## Closing sign ups

Set `SIGNUPS_ENABLED=false` and restart. The first account can always be created. After that, use `create-user`.

## Settings

Copy `.env.example` to `.env` on your computer, or `.env.production.example` to `.env` on a server. Git ignores `.env`.

| Name | Default | What it does |
| --- | --- | --- |
| `PORT` | `4000` | Port of the server. If you change it for development, change `vite.config.js` too |
| `HOST` | `0.0.0.0` | `127.0.0.1` allows only this computer |
| `DATA_DIR` | `./data` | Database, uploads, clips and thumbnails |
| `FFMPEG_PATH`, `FFPROBE_PATH` | `ffmpeg`, `ffprobe` | Needed only when they are not on your PATH |
| `MAX_UPLOAD_MB` | `2048` | Largest upload |
| `RENDER_CONCURRENCY` | `2` | Clips made at the same time |
| `SESSION_DAYS` | `30` | Days before people log in again |
| `SIGNUPS_ENABLED` | `true` | `false` stops new sign ups |
| `COOKIE_SECURE` | `false` | `true` on HTTPS. Login fails over plain HTTP when this is true |
| `WHATSAPP_ENABLED`, `WHATSAPP_VERIFY_TOKEN` | off | Stored settings only. Clipy does not send WhatsApp messages |

`DOMAIN` is used only by Docker Compose.

## How the code is laid out

| Path | What is there |
| --- | --- |
| `server/index.js` | API for accounts, folders, videos and clips. Also serves the built site |
| `server/market.js` | Campaigns, sent clips, reviews, budgets and earnings |
| `server/db.js` | Database tables and helpers |
| `server/services/` | Clip making with FFmpeg, the queue and live progress |
| `src/data/site.js`, `src/data/catalog.js` | Text of the public pages |
| `src/pages/HomePage.jsx` | Home page and price cards |
| `src/pages/MarketPages.jsx` | Campaign, review and earnings screens |
| `src/pages/DashboardPage.jsx` | Creator home and clipper home |
| `src/components/PublicLayout.jsx` | Menus, holiday bar and footer |
| `src/styles/clipy-site.css`, `src/styles/clipy-app.css` | Look of the public site and of the dashboards |
| `scripts/` | Dev launcher, admin commands, tests and the AI connection |

Adding an entry to `src/data/site.js` or `src/data/catalog.js` creates its page, card and menu link. Do not start a page address with `/api`, because those go to the server.

## Marketplace rules

`npm test` starts a throwaway server and checks these rules:

- Money is stored in cents.
- Pay for a clip is views / 1,000 x rate, limited by the most one clip can earn and by the budget left.
- Approved and paid clips both use the budget.
- Only the owner of a campaign can review its clips. Clippers see only their own.
- A link can be used once across the whole site and must match an accepted app.
- Paid is final.
- Payment details are shown to a creator only after they approve that clipper's clip.

## Marketplace API

Send `Authorization: Bearer <token>` from `POST /api/auth/login`, or use the login cookie.

| Request | Who | What it does |
| --- | --- | --- |
| `GET /api/campaigns` | Anyone | Open campaigns with budget left |
| `POST /api/campaigns` | Logged in | Post a campaign |
| `GET /api/campaigns/:id` | Logged in | One campaign with its clips, or only yours |
| `PATCH /api/campaigns/:id` | Owner | Edit, pause or end |
| `POST /api/campaigns/:id/submissions` | Logged in, not the owner | Send a clip link |
| `PATCH /api/submissions/:id` | Campaign owner | Approve, say no or mark as paid |
| `GET /api/my/campaigns` | Logged in | Your campaigns |
| `GET /api/my/submissions` | Logged in | Your clips and totals |

## What is not built

- **Payments.** Creators pay clippers outside Clipy and mark the clip as paid. Taking cards or sending payouts needs a payment company.
- **Automatic view counts.** The creator types in the views. Reading them automatically needs approval from each app.
- **Disputes.** There is no way for a clipper to challenge a review or a missing payment inside Clipy.
- **Email.** No verification, password reset or notification emails are sent.
- **Login limits.** Repeated wrong passwords are not blocked. Add a limit in your proxy before opening the site to the public.

Thumbnails can be opened without logging in by anyone who has their random address.
