# Clipy

Clipy brings two kinds of people together.

- **Creators** make videos. They pay to get short clips of their videos posted.
- **Clippers** cut the clips, post them, and get paid for the views.

You run the site. Creators pay you. You keep a fee. You pay the clippers.

## Start it on your computer

You need two free programs first:

1. [Node.js](https://nodejs.org), version 22.13 or newer
2. [FFmpeg](https://ffmpeg.org/download.html). It makes the clips

Then open PowerShell on Windows and run these lines one by one:

```powershell
git clone https://github.com/pyhart/clipy.git
cd clipy
Copy-Item .env.example .env
npm install
npm run dev
```

On Mac or Linux, use `cp .env.example .env` for the third line. The rest is the same.

Now open **http://localhost:5173** in your browser.

## Where is the admin panel?

1. Open http://localhost:5173/signup
2. Make an account. **The first account on the site is the admin.**
3. You land on http://localhost:5173/app. This is your dashboard.
4. Look at the menu on the left. You see **Money**, **People** and **Edit site**? Then this is the admin panel. On a phone, press the menu button at the top.

You do not see them? Then your account is not the first one. Run this and load the page again:

```powershell
npm run admin -- make-admin your@email.com
```

Every admin page has its own address:

| Page | Address | What you do there |
| --- | --- | --- |
| Home | `/app` | See your money and what needs to be done today |
| Money | `/app/admin/money` | Say that a payment came in. Pay clippers. Send money back. Your fee and ways to pay |
| Campaigns | `/app/admin/campaigns` | See, change, stop or end any campaign |
| People | `/app/admin/people` | Find people, block them, give a new password, make an admin |
| Announcements | `/app/admin/messages` | Change the top bar and the pop-up. Send a message to everyone |
| Support | `/app/admin/support` | Read and answer messages from people |
| Edit site | `/app/admin/site` | Press any text, link, picture or video on the site and change it |
| Clip editor | `/app/studio` | Cut clips yourself |
| Settings | `/app/settings` | Site name, logo, small browser icon, email, Google, social links, terms and your own login. Each has its own page |

Money, Announcements and Settings open a page of cards. Press a card to open its page.

On your computer, put `http://localhost:5173` in front. On your live site, put your own domain in front, for example `https://your-domain.com/app/admin/money`.

## Where is everything else?

Pages that everyone can see:

| Page | Address |
| --- | --- |
| Home page | `/` |
| How it works | `/how-it-works` |
| Prices | `/pricing` |
| Sign up | `/signup` |
| Log in | `/login` |
| Forgot password | `/forgot` |
| Guides for clippers, creators and developers | `/docs` |
| Free course | `/learn` |
| Topics | `/topics` |
| Templates to fill in and copy | `/templates` |
| Safety | `/trust` |
| About, contact, news | `/about`, `/contact`, `/whats-new` |
| Is the site up? | `/status` |
| Logo and colors | `/brand` |
| **Every page in one list** | `/all-pages` |

Pages for creators, after login:

| Page | Address |
| --- | --- |
| Home | `/app` |
| Make a new campaign | `/app/campaigns/new` |
| My campaigns | `/app/my-campaigns` |

Pages for clippers, after login:

| Page | Address |
| --- | --- |
| Home | `/app` |
| Find campaigns | `/app/campaigns` |
| My earnings | `/app/earnings` |

Pages for both, after login:

| Page | Address |
| --- | --- |
| Cut a clip | `/app/studio` |
| Videos | `/app/sources` |
| Finished clips | `/app/clips` |
| Settings | `/app/settings` |

Want to see all sides? Make three accounts with three different emails. The first is the admin. Then make one creator and one clipper.

## How the money moves

1. A creator makes a campaign and pays you.
2. The campaign opens. Your fee comes off first.
3. Clippers post clips and send in the links.
4. The creator checks the clips and types in the views.
5. The clipper asks to get paid.
6. You send the money, then press **I sent it** in **Money**.

People can pay you with Stripe, PayPal, Razorpay or a bank transfer. You add the keys right in the dashboard, and they are locked before they are saved. [How to set up payments](docs/ADMIN_GUIDE.md#online-payments)

## Where is the data saved?

You do not have to set up anything. Clipy saves all data in one file on your own computer or server: `data/clipy.db`. It is free and never goes to sleep.

You can also use an online database. Free or paid, both work, as long as it is **Postgres**. Put its address in `.env`:

```
DATABASE_URL=postgresql://name:password@host/database
```

| Choice | Price | Good to know |
| --- | --- | --- |
| The file that comes with Clipy | Free | Best to start with. Nothing to set up |
| [Neon](https://neon.com) | Free plan, then paid | Sleeps when nobody visits and wakes up by itself |
| [Supabase](https://supabase.com) | Free plan, then paid | The free plan stops after about a week without visits |
| Any other Postgres | Depends | Your own server works too |

You can start with the file and move later. Your accounts and money records move with you. [How to change the database](docs/DEPLOYMENT.md#choose-a-database)

Videos and clips are always saved in the `data` folder, not in the database. So you still need one computer or server that stays on.

## Put it online

[The deployment guide](docs/DEPLOYMENT.md) shows every step. The easiest way is a small server with Docker.

## Commands

Run these in the `clipy` folder.

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the site on your computer |
| `npm run build` | Gets the site ready for a server |
| `npm start` | Starts the ready site on http://localhost:4000 |
| `npm run admin` | Shows all admin commands |
| `npm run admin -- users` | Shows all accounts |
| `npm run admin -- reset-password your@email.com` | Gives you a new password if you forgot yours |
| `npm run admin -- backup` | Saves a copy of the database |
| `npm test` | Checks that money, login and safety work right |
| `npm run check:ffmpeg` | Checks that FFmpeg is found |

## It does not work?

| Problem | What to do |
| --- | --- |
| The page does not open | Is `npm run dev` still running? Keep that window open |
| "Port 4000 is already used" | Clipy is already running in another window. Close that one first |
| Clips are not made | Run `npm run check:ffmpeg`. If it fails, install FFmpeg |
| I forgot the admin password | Run `npm run admin -- reset-password your@email.com` |
| No email arrives | Email is off until you set it up. [How to set up email](docs/ADMIN_GUIDE.md#email) |

## What you still do by hand

- You send the money to clippers yourself.
- Creators type in the views. Clipy does not read them from TikTok or YouTube.

[Everything that is not built yet](docs/ADMIN_GUIDE.md#what-is-not-built)

## More help

| Guide | Who it is for |
| --- | --- |
| [User guide](docs/USER_GUIDE.md) | Creators and clippers |
| [Admin and developer guide](docs/ADMIN_GUIDE.md) | You, and people who change the code |
| [Put it online](docs/DEPLOYMENT.md) | The person who sets up the server |
| [Things a site needs](docs/MUST_HAVE.md) | What is done and what to do before you open |

## Android phone with Termux

```bash
pkg update && pkg install nodejs-lts ffmpeg git
git clone https://github.com/pyhart/clipy.git
cd clipy
cp .env.example .env
npm install
npm run build
npm start
```

Then open http://localhost:4000.

## Made with

The site: React, Vite, Framer Motion and Lenis. The server: Node.js and Express. The database: SQLite or Postgres. The clips: FFmpeg.

Made by **pyhart**. Licenses of other people's work are in [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md).
