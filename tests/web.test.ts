// The website: the Worker with its two lanes (the owner's and everybody's), and the page's side of it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { logEnd, logEntry, logFeedback, logOn, logOpen, logSearch, useSink } from '../src/log';
import { initContact } from '../src/ui/contact';
import { initOwner, LOCK_KEY, OLD_CODE_KEY, TAP_GAP, TAPS } from '../src/ui/owner';
import { noBot, scriptOnly } from '../src/ui/reader';
import { initTracking, OFF_KEY, SEEN_KEY } from '../src/ui/tracking';
import { flush, forget, MAX_PENDING, OWNER_KEY, PASS_KEY, PENDING_KEY, pending, webSink } from '../src/web/client';
import { BOOKS, type Env, FEEDBACK_LIMITS, handle, LIMITS, makePass, MAX_WRONG, OWNER_MS, PASS_MS, PAUSE_MS } from '../src/web/worker';
import { CODE, id, makeEnv, SECRET } from './webdb';

const MAX_ROWS = BOOKS.searchlog.keep;
const DAY = 86_400_000;
const entry = (more: object = {}) => ({ at: '2026-12-28T00:00:00Z', v: 'test', src: 'typed', text: 'แหวน', q: '{}', ...more });
const goodPass = (now = Date.now()) => makePass(SECRET, now + PASS_MS);
async function post(env: Env, body: unknown, o: { pass?: string; ip?: string; headers?: Record<string, string> } = {}): Promise<number> {
  const headers = { 'content-type': 'application/json', 'cf-connecting-ip': o.ip ?? '203.0.113.1', 'x-pass': o.pass ?? await goodPass(), ...o.headers };
  return (await handle(new Request('https://x.test/api/log', { method: 'POST', headers, body: typeof body === 'string' ? body : JSON.stringify(body) }), env)).status;
}
/** Replaces fetch for one test. */
async function withFetch(fn: typeof fetch, run: () => Promise<void>): Promise<void> {
  const real = globalThis.fetch;
  globalThis.fetch = fn;
  try { await run(); } finally { globalThis.fetch = real; }
}

test('pages come from the built files; no open endpoint returns entries', async () => {
  const { env } = makeEnv();
  assert.equal(await (await handle(new Request('https://x.test/'), env)).text(), 'page');
  for (const path of ['/api/log', '/api/other', '/api/feedback']) assert.equal((await handle(new Request(`https://x.test${path}`), env)).status, 404);
});

test('without the Turnstile keys or its database the public lane is off', async () => {
  const { env, pub: { count } } = makeEnv();
  for (const e of [{ ...env, TURNSTILE_SECRET: undefined }, { ...env, TURNSTILE_SITEKEY: '' }, { ...env, PUBDB: undefined }]) {
    assert.equal((await handle(new Request('https://x.test/api/log/pass'), e)).status, 503);
    assert.equal(await post(e, { id: id(1), entry: entry() }), 503);
  }
  assert.equal(count(), 0);
});

test('a pass is given only for a token Turnstile accepts, and only the site key is told', async () => {
  const { env, pub: { ran } } = makeEnv();
  const ask = (token: unknown) => handle(new Request('https://x.test/api/log/pass', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token }) }), env);
  const told = await (await handle(new Request('https://x.test/api/log/pass'), env)).text();
  assert.equal(told, '{"sitekey":"site-key"}');
  let answer: () => Response = () => Response.json({ success: true });
  await withFetch((async (url: string, init: RequestInit) => {
    assert.equal(url, 'https://challenges.cloudflare.com/turnstile/v0/siteverify');
    assert.equal(JSON.parse(String(init.body)).secret, SECRET);
    return answer();
  }) as typeof fetch, async () => {
    const r = await ask('good');
    assert.equal(r.status, 200);
    const { pass, until } = await r.json() as { pass: string; until: number };
    assert.ok(until > Date.now() + PASS_MS - 5000);
    assert.equal(await post(env, { id: id(1), entry: entry() }, { pass }), 204);
    ran.length = 0;
    answer = () => Response.json({ success: false });
    assert.equal((await ask('bad')).status, 403);
    answer = () => Response.json({ success: false, 'error-codes': ['timeout-or-duplicate', 'x\n<b>'] });
    const logged: string[] = [];
    const log = console.log;
    console.log = (line: string) => { logged.push(line); };
    try {
      const used = await ask('used');
      assert.deepEqual([used.status, used.headers.get('x-why')], [403, null]);
      answer = () => Response.json({ success: false, 'error-codes': ['invalid-input-secret'] });
      const unset = await ask('any');
      assert.deepEqual([unset.status, unset.headers.get('x-why')], [503, null]);
    } finally { console.log = log; }
    // the reason stays on the server
    assert.deepEqual(logged, ['turnstile refused: timeout-or-duplicate', 'turnstile refused: invalid-input-secret']);
    answer = () => { throw new Error('down'); };
    assert.equal((await ask('x')).status, 502);
    for (const t of ['', 5, null, 'x'.repeat(3000)]) assert.equal((await ask(t)).status, 400);
    assert.equal(ran.length, 0); // asking for a pass never uses the database
  });
});

