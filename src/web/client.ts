/**
 * The website's side of the search log and of feedback. An entry stays on this device
 * (localStorage) while its search is on screen and is sent once, when it is finished:
 *   - "found" was pressed, or "not found" got its reason
 *   - a new search started, or this one was cleared
 *   - the site is opened again (whatever was left from last time)
 * Which lane it goes to is decided here: a device with an owner pass (ui/owner.ts) writes to the
 * owner's database, every other one needs a pass from the bot check (ui/botcheck.ts) and writes to
 * the public one. Nothing here ever throws into the page.
 */
import type { Sink } from '../log';

export const PENDING_KEY = 'poe2-log-pending';
export const PASS_KEY = 'poe2-log-pass';
export const OWNER_KEY = 'poe2-owner-pass';
/** Newest entries kept while they cannot be sent; fits one flush under the per-minute limit. */
export const MAX_PENDING = 10;

type Item = { id: string; entry: Record<string, unknown> };
type Pass = { pass: string; until: number };

// ---- localStorage, or memory where the browser refuses it ----

const memory = new Map<string, string>();
export function read(key: string): string | null {
  try { return localStorage.getItem(key) ?? memory.get(key) ?? null; } catch { return memory.get(key) ?? null; }
}
export function write(key: string, value: string | null): void {
  memory.delete(key);
  try {
    if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, value);
  } catch { if (value !== null) memory.set(key, value); }
}

export function pending(): Item[] {
  try {
    const list: unknown = JSON.parse(read(PENDING_KEY) ?? '[]');
    return Array.isArray(list) ? list.filter((x): x is Item => typeof x?.id === 'string' && !!x.entry) : [];
  } catch { return []; }
}
const store = (list: Item[]): void => write(PENDING_KEY, list.length ? JSON.stringify(list.slice(-MAX_PENDING)) : null);
const drop = (id: string): void => store(pending().filter((x) => x.id !== id));

/** A saved pass that has not ended, or ''. */
function passIn(key: string): string {
  try {
    const p = JSON.parse(read(key) ?? 'null') as Pass | null;
    return p && typeof p.pass === 'string' && p.until > Date.now() ? p.pass : '';
  } catch { return ''; }
}
export const pass = (): string => passIn(PASS_KEY);
/** This device was made the owner's. Stays true when its pass no longer works, so that the owner's searches never slip into the public database. */
export const isOwner = (): boolean => read(OWNER_KEY) !== null;
export const ownerPassOk = (): boolean => !!passIn(OWNER_KEY);
export const leaveOwner = (): void => write(OWNER_KEY, null);

/** Header for the lane of this device, or null while it has no working pass. */
function lane(): Record<string, string> | null {
  const p = passIn(isOwner() ? OWNER_KEY : PASS_KEY);
  return p ? { [isOwner() ? 'x-owner-pass' : 'x-pass']: p } : null;
}

// ---- getting a pass ----

/** Is the public lane on, and with which Turnstile key? 'off' = not set up; null = could not ask. */
export async function siteKey(): Promise<string | null> {
  try {
    const r = await fetch('/api/log/pass');
    if (r.status === 503) return 'off';
    const k = r.ok ? (await r.json() as { sitekey?: unknown }).sitekey : null;
    return typeof k === 'string' && k ? k : null;
  } catch { return null; }
}

/** Trades a Turnstile token for a pass that this device keeps. */
export async function getPass(token: string): Promise<boolean> {
  try {
    const r = await fetch('/api/log/pass', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token }) });
    if (!r.ok) return false;
    write(PASS_KEY, JSON.stringify(await r.json()));
    return !!pass();
  } catch { return false; }
}

/** 'ok', or why this device cannot become the owner's with this code. */
export type CodeCheck = 'ok' | 'wrong' | 'wait' | 'unset' | 'offline';

/** Trades the owner code for an owner pass; the code itself is not kept on the device. */
export async function checkCode(code: string): Promise<CodeCheck> {
  try {
    // in the body, not a header or the address, so that no log of requests picks it up
    const r = await fetch('/api/log/check', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code }) });
    if (r.status === 200) { write(OWNER_KEY, JSON.stringify(await r.json())); return ownerPassOk() ? 'ok' : 'offline'; }
    if (r.status === 401) return 'wrong';
    if (r.status === 429) return 'wait';
    return r.status === 503 ? 'unset' : 'offline';
  } catch { return 'offline'; }
}

// ---- sending ----

/** The entry still on screen; it is not sent yet. */
let open = '';
let busy = false;
let again = false;
let needPass: () => void = () => {};

/** Called when the Worker no longer takes the pass of this device's lane. */
export function onNeedPass(fn: () => void): void { needPass = fn; }

/** Sends one entry; the status, 401 when there is no working pass, 0 when offline. */
async function send(path: string, item: Item): Promise<number> {
  const head = lane();
  if (!head) return 401;
  const key = isOwner() ? OWNER_KEY : PASS_KEY;
  try {
    const { status } = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json', ...head }, body: JSON.stringify(item) });
    if (status === 401) {
      write(key, key === OWNER_KEY ? '{}' : null); // still the owner's device, but it needs the code again
      needPass();
    }
    return status;
  } catch { return 0; }
}

/** Sends finished entries one by one; stops at the first one that cannot go now. */
export async function flush(): Promise<void> {
  if (busy) { again = true; return; }
  busy = true;
  try {
    do {
      again = false;
      for (const item of pending()) {
        if (item.id === open) continue;
        const status = await send('/api/log', item);
        // offline, no pass, or the Worker or its database has a bad moment: keep it for later
        if (!status || status === 401 || status >= 500) return;
        drop(item.id); // stored, over a limit (then it is not logged), or not acceptable
        if (status === 429) return;
      }
    } while (again);
  } catch { /* log only */ } finally { busy = false; }
}

export const webSink: Sink = {
  save(id, entry) {
    open = id;
    store([...pending().filter((x) => x.id !== id), { id, entry }]);
  },
  finish(id) {
    if (open === id) open = '';
    void flush();
  },
};

/** Logging was switched off, or is not set up here: forget what was waiting. */
export function forget(): void { open = ''; write(PENDING_KEY, null); }

/** 'pass' = the bot check comes first; the text stays in the box for every answer but 'sent'. */
export type Sent = 'sent' | 'pass' | 'limit' | 'offline';

/** Feedback is sent at once and never kept on the device. `id` is the same when it is tried again. */
export async function sendFeedback(id: string, entry: { at: string; v: string; message: string }): Promise<Sent> {
  const status = await send('/api/feedback', { id, entry });
  if (status === 204) return 'sent';
  if (status === 401) return 'pass';
  return status === 429 ? 'limit' : 'offline';
}
