// The website: the Worker that stores the owner's search log, and the page's side of it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { logFeedback, logOpen, logSearch, useDb } from '../src/log';
import { noBot, scriptOnly } from '../src/ui/reader';
import { checkCode, webDb } from '../src/web/client';
import { type Env, type Stmt, handle, MAX_ROWS } from '../src/web/worker';

const CODE = 'รหัสทดสอบ long-code-123';
const sql = new DatabaseSync(':memory:');
sql.exec(readFileSync(join(process.cwd(), 'src/web/schema.sql'), 'utf8'));

/** D1's prepare/bind/run over SQLite, so the real statements are executed. */
const DB = {
  prepare(q: string): Stmt {
    let args: unknown[] = [];
    const s: Stmt = {
      bind(...v) { args = v; return s; },
      async run() { return sql.prepare(q).run(...(args as never[])); },
    };
    return s;
  },
};
const env: Env = { DB, ASSETS: { fetch: async () => new Response('page') }, OWNER_CODE: CODE };
const rows = () => sql.prepare('SELECT * FROM searchlog ORDER BY at').all() as Array<Record<string, unknown>>;

const post = (body: unknown, headers: Record<string, string> = {}, e: Env = env) => handle(new Request('https://x.test/api/log', {
  method: 'POST',
  headers: { 'content-type': 'application/json', 'x-owner-code': encodeURIComponent(CODE), ...headers },
  body: typeof body === 'string' ? body : JSON.stringify(body),
}), e);
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const entry = (at: string, more: object = {}) => ({ at, v: 'test', src: 'typed', text: 'แหวน', q: '{}', ...more });

test('pages come from the built files; nothing under /api returns entries', async () => {
  assert.equal(await (await handle(new Request('https://x.test/'), env)).text(), 'page');
  for (const path of ['/api/log', '/api/other']) {
    assert.equal((await handle(new Request(`https://x.test${path}`, { headers: { 'x-owner-code': encodeURIComponent(CODE) } }), env)).status, 404);
  }
});

test('writing needs the owner code, and a missing or short code closes the log', async () => {
  const body = { id: id(1), entry: entry('2026-01-01T00:00:00Z') };
  assert.equal((await post(body, { 'x-owner-code': '' })).status, 401);
  assert.equal((await post(body, { 'x-owner-code': 'wrong-code-000' })).status, 401);
  assert.equal((await post(body, { 'x-owner-code': '%' })).status, 401);
  assert.equal((await post(body, {}, { ...env, OWNER_CODE: undefined })).status, 503);
  assert.equal((await post(body, { 'x-owner-code': 'short' }, { ...env, OWNER_CODE: 'short' })).status, 503);
  assert.equal(rows().length, 0);
});

test('bad bodies are refused and SQL in text stays text', async () => {
  assert.equal((await post('{')).status, 400);
  assert.equal((await post({ id: 'x', entry: entry('a') })).status, 400);
  assert.equal((await post({ id: id(1), entry: { text: 'no time' } })).status, 400);
  assert.equal((await post({ id: id(1), entry: entry('a') }, { 'content-type': 'text/plain' })).status, 415);
  assert.equal((await post('x'.repeat(50_000))).status, 413);
  assert.equal(rows().length, 0);
  const evil = "'); DROP TABLE searchlog; --";
  assert.equal((await post({ id: id(1), entry: entry('2026-01-01T00:00:00Z', { text: evil + 'y'.repeat(3000), how: 'nonsense', ok: true, extra: 1 }) })).status, 204);
  const [r] = rows();
  assert.ok(String(r.text).startsWith(evil));
  assert.equal(String(r.text).length, 1500);
  assert.equal(r.how, null);
  assert.equal(r.ok, 1);
  sql.exec('DELETE FROM searchlog');
});

test('the oldest entries are removed past the limit', async () => {
  const ins = sql.prepare("INSERT INTO searchlog (id, at, src, text) VALUES (?, ?, 'typed', 'old')");
  for (let i = 0; i < MAX_ROWS; i++) ins.run(id(i), `2025-01-01T00:00:00.${String(i).padStart(6, '0')}Z`);
  assert.equal((await post({ id: id(999999), entry: entry('2026-01-01T00:00:00Z') })).status, 204);
  assert.equal(rows().length, MAX_ROWS);
  assert.equal(rows()[0].id, id(1));
  sql.exec('DELETE FROM searchlog');
});

test('the page logs a search through the Worker and updates the same row', async () => {
  const real = globalThis.fetch;
  globalThis.fetch = ((path: string, init?: RequestInit) => handle(new Request(`https://x.test${path}`, init), env)) as typeof fetch;
  try {
    assert.equal(await checkCode(CODE), 'ok');
    assert.equal(await checkCode('not the code at all'), 'wrong');
    useDb(webDb(CODE));
    logSearch({ src: 'typed', how: 'rules', text: 'รองเท้า', ok: true, q: '{"a":1}' });
    logOpen('{"a":2}', 'รองเท้า');
    logFeedback('no', 'ฟิลเตอร์ผิด');
    await new Promise((r) => setTimeout(r, 100));
    assert.equal(rows().length, 1);
    assert.equal(rows()[0].opened, '{"a":2}');
    assert.equal(rows()[0].found, 'no');
    assert.equal(rows()[0].why, 'ฟิลเตอร์ผิด');
  } finally { globalThis.fetch = real; useDb(null); }
});

test('on the website the bot is never missed, and the page has the card and the notice', () => {
  scriptOnly();
  assert.equal(noBot(), '');
  const page = readFileSync(join(process.cwd(), 'src/page.html'), 'utf8');
  const ui = readFileSync(join(process.cwd(), 'src/ui/owner.ts'), 'utf8');
  for (const [, el] of ui.matchAll(/\$(?:in)?\('([a-z]+)'\)/g)) assert.ok(page.includes(`id="${el}"`), el);
  assert.ok(page.includes('id="readercard"'));
  assert.ok(page.includes("This product isn't affiliated with or endorsed by Grinding Gear Games in any way."));
});
