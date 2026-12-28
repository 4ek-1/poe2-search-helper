// The daily Google Script (scripts/google/Code.gs) against the real Worker code and SQLite.
// Apps Script is synchronous, so the script runs in a worker thread that waits for this one.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { MessageChannel, Worker } from 'node:worker_threads';
import { type Env, EXPORT_BATCH, handle } from '../src/web/worker';
import { EXPORT_KEY, hashOf, id, makeEnv } from './webdb';

const GS = readFileSync(join(process.cwd(), 'scripts/google/Code.gs'), 'utf8');

/** The parts of Google's services the script uses. Everything outside goes through ask(). */
const GOOGLE = `
const { createHash } = require('node:crypto');
const { workerData: w, parentPort } = require('node:worker_threads');
const vm = require('node:vm');
const flag = new Int32Array(w.shared);
const ask = (what) => {
  Atomics.store(flag, 0, 0);
  w.port.postMessage(what);
  Atomics.wait(flag, 0, 0);
  return require('node:worker_threads').receiveMessageOnPort(w.port).message;
};
const props = new Map(Object.entries(w.props));
const made = [];
const mails = [];
const triggers = [];
const files = {};
const file = (id) => ({ getId: () => id, getName: () => files[id].name, getBlob: () => ({ getDataAsString: () => w.breakFile ? files[id].text.slice(0, -5) : files[id].text }) });
const folder = (id) => ({ getId: () => id, isTrashed: () => id === 'trashed', createFolder: (n) => makeFolder(id + '/' + n), createFile: (name, text) => {
  if (w.driveFull) throw new Error('Drive full');
  const f = 'f' + (Object.keys(files).length + 1); files[f] = { name, text, folder: id }; return file(f); } });
const makeFolder = (path) => { made.push(path); return folder(path); };
let uuid = 0;
const g = {
  JSON, Error, Date: w.slow ? class extends Date { static now() { return (g.t = (g.t || 0) + 40000); } } : Date,
  PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => props.get(k) ?? null, setProperty: (k, v) => props.set(k, v), deleteProperty: (k) => props.delete(k) }) },
  Utilities: { getUuid: () => '0000000' + (++uuid) + '-1111-4111-8111-111111111111', formatDate: () => '2026-12-28-050000', sleep: () => {}, DigestAlgorithm: {}, Charset: {},
    computeDigest: (a, text) => [...new Int8Array(createHash('sha256').update(text).digest())] },
  DriveApp: { createFolder: makeFolder, getFolderById: folder, getFileById: file },
  console: { log: () => {} },
  ScriptApp: { AuthMode: {}, requireAllScopes: () => {}, getProjectTriggers: () => [...triggers], deleteTrigger: (t) => triggers.splice(triggers.indexOf(t), 1),
    newTrigger: (fn) => { const t = { getHandlerFunction: () => fn }; const b = { timeBased: () => b, everyDays: () => b, atHour: () => b, inTimezone: () => b, create: () => triggers.push(t) }; return b; } },
  LockService: { getScriptLock: () => ({ tryLock: () => !w.locked, releaseLock: () => {} }) },
  Session: { getEffectiveUser: () => ({ getEmail: () => 'me@example.com' }) },
  MailApp: { sendEmail: (m) => mails.push(m) },
  UrlFetchApp: { fetch: (url, o) => { const r = ask({ url, o }); if (r.error) throw new Error(r.error); return { getResponseCode: () => r.status, getContentText: () => r.text }; } },
};
vm.createContext(g);
vm.runInContext(w.gs, g);
let error = '';
try { for (const fn of w.run) g[fn](); } catch (e) { error = e.message; }
parentPort.postMessage({ error, files: Object.values(files), mails, props: Object.fromEntries(props), triggers: triggers.length, made });
`;

type Req = { url: string; o: { method: string; headers: Record<string, string>; payload?: string; contentType?: string } };
interface Out { error: string; files: Array<{ name: string; text: string; folder: string }>; mails: Array<{ to: string; subject: string; body: string }>; props: Record<string, string>; triggers: number; made: string[] }
interface Options { run?: string[]; props?: Record<string, string>; before?: (r: Req) => void; lose?: (r: Req) => boolean; breakFile?: boolean; driveFull?: boolean; slow?: boolean; locked?: boolean }

