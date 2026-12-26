import { test } from 'node:test';
import assert from 'node:assert/strict';
import { factors } from '../src/parse/bestValue';
import { ruleParse } from '../src/parse/ruleParser';
import type { ParsedGroup } from '../src/types';
import { loadData } from './helpers';

loadData();

/** The weighted group as "stat text:weight" and its min. */
function sum(text: string): { min: number | null | undefined; w: Record<string, number> } | null {
  const g = ruleParse(text).groups?.find((x: ParsedGroup) => x.type === 'weight2');
  if (!g) return null;
  return { min: g.min, w: Object.fromEntries(g.stats.map((s) => [s.ref!, s.weight!])) };
}
const LIFE = '+# total maximum Life', ELE = '#% total Elemental Resistance', CHAOS = '#% total to Chaos Resistance';
const MS = '#% increased Movement Speed', SPIRIT = '# to Spirit';

test('priority multipliers: first highest, unranked ×1', () => {
  assert.deepEqual(factors([{ rank: 1 }, { rank: 2 }, { rank: 3 }]), [3, 2, 1]);
  assert.deepEqual(factors([{ rank: 1 }, {}, {}]), [2, 1, 1]);
  assert.deepEqual(factors([{ rank: 1 }, { rank: 3 }]), [2, 1]);
  assert.deepEqual(factors([{}, {}]), [1, 1]);
});

test('best value with no numbers: typical rolls on one scale', () => {
  for (const t of ['ชีวิต ต้านธาตุ ต้านเคออส คุ้มค่าที่สุด', 'อยากได้ life ele res chaos res ผลรวมดีที่สุด', 'best value life ele res chaos res', 'แหวน ชีวิต ต้านธาตุ ต้านเคออส คุ้มสุด']) {
    const s = sum(t);
    assert.ok(s, t);
    assert.deepEqual(s.w, { [LIFE]: 1, [ELE]: 1.25, [CHAOS]: 4 }, t);
    assert.equal(s.min, 180, t);
  }
});

test('best value with numbers: those numbers are the targets', () => {
  const s = sum('ชีวิต 80 ต้านธาตุ 60 คุ้มค่าที่สุด')!;
  assert.deepEqual(s.w, { [LIFE]: 1.25, [ELE]: 1.67 });
  assert.equal(s.min, 180);
});

test('priorities: อันดับ 1, 2, 3 weigh 3, 2, 1', () => {
  const cases = [
    'อันดับ 1 ต้านเคออส อันดับ 2 ชีวิต อันดับ 3 ต้านธาตุ',
    'ต้านเคออสอันดับ1 ชีวิตอันดับ2 ต้านธาตุอันดับ3',
    'priority 1 chaos res, priority 2 life, priority 3 ele res',
    '1. ต้านเคออส 2. ชีวิต 3. ต้านธาตุ',
    'chaos res > life > ele res',
    'ต้านเคออส ชีวิต ต้านธาตุ ตามลำดับ',
    'p1 chaos res p2 life p3 ele res',
    'อันดับแรก ต้านเคออส อันดับสอง ชีวิต อันดับสาม ต้านธาตุ',
  ];
  for (const t of cases) {
    const s = sum(t);
    assert.ok(s, t);
    assert.deepEqual(s.w, { [CHAOS]: 12, [LIFE]: 2, [ELE]: 1.25 }, t);
    assert.equal(s.min, 360, t);
  }
});

test('priorities with numbers keep the numbers as targets', () => {
  const s = sum('อันดับ 1 ชีวิต 100 อันดับ 2 ต้านธาตุ 80')!;
  assert.deepEqual(s.w, { [LIFE]: 2, [ELE]: 1.25 });
  assert.equal(s.min, 270);
});

test('focus word: that stat first, the rest ×1', () => {
  const s = sum('เน้นชีวิต ต้านธาตุ ms')!;
  assert.deepEqual(s.w, { [LIFE]: 2, [ELE]: 1.25, [MS]: 3.33 });
  const s2 = sum('spirit สำคัญที่สุด ชีวิต')!;
  assert.deepEqual(s2.w, { [SPIRIT]: 5, [LIFE]: 1 });
});

test('a sum with a number stays as asked, priorities as plain weights', () => {
  assert.deepEqual(sum('ชีวิต ต้าน ผลรวม 150'), { min: 150, w: { [LIFE]: 1, '#% total Resistance': 1 } });
  assert.deepEqual(sum('ผลรวม 200 อันดับ 1 ชีวิต อันดับ 2 ต้านธาตุ'), { min: 200, w: { [LIFE]: 2, [ELE]: 1 } });
});

test('one stat with best or sum words: a sum of that stat alone', () => {
  assert.deepEqual(sum('ชีวิต 100 คุ้มค่าที่สุด'), { min: 100, w: { [LIFE]: 1 } });
  assert.deepEqual(sum('รองเท้า ความเร็วเคลื่อนที่ คุ้มสุด'), { min: 1, w: { [MS]: 1 } });
  assert.deepEqual(sum('รองเท้า ms ผลรวม'), { min: 1, w: { [MS]: 1 } });
});

test('one stat without best words, or several without: no sum', () => {
  assert.equal(sum('ชีวิต 100'), null);
  assert.equal(sum('ชีวิต 100 ต้านธาตุ 80'), null);
  assert.equal(sum('focus +2 spell es 150'), null);
});
