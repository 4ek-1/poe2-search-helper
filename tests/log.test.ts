// The search log on the claude.ai page: only the owner's searches are stored, one document per search.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { initLog, logEnd, logEntry, logFeedback, logOn, logOpen, logSearch } from '../src/log';

const writes: Array<{ id: string; data: Record<string, unknown> }> = [];
let made = 0;
const host = (owner: boolean) => async (cap: string): Promise<unknown> => cap === 'user'
  ? { isOwner: async () => owner }
  : { collection: (p: string) => ({ doc: () => { const id = `${p}/${++made}`; return { set: async (d: Record<string, unknown>) => { writes.push({ id, data: d }); } }; } }) };
const settle = () => new Promise((r) => setTimeout(r, 5));

test('not the owner: nothing is stored', async () => {
  assert.equal(await initLog(host(false)), false);
  logSearch({ src: 'typed', text: 'แหวน', q: '{}' });
  logOpen('{}', 'แหวน');
  await settle();
  assert.equal(writes.length, 0);
  assert.equal(logEntry(), null);
});

test('owner: search, open with edited conditions, not found, then a new entry', async () => {
  assert.equal(await initLog(host(true)), true);
  assert.equal(logOn(), true);
  logSearch({ src: 'typed', how: 'rules', text: 'รองเท้า', ok: true, q: '{"a":1}' });
  logOpen('{"a":2}', 'รองเท้า');
  logFeedback('no');
  logFeedback('no', '  ฟิลเตอร์ผิด  ');
  await settle();
  const last = writes[writes.length - 1];
  assert.equal(last.id, 'searchlog/1');
  assert.equal(last.data.opened, '{"a":2}');
  assert.equal(last.data.found, 'no');
  assert.equal(last.data.why, 'ฟิลเตอร์ผิด');
  assert.equal(last.data.v, 'test');
  logEnd();
  logOpen('{"b":1}', '');
  await settle();
  assert.equal(writes[writes.length - 1].id, 'searchlog/2');
  assert.equal(writes[writes.length - 1].data.src, 'manual');
});

test('a failing database never reaches the page', async () => {
  await initLog(async (cap) => cap === 'user' ? { isOwner: async () => true } : { collection: () => ({ doc: () => ({ set: async () => { throw new Error('no'); } }) }) });
  logSearch({ src: 'typed', text: 'x', q: '{}' });
  logFeedback('yes');
  await settle();
});

test('every element the feedback line uses is in the page', () => {
  const page = readFileSync(join(process.cwd(), 'src/page.html'), 'utf8');
  const ui = readFileSync(join(process.cwd(), 'src/ui/feedback.ts'), 'utf8');
  for (const [, id] of ui.matchAll(/\$(?:in)?\('([a-z]+)'\)/g)) assert.ok(page.includes(`id="${id}"`), id);
});