function script(env: Env, o: Options = {}): Promise<Out> {
  const { port1, port2 } = new MessageChannel();
  const shared = new SharedArrayBuffer(4);
  const flag = new Int32Array(shared);
  port1.on('message', async (r: Req) => {
    o.before?.(r);
    const res = await handle(new Request(r.url, {
      method: r.o.method.toUpperCase(), body: r.o.payload,
      headers: { ...r.o.headers, ...(r.o.contentType ? { 'content-type': r.o.contentType } : {}) },
    }), env);
    // lose = the site did the work, but its answer never arrived
    port1.postMessage(o.lose?.(r) ? { error: 'timeout' } : { status: res.status, text: await res.text() });
    Atomics.store(flag, 0, 1);
    Atomics.notify(flag, 0);
  });
  return new Promise((done, fail) => {
    const { run = ['daily'], props = { KEY: EXPORT_KEY }, breakFile, driveFull, slow, locked } = o;
    const w = new Worker(GOOGLE, { eval: true, workerData: { gs: GS, shared, port: port2, run, props, breakFile, driveFull, slow, locked }, transferList: [port2] });
    w.on('message', (m: Out) => { port1.close(); done(m); });
    w.on('error', (e) => { port1.close(); fail(e); });
  });
}
const idsIn = (files: Out['files']): string[] => files.flatMap((f) => f.text.split('\n').map((l) => (JSON.parse(l) as { id: string }).id));

test('everything goes to Drive in batches and only then leaves the site', async () => {
  const { env, pub: { sql, count, fill } } = makeEnv();
  fill(EXPORT_BATCH * 2 + 50);
  sql.prepare('UPDATE searchlog SET text = ? WHERE id = ?').run('ไทย "คำพูด"\nบรรทัดสอง \u2028 😀', id(3));
  const out = await script(env);
  assert.equal(out.error, '');
  assert.deepEqual(out.files.map((f) => f.text.split('\n').length), [EXPORT_BATCH, EXPORT_BATCH, 50]);
  assert.deepEqual(idsIn(out.files), Array.from({ length: EXPORT_BATCH * 2 + 50 }, (_, i) => id(i + 1)));
  assert.equal(JSON.parse(out.files[0].text.split('\n')[2]).text, 'ไทย "คำพูด"\nบรรทัดสอง \u2028 😀');
  assert.equal(count(), 0);
  assert.equal(out.mails.length, 0);
});

test('a search that arrives between the pull and the delete is not lost', async () => {
  const { env, pub: { sql, count, fill } } = makeEnv();
  fill(5);
  let late = 100;
  const add = () => sql.prepare("INSERT INTO searchlog (id, at, src, text) VALUES (?, 'now', 'typed', 'late')").run(id(++late));
  const out = await script(env, { before: (r) => { if (r.url.endsWith('/delete') && late < 103) add(); } });
  assert.equal(out.error, '');
  assert.deepEqual(idsIn(out.files), [1, 2, 3, 4, 5, 101, 102, 103].map(id)); // each one reached Drive in a later batch
  assert.equal(count(), 0);
  // even when the book was emptied and rowid starts again, only listed ids go
  fill(2);
  let once = false;
  const cut = await script(env, { before: (r) => { if (r.url.endsWith('/delete') && !once) { once = true; sql.exec('DELETE FROM searchlog'); sql.prepare("INSERT INTO searchlog (id, at, src, text) VALUES (?, 'now', 'typed', 'new')").run(id(777)); } } });
  assert.equal(cut.error, '');
  assert.ok(idsIn(cut.files).includes(id(777)));
});

test('a file that did not arrive whole, or a full Drive: nothing is deleted and an email goes out', async () => {
  for (const o of [{ breakFile: true }, { driveFull: true }]) {
    const { env, pub: { count, fill } } = makeEnv();
    fill(3);
    const out = await script(env, o);
    assert.notEqual(out.error, '');
    assert.equal(count(), 3);
    assert.equal(out.mails.length, 1);
    assert.equal(out.mails[0].to, 'me@example.com');
    assert.doesNotMatch(out.mails[0].body, new RegExp(EXPORT_KEY));
  }
});

