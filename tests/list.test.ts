// v2.8.1: a "Required / Optional" list from a build site, and a level limit that was read as the price.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyParsed } from '../src/parse/apply';
import { keepTyped, toBest } from '../src/parse/bestValue';
import { listStats } from '../src/parse/listText';
import { ruleParse } from '../src/parse/ruleParser';
import { findRef } from '../src/stats/stats';
import { buildQuery } from '../src/trade/query';
import { blank, loadData } from './helpers';

loadData();

const run = (text: string) => {
  const st = blank();
  applyParsed(st, ruleParse(text));
  return buildQuery(st).query;
};
const LIST = `Helm
Twig Circlet
Required
1
# to Level of all Minion Skills≥ 1
Optional
1
Pseudo+#% total Resistance
2
# to maximum Life
3
#% increased Energy ShieldLocal
4
# to maximum Energy ShieldLocal
5
# to Intelligence

ผลรวม เลเวลตัวละครไม่เกิน 26 ราคาไม่เกิน 5ex อย่างน้อย 2 จากทั้งหมด`;

test('required, at least two in all, a sum, level 26 and 5 ex', () => {
  const q = run(LIST);
  assert.equal(q.type, 'Twig Circlet');
  const trade = q.filters.trade_filters!.filters as Record<string, { max?: number; option?: string }>;
  assert.deepEqual(trade.price, { max: 5, option: 'exalted' });
  assert.deepEqual((q.filters.req_filters!.filters as any).lvl, { max: 26 });
  const [and, count, sum] = q.stats;
  assert.equal(and.type, 'and');
  assert.deepEqual(and.filters.map((f) => [f.id, f.value?.min]), [['explicit.stat_2162097452', 1]]);
  assert.equal(count.type, 'count');
  assert.equal(count.value?.min, 1);
  assert.equal(count.filters.length, 5);
  assert.ok(count.filters.some((f) => f.id === 'explicit.stat_4052037485'), 'local flat energy shield');
  assert.equal(sum.type, 'weight2');
  assert.equal(sum.filters.length, 6);
  assert.equal(sum.value, undefined);
});

test('a list with no count and no sum keeps optional rows unticked', () => {
  const st = blank();
  applyParsed(st, ruleParse('Required\n# to maximum Life≥ 50\nOptional\n# to Intelligence'));
  assert.deepEqual(st.groups[0].rows.map((r) => r.on), [true, false]);
});

test('a level limit is not the price', () => {
  const q = run('หมวก เลเวลตัวละครไม่เกิน 26 ราคาไม่เกิน 5ex');
  assert.deepEqual((q.filters.req_filters!.filters as any).lvl, { max: 26 });
  assert.equal((q.filters.trade_filters!.filters as any).price.max, 5);
});

test('"best" keeps the groups the reader made and adds a sum', () => {
  const a = findRef('# to Level of all Minion Skills'), b = findRef('# to Intelligence'), c = findRef('# to maximum Life');
  const p = { stats: [{ key: a, min: 1 }], groups: [{ type: 'count' as const, min: 1, stats: [{ key: b }, { key: c }] }] };
  toBest(p);
  assert.equal(p.stats.length, 1);
  assert.deepEqual(p.groups.map((g) => g.type), ['count', 'weight2']);
  assert.equal(p.groups[1].stats.length, 3);
});

test('the typed "total Resistance" replaces the reader\'s elemental one, in every group', () => {
  const all = findRef('#% total Resistance'), ele = findRef('#% total Elemental Resistance');
  const life = findRef('# to maximum Life'), mlvl = findRef('# to Level of all Minion Skills');
  const p = {
    stats: [{ key: mlvl, min: 1 }],
    groups: [
      { type: 'count' as const, min: 1, stats: [{ key: ele }, { key: life }] },
      { type: 'weight2' as const, stats: [{ key: ele, weight: 1 }, { key: life, weight: 1 }] },
    ],
  };
  keepTyped(p, listStats(LIST));
  assert.deepEqual(p.groups.map((g) => g.stats.map((x) => x.key)), [[all, life], [all, life]]);
  assert.equal(p.stats[0].key, mlvl);
});

test('text that is not a list leaves the reader\'s stats alone', () => {
  const ele = findRef('#% total Elemental Resistance');
  const p = { stats: [{ key: ele }] };
  keepTyped(p, listStats('แหวน ต้านรวม 60'));
  assert.equal(p.stats[0].key, ele);
});
