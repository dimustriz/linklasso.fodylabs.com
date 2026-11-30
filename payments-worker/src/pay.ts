// LinkLasso Pro license backend: Paddle checkout -> D1 license ledger -> signed license key.
// Same shape as rent share/taxi/dispute: one JSON secret PADDLE_CONFIG, a signed
// /webhooks/paddle, an idempotent ledger. /api/claim returns a signed license key for a paid
// transaction; /api/verify checks the signature AND that the purchase is not revoked
// (canceled / revised / refunded). Without the settings below payments stay off.

export interface Env {
  DB: D1Database;
  PADDLE_CONFIG?: string; // secret JSON blob with the PADDLE_* keys below (same convention as share/taxi/dispute)
  PADDLE_API_KEY?: string; // server-side only: Paddle API key (transactions.read)
  PADDLE_CLIENT_TOKEN?: string; // public client-side token (test_… / live_…)
  PADDLE_WEBHOOK_SECRET?: string; // notification destination secret
  PADDLE_PRICE_LINKLASSO?: string; // price id of the one-time Pro license (pri_…); PADDLE_PRICE_ID is an alias
  PADDLE_PRICE_ID?: string;
  PADDLE_ENVIRONMENT?: string; // optional 'sandbox' | 'live' override
  LICENSE_SECRET?: string; // optional; derived from PADDLE_API_KEY when absent
  PADDLE_API_BASE?: string; // override for tests
}

export const PRO_PRICE_USD = 19;

/** Merges the PADDLE_CONFIG JSON secret into env; individual vars/secrets still work as a fallback. */
export function hydrateConfig(env: Env): Env {
  let raw: unknown = env.PADDLE_CONFIG;
  if (!raw || typeof raw !== 'string') return env;
  try {
    raw = JSON.parse(raw.trim().replace(/^\uFEFF/, ''));
    if (typeof raw === 'string') raw = JSON.parse(raw); // blob pasted as a quoted string
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return env;
    for (const [k, v] of Object.entries(raw)) if (v != null) (env as unknown as Record<string, unknown>)[k] = String(v).trim();
  } catch { /* malformed blob: stay unconfigured */ }
  return env;
}

export const priceId = (e: Env) => e.PADDLE_PRICE_LINKLASSO || e.PADDLE_PRICE_ID || '';
export const paddleEnvironment = (e: Env): 'sandbox' | 'production' => {
  const x = String(e.PADDLE_ENVIRONMENT || '').toLowerCase();
  if (x === 'sandbox') return 'sandbox';
  if (x === 'live' || x === 'production') return 'production';
  return String(e.PADDLE_API_KEY || '').startsWith('ts_') || String(e.PADDLE_CLIENT_TOKEN || '').startsWith('test_') ? 'sandbox' : 'production';
};
export const missingConfig = (e: Env) => [
  ['PADDLE_API_KEY', e.PADDLE_API_KEY], ['PADDLE_CLIENT_TOKEN', e.PADDLE_CLIENT_TOKEN],
  ['PADDLE_WEBHOOK_SECRET', e.PADDLE_WEBHOOK_SECRET], ['PADDLE_PRICE_LINKLASSO', priceId(e)],
].filter(([, v]) => !v).map(([k]) => k as string);
export const payConfigured = (e: Env) => missingConfig(e).length === 0;
export const validTxn = (s: string | null): s is string => !!s && /^txn_[a-z0-9]{10,40}$/.test(s);

const enc = new TextEncoder();
const b64url = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64url = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));
const hmacKey = (secret: string, usage: ('sign' | 'verify')[]) => crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, usage);
const licenseSecret = (e: Env) => e.LICENSE_SECRET || (e.PADDLE_API_KEY ? 'linklasso-license:' + e.PADDLE_API_KEY : '');
const now = () => Date.now();