test('a run cut off at any request loses nothing, and the next run finishes the work', async () => {
  for (let at = 1; at <= 8; at++) {
    const { env, pub: { count, fill } } = makeEnv();
    fill(EXPORT_BATCH + 10);
    let n = 0;
    const first = await script(env, { lose: () => ++n >= at }); // the net is gone from here on
    assert.match(first.error, /ต่อเว็บไม่ได้/);
    assert.equal(first.mails.length, 1);
    const second = await script(env);
    assert.equal(second.error, '');
    assert.equal(new Set([...idsIn(first.files), ...idsIn(second.files)]).size, EXPORT_BATCH + 10);
    assert.equal(count(), 0);
  }
});

test('one lost answer is tried again in the same run, without a doubled file', async () => {
  for (let at = 1; at <= 8; at++) {
    const { env, pub: { count, fill } } = makeEnv();
    fill(EXPORT_BATCH + 10);
    let n = 0;
    const out = await script(env, { lose: () => ++n === at });
    assert.equal(out.error, '');
    assert.equal(idsIn(out.files).length, EXPORT_BATCH + 10);
    assert.equal(count(), 0);
  }
});

test('one run empties all four books, the owner\'s and everybody\'s in folders of their own', async () => {
  const { env, own, pub } = makeEnv();
  own.fill(3, 'searchlog', 1); own.fill(2, 'feedback', 1);
  pub.fill(EXPORT_BATCH + 1, 'searchlog', 1); pub.fill(4, 'feedback', 1); // the same ids on purpose
  const out = await script(env, { run: ['backupNow'] });
  assert.equal(out.error, '');
  const got = out.files.map((f) => [f.folder.split('/')[1], f.name.split('-')[0], f.text.split('\n').length]);
  assert.deepEqual(got, [['ของฉัน', 'ค้นหา', 3], ['ของฉัน', 'ฟีดแบ็ก', 2], ['คนทั่วไป', 'ฟีดแบ็ก', 4], ['คนทั่วไป', 'ค้นหา', EXPORT_BATCH], ['คนทั่วไป', 'ค้นหา', 1]]);
  assert.match(out.mails[0].body, /ของฉัน \/ ค้นหา 3 ชุด\nของฉัน \/ ฟีดแบ็ก 2 ชุด\nคนทั่วไป \/ ฟีดแบ็ก 4 ชุด\nคนทั่วไป \/ ค้นหา 201 ชุด/);
  assert.deepEqual([own.count(), own.count('feedback'), pub.count(), pub.count('feedback')], [0, 0, 0, 0]);
});

test('a delete reaches only the named book of the named lane', async () => {
  const { env, own, pub } = makeEnv();
  for (const d of [own, pub]) { d.fill(2); d.fill(2, 'feedback'); }
  const del = async (body: object) => (await handle(new Request('https://x.test/api/log/export/delete', { method: 'POST', headers: { 'x-export-key': EXPORT_KEY, 'content-type': 'application/json' }, body: JSON.stringify({ ids: [id(1)], ...body }) }), env)).status;
  assert.equal(await del({ lane: 'public', book: 'feedback' }), 204);
  assert.deepEqual([own.count(), own.count('feedback'), pub.count(), pub.count('feedback')], [2, 2, 2, 1]);
  for (const bad of [{}, { lane: 'public' }, { lane: 'x', book: 'searchlog' }, { lane: 'owner', book: 'authfail' }, { lane: 'owner', book: 'logdoor; DROP TABLE searchlog' }]) assert.equal(await del(bad), 400);
  assert.equal(own.count(), 2);
});

test('an empty book makes no file; a second run right away does no harm; a run still going is left alone', async () => {
  const { env, pub: { count, fill } } = makeEnv();
  for (let i = 0; i < 2; i++) {
    const out = await script(env);
    assert.deepEqual([out.error, out.files.length, out.mails.length], ['', 0, 0]); // no email on a good day
  }
  fill(2);
  assert.equal((await script(env, { locked: true })).files.length, 0);
  assert.equal(count(), 2);
});

test('it stops before Google does and leaves the rest for the next day', async () => {
  const { env, pub: { count, fill } } = makeEnv();
  fill(EXPORT_BATCH * 5);
  const out = await script(env, { slow: true });
  assert.equal(out.error, '');
  assert.equal(count(), EXPORT_BATCH * 5 - idsIn(out.files).length);
  assert.ok(count() > 0 && out.files.length > 0);
});

