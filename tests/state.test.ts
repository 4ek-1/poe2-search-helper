import { test } from 'node:test';
import assert from 'node:assert/strict';
import { restore, st } from '../src/state';

test('old snapshot with rows becomes one "and" group', () => {
  (globalThis as unknown as { localStorage: unknown }).localStorage = { getItem: () => null };
  (globalThis as unknown as { window: unknown }).window = {};
  restore({ rows: [{ k: 1, t: 'p', min: 5, max: '', on: true }], cat: 'accessory.belt' });
  assert.equal(st.cat, 'accessory.belt');
  assert.equal(st.groups.length, 1);
  assert.equal(st.groups[0].type, 'and');
  assert.equal(st.groups[0].rows[0].min, 5);
  assert.equal(st.active, 0);
  assert.deepEqual(st.filters, {});
  assert.ok(!('rows' in st));
});
