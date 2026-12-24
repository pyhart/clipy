# Deployment

Clipy needs one server that stays on, with a disk that keeps its files. It does not run on serverless hosting alone, because it stores a database and makes videos with FFmpeg.

Before you open it to the public, read "What is not built" in the [admin guide](ADMIN_GUIDE.md).

## Option 1: Docker

This sets up Clipy, FFmpeg and HTTPS. Point your domain to the server first and open ports 80 and 443.

```bash
git clone https://github.com/pyhart/clipy.git
cd clipy
cp .env.production.example .env
nano .env
docker compose up -d --build
```

Set `DOMAIN` and `PUBLIC_URL` in `.env`. Create your own account on the site first, because the first account becomes the admin. For a public marketplace, then set `SIGNUPS_ENABLED=true` and run `docker compose up -d` again.

Update:

```bash
git pull
docker compose up -d --build
```

Data lives in the `clipy-data` volume. `docker compose down -v` deletes it.

## Option 2: Ubuntu or Debian without Docker

You need Node.js 22.13 or newer.

```bash
sudo apt update && sudo apt install -y ffmpeg git curl nginx
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
sudo useradd --system --home /opt/clipy clipy
sudo git clone https://github.com/pyhart/clipy.git /opt/clipy
cd /opt/clipy
sudo cp .env.production.example .env
sudo npm ci
sudo npm run build
sudo cp deploy/clipy.service /etc/systemd/system/
sudo systemctl enable --now clipy
```

Then copy `deploy/nginx.conf` to `/etc/nginx/sites-available/clipy`, change the domain, link it into `sites-enabled`, reload nginx and run `certbot --nginx` for HTTPS. Login needs HTTPS because `COOKIE_SECURE` is true.

Logs: `journalctl -u clipy -f`

Run admin commands as the service user, so new files keep the right owner:

```bash
cd /opt/clipy && sudo -u clipy npm run admin -- users
```

## Option 3: Cloudflare Pages with your own server

Cloudflare serves the pages and forwards `/api` to your server from option 1 or 2.

1. In Cloudflare, make a Pages project from the GitHub repository.
2. Build command: `npm run build`. Output folder: `dist`.
3. Add the variable `BACKEND_URL` with the HTTPS address of your server.
4. Add the variable `PROXY_SECRET` with a long random text, and put the same line in the `.env` file of your server. Without it all visitors look like one person and share the same limits.
5. Deploy. `functions/api/[[path]].js` does the forwarding.

The name, icon and texts from Admin settings appear when the page has loaded. Google and shared links see them right away only with options 1 and 2.

Cloudflare limits the size of one upload on its plans, so large videos may fail this way. Options 1 and 2 have no such limit.

## Payments

Add the keys of Stripe, PayPal or Razorpay to `.env`, restart, and add the webhook address in the company's dashboard. The steps are in the [admin guide](ADMIN_GUIDE.md#online-payments).

## Email

Add the `SMTP_` lines and `MAIL_FROM` to `.env`. The steps are in the [admin guide](ADMIN_GUIDE.md#email).

## Big attacks

Clipy limits what one address can do. Against attacks from thousands of computers, put your domain behind Cloudflare (the free plan is enough to start) and let the firewall of the server accept web traffic only from [Cloudflare's addresses](https://www.cloudflare.com/ips/). With nginx, also set `real_ip_header CF-Connecting-IP` and one `set_real_ip_from` line for each of those addresses. Otherwise all visitors look like Cloudflare and share the same limits. With Caddy, use `trusted_proxies` in the same way.

## Backups

A copy of the database is made every day in `backups` inside the data folder. The last 7 stay. To make one yourself:

```bash
npm run admin -- backup
```

This copies the database only. Uploads and clips are in the data folder, so copy that folder as well. Pictures and videos an admin adds to the site are in there too.

## Check that it works

Open `https://your-domain/api/health`, then sign up, post a test campaign and send a link to it from a second account.

## If something is wrong

| Problem | Fix |
| --- | --- |
| Logging in does nothing | `COOKIE_SECURE=true` needs HTTPS |
| Clips fail to be made | Run `npm run check:ffmpeg` |
| Large uploads stop | Raise `MAX_UPLOAD_MB` and `client_max_body_size` in nginx |
| Server is slow while making clips | Set `RENDER_CONCURRENCY=1` |
| Paid, but the campaign stays closed | Check the webhook address and secret, then look at the server log. You can still confirm it by hand in **Money** |
| The payment page sends people to the wrong address | Set `PUBLIC_URL` and restart |
| "Set BACKEND_URL" message | Add the variable in the Pages project and deploy again |