test('forged, changed, ended and too long passes are refused before the database is used', async () => {
  const { env, pub: { ran } } = makeEnv();
  const now = Date.now();
  const good = await goodPass(now);
  const [until, sig] = good.split('.');
  const bad = [
    '', 'x', `${until}.${'0'.repeat(64)}`, `${Number(until) - 1}.${sig}`, `${until}.${sig.slice(1)}`, sig,
    await makePass('another-secret', now + 1000), // signed with a guessed secret
    await makePass(SECRET, now - 1), // ended
    await makePass(SECRET, now + PASS_MS + 60_000), // longer than this site gives
  ];
  for (const pass of bad) assert.equal(await post(env, { id: id(1), entry: entry() }, { pass }), 401, pass);
  assert.equal(ran.length, 0);
  assert.equal(await post(env, { id: id(1), entry: entry() }, { pass: good }), 204);
});

test('bad bodies are refused and SQL in text stays text', async () => {
  const { env, pub: { rows, count, ran } } = makeEnv();
  assert.equal(await post(env, '{'), 400);
  assert.equal(await post(env, 'null'), 400);
  assert.equal(await post(env, { id: 'x', entry: entry() }), 400);
  assert.equal(await post(env, { id: '-'.repeat(36), entry: entry() }), 400);
  assert.equal(await post(env, { id: id(1), entry: { text: 'no time' } }), 400);
  assert.equal(await post(env, { id: id(1), entry: entry() }, { headers: { 'content-type': 'text/plain' } }), 415);
  assert.equal(await post(env, 'x'.repeat(50_000)), 413);
  assert.equal(ran.length, 0);
  const evil = "'); DROP TABLE searchlog; --";
  assert.equal(await post(env, { id: id(1), entry: entry({ text: evil + 'y'.repeat(3000), how: 'nonsense', ok: true, extra: 1 }) }), 204);
  const [r] = rows();
  assert.ok(String(r.text).startsWith(evil));
  assert.equal(String(r.text).length, 1500);
  assert.equal(r.how, null);
  assert.equal(r.ok, 1);
  assert.equal(count(), 1);
});

test('the same search sent twice is stored once and not changed', async () => {
  const { env, pub: { rows } } = makeEnv();
  assert.equal(await post(env, { id: id(1), entry: entry({ found: 'yes' }) }), 204);
  assert.equal(await post(env, { id: id(1), entry: entry({ text: 'changed' }) }), 204);
  assert.equal(rows().length, 1);
  assert.equal(rows()[0].text, 'แหวน');
});

test('a full book drops its oldest entry for a new one, also after an export emptied part of it', async () => {
  const { env, pub: { sql, rows, count, fill } } = makeEnv();
  fill(MAX_ROWS);
  assert.equal(await post(env, { id: id(900001), entry: entry() }), 204);
  assert.equal(count(), MAX_ROWS);
  assert.equal(rows()[0].id, id(2));
  sql.exec('DELETE FROM searchlog WHERE rowid <= 5000');
  assert.equal(await post(env, { id: id(900002), entry: entry() }), 204);
  assert.equal(count(), MAX_ROWS - 5000 + 2);
  sql.exec('DELETE FROM searchlog'); // rowid starts again at 1
  assert.equal(await post(env, { id: id(900003), entry: entry() }), 204);
  assert.equal(count(), 1);
});

test('limits per network: 10 a minute, 100 an hour, 300 a day; others go on', async (t) => {
  const { env, pub: { count, ran } } = makeEnv();
  let now = Math.ceil(Date.now() / DAY) * DAY;
  t.mock.method(Date, 'now', () => now);
  const pass = await goodPass(now);
  let n = 0;
  const send = (ip = '203.0.113.7') => post(env, { id: id(++n), entry: entry() }, { pass, ip });
  for (let i = 0; i < LIMITS.minute; i++) assert.equal(await send(), 204);
  ran.length = 0;
  assert.equal(await send(), 429);
  assert.equal(ran.filter((q) => /searchlog/.test(q)).length, 0); // refused: the book is not touched
  assert.equal(await send('198.51.100.1'), 204);
  const until = async (want: number) => { // sends as fast as the minute limit lets through
    let ok = 0;
    for (;;) {
      now += 60_000;
      for (let i = 0; i < LIMITS.minute; i++) { if (await send() !== 204) return ok; ok++; }
      if (ok > want) return ok;
    }
  };
  assert.equal(await until(LIMITS.hour), LIMITS.hour - LIMITS.minute);
  const day = Math.floor(now / DAY);
  now = (Math.floor(now / 3_600_000) + 1) * 3_600_000 - 60_000;
  assert.equal(await until(LIMITS.hour), LIMITS.hour);
  now = (Math.floor(now / 3_600_000) + 1) * 3_600_000 - 60_000;
  assert.equal(await until(LIMITS.hour), LIMITS.hour);
  now = (Math.floor(now / 3_600_000) + 1) * 3_600_000;
  assert.equal(await send(), 429); // 300 today
  assert.equal(count(), LIMITS.day + 1);
  now = (day + 1) * DAY;
  assert.equal(await send(), 204);
  assert.equal(count('loglimit'), 2); // yesterday's networks are forgotten
});

