# Deployment

Clipy needs one server that stays on, with a disk that keeps its files. It does not run on serverless hosting alone, because it saves videos and makes clips with FFmpeg. The database can be on that server or somewhere else, see [choose a database](#choose-a-database).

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

## Choose a database

Clipy works with two kinds. The site is the same with both.

| Choice | Price | Take it when |
| --- | --- | --- |
| The file that comes with it (SQLite) | Free, no limits except your disk | You have one server. This is the easiest and the fastest |
| Postgres: [Neon](https://neon.com/pricing), [Supabase](https://supabase.com/pricing), or your own | Free plans and paid plans | You want the data in another place than the server, or a company to look after it |

What the free plans gave in December 2026. Check their pages, because this changes:

| | Neon | Supabase |
| --- | --- | --- |
| Space | 1 GB for a project | 500 MB for a project |
| When nobody visits | Sleeps after 5 minutes and wakes up by itself. The first visit is a little slower | Stops after about a week. You start it again by hand |
| Limit | 100 hours of a full size computer a month, which is about 400 hours of the smallest one. After that it stops until the next month | See their page |

Neon fits better if you want a free one, because it wakes up by itself. If people use your site all day, the free hours can run out, so look at a paid plan or use the file.

Appwrite, PocketBase and Firebase do not work with Clipy. Their way of saving data is different, so the site would have to be written again for each. PocketBase uses SQLite inside, which Clipy already has.

A free database is not a free server. Videos and clips are files in the data folder, so Clipy still needs a server with a disk.

### Use Neon

1. Make a project. Pick the place closest to your server. Each page asks the database a few things, so a far one makes the site slow.
2. Press **Connect** and copy the address.
3. Put it in `.env` as `DATABASE_URL=` and restart Clipy.

### Use Supabase

1. Make a project close to your server.
2. Press **Connect** at the top and copy the address under **Session pooler**. Put your database password in it. The direct address does not work on most servers with the free plan, because it needs IPv6.
3. Open **Database Settings**, then **SSL Configuration**, and press **Download Certificate**. Put the file on your server.
4. Put both in `.env` and restart Clipy:

```
DATABASE_URL=postgresql://postgres.abc:password@aws-0-region.pooler.supabase.com:5432/postgres
DATABASE_CA=/var/lib/clipy/supabase.crt
```

With Docker, copy the file in with `docker compose cp supabase.crt clipy:/data/supabase.crt` and use `/data/supabase.crt`.

If your password has signs such as `@`, `#` or `/`, make a new one with only letters and numbers.

### Use your own Postgres

Put its address in `DATABASE_URL`. The connection must be encrypted, except on the same computer. If the database is in a private network without encryption, add `?sslmode=disable` to the address.

### Move your data

You can start with the file and move to Postgres later. Accounts, logins, campaigns and money records all move.

1. Stop Clipy.
2. Put `DATABASE_URL` in `.env`.
3. Run `npm run admin -- copy-in`. It only fills an empty database, and the old file stays as it is.
4. Start Clipy. The first lines in the log say which database it uses.

With Docker, use `docker compose stop clipy` and then `docker compose run --rm clipy npm run admin -- copy-in`.

To go back to the file: run `npm run admin -- backup`, stop Clipy, copy the new file from the `backups` folder to `clipy.db` in the data folder, take `DATABASE_URL` out of `.env` and start again. If there is an old `clipy.db`, move it and any `clipy.db-wal` and `clipy.db-shm` next to it to another folder first.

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

The copy is one file, also when you use Postgres. This copies the database only. Uploads and clips are in the data folder, so copy that folder as well. Pictures and videos an admin adds to the site are in there too.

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
| "The database could not be opened" | Check `DATABASE_URL`. "self-signed certificate" means that `DATABASE_CA` is missing |
| Every page is slow | The database is far from the server. Move it closer, or use the file |
| "Set BACKEND_URL" message | Add the variable in the Pages project and deploy again |
