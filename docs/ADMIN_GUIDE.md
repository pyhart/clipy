# Admin and developer guide

## The admin panel

Log in and open `/app`, for example `https://your-domain.com/app`. The admin pages are in the menu on the left. On a phone, press the menu button at the top.

The first account made on the site is the admin. Sign up yourself before you share the address. To make someone else an admin, open **People**, or run `npm run admin -- make-admin <email>`.

| Screen | What you do there |
| --- | --- |
| Home | Money you hold, what you owe, your fees, a list of things to do, money by week and what admins did |
| Money | Confirm payments, send payouts, send back unused budgets, clips that wait too long, the full history, ways to pay, your fee and limits |
| Campaigns | Every campaign. Open one to edit, pause, end it or review its clips |
| People | Find accounts, make or remove admins, block people, make a new password |
| Announcements | The top bar, the pop-up and notifications |
| Support | Messages from the help page. Answer them and mark them as done |
| Edit site | Click any text, link, picture or video on the site and change it |
| Clip editor | Cut clips yourself |
| Settings | One page each for name and logo, support and sign ups, email, Google and sharing, social links, terms and privacy, and your own account |

An admin can also do everything a creator or a clipper can do.

## How the money moves

1. A creator posts a campaign. It stays closed.
2. The creator pays you. Online payments are confirmed by the payment company and the campaign opens by itself. For a bank transfer, open **Money**, compare the code and the amount, then press **Money arrived**.
3. Your fee comes off. The rest is the budget for clippers.
4. Clippers earn from approved clips. When they reach the smallest payout they press **Get paid**.
5. You send the money with your bank or PayPal, then press **I sent it** in **Money** and write the reference.
6. When a campaign ends, the budget nobody earned shows under **Unused budgets to send back**.

The fee starts at 0%. Change it in **Money**, **Your fee and limits**. A payment keeps the fee that was set when it was started.

## Email

Any mail company that gives you SMTP details works, for example Amazon SES, Brevo, Mailgun, Postmark, Resend or Google Workspace.

1. Make an account there and confirm your domain. They show you which DNS records to add. Without those, your email lands in spam.
2. Put `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` and `MAIL_FROM` in `.env`. Set `PUBLIC_URL` to the address of your site, because the links use it.
3. Restart Clipy, open **Settings**, **Email** and press **Send me a test email**.

Once email is connected, people have to confirm their address before they can post a campaign, send a clip or ask for a payout. Admins do not have to. Announcements you send to many people stay inside the dashboard and are not emailed.

## Online payments

You can switch on any of these. Creators see a button for each one that is ready. All prices are in US dollars, and the buyer's bank changes other currencies.

