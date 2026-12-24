/* Cloudflare Pages only: forwards /api calls to the server in BACKEND_URL, so the login cookie stays on one domain. */
export async function onRequest({ request, env }) {
  if (!env.BACKEND_URL) return Response.json({ error: 'Set BACKEND_URL in the Pages project settings.' }, { status: 502 });
  const { pathname, search } = new URL(request.url);
  const forward = new Request(new URL(pathname + search, env.BACKEND_URL), request);
  /* The server counts tries per visitor. It believes this address only together with the shared secret. */
  forward.headers.set('X-Client-IP', request.headers.get('CF-Connecting-IP') || '');
  if (env.PROXY_SECRET) forward.headers.set('X-Proxy-Secret', env.PROXY_SECRET);
  else forward.headers.delete('X-Proxy-Secret');
  return fetch(forward, { redirect: 'manual' });
}
