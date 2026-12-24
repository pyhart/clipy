# Clipy

Clipy connects content creators with people who clip videos.

- **Creators** post a campaign with their videos, their rules, what they pay for 1,000 views and a budget.
- **Clippers** cut short clips, post them on their own pages, send in the link and get paid for the views.
- **Clipy** collects the budget from the creator, keeps its fee and pays the clippers. The admin runs all of it from the admin panel.

## Guides

| Guide | For |
| --- | --- |
| [User guide](docs/USER_GUIDE.md) | Creators and clippers. Every dashboard screen explained |
| [Admin and developer guide](docs/ADMIN_GUIDE.md) | Admin panel, payments, settings, code layout, rules and API |
| [Things a site needs](docs/MUST_HAVE.md) | What is done for safety, email and law, and what is still open |
| [Deployment](docs/DEPLOYMENT.md) | Docker, your own server, or Cloudflare Pages |

## What is inside

- Public site with pages for creators, clippers, apps, free tools, blog, help and pricing
- Separate dashboards for creators, clippers and admins, in the same style as the site
- Admin panel for money, fee, campaigns, people, top bar, pop-up, notifications, support messages, and the site's name, icon, text, links, pictures and videos
- Online payments with Stripe, PayPal and Razorpay, plus your own bank details or payment links
- Campaigns with a hard budget, a limit per clip and a fewest views rule
- Clip review, earnings, payouts and notifications
- Email, forgot password, optional two step login, email checks, a support form and a list of logged in devices
- Limits against floods and password guessing, and a daily copy of the database
- Free clip editor in the browser
- AI connection (MCP) and an API

The admin sends payouts by hand, and creators type in the views. Automatic payouts and automatic view counts are not built. The full list is in the [admin guide](docs/ADMIN_GUIDE.md#what-is-not-built).

## Run it on your computer

You need [Node.js](https://nodejs.org) 22.13 or newer and [FFmpeg](https://ffmpeg.org/download.html).

Windows PowerShell:

```powershell
git clone https://github.com/pyhart/clipy.git
cd clipy
Copy-Item .env.example .env
npm install
npm run dev
```

Linux and macOS:

```bash
git clone https://github.com/pyhart/clipy.git
cd clipy
cp .env.example .env
npm install
npm run dev
```

Open http://localhost:5173 and sign up. **The first account becomes the admin.** Then make one creator account and one clipper account with other emails to see every side.

Android with Termux:

```bash
pkg update && pkg install nodejs-lts ffmpeg git
git clone https://github.com/pyhart/clipy.git
cd clipy
cp .env.example .env
npm install
npm run build
npm start
```

Open http://localhost:4000.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Site on port 5173 and API on port 4000 |
| `npm run build` | Builds the site into `dist/` |
| `npm start` | Runs the built site and the API on port 4000 |
| `npm test` | Checks the campaign, budget, payment, login and email rules |
| `npm run admin` | Admin commands |
| `npm run check:ffmpeg` | Checks that FFmpeg is found |
| `npm run mcp` | Starts the AI connection |

## Built with

React 19, Vite, Framer Motion and Lenis for the site. Node.js, Express and SQLite for the server. FFmpeg for the clips.

## Author

Built by **pyhart**.

## Licenses

See [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md).
