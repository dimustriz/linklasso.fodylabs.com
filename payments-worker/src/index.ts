// pay.linklasso.fodylabs.com — LinkLasso Pro license backend: Paddle checkout, webhook,
// D1 license ledger and the license API the extension and the landing site talk to.
import { buyPage } from './buy';
import { PRO_PRICE_USD, claim, handleWebhook, hydrateConfig, missingConfig, payConfigured, priceId, paddleEnvironment, validTxn, verifyLicense, type Env } from './pay';

const SITE = 'https://linklasso.fodylabs.com';
const SECURITY_HEADERS: Record<string, string> = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
};
const json = (data: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...SECURITY_HEADERS, ...extra } });
const html = (body: string, status = 200, extra: Record<string, string> = {}) =>
  new Response(body, { status, headers: { 'Content-Type': 'text/html; charset=utf-8', ...SECURITY_HEADERS, ...extra } });

async function api(request: Request, url: URL, env: Env): Promise<Response> {
  if (url.pathname === '/api/config' && request.method === 'GET') {
    return json({ paid: payConfigured(env), price: PRO_PRICE_USD, ...(payConfigured(env) ? {} : { missing: missingConfig(env) }) });
  }
  if (url.pathname === '/api/claim' && request.method === 'GET') {
    const txn = url.searchParams.get('txn');
    if (!validTxn(txn)) return json({ error: 'bad_request' }, 400);
    const r = await claim(env, txn);
    if ('error' in r) return json({ error: r.error }, r.status);
    if (r.status === 202) return json({ pending: true }, 202);
    return json({ token: r.token });
  }
  if (url.pathname === '/api/verify' && request.method === 'POST') {
    let token = '';
    try { token = String(((await request.json()) as { token?: string }).token ?? ''); } catch { /* ignore */ }
    const lic = token.length < 600 ? await verifyLicense(env, token) : null;
    return json(lic ? { valid: true, txn: lic.t } : { valid: false });
  }
  return json({ error: 'not_found' }, 404);
}

export default {
  async fetch(request: Request, rawEnv: Env): Promise<Response> {
    const env = hydrateConfig(rawEnv);
    const url = new URL(request.url);

    if (url.pathname.startsWith('/api/')) return api(request, url, env);
    if (request.method === 'POST' && url.pathname === '/webhooks/paddle') {
      const r = await handleWebhook(env, request);
      return json(r.body, r.status);
    }
    if (url.pathname === '/buy' || url.pathname === '/buy/') {
      return html(buyPage({ configured: payConfigured(env), clientToken: env.PADDLE_CLIENT_TOKEN, priceId: priceId(env), environment: paddleEnvironment(env) }), 200, { 'Cache-Control': 'no-store' });
    }
    if (url.pathname === '/health') {
      return json({ ok: true, paid: payConfigured(env), price: PRO_PRICE_USD });
    }
    if (url.pathname === '/') {
      return Response.redirect(`${url.origin}/buy`, 302);
    }
    if (url.pathname === '/robots.txt') return new Response(`User-agent: *\nDisallow: /\n`, { headers: { 'Content-Type': 'text/plain' } });
    return Response.redirect(SITE, 302);
  },
};
