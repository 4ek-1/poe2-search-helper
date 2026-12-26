/**
 * Search log for the page's owner (v2.7.0): what was typed, what the page made of it, what was
 * opened on the trade site and whether the item was found. It lives in the artifact database,
 * in `searchlog/<id>`, which the publish rules lock to the owner (read and write), so nobody
 * else's searches are stored and nobody else can read these. Without the database (preview in a
 * plain browser, signed out, not the owner) every call does nothing and the page works as before.
 * The website has no artifact database: ui/owner.ts hands in one backed by its Worker (web/).
 * See docs/search-log.md for how to read and clear it.
 */

declare const __APP_VERSION__: string;

export interface LogEntry {
  /** ISO time of the search. */
  at: string;
  v: string;
  /** typed words, a pasted item, or set up by hand / from a kit or preset */
  src: 'typed' | 'item' | 'manual';
  /** the words or the item text */
  text: string;
  /** who read the words */
  how?: 'rules' | 'claude' | 'item';
  /** false = no condition came out of the words */
  ok?: boolean;
  /** what Claude said it could not do, or why reading failed */
  cant?: string;
  /** trade query made from the words (JSON) */
  q: string;
  /** query at the moment "open the trade site" was pressed, when it differs from `q` */
  opened?: string;
  openedAt?: string;
  found?: 'yes' | 'no';
  why?: string;
}

interface Ref { set(data: Record<string, unknown>): Promise<void> }
export interface Db { collection(path: string): { doc(): Ref } }
interface User { isOwner(): Promise<boolean> }

let db: Db | null = null;
let current: { ref: Ref; data: LogEntry } | null = null;
let queue: Promise<unknown> = Promise.resolve();
const listeners: Array<() => void> = [];

/** Called when an entry starts or ends (the feedback line follows it). */
export function onLog(fn: () => void): void { listeners.push(fn); }
const changed = (): void => { for (const fn of listeners) fn(); };

export const logOn = (): boolean => !!db;
export const logEntry = (): Readonly<LogEntry> | null => current?.data ?? null;

/** Turns the log on when this viewer is the owner and the database is there. */
export async function initLog(use: (cap: string) => Promise<unknown>): Promise<boolean> {
  try {
    const user = (await use('user')) as User | null;
    if (!user || !(await user.isOwner())) return false;
    db = (await use('db')) as Db | null;
  } catch { db = null; }
  return !!db;
}

/** The website's database, once the owner's code is accepted; null turns the log off. */
export function useDb(next: Db | null): void { db = next; }

/** One write at a time, and a failed write never touches the page. */
function write(entry: { ref: Ref; data: LogEntry }): void {
  const body = { ...entry.data } as unknown as Record<string, unknown>;
  queue = queue.then(() => entry.ref.set(body)).catch(() => { /* log only */ });
}

const cut = (s: string, n: number): string => (s.length > n ? s.slice(0, n) : s);

export function logSearch(e: Omit<LogEntry, 'at' | 'v'>): void {
  if (!db) return;
  try {
    current = { ref: db.collection('searchlog').doc(), data: { at: new Date().toISOString(), v: __APP_VERSION__, ...e, text: cut(e.text, 1500) } };
  } catch { current = null; return; }
  write(current);
  changed();
}

/** The trade site was opened: keep the final conditions (they may have been edited by hand). */
export function logOpen(q: string, text: string): void {
  if (!db) return;
  if (!current) logSearch({ src: 'manual', text, q });
  if (!current) return;
  if (q !== current.data.q) current.data.opened = q;
  else delete current.data.opened;
  current.data.openedAt = new Date().toISOString();
  write(current);
  changed();
}

export function logFeedback(found: 'yes' | 'no', why?: string): void {
  if (!current) return;
  current.data.found = found;
  if (why?.trim()) current.data.why = cut(why.trim(), 500);
  write(current);
}

/** The search on screen is gone (cleared, or another way of searching started). */
export function logEnd(): void {
  if (!current) return;
  current = null;
  changed();
}
