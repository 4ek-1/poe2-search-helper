import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EXAMPLES } from '../src/config';
import { applyParsed } from '../src/parse/apply';
import { ruleParse } from '../src/parse/ruleParser';
import { blank, loadData } from './helpers';

loadData();

test('every example chip turns into a search', () => {
  for (const ex of EXAMPLES) {
    const st = blank();
    const n = applyParsed(st, ruleParse(ex));
    assert.ok(n >= 2, `${ex} → ${n}`);
  }
});

test('the best-value and priority examples make a weighted sum', () => {
  for (const ex of EXAMPLES.filter((x) => /คุ้มสุด|อันดับ|best value|เน้น/.test(x))) {
    const p = ruleParse(ex);
    assert.ok(p.groups?.some((g) => g.type === 'weight2' && g.stats.length >= 2), ex);
  }
});
