/* Cloudflare Pages function.
   The site (its pages and pictures) is served by Cloudflare Pages.
   Every /api/... request is passed on to the real server, which runs on your
   own computer and is reached through a Cloudflare Tunnel.
   Set BACKEND_URL in the Pages project settings to that tunnel address,
   for example https://clipy-api.yourname.com (no slash at the end). */
export async function onRequest(context) {
  const { request, env } = context;
  const base = (env.BACKEND_URL || '').replace(/\/+$/, '');
  if (!base) return new Response('BACKEND_URL is not set in the Pages settings.', { status: 502 });

  const url = new URL(request.url);
  const target = base + url.pathname + url.search;

  const headers = new Headers(request.headers);
  headers.set('X-Forwarded-Host', url.host);
  headers.set('X-Forwarded-Proto', 'https');

  const init = { method: request.method, headers, redirect: 'manual' };
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    init.body = request.body;
    init.duplex = 'half';
  }
  return fetch(target, init);
}
