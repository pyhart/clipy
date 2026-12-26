// Runs on Cloudflare Pages in front of the Clipy site.
// It serves the built pages, and sends every /api request to your server (on your
// PC, behind a Cloudflare Tunnel), so visitors only ever see one address.
//
// The server's address can change (a quick tunnel gets a new address each start),
// so it is NOT hard coded here. The server reports its own address to a Cloudflare
// KV store, and this worker reads it. Nothing to edit when the address changes.
//
// The Pages project needs two things (set once):
//   - a KV binding named SITE
//   - a secret named SITE_KEY (a long random string the server also knows)

const SLOT = 'server';

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });
}

async function sameKey(a, b) {
  const enc = new TextEncoder();
  const h = async (v) => new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(v)));
  const [x, y] = await Promise.all([h(a), h(b)]);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);

    // The server reports its current public address here.
    if (url.pathname === '/_report') {
      if (req.method !== 'POST') return json({ error: 'POST only' }, 405);
      if (!env.SITE || (env.SITE_KEY || '').length < 16) {
        return json({ error: 'This site is not set up yet: add the KV binding SITE and the secret SITE_KEY.' }, 503);
      }
      const body = (await req.json().catch(() => null)) || {};
      if (!(await sameKey(String(body.key || ''), env.SITE_KEY))) {
        return json({ error: 'wrong key' }, 403);
      }
      let origin;
      try { origin = new URL(body.url).origin; } catch { return json({ error: 'bad url' }, 422); }
      await env.SITE.put(SLOT, origin);
      return json({ ok: true, backend: origin });
    }

    // Everything under /api goes to the server.
    if (url.pathname === '/api' || url.pathname.startsWith('/api/')) {
      const base = env.SITE ? await env.SITE.get(SLOT) : null;
      if (!base) return json({ error: 'The site is not connected to a server yet.' }, 503);
      const headers = new Headers(req.headers);
      headers.set('X-Forwarded-Host', url.host);
      headers.set('X-Forwarded-Proto', 'https');
      const init = { method: req.method, headers, redirect: 'manual' };
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        init.body = req.body;
        init.duplex = 'half';
      }
      return fetch(base + url.pathname + url.search, init);
    }

    // Everything else is the built site (static files, with the SPA fallback).
    const res = await env.ASSETS.fetch(req);
    const type = res.headers.get('content-type') || '';
    // For the HTML page, put the name, icon and share picture from the settings into
    // the head, so browser tabs and shared links (which do not run the app) show them.
    if (req.method === 'GET' && type.includes('text/html')) {
      let settings = null;
      try {
        const base = env.SITE ? await env.SITE.get(SLOT) : null;
        if (base) {
          const r = await fetch(base + '/api/site', { cf: { cacheTtl: 30 } });
          if (r.ok) settings = await r.json();
        }
      } catch (e) {}
      if (settings && settings.brand) {
        const html = dressHead(await res.text(), url.origin, settings);
        const headers = new Headers(res.headers);
        headers.set('content-type', 'text/html; charset=utf-8');
        return new Response(html, { status: res.status, headers });
      }
    }
    return res;
  },
};

// Mirrors the server's dress(): name, description, icon and share picture into the head.
function dressHead(html, base, s) {
  const esc = (v) => String(v).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
  const brand = s.brand || 'Clipy';
  const title = `${brand} | ${s.tagline || 'Get paid to clip videos'}`;
  const about = s.description || 'Creators post campaigns. Clippers cut short clips, post them and get paid for the views.';
  // Clipy's own share picture shows the name "Clipy", so a renamed site needs its own.
  const picture = s.shareImage || (brand === 'Clipy' && !s.logo ? '/brand/share.png' : '');
  const tags = [['og:title', title], ['og:description', about], ['og:type', 'website'],
    ...(picture ? [['og:image', base + picture], ['twitter:card', 'summary_large_image']] : [])];
  return html
    .replace(/<title>.*?<\/title>/, () => `<title>${esc(title)}</title>`)
    .replace(/<meta name="description"[^>]*>/, () => `<meta name="description" content="${esc(about)}" />\n    ${tags.map(([k, v]) => `<meta property="${k}" content="${esc(v)}" />`).join('\n    ')}`)
    .replace(/<link rel="icon"[^>]*>/, (m) => (s.icon || s.logo ? `<link rel="icon" href="${esc(s.icon || s.logo)}" />` : m))
    .replace(/<link rel="apple-touch-icon"[^>]*>/, (m) => (s.icon || s.logo ? `<link rel="apple-touch-icon" href="${esc(s.icon || s.logo)}" />` : m));
}