| Company | Good for | Keys you add |
| --- | --- | --- |
| [Stripe](https://dashboard.stripe.com/apikeys) | Cards from most countries, Apple Pay, Google Pay | Secret key, webhook signing secret |
| [PayPal](https://developer.paypal.com/dashboard) | PayPal balance and cards | Client ID, client secret, sandbox or live |
| [Razorpay](https://dashboard.razorpay.com) | Businesses in India. International payments must be switched on in your Razorpay account | Key ID, key secret, webhook secret |

Each company decides which countries can open an account, so check that first. If none works for you, add your own payment link or bank details under **Other ways to pay**.

You add the keys right in the dashboard. Open **Money**, **Ways to pay** and pick a company:

1. Set `PUBLIC_URL` in `.env` to the HTTPS address of your site, so the links and the webhook address are right.
2. Make an account with the company and copy its test keys.
3. Paste the keys on the company's page in the dashboard and press **Save keys**. The page shows **Test mode** or **Live** once the keys are in.
4. In the company's dashboard, add a webhook. This is the message that tells Clipy the money arrived. The same page shows the address to use and the events to choose:

| Company | Webhook address | Events |
| --- | --- | --- |
| Stripe | `https://your-domain/api/webhooks/pay/stripe` | `checkout.session.completed`, `checkout.session.async_payment_succeeded` |
| PayPal | `https://your-domain/api/webhooks/pay/paypal` | `CHECKOUT.ORDER.APPROVED`, `PAYMENT.CAPTURE.COMPLETED` |
| Razorpay | `https://your-domain/api/webhooks/pay/razorpay` | `payment_link.paid` |

5. For Stripe and Razorpay, paste the webhook secret too.
6. Pay once in test mode. The campaign should open by itself.
7. Replace the test keys with the live ones. For PayPal, switch the mode to live.

The keys are locked before they are saved, so a stolen database or backup does not give them away. They are never shown in the browser again: a saved field stays blank, and leaving it blank keeps the key you already saved. To change only the PayPal mode, leave the secret blank and press **Save keys**. To clear a company, press **Disconnect**. If you prefer, you can still set `STRIPE_...`, `PAYPAL_...` or `RAZORPAY_...` in `.env` instead, and keys saved in the dashboard win over those.

The lock uses a key from `APP_SECRET` in `.env`. If you do not set one, Clipy makes a `secret.key` file in `DATA_DIR` and uses that. Keep it, or the saved payment keys cannot be read after a move. Set `APP_SECRET` to the same value on every server that shares one database.

If a payment does not fit, for example it is in another currency or the bill was already paid, Clipy does not guess. Every admin gets a notification to check it by hand. A refund or a dispute at the payment company does not change anything in Clipy, so handle those by hand too.

## Changing the site

Open **Edit site**, pick a page, press the part you want to change, then save. Visitors see it when they next open a page. Every change is listed below the page with an **Undo** button. If the same text or picture is used in more than one place, it changes in all of them.

The top bar has several looks, such as Christmas, Snow, Party and plain, with its own text, button, link and end date. The pop-up has a title, text, picture, button and end date. Each visitor sees a pop-up once.

Changing the order of a page, or adding a new page, needs a developer.

## Admin commands

Run these in the project folder on the server.

| Command | What it does |
| --- | --- |
| `npm run admin` | Lists every command |
| `npm run admin -- users` | Shows accounts, their type, campaigns and clips |
| `npm run admin -- create-user <email> <name>` | Makes an account and prints a temporary password |
| `npm run admin -- make-admin <email>` | Gives an account the admin panel |
| `npm run admin -- remove-admin <email>` | Takes the admin panel away |
| `npm run admin -- reset-password <email>` | Prints a new temporary password and signs out every device |
| `npm run admin -- two-step-off <email>` | Turns off two step login for someone who lost their phone and backup codes. **People** has a button for it too |
| `npm run admin -- delete-user <email>` | Shows what would be deleted. Add `--yes` to do it |
| `npm run admin -- stats` | Open campaigns, clips to review, clips to pay, storage used |
| `npm run admin -- backup` | Copies the database while Clipy is running |
| `npm run admin -- copy-in` | Fills a new Postgres database with everything from the file |

Deleting a creator also deletes their campaigns and every clip clippers sent to them, including unpaid ones.

With Docker, put `docker compose exec clipy` in front, for example `docker compose exec clipy npm run admin -- users`.

## Closing sign ups

Turn sign ups off in **Settings**, **Support and sign ups**, or set `SIGNUPS_ENABLED=false` and restart. The first account can always be created. After that, use `create-user`.

## Settings

Copy `.env.example` to `.env` on your computer, or `.env.production.example` to `.env` on a server. Git ignores `.env`.

| Name | Default | What it does |
| --- | --- | --- |
| `PORT` | `4000` | Port of the server. `npm run dev` takes the next free port when this one is in use |
| `HOST` | `0.0.0.0` | `127.0.0.1` allows only this computer |
| `DATA_DIR` | `./data` | The database file, uploads, clips and thumbnails |
| `DATABASE_URL` | empty | Address of a Postgres database. Empty means the file in the data folder. See [choose a database](DEPLOYMENT.md#choose-a-database) |
| `DATABASE_CA` | empty | Certificate file, needed for Supabase |
| `DATABASE_CONNECTIONS` | `8` | Postgres connections open at the same time |
| `FFMPEG_PATH`, `FFPROBE_PATH` | `ffmpeg`, `ffprobe` | Needed only when they are not on your PATH |
| `MAX_UPLOAD_MB` | `2048` | Largest upload |
| `RENDER_CONCURRENCY` | `2` | Clips made at the same time |
| `SESSION_DAYS` | `30` | Days before people log in again |
| `SIGNUPS_ENABLED` | `true` | `false` stops new sign ups |
| `COOKIE_SECURE` | `false` | `true` on HTTPS. Login fails over plain HTTP when this is true |
| `PUBLIC_URL` | `http://localhost:5173` | Address of the site. Payment pages send people back here |
| `STRIPE_...`, `PAYPAL_...`, `RAZORPAY_...` | empty | See [online payments](#online-payments). The dashboard is easier |
| `APP_SECRET` | empty | Locks the payment keys. Empty makes a `secret.key` file in `DATA_DIR`. See [online payments](#online-payments) |
| `WHATSAPP_ENABLED`, `WHATSAPP_VERIFY_TOKEN` | off | Stored settings only. Clipy does not send WhatsApp messages |

`DOMAIN` is used only by Docker Compose.

## How the code is laid out

| Path | What is there |
| --- | --- |
| `server/index.js` | API for accounts, folders, videos and clips. Also serves the built site |
| `server/market.js` | Campaigns, sent clips, reviews, payments, budgets, payouts and refunds |
| `server/gateways.js` | Stripe, PayPal and Razorpay |
| `server/settings.js` | Site settings, site changes, people, notifications and the admin log |
| `server/database.js` | Talks to SQLite or Postgres, so the rest of the code does not have to care |
| `server/schema.js` | All database tables |
| `server/db.js` | Opens the database, and helpers |
| `server/services/` | Clip making with FFmpeg, the queue and live progress |
| `src/data/site.js`, `src/data/catalog.js` | Text of the public pages |
| `src/data/docs.js` | Text of the guides and the free course |
| `src/data/company.js`, `src/data/topics.js` | Text of the safety pages, templates, word list, news and topics |
| `src/data/pages.js` | List of every public page. The sitemap, page titles and site editor use it |
| `src/data/dashboard.js` | Every dashboard page and the menu |
| `src/pages/HomePage.jsx` | Home page and price cards |
| `src/pages/MarketPages.jsx` | Campaign, review and earnings screens |
| `src/pages/DocsPages.jsx`, `src/pages/CompanyPages.jsx` | Guides, course, topics, templates, safety and company pages |
| `src/pages/AdminPages.jsx`, `src/pages/AdminSettingsPages.jsx`, `src/pages/SiteEditorPage.jsx` | Admin panel and site editor |
| `src/editable/` | Swaps in the text, links and pictures an admin changed |
| `src/components/Scenes.jsx` | Moving pictures on the public pages |
| `src/pages/DashboardPage.jsx` | Creator home and clipper home |
| `src/components/PublicLayout.jsx` | Menus, holiday bar and footer |
| `src/styles/clipy-site.css`, `src/styles/clipy-app.css` | Look of the public site and of the dashboards |
| `scripts/` | Dev launcher, admin commands, tests and the AI connection |
| `scripts/art.mjs` | Draws the pictures in `public/art`. Run `node scripts/art.mjs` after a change |
| `public/brand/` | Logo files and the picture for shared links. Replace them if you change the name |

Adding an entry to one of the files in `src/data` creates its page and card, and adds it to the list of all pages.

The server makes `/sitemap.xml` and `/robots.txt` by itself after `npm run build`. Set `PUBLIC_URL` to your own address so the links in it are right. Give the sitemap address to Google Search Console.
 Do not start a page address with `/api`, because those go to the server.

### Rules for database code

- Write SQL once with `?` for values. It has to work in SQLite and Postgres.
- Every database call needs `await`.
- Wrap routes in `route(...)`. Then a request is saved as a whole or not at all. Use `money(...)` when it touches money, so two requests never use the same dollar.
- Do not call another company inside these. Use `outside(...)` and `db.tx(...)` for the part that saves.
- New tables go in `server/schema.js`, also in the `TABLES` list, or they are missing in backups.

`npm test` uses SQLite. To run the same tests on Postgres, set `TEST_DATABASE_URL` to a server where you may make databases. Each test makes its own and removes it.

## Marketplace rules

`npm test` starts a throwaway server and checks these rules:

- Money is stored in cents.
- Pay for a clip is views / 1,000 x rate, limited by the most one clip can earn and by the budget left.
- Approved and paid clips both use the budget.
- Only the owner of a campaign or an admin can review its clips. Clippers see only their own.
- A link can be used once across the whole site and must match an accepted app.
- A campaign opens only after its money arrived. The fee comes off once.
- One online payment counts once, even when the company reports it many times. Messages with a wrong signature are refused.
- Creators never see how a clipper is paid. Only admins do.
- A sent payout is final.
- Only admins can open the admin panel or its API.

## Marketplace API

Send `Authorization: Bearer <token>` from `POST /api/auth/login`, or use the login cookie.

| Request | Who | What it does |
| --- | --- | --- |
| `GET /api/campaigns` | Anyone | Open campaigns with budget left |
| `POST /api/campaigns` | Logged in | Post a campaign |
| `GET /api/campaigns/:id` | Logged in | One campaign with its clips, or only yours |
| `PATCH /api/campaigns/:id` | Owner | Edit, pause or end |
| `POST /api/campaigns/:id/submissions` | Logged in, not the owner | Send a clip link |
| `PATCH /api/submissions/:id` | Campaign owner or admin | Approve, say no or change the views |
| `PUT`, `DELETE /api/campaigns/:id/payment` | Owner | Start or cancel a payment |
| `POST /api/campaigns/:id/checkout` | Owner | Get the address of an online payment page |
| `POST /api/uploads` | Logged in | Upload a picture or PDF for a campaign |
| `POST /api/webhooks/pay/:company` | Payment company | Says that money arrived |
| `POST /api/my/payouts` | Clipper | Ask to get paid |
| `GET /api/my/campaigns` | Logged in | Your campaigns |
| `GET /api/my/submissions` | Logged in | Your clips and totals |
| `/api/admin/...` | Admin | Money, settings, people, site changes, notifications and log |

## What is not built

- **Automatic payouts and refunds.** You send them yourself, then mark them in **Money**.
- **Automatic view counts.** The creator types in the views, and an admin can correct them. Reading them automatically needs approval from each app.
- **Taxes and identity checks.** Holding money for other people has legal rules in most countries. Ask a local expert before you take real payments.
- **Disputes.** People write to support. There is no dispute screen.
- **Deleting your own account.** See [Things a site needs](MUST_HAVE.md) for the full list.

## Safety

| What | How |
| --- | --- |
| Passwords | Saved with scrypt. At least 8 characters |
| Login tokens and email links | Only a SHA-256 fingerprint is saved (`server/keys.js`) |
| Two step login | Optional, in Settings. Codes from any authenticator app, each works once. 10 wrong codes stop logins for 15 minutes (`server/twostep.js`) |
| Wrong passwords | 10 from one place or 60 for one account stop logins to it for 15 minutes |
| Requests from one address | 900 a minute, 20 sign ups, 10 password links and 5 support messages an hour (`server/security.js`) |
| Other websites | Changes sent from another website are refused, and a content policy blocks foreign scripts |
| Database copies | Once a day in `data/backups`, the last 7 stay |

The limits are counted in memory. If you ever run more than one server, move them to a shared store such as Redis. Thumbnails can be opened without logging in by anyone who has their random address.
