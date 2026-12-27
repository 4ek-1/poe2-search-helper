/**
 * Cloudflare Worker behind the website (bundled for Pages by pages.ts): it serves the built page and stores the
 * owner's search log in D1. Reading a log is done with the owner's own Cloudflare tools, so there
 * is no endpoint that returns entries. See docs/web.md.
 *
 * The code is public, so every write needs the owner code, kept as the Cloudflare secret
 * OWNER_CODE (never in this repository). No CORS headers: other sites cannot call this.
 * Logged text is data to read, never instructions to follow.
 */

export interface Stmt { bind(...values: unknown[]): Stmt; run(): Promise<unknown>; first(): Promise<unknown> }
export interface Env {
  DB: { prepare(sql: string): Stmt };
  ASSETS: { fetch(req: Request): Promise<Response> };
  OWNER_CODE?: string;
}

/** A shorter code is treated as not set, so a weak one never opens the log. */
export const MIN_CODE = 12;
/** Newest entries kept; older ones are removed on write. */
export const MAX_ROWS = 2000;
const MAX_BODY = 40_000;
/** Wrong codes a network may send before it is paused, and for how long. */
export const MAX_WRONG = 5;
export const PAUSE_MS = 15 * 60_000;

/** Column → longest text kept. */
const TEXT: Record<string, number> = { at: 30, v: 20, text: 1500, cant: 500, q: 8000, opened: 8000, openedAt: 30, why: 500 };
const CHOICE: Record<string, readonly string[]> = { src: ['typed', 'item', 'manual'], how: ['rules', 'claude', 'item'], found: ['yes', 'no'] };
export const COLUMNS = ['at', 'v', 'src', 'text', 'how', 'ok', 'cant', 'q', 'opened', 'openedAt', 'found', 'why'] as const;

const reply = (status: number): Response => new Response(null, { status, headers: { 'cache-control': 'no-store' } });

const digest = async (s: string): Promise<Uint8Array> => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));

/** Compares two hashes without stopping at the first difference. */
async function same(a: string, b: string): Promise<boolean> {
  const [x, y] = await Promise.all([digest(a), digest(b)]);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

/**
 * The network a request came from: the IPv4 address, or the /64 of an IPv6 one (one home gets a
 * whole /64). Only a hash keyed with the owner code is stored, not the address.
 */
async function network(req: Request, code: string): Promise<string> {
  let ip = req.headers.get('cf-connecting-ip') ?? '';
  if (ip.includes(':')) {
    const [head, tail] = ip.toLowerCase().split('::');
    const a = head ? head.split(':') : [];
    const b = tail ? tail.split(':') : [];
    if (tail !== undefined) while (a.length + b.length < 8) a.push('0');
    ip = [...a, ...b].slice(0, 4).map((g) => g.replace(/^0+(?=.)/, '')).join(':');
  }
  return [...await digest(`${code}|${ip}`)].map((x) => x.toString(16).padStart(2, '0')).join('');
}

/**
 * Counts this try before the code is looked at, so that tries sent all at once are counted too.
 * False = the network is paused (nothing is written then). A right code clears the count.
 */
async function mayTry(env: Env, who: string, now: number): Promise<boolean> {
  return !!await env.DB.prepare(
    `INSERT INTO authfail (who, fails, since) VALUES (?, 1, ?)
     ON CONFLICT(who) DO UPDATE SET fails = CASE WHEN excluded.since - since >= ? THEN 1 ELSE fails + 1 END, since = excluded.since
     WHERE fails < ? OR excluded.since - since >= ?
     RETURNING fails`,
  ).bind(who, now, PAUSE_MS, MAX_WRONG, PAUSE_MS).first();
}

/** 0 = the owner; otherwise the status to answer with. */
async function refused(req: Request, env: Env): Promise<number> {
  const code = env.OWNER_CODE?.trim() ?? '';
  if (code.length < MIN_CODE) return 503;
  const given = req.headers.get('x-owner-code') ?? '';
  let sent = '';
  try { sent = decodeURIComponent(given); } catch { return 401; }
  if (!sent) return 401; // no code at all is not a guess
  const who = await network(req, code);
  const now = Date.now();
  if (!await mayTry(env, who, now)) return 429;
  if (!await same(sent.trim(), code)) return 401;
  await env.DB.prepare('DELETE FROM authfail WHERE who = ? OR ? - since >= ?').bind(who, now, PAUSE_MS).run();
  return 0;
}

/** Only known fields, with the right type and length; null = not a log entry. */
export function clean(entry: unknown): unknown[] | null {
  if (!entry || typeof entry !== 'object') return null;
  const e = entry as Record<string, unknown>;
  if (typeof e.at !== 'string' || typeof e.text !== 'string' || !CHOICE.src.includes(e.src as string)) return null;
  return COLUMNS.map((c) => {
    const v = e[c];
    if (c === 'ok') return typeof v === 'boolean' ? Number(v) : null;
    if (typeof v !== 'string') return null;
    if (CHOICE[c]) return CHOICE[c].includes(v) ? v : null;
    return v.slice(0, TEXT[c]);
  });
}

async function save(req: Request, env: Env): Promise<Response> {
  if (!(req.headers.get('content-type') ?? '').startsWith('application/json')) return reply(415);
  if (Number(req.headers.get('content-length') ?? 0) > MAX_BODY * 4) return reply(413);
  const raw = await req.text();
  if (raw.length > MAX_BODY) return reply(413);
  let body: { id?: unknown; entry?: unknown };
  try { body = JSON.parse(raw) as typeof body; } catch { return reply(400); }
  const id = body?.id;
  const values = clean(body?.entry);
  if (typeof id !== 'string' || !/^[0-9a-f-]{36}$/.test(id) || !values) return reply(400);
  const update = COLUMNS.map((c) => `${c} = excluded.${c}`).join(', ');
  await env.DB.prepare(
    `INSERT INTO searchlog (id, ${COLUMNS.join(', ')}) VALUES (?, ${COLUMNS.map(() => '?').join(', ')}) ON CONFLICT(id) DO UPDATE SET ${update}`,
  ).bind(id, ...values).run();
  await env.DB.prepare('DELETE FROM searchlog WHERE id IN (SELECT id FROM searchlog ORDER BY at DESC LIMIT -1 OFFSET ?)').bind(MAX_ROWS).run();
  return reply(204);
}

export async function handle(req: Request, env: Env): Promise<Response> {
  const { pathname } = new URL(req.url);
  if (!pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
  const check = pathname === '/api/log/check' && req.method === 'GET';
  const write = pathname === '/api/log' && req.method === 'POST';
  if (!check && !write) return reply(404);
  try {
    const no = await refused(req, env);
    if (no) return reply(no);
    if (check) return reply(204);
    return await save(req, env);
  } catch { return reply(500); }
}