test('a wrong or missing key and a closed door: refused, nothing written, nothing deleted', async () => {
  const { env, own, pub: { ran, count, fill, written }, openDoor } = makeEnv();
  fill(3);
  const ask = async (key: string | undefined, path = '/api/log/export?lane=public&book=searchlog', body?: unknown) => (await handle(new Request(`https://x.test${path}`, {
    method: body ? 'POST' : 'GET', headers: { ...(key === undefined ? {} : { 'x-export-key': key }), 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined,
  }), env)).status;
  const before = written() + own.written();
  // not even shaped like a key: the database is not asked
  for (const key of [undefined, '', 'short', 'E'.repeat(64), EXPORT_KEY.slice(1)]) assert.equal(await ask(key), 401);
  assert.equal(ran.length + own.ran.length, 0);
  // the hash that went through the chat, and a guess
  for (const key of [hashOf(EXPORT_KEY), 'a'.repeat(64)]) {
    assert.equal(await ask(key), 401);
    assert.equal(await ask(key, '/api/log/export/delete', { lane: 'public', book: 'searchlog', ids: [id(1)] }), 401);
  }
  assert.equal(written() + own.written(), before);
  // the right key still takes only a list of real ids
  for (const ids of [[], 'all', ['*'], [1], Array.from({ length: EXPORT_BATCH + 1 }, (_, i) => id(i))]) assert.equal(await ask(EXPORT_KEY, '/api/log/export/delete', { lane: 'public', book: 'searchlog', ids }), 400);
  // closed from the site's side: works at once, also for the right key
  own.sql.exec('DELETE FROM logdoor');
  assert.equal(await ask(EXPORT_KEY), 503);
  assert.equal(await ask(EXPORT_KEY, '/api/log/export/delete', { lane: 'public', book: 'searchlog', ids: [id(1)] }), 503);
  const shut = await script(env);
  assert.match(shut.mails[0].body, /ยังปิดอยู่/);
  // a new key replaces the old one
  openDoor('b'.repeat(64));
  assert.equal(await ask(EXPORT_KEY), 401);
  assert.equal(await ask('b'.repeat(64)), 200);
  const old = await script(env);
  assert.match(old.mails[0].body, /ไม่รับกุญแจนี้/);
  assert.equal(count(), 3);
});

test('setup: the key stays in the account, the email holds only its hash; that hash opens the door', async () => {
  const { env, own, pub: { count, fill } } = makeEnv();
  own.sql.exec('DELETE FROM logdoor');
  fill(3);
  const made = await script(env, { run: ['setup', 'setup'], props: {} });
  assert.equal(made.error, '');
  assert.match(made.props.KEY, /^[0-9a-f]{64}$/);
  assert.deepEqual([made.triggers, made.made.length, made.mails.length], [1, 3, 2]);
  const code = /[0-9a-f]{64}/.exec(made.mails[1].body)![0];
  assert.equal(code, hashOf(made.props.KEY));
  assert.doesNotMatch(JSON.stringify(made.mails), new RegExp(made.props.KEY));
  own.sql.prepare("INSERT INTO logdoor VALUES ('export', ?)").run(code);
  const now = await script(env, { run: ['backupNow'], props: made.props });
  assert.equal(now.error, '');
  assert.match(now.mails[0].subject, /สำรองแล้ว 3 ชุด/);
  assert.equal(count(), 0);
  // a folder in the bin is not used again: its files would be gone in 30 days
  assert.equal((await script(env, { run: ['setup'], props: { KEY: EXPORT_KEY, FOLDER_MAIN: 'trashed', 'FOLDER_ของฉัน': 'trashed', 'FOLDER_คนทั่วไป': 'trashed' } })).made.length, 3);
});

test('stop turns the timer off and throws the key away', async () => {
  const { env } = makeEnv();
  const out = await script(env, { run: ['setup', 'stop'] });
  assert.equal(out.triggers, 0);
  assert.equal('KEY' in out.props, false);
  const after = await script(env, { props: out.props });
  assert.match(after.error, /กด Run ที่ setup/);
});