test('one IPv6 /64 is one network, and no address is kept', async () => {
  const { env, pub: { sql } } = makeEnv();
  for (let i = 1; i <= LIMITS.minute; i++) assert.equal(await post(env, { id: id(i), entry: entry() }, { ip: `2001:db8:1:2::${i}` }), 204);
  assert.equal(await post(env, { id: id(50), entry: entry() }, { ip: '2001:0db8:0001:0002:ffff:ffff:ffff:ffff' }), 429);
  assert.equal(await post(env, { id: id(51), entry: entry() }, { ip: '2001:db8:1:3::1' }), 204);
  assert.doesNotMatch(JSON.stringify(sql.prepare('SELECT * FROM loglimit').all()), /2001|db8/);
});

test('a flood from many networks stops at 2,000 a day and writes nothing after that', async () => {
  const { env, pub: { sql, count } } = makeEnv();
  const pass = await goodPass();
  const send = (n: number) => post(env, { id: id(n), entry: entry() }, { pass, ip: `10.${n >> 16}.${(n >> 8) & 255}.${n & 255}` });
  const got: number[] = [];
  for (let n = 1; n <= LIMITS.all + 200; n += 50) got.push(...await Promise.all(Array.from({ length: 50 }, (_, i) => send(n + i))));
  assert.equal(got.filter((s) => s === 204).length, LIMITS.all);
  assert.equal(got.filter((s) => s === 429).length, 200);
  assert.equal(count(), LIMITS.all);
  const written = () => Number(sql.prepare('SELECT total_changes() AS n').get()!.n);
  const before = written();
  for (let n = 9000; n < 9100; n++) assert.equal(await send(n), 429);
  assert.equal(written(), before);
});

// ---- the owner's lane ----

const ask = (env: Env, code: string, ip = '203.0.113.7') => handle(new Request('https://x.test/api/log/check', {
  method: 'POST', headers: { 'content-type': 'application/json', 'cf-connecting-ip': ip }, body: JSON.stringify({ code }),
}), env);
const asOwner = async (env: Env, path: string, body: unknown, pass?: string): Promise<number> => (await handle(new Request(`https://x.test${path}`, {
  method: 'POST', headers: { 'content-type': 'application/json', 'cf-connecting-ip': '203.0.113.7', 'x-owner-pass': pass ?? await makePass(CODE, Date.now() + 1000, 'owner') }, body: JSON.stringify(body),
}), env)).status;

test('the owner code opens the owner lane: own database, no limits, no bot check, nothing in the public one', async () => {
  const { env, own, pub } = makeEnv();
  const r = await ask(env, CODE);
  assert.equal(r.status, 200);
  const { pass, until } = await r.json() as { pass: string; until: number };
  assert.ok(until > Date.now() + OWNER_MS - 5000);
  own.ran.length = 0;
  const e = { ...env, TURNSTILE_SECRET: '' }; // works also while the public lane is off
  for (let n = 1; n <= 50; n++) assert.equal(await asOwner(e, '/api/log', { id: id(n), entry: entry() }, pass), 204);
  for (let n = 1; n <= 20; n++) assert.equal(await asOwner(e, '/api/feedback', { id: id(n), entry: { at: 'x', v: 't', message: 'hi' } }, pass), 204);
  assert.deepEqual([own.count(), own.count('feedback'), pub.count(), pub.count('feedback')], [50, 20, 0, 0]);
  assert.equal(own.ran.filter((q) => /authfail|loglimit/.test(q)).length, 0); // the code is not counted again per search
});

test('the owner code is taken only from a small JSON body of a POST', async () => {
  const { env, own } = makeEnv();
  const send = (init: RequestInit) => handle(new Request('https://x.test/api/log/check', init), env);
  const json = { 'content-type': 'application/json', 'cf-connecting-ip': '203.0.113.7' };
  assert.equal((await send({ headers: { 'x-owner-code': encodeURIComponent(CODE) } })).status, 404); // the old way is gone
  assert.equal((await send({ method: 'POST', headers: { 'content-type': 'text/plain' }, body: JSON.stringify({ code: CODE }) })).status, 415);
  assert.equal((await send({ method: 'POST', headers: json, body: JSON.stringify({ code: 'x'.repeat(2000) }) })).status, 413);
  assert.equal((await send({ method: 'POST', headers: json, body: 'not json' })).status, 400);
  for (const code of [undefined, 5, '']) assert.equal((await send({ method: 'POST', headers: json, body: JSON.stringify({ code }) })).status, 401);
  assert.equal(own.count('authfail'), 0); // none of these counts as a guess
  const thai = 'รหัสเจ้าของภาษาไทยยาวพอ';
  assert.equal((await ask({ ...env, OWNER_CODE: thai }, ` ${thai} `)).status, 200);
});

