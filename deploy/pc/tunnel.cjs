// Runs on the PC next to the Clipy server.
// It starts the Cloudflare quick tunnel, saves the public address to a file, and
// reports that address to the Pages site (SITE_URL/_report) so the site can reach
// the server. Quick-tunnel addresses change on every start, so it reports again
// whenever the address changes. Needs, in the environment (from .env):
//   SITE_URL   the Pages address, e.g. https://clipyy.pages.dev
//   SITE_KEY   the same long random string set as the Pages secret SITE_KEY
const { spawn } = require('child_process');
const fs = require('fs');

const DIR = __dirname.replace(/\\scripts$/i, '').replace(/\\deploy\\pc$/i, '');
const CF = process.env.CF_EXE || (DIR + '\\tools\\cloudflared.exe');
const PORT = process.env.PORT || '4010';
const OUT = process.env.TUNNEL_URL_FILE || (DIR + '\\data\\tunnel-url.txt');
const SITE_URL = (process.env.SITE_URL || '').replace(/\/+$/, '');
const SITE_KEY = process.env.SITE_KEY || '';
let last = '';

async function report(u) {
  if (!SITE_URL || !SITE_KEY || !u || u === last) return;
  try {
    const r = await fetch(SITE_URL + '/_report', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ url: u, key: SITE_KEY }),
    });
    if (r.ok) last = u;
  } catch (e) {}
}

function start() {
  const cf = spawn(CF, ['tunnel', '--no-autoupdate', '--url', 'http://127.0.0.1:' + PORT]);
  cf.on('error', () => setTimeout(start, 5000));
  const scan = (d) => {
    const m = d.toString().match(/https:\/\/[-a-z0-9]+\.trycloudflare\.com/);
    if (m) { try { fs.writeFileSync(OUT, m[0]); } catch (e) {} report(m[0]); }
  };
  cf.stdout.on('data', scan);
  cf.stderr.on('data', scan);
  cf.on('exit', () => setTimeout(start, 5000));
}

// Keep trying to report in case the site was briefly unreachable.
setInterval(() => { try { const u = fs.readFileSync(OUT, 'utf8').trim(); if (u && u !== last) report(u); } catch (e) {} }, 60000);
start();
setInterval(() => {}, 1 << 30);
