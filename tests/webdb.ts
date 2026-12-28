// The Worker's two databases for tests: D1's prepare/bind/run over real SQLite, with the real schemas.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { Book, Env, Stmt } from '../src/web/worker';

export const SECRET = 'test-turnstile-secret';
export const CODE = 'รหัสทดสอบ long-code-123';
export const EXPORT_KEY = 'e'.repeat(64);
/** What the owner sends in chat and the database keeps. */
export const hashOf = (key: string): string => createHash('sha256').update(key).digest('hex');
export const id = (n: number): string => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

function makeDb(schema: string) {
  const sql = new DatabaseSync(':memory:');
  sql.exec(readFileSync(join(process.cwd(), 'src/web', schema), 'utf8'));
  /** Statements run so far, to show what never reaches the database. */
  const ran: string[] = [];
  const db = {
    prepare(q: string): Stmt {
      let args: unknown[] = [];
      const note = (): void => { ran.push(q); };
      const s: Stmt = {
        bind(...v) { args = v; return s; },
        async run() { note(); return sql.prepare(q).run(...(args as never[])); },
        async first() { note(); return sql.prepare(q).get(...(args as never[])) ?? null; },
        async all() { note(); return { results: sql.prepare(q).all(...(args as never[])) }; },
      };
      return s;
    },
  };
  const rows = (book: Book = 'searchlog') => sql.prepare(`SELECT * FROM ${book} ORDER BY rowid`).all() as Array<Record<string, unknown>>;
  const count = (table = 'searchlog'): number => Number(sql.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get()!.n);
  /** Rows changed since the start; stays the same when nothing was written. */
  const written = (): number => Number(sql.prepare('SELECT total_changes() AS n').get()!.n);
  /** Adds n old entries, ids from..from+n-1. */
  const fill = (n: number, book: Book = 'searchlog', from = 1): void => {
    const ins = sql.prepare(book === 'feedback'
      ? "INSERT INTO feedback (id, at, message) VALUES (?, '2026-01-01T00:00:00Z', 'old')"
      : "INSERT INTO searchlog (id, at, src, text) VALUES (?, '2026-01-01T00:00:00Z', 'typed', 'old')");
    sql.exec('BEGIN');
    for (let i = 0; i < n; i++) ins.run(id(from + i));
    sql.exec('COMMIT');
  };
  return { db, sql, ran, rows, count, written, fill };
}
export type TestDb = ReturnType<typeof makeDb>;

/** `pub` is everybody's lane, `own` the owner's. */
export function makeEnv() {
  const pub = makeDb('schema-public.sql');
  const own = makeDb('schema-owner.sql');
  const openDoor = (key = EXPORT_KEY): void => { own.sql.prepare("INSERT OR REPLACE INTO logdoor VALUES ('export', ?)").run(hashOf(key)); };
  openDoor();
  const env: Env = { DB: own.db, PUBDB: pub.db, ASSETS: { fetch: async () => new Response('page') }, OWNER_CODE: CODE, TURNSTILE_SITEKEY: 'site-key', TURNSTILE_SECRET: SECRET };
  return { env, pub, own, openDoor };
}