test('owner passes: forged, ended, for the other lane, or from an old code are refused', async () => {
  const { env, own, pub } = makeEnv();
  const now = Date.now();
  own.ran.length = 0;
  for (const pass of ['', 'x', await makePass(CODE, now - 1, 'owner'), await makePass(CODE, now + 1000), await makePass(SECRET, now + 1000), await makePass(SECRET, now + 1000, 'owner'),
    await makePass('the old owner code', now + 1000, 'owner'), await makePass(CODE, now + OWNER_MS + 60_000, 'owner')]) {
    assert.equal(await asOwner(env, '/api/log', { id: id(1), entry: entry() }, pass), 401, pass);
  }
  assert.equal(await post(env, { id: id(1), entry: entry() }, { pass: await makePass(CODE, now + 1000, 'owner') }), 401); // and not in the public lane either
  assert.equal(own.ran.length + pub.ran.length, 0);
  assert.equal(await asOwner({ ...env, OWNER_CODE: 'short' }, '/api/log', { id: id(1), entry: entry() }), 503);
});

test('five wrong codes pause that network for 15 minutes, even for the right code; no address is kept', async (t) => {
  const { env, own } = makeEnv();
  let now = 1_800_000_000_000;
  t.mock.method(Date, 'now', () => now);
  assert.equal((await ask(env, '')).status, 401);
  assert.equal(own.count('authfail'), 0); // no code at all is not a guess
  for (let i = 0; i < MAX_WRONG; i++) assert.equal((await ask(env, 'wrong-code-000')).status, 401);
  assert.equal((await ask(env, CODE)).status, 429);
  assert.equal((await ask(env, CODE, '198.51.100.1')).status, 200); // another network is not affected
  assert.doesNotMatch(JSON.stringify(own.sql.prepare('SELECT * FROM authfail').all()), /203\.0/);
  now += PAUSE_MS - 1;
  const before = own.written();
  assert.equal((await ask(env, CODE)).status, 429);
  assert.equal(own.written(), before); // a try during the pause writes nothing and does not extend it
  now += 1;
  assert.equal((await ask(env, CODE)).status, 200);
  assert.equal(own.count('authfail'), 0);
  assert.equal((await ask({ ...env, OWNER_CODE: undefined }, CODE)).status, 503);
});

test('the owner schema can be run on the database made before 3.1 and keeps its rows', () => {
  const { own } = makeEnv();
  own.fill(3);
  own.sql.exec('CREATE INDEX searchlog_at ON searchlog (at)');
  own.sql.exec(readFileSync(join(process.cwd(), 'src/web/schema-owner.sql'), 'utf8'));
  assert.equal(own.count(), 3);
  assert.equal(own.sql.prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE name = 'searchlog_at'").get()!.n, 0);
});

// ---- feedback ----

test('feedback: 5 a minute and 100 an hour per network, 2,000 a day together, the newest 2,000 kept', async (t) => {
  const { env, pub } = makeEnv();
  let now = Math.ceil(Date.now() / DAY) * DAY;
  t.mock.method(Date, 'now', () => now);
  const pass = await goodPass(now);
  let n = 0;
  const send = async (ip = '203.0.113.7', message: unknown = 'อยากได้ปุ่ม') => (await handle(new Request('https://x.test/api/feedback', {
    method: 'POST', headers: { 'content-type': 'application/json', 'cf-connecting-ip': ip, 'x-pass': pass }, body: JSON.stringify({ id: id(++n), entry: { at: 'now', v: 't', message } }),
  }), env)).status;
  for (const bad of ['', '   ', 5, null]) assert.equal(await send(undefined, bad), 400);
  for (let i = 0; i < FEEDBACK_LIMITS.minute; i++) assert.equal(await send(), 204);
  assert.equal(await send(), 429);
  assert.equal(await post(env, { id: id(1), entry: entry() }, { pass, ip: '203.0.113.7' }), 204); // searches are counted apart
  for (let m = 0; m < 19; m++) { now += 60_000; for (let i = 0; i < 5; i++) assert.equal(await send(), 204); }
  now += 60_000;
  assert.equal(await send(), 429); // 100 this hour
  assert.equal(pub.count('feedback'), 100);
  pub.fill(1950, 'feedback', 500_000);
  assert.equal(await send('198.51.100.9', 'x'.repeat(5000)), 204);
  assert.equal(pub.count('feedback'), BOOKS.feedback.keep);
  assert.equal(String(pub.rows('feedback').at(-1)!.message).length, 1000);
  pub.sql.exec("UPDATE loglimit SET dn = 2000 WHERE who = 'all:feedback'");
  const before = pub.written();
  assert.equal(await send('198.51.100.10'), 429);
  assert.equal(pub.written(), before);
});

// ---- the page's side ----

/** Just enough of a browser: elements by id, localStorage, and a Turnstile that answers when told. */
function fakePage(start: Record<string, string> = {}, hash = '') {
  const store = new Map(Object.entries(start));
  const make = () => {
    const classes = new Set<string>(['hidden']);
    const on: Record<string, (ev: unknown) => void> = {};
    return {
      classes, value: '', disabled: false, textContent: '', attrs: {} as Record<string, string>,
      onclick: null as null | (() => void),
      classList: { add: (c: string) => classes.add(c), remove: (c: string) => classes.delete(c), contains: (c: string) => classes.has(c), toggle: (c: string, yes: boolean) => { if (yes) classes.add(c); else classes.delete(c); } },
      setAttribute(k: string, v: string) { this.attrs[k] = v; },
      querySelector: () => null, querySelectorAll: () => [], focus: () => {}, scrollIntoView: () => {},
      addEventListener: (type: string, fn: (ev: unknown) => void) => { on[type] = fn; },
      fire: (type = 'click', ev: object = {}) => on[type]({ preventDefault: () => {}, ...ev }),
    };
  };
  const els: Record<string, ReturnType<typeof make>> = {};
  const el = (name: string) => (els[name] ??= make());
  const boxes: Array<Record<string, (x?: unknown) => unknown>> = [];
  const loc = { hash, pathname: '/' };
  Object.assign(globalThis, {
    document: { getElementById: el, querySelector: () => null },
    localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); } },
    location: loc, history: { replaceState: (_: unknown, __: string, url: string) => { loc.pathname = '/'; loc.hash = url.slice(1); } },
    window: { addEventListener: () => {}, turnstile: { render: (_: unknown, o: never) => { boxes.push(o); return 'w1'; }, remove: () => {} } },
  });
  /** Presses one side of the switch in settings. */
  const flip = (to: 'on' | 'off') => el('senddata').fire('click', { target: { closest: () => ({ dataset: { send: to } }) } });
  return { store, boxes, el, loc, flip, shown: (name: string) => !el(name).classes.has('hidden'), asking: () => el('botbox').classes.has('ask') };
}
const settle = () => new Promise((r) => setTimeout(r, 30));
const site = (env: Env, verify = true): typeof fetch => (async (url: string, init?: RequestInit) => url.startsWith('/')
  ? handle(new Request(`https://x.test${url}`, { ...init, headers: { ...init?.headers as object, 'cf-connecting-ip': '203.0.113.5' } }), env)
  : Response.json({ success: verify })) as typeof fetch;