/** Paddle-Signature: HMAC-SHA256 over "ts:rawBody" (mirrors share/taxi/dispute). */
export async function verifyPaddleSignature(secret: string, request: Request, rawBody: string): Promise<boolean> {
  const header = request.headers.get('Paddle-Signature');
  if (!header || !secret) return false;
  const ts = /(?:^|;)\s*ts=(\d+)/.exec(header)?.[1];
  const h1 = /(?:^|;)\s*h1=([0-9a-f]+)/.exec(header)?.[1];
  if (!ts || !h1) return false;
  const sig = await crypto.subtle.sign('HMAC', await hmacKey(secret, ['sign']), enc.encode(`${ts}:${rawBody}`));
  const hex = [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
  if (hex.length !== h1.length) return false;
  let diff = 0;
  for (let i = 0; i < hex.length; i++) diff |= hex.charCodeAt(i) ^ h1.charCodeAt(i);
  return diff === 0;
}

/** License key = base64url(payload).base64url(HMAC-SHA256) over { v, t (txn), i (issued_at) }. */
async function signLicense(env: Env, txn: string): Promise<string> {
  const body = b64url(enc.encode(JSON.stringify({ v: 1, t: txn, i: Math.floor(Date.now() / 1000) })));
  const sig = await crypto.subtle.sign('HMAC', await hmacKey(licenseSecret(env), ['sign']), enc.encode(body));
  return `${body}.${b64url(sig)}`;
}

async function readLicense(env: Env, token: string): Promise<{ t: string } | null> {
  const [body, sig] = String(token).split('.');
  if (!body || !sig || !licenseSecret(env)) return null;
  try {
    const ok = await crypto.subtle.verify('HMAC', await hmacKey(licenseSecret(env), ['verify']), unb64url(sig), enc.encode(body));
    if (!ok) return null;
    const p = JSON.parse(new TextDecoder().decode(unb64url(body)));
    return p && p.v === 1 && typeof p.t === 'string' ? { t: p.t } : null;
  } catch {
    return null;
  }
}

type Row = { status: string };
const getRow = (env: Env, txn: string) => env.DB.prepare('SELECT status FROM linklasso_licenses WHERE paddle_transaction_id=?').bind(txn).first<Row>();
const recordPaid = (env: Env, txn: string) =>
  env.DB.prepare('INSERT OR IGNORE INTO linklasso_licenses (id,paddle_transaction_id,status,created_at) VALUES (?,?,?,?)')
    .bind(crypto.randomUUID(), txn, 'paid', now()).run();
// Upsert: a refund that arrives before its completion still sticks (INSERT keeps the revoked row).
const revoke = (env: Env, txn: string) =>
  env.DB.prepare("INSERT INTO linklasso_licenses (id,paddle_transaction_id,status,created_at,revoked_at) VALUES (?,?,'revoked',?,?) ON CONFLICT(paddle_transaction_id) DO UPDATE SET status='revoked', revoked_at=excluded.revoked_at WHERE status!='revoked'")
    .bind(crypto.randomUUID(), txn, now(), now()).run();

/** License is valid when signed by us and the purchase is still 'paid' in the ledger. */
export async function verifyLicense(env: Env, token: string): Promise<{ t: string } | null> {
  const lic = await readLicense(env, token);
  if (!lic) return null;
  const row = await getRow(env, lic.t);
  return row && row.status === 'paid' ? { t: lic.t } : null;
}

export type ClaimResult = { status: 200; token: string } | { status: 202 } | { status: 402 | 403 | 404 | 502 | 503; error: string };

/** GET /api/claim?txn=… — returns the signed license key once the purchase is 'paid'. */
export async function claim(env: Env, txn: string): Promise<ClaimResult> {
  if (!payConfigured(env)) return { status: 503, error: 'payments_not_configured' };
  const row = await getRow(env, txn);
  if (row) {
    if (row.status !== 'paid') return { status: 402, error: 'revoked' };
    return { status: 200, token: await signLicense(env, txn) };
  }
  // Webhook not delivered yet: ask Paddle directly, then record so the webhook stays idempotent.
  const base = env.PADDLE_API_BASE || (paddleEnvironment(env) === 'sandbox' ? 'https://sandbox-api.paddle.com' : 'https://api.paddle.com');
  let res: Response;
  try {
    res = await fetch(`${base}/transactions/${txn}`, { headers: { Authorization: `Bearer ${env.PADDLE_API_KEY}`, Accept: 'application/json' } });
  } catch {
    return { status: 502, error: 'paddle_unreachable' };
  }
  if (res.status === 404) return { status: 404, error: 'transaction_not_found' };
  if (!res.ok) {
    const code = ((await res.json().catch(() => ({}))) as { error?: { code?: string } }).error?.code;
    return { status: 502, error: `paddle_error_${res.status}${code ? '_' + code : ''}` };
  }
  const d = ((await res.json()) as { data?: any }).data;
  if (!d) return { status: 502, error: 'paddle_error' };
  if (['draft', 'ready', 'billed'].includes(d.status)) return { status: 202 };
  if (d.status !== 'paid' && d.status !== 'completed') return { status: 402, error: 'not_paid' };
  const forPro = Array.isArray(d.items) && d.items.some((i: any) => (i.price?.id ?? i.price_id) === priceId(env));
  if (!forPro) return { status: 403, error: 'wrong_product' };
  await recordPaid(env, txn);
  return claim(env, txn);
}

/** POST /webhooks/paddle — records completed purchases, revokes on cancel/revise/refund/chargeback. */
export async function handleWebhook(env: Env, request: Request): Promise<{ status: number; body: Record<string, unknown> }> {
  const raw = await request.text();
  if (!env.PADDLE_WEBHOOK_SECRET) return { status: 503, body: { error: 'Paddle webhook not configured' } };
  if (!(await verifyPaddleSignature(env.PADDLE_WEBHOOK_SECRET, request, raw))) return { status: 401, body: { error: 'Bad signature' } };
  let payload: any;
  try { payload = JSON.parse(raw); } catch { return { status: 400, body: { error: 'Bad JSON' } }; }
  const type = String(payload?.event_type || ''), d = payload?.data || {};

  if (type === 'transaction.canceled' || type === 'transaction.revised') {
    const txn = String(d.id || '');
    if (validTxn(txn)) await revoke(env, txn);
    return { status: 200, body: { ok: true } };
  }
  if ((type === 'adjustment.created' || type === 'adjustment.updated') && (d.action === 'refund' || d.action === 'chargeback')) {
    const txn = String(d.transaction_id || '');
    // Revoke on ANY approved refund/chargeback (full or partial): a partial refund
    // on a one-time license would otherwise leave Pro active at a fraction of price.
    if (d.status === 'approved' && validTxn(txn)) await revoke(env, txn);
    return { status: 200, body: { ok: true } };
  }
  if (type !== 'transaction.completed') return { status: 200, body: { ok: true, note: 'ignored' } };

  const txn = String(d.id || '');
  const items = Array.isArray(d.items) ? d.items : [];
  const forPro = items.some((i: any) => (i?.price?.id ?? i?.price_id) === priceId(env));
  if (!validTxn(txn) || !forPro) return { status: 200, body: { ok: true, note: 'ignored' } };
  await recordPaid(env, txn);
  return { status: 200, body: { ok: true } };
}

