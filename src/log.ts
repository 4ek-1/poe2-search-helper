/**
 * Search log: what was typed, what the page made of it, what was opened on the trade site and
 * whether the item was found. One entry per search. Where entries go is a `Sink`:
 *   claude.ai page  the artifact database, `searchlog/<id>`, written on every change. The publish
 *                   rules lock it to the page's owner, so nobody else's searches are stored there.
 *   website         web/client.ts: kept on the device, sent once when the entry is finished.
 *                   Everybody's searches, unless the person switched it off (ui/tracking.ts).
 * Without a sink every call does nothing, and a failing one never touches the page.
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

type Data = Record<string, unknown>;
export interface Sink {
  /** The entry is new or changed; `id` stays the same for one search. */
  save(id: string, data: Data): void;
  /** Nothing more will change in this entry. */
  finish(id: string): void;
}
interface Db { collection(path: string): { doc(): { set(data: Data): Promise<void> } } }
interface User { isOwner(): Promise<boolean> }

let sink: Sink | null = null;
let current: { id: string; data: LogEntry; finished: boolean } | null = null;
const listeners: Array<() => void> = [];

/** Called when an entry starts or ends (the feedback line follows it). */
export function onLog(fn: () => void): void { listeners.push(fn); }
const changed = (): void => { for (const fn of listeners) fn(); };

export const logOn = (): boolean => !!sink;
export const logEntry = (): Readonly<LogEntry> | null => current?.data ?? null;

/** Where entries go from now on; null turns the log off. */
export function useSink(next: Sink | null): void { sink = next; if (!next) logEnd(); }

/** The artifact database: one document per search, one write at a time. */
function dbSink(db: Db): Sink {
  const refs = new Map<string, { set(data: Data): Promise<void> }>();
  let queue: Promise<unknown> = Promise.resolve();
  return {
    save(id, data) {
      const ref = refs.get(id) ?? db.collection('searchlog').doc();
      refs.set(id, ref);
      queue = queue.then(() => ref.set(data)).catch(() => { /* log only */ });
    },
    finish(id) { refs.delete(id); },
  };
}

/** claude.ai page: turns the log on when this viewer is the owner and the database is there. */
export async function initLog(use: (cap: string) => Promise<unknown>): Promise<boolean> {
  try {
    const user = (await use('user')) as User | null;
    if (!user || !(await user.isOwner())) return false;
    const db = (await use('db')) as Db | null;
    sink = db ? dbSink(db) : null;
  } catch { sink = null; }
  return !!sink;
}

const cut = (s: string, n: number): string => (s.length > n ? s.slice(0, n) : s);

/** A random id in the usual 8-4-4-4-12 form. */
export const newId = (): string => {
  const h = [...crypto.getRandomValues(new Uint8Array(16))].map((x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
};

function put(): void {
  if (!current || current.finished) return;
  try { sink?.save(current.id, { ...current.data } as unknown as Data); } catch { /* log only */ }
}

function finish(): void {
  if (!current || current.finished) return;
  current.finished = true;
  try { sink?.finish(current.id); } catch { /* log only */ }
}

export function logSearch(e: Omit<LogEntry, 'at' | 'v'>): void {
  if (!sink) return;
  finish(); // the search before this one is over
  current = { id: newId(), data: { at: new Date().toISOString(), v: __APP_VERSION__, ...e, text: cut(e.text, 1500) }, finished: false };
  put();
  changed();
}

/** The trade site was opened: keep the final conditions (they may have been edited by hand). */
export function logOpen(q: string, text: string): void {
  if (!sink) return;
  if (current?.finished) {
    // already answered and sent: the same conditions again are no news, edited ones are a new search
    if (q === (current.data.opened ?? current.data.q)) return;
    current = null;
  }
  if (!current) logSearch({ src: 'manual', text, q });
  if (!current) return;
  if (q !== current.data.q) current.data.opened = q;
  else delete current.data.opened;
  current.data.openedAt = new Date().toISOString();
  put();
  changed();
}

/** "Found" or "not found" with its reason finishes the entry; "not found" alone waits for a reason. */
export function logFeedback(found: 'yes' | 'no', why?: string): void {
  if (!current || current.finished) return;
  current.data.found = found;
  if (why?.trim()) current.data.why = cut(why.trim(), 500);
  put();
  if (found === 'yes' || current.data.why) finish();
}

/** The search on screen is gone (cleared, or another way of searching started). */
export function logEnd(): void {
  if (!current) return;
  finish();
  current = null;
  changed();
}