const start = () => { initTracking(); initContact(); initOwner(); };
const saved = async (key = PASS_KEY) => ({ [key]: JSON.stringify({ pass: key === OWNER_KEY ? await makePass(CODE, Date.now() + DAY, 'owner') : await goodPass(), until: Date.now() + DAY }), [SEEN_KEY]: '1' });
/** Ends one page's life: a new page load knows of no open search. */
const close = () => { const left = localStorage.getItem(PENDING_KEY); webSink.save('x', {}); localStorage.removeItem(PENDING_KEY); webSink.finish('x'); if (left) localStorage.setItem(PENDING_KEY, left); };

test('first visit: the note and the box show, a search made before it is passed is kept, then sent once', async () => {
  const { env, pub, own } = makeEnv();
  const { boxes, shown, asking, el, store } = fakePage();
  await withFetch(site(env), async () => {
    start();
    assert.ok(shown('lognote') && shown('firstnote') && shown('senddatacard') && shown('contactcard'));
    assert.equal(shown('ownercard'), false); // visitors never see the code box
    await settle();
    assert.ok(shown('botbox'));
    logSearch({ src: 'typed', how: 'rules', text: 'รองเท้า', ok: true, q: '{"a":1}' });
    logOpen('{"a":2}', 'รองเท้า');
    logFeedback('no');
    boxes[0]['before-interactive-callback'](); // needs a tick: comes up once the first note is answered
    assert.equal(asking(), false);
    el('firstok').fire();
    assert.ok(asking());
    assert.equal(shown('firstnote'), false);
    assert.equal(pub.count(), 0);
    boxes[0].callback('token');
    await settle();
    assert.equal(shown('botbox') || asking(), false);
    assert.equal(pub.count(), 0); // still on screen: "not found" waits for its reason
    pub.ran.length = 0;
    logFeedback('no', 'ฟิลเตอร์ผิด');
    await settle();
    const [r] = pub.rows();
    assert.deepEqual([r.text, r.opened, r.found, r.why], ['รองเท้า', '{"a":2}', 'no', 'ฟิลเตอร์ผิด']);
    assert.equal(pub.ran.filter((q) => q.startsWith('INSERT INTO searchlog')).length, 1);
    assert.equal(pending().length + own.count(), 0);
    logEnd(); close();
    start(); // the next visit asks nothing
    await settle();
    assert.equal(boxes.length, 1);
    assert.equal(shown('firstnote'), false);
    assert.ok(store.has(PASS_KEY));
  });
  useSink(null);
});

