/* Cloudflare Pages only: forwards /api calls to the server in BACKEND_URL, so the login cookie stays on one domain. */
export async function onRequest({ request, env }) {
  if (!env.BACKEND_URL) return Response.json({ error: 'Set BACKEND_URL in the Pages project settings.' }, { status: 502 });
  const { pathname, search } = new URL(request.url);
  return fetch(new Request(new URL(pathname + search, env.BACKEND_URL), request), { redirect: 'manual' });
}