test('each trigger sends the finished search: found, a new search, cleared, and the next visit', async () => {
  const { env, pub } = makeEnv();
  const { store } = fakePage(await saved());
  await withFetch(site(env), async () => {
    start();
    logSearch({ src: 'typed', text: 'one', q: '{}' });
    await settle();
    assert.equal(pub.count(), 0);
    logFeedback('yes'); await settle();
    assert.equal(pub.count(), 1);
    logOpen('{}', 'one'); await settle(); // same conditions after the answer: no new entry
    assert.equal(pub.count() + pending().length, 1);
    logOpen('{"edited":1}', 'one'); // edited by hand after the answer: a search of its own
    assert.equal(logEntry()?.src, 'manual');
    logSearch({ src: 'typed', text: 'two', q: '{}' }); await settle();
    assert.deepEqual(pub.rows().map((r) => r.src), ['typed', 'manual']);
    logEnd(); await settle();
    assert.equal(pub.count(), 3);
    logSearch({ src: 'typed', text: 'three', q: '{}' });
    close(); // the page is closed here
    assert.equal(pub.count(), 3);
    start(); await settle();
    assert.equal(pub.rows()[3].text, 'three');
    assert.equal(store.has(PENDING_KEY), false);
  });
  useSink(null);
});

test('the switch: off keeps and sends nothing and is remembered; on starts again; feedback still works', async () => {
  const { env, pub } = makeEnv();
  const { store, flip, shown, el } = fakePage(await saved());
  await withFetch(site(env), async () => {
    start();
    logSearch({ src: 'typed', text: 'before', q: '{}' });
    flip('off'); await settle();
    assert.equal(logOn(), false);
    assert.equal(logEntry(), null);
    assert.equal(store.has(PENDING_KEY), false); // what still waited is thrown away, not sent
    assert.equal(shown('lognote'), false);
    logSearch({ src: 'typed', text: 'while off', q: '{}' }); logOpen('{}', 'x'); logFeedback('yes'); await settle();
    start(); await settle(); // next visit
    assert.equal(logOn(), false);
    assert.equal(pub.count(), 0);
    el('contacttext').value = 'ขอปุ่มใหม่'; el('contactsend').fire(); await settle();
    assert.equal(pub.count('feedback'), 1);
    flip('on');
    assert.equal(store.has(OFF_KEY), false);
    logSearch({ src: 'typed', text: 'after', q: '{}' }); logFeedback('yes'); await settle();
    assert.deepEqual(pub.rows().map((r) => r.text), ['after']);
  });
  useSink(null);
});

test('"no" on the first note: the check is taken away and nothing is ever sent', async () => {
  const { env, pub } = makeEnv();
  const { el, boxes, shown } = fakePage();
  await withFetch(site(env), async () => {
    start(); await settle();
    el('firstoff').fire(); await settle();
    assert.equal(shown('firstnote') || shown('botbox') || logOn(), false);
    logSearch({ src: 'typed', text: 'x', q: '{}' }); logFeedback('yes'); await settle();
    start(); await settle();
    assert.equal(boxes.length, 1); // no new check on the next visit
    assert.equal(pub.count(), 0);
  });
  useSink(null);
});

test('the owner: code at #owner once, then the normal address goes to the owner database', async () => {
  const { env, own, pub } = makeEnv();
  const page = fakePage({}, '#owner');
  const { el, store, loc, shown, boxes } = page;
  await withFetch(site(env), async () => {
    start();
    assert.ok(shown('ownercard'));
    el('ownercode').value = 'not the code at all'; el('ownersave').fire(); await settle();
    assert.match(el('ownernote').textContent, /ไม่ตรง/);
    el('ownercode').value = CODE; el('ownersave').fire(); await settle();
    assert.match(el('ownernote').textContent, /ฐานของเจ้าของแล้ว/);
    assert.equal(store.get(LOCK_KEY), '1');
    for (const name of ['ownercode', 'ownersave', 'owneroff']) assert.equal(el(name).disabled, true, name);
    assert.doesNotMatch(JSON.stringify([...store]), /long-code/); // the code itself is not kept
    assert.equal(shown('firstnote') || shown('lognote') || shown('botbox'), false);
    loc.hash = ''; // back at the normal address
    const before = boxes.length;
    start(); await settle();
    assert.ok(shown('ownercard')); // so it can be switched off
    assert.equal(boxes.length, before);
    for (let i = 0; i < LIMITS.minute + 5; i++) { logSearch({ src: 'typed', text: `mine ${i}`, q: '{}' }); logFeedback('yes'); await settle(); }
    el('contacttext').value = 'จดไว้'; el('contactsend').fire(); await settle();
    assert.deepEqual([own.count(), own.count('feedback'), pub.count(), pub.count('feedback')], [LIMITS.minute + 5, 1, 0, 0]);
    // the code was changed in Cloudflare: held on the device, never sent to the public database
    env.OWNER_CODE = 'a brand new owner code';
    logSearch({ src: 'typed', text: 'held', q: '{}' }); logFeedback('yes'); await settle();
    assert.match(el('senddatanote').textContent, /ใส่ใหม่/);
    assert.equal(pending().length, 1);
    assert.equal(pub.count(), 0);
    el('ownerlock').fire();
    el('ownercode').value = 'a brand new owner code'; el('ownersave').fire(); await settle();
    assert.equal(own.rows().at(-1)!.text, 'held');
    // leaving
    el('ownerlock').fire(); el('owneroff').fire(); await settle();
    assert.equal(store.has(OWNER_KEY), false);
    assert.equal(shown('ownercard'), false);
    assert.ok(shown('lognote'));
  });
  useSink(null); forget();
});

test('five quick taps on the version number bring out the code box; fewer or slow ones do nothing', async (t) => {
  const { env, own } = makeEnv();
  const { el, store, loc, shown } = fakePage();
  let now = Date.now();
  t.mock.method(Date, 'now', () => now);
  const tap = (n: number, gap: number) => { for (let i = 0; i < n; i++) { now += gap; el('appver').fire(); } };
  await withFetch(site(env), async () => {
    start(); await settle();
    tap(TAPS - 1, 200);
    assert.equal(shown('ownercard'), false);
    tap(TAPS * 2, TAP_GAP + 1); // slow ones never add up
    assert.equal(shown('ownercard'), false);
    now += TAP_GAP + 1;
    tap(TAPS, 200);
    assert.ok(shown('ownercard'));
    assert.equal(loc.hash, ''); // the same page, the address stays
    el('ownercode').value = CODE; el('ownersave').fire(); await settle();
    assert.ok(store.has(OWNER_KEY));
    logSearch({ src: 'typed', text: 'x', q: '{}' }); logFeedback('yes'); await settle();
    assert.equal(own.count(), 1);
  });
  useSink(null); forget();
  const again = fakePage(); // opened again on a visitor's device: hidden again
  await withFetch(site(env), async () => { start(); await settle(); assert.equal(again.shown('ownercard'), false); });
  useSink(null);
});

test('/owner is the same as #owner, and a code saved by an older version is traded and removed', async () => {
  const { env, own } = makeEnv();
  const { store, loc, shown } = fakePage({ [OLD_CODE_KEY]: CODE });
  await withFetch(site(env), async () => {
    loc.pathname = '/owner';
    start(); await settle();
    assert.equal(loc.hash, '#owner');
    assert.ok(shown('ownercard'));
    assert.equal(store.has(OLD_CODE_KEY), false);
    assert.ok(store.has(OWNER_KEY));
    logSearch({ src: 'typed', text: 'x', q: '{}' }); logFeedback('yes'); await settle();
    assert.equal(own.count(), 1);
  });
  useSink(null);
});

test('feedback from a device without a pass: the check comes first, the text is kept until it is stored', async () => {
  const { env, pub } = makeEnv();
  const { el, boxes, asking } = fakePage({ [SEEN_KEY]: '1', [OFF_KEY]: '1' });
  const press = async (text?: string) => { if (text !== undefined) { el('contacttext').value = text; el('contacttext').fire('input'); } el('contactsend').fire(); await settle(); };
  await withFetch(site(env), async () => {
    start(); await settle();
    assert.equal(boxes.length, 0);
    await press('ชอบมาก');
    assert.equal(boxes.length, 1);
    assert.ok(asking()); // sent from the settings tab: the box has to be seen
    boxes[0]['error-callback'](); await settle();
    assert.match(el('contactnote').textContent, /ยังไม่ผ่าน/);
    assert.equal(el('contacttext').value, 'ชอบมาก');
    await press();
    boxes[1].callback('token'); await settle();
    assert.match(el('contactnote').textContent, /ส่งแล้ว/);
    assert.equal(el('contacttext').value, '');
    assert.equal(pub.rows('feedback')[0].message, 'ชอบมาก');
    for (let i = 0; i < FEEDBACK_LIMITS.minute - 1; i++) await press(`ข้อ ${i}`);
    await press('อีกข้อ');
    assert.match(el('contactnote').textContent, /ส่งถี่/);
    assert.equal(el('contacttext').value, 'อีกข้อ');
  });
  // the answer gets lost after it was stored: trying again does not store it twice
  const lost = makeEnv();
  const p2 = fakePage(await saved());
  let first = true;
  await withFetch((async (url: string, init?: RequestInit) => { const r = await site(lost.env)(url, init); if (first && url === '/api/feedback') { first = false; throw new TypeError('lost'); } return r; }) as typeof fetch, async () => {
    start();
    p2.el('contacttext').value = 'ครั้งเดียว'; p2.el('contactsend').fire(); await settle();
    assert.match(p2.el('contactnote').textContent, /ไม่สำเร็จ/);
    p2.el('contactsend').fire(); await settle();
    assert.equal(lost.pub.count('feedback'), 1);
  });
  useSink(null);
});

test('a broken log never breaks a search: offline, server error, blocked box, no storage', async () => {
  const { env, pub } = makeEnv();
  const search = async (text: string) => { logSearch({ src: 'typed', text, q: '{}' }); logOpen('{}', text); logFeedback('yes'); await settle(); };
  for (const down of [async () => { throw new TypeError('offline'); }, async () => new Response(null, { status: 500 }), async () => new Response(null, { status: 503 })]) {
    fakePage(await saved());
    await withFetch(down as typeof fetch, async () => { start(); await search('kept'); assert.equal(pending().length, 1); });
    await withFetch(site(env), async () => { await flush(); assert.equal(pending().length, 0); }); // back again: sent
  }
  assert.equal(pub.count(), 3);
  // the box is blocked (ad blocker, no answer), or Turnstile says no: the search works, nothing is sent
  for (const answer of ['error-callback', 'callback']) {
    const page = fakePage();
    await withFetch(site(env, false), async () => {
      start(); await settle();
      page.boxes[0][answer]('bot'); await settle();
      assert.equal(page.shown('botbox'), false);
      await search('not sent');
      assert.equal(pub.count(), 3);
    });
  }
  // a browser that refuses localStorage
  fakePage();
  const no = () => { throw new Error('denied'); };
  Object.assign(globalThis, { localStorage: { getItem: no, setItem: no, removeItem: no } });
  await withFetch(site(env), async () => { useSink(webSink); await search('memory only'); assert.equal(pending().length, 1); });
  useSink(null); forget();
  fakePage();
});

test('a pass that is no longer taken asks for a new check; the search waits and is then sent', async () => {
  const { env, pub } = makeEnv();
  const { store, boxes } = fakePage({ [SEEN_KEY]: '1', [PASS_KEY]: JSON.stringify({ pass: await makePass('old secret', Date.now() + 1000), until: Date.now() + DAY }) });
  await withFetch(site(env), async () => {
    start(); await settle();
    logSearch({ src: 'typed', text: 'x', q: '{}' }); logFeedback('yes'); await settle();
    assert.equal(store.has(PASS_KEY), false);
    assert.equal(pending().length, 1);
    assert.equal(boxes.length, 1);
    boxes[0].callback('token'); await settle();
    assert.equal(pub.count(), 1);
  });
  useSink(null);
});

test('over a limit the search is dropped, not sent again; the device keeps only the newest ones', async () => {
  const { env, pub } = makeEnv();
  fakePage(await saved());
  await withFetch(site(env), async () => {
    start();
    for (let i = 0; i < LIMITS.minute + 3; i++) { logSearch({ src: 'typed', text: `s${i}`, q: '{}' }); logFeedback('yes'); await settle(); }
    assert.equal(pub.count(), LIMITS.minute);
    assert.equal(pending().length, 0);
  });
  await withFetch((async () => { throw new TypeError('offline'); }) as typeof fetch, async () => {
    for (let i = 0; i < 30; i++) { logSearch({ src: 'typed', text: `o${i}`, q: '{}' }); logFeedback('yes'); }
    await settle();
    assert.equal(pending().length, MAX_PENDING);
    assert.equal(pending().at(-1)!.entry.text, 'o29');
  });
  useSink(null); forget();
  fakePage();
});

test('public lane not set up on the server: no note, no box, no cards, nothing kept; the owner still works', async () => {
  const { env, own } = makeEnv();
  const off = { ...env, TURNSTILE_SECRET: '' };
  const { store, boxes, shown } = fakePage({ [SEEN_KEY]: '1' });
  await withFetch(site(off), async () => {
    start();
    logSearch({ src: 'typed', text: 'early', q: '{}' });
    await settle();
    assert.equal(logOn(), false);
    assert.equal(logEntry(), null);
    for (const name of ['lognote', 'botbox', 'firstnote', 'senddatacard', 'contactcard']) assert.equal(shown(name), false, name);
    assert.equal(boxes.length, 0);
    assert.equal(store.has(PENDING_KEY), false);
    fakePage(await saved(OWNER_KEY));
    start();
    logSearch({ src: 'typed', text: 'mine', q: '{}' }); logFeedback('yes'); await settle();
    assert.equal(own.count(), 1);
  });
  useSink(null);
});

test('on the website the bot is never missed, and the page has every element the website parts use', () => {
  scriptOnly();
  assert.equal(noBot(), '');
  const page = readFileSync(join(process.cwd(), 'src/page.html'), 'utf8');
  for (const file of ['botcheck', 'tracking', 'contact', 'owner']) {
    const ui = readFileSync(join(process.cwd(), `src/ui/${file}.ts`), 'utf8');
    for (const [, el] of ui.matchAll(/(?:\$(?:in)?(?:<\w+>)?|show)\('([a-z]+)'[,)]/g)) assert.ok(page.includes(`id="${el}"`), `${file}: ${el}`);
  }
  assert.ok(page.includes('id="readercard"'));
  assert.match(page, /class="card hidden" id="ownercard"/); // hidden until the taps or #owner
  assert.match(page, /id="lognote">[^<]*อย่าพิมพ์ข้อมูลส่วนตัว/);
  assert.ok(page.includes("This product isn't affiliated with or endorsed by Grinding Gear Games in any way."));
});
