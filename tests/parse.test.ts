import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyParsed } from '../src/parse/apply';
import { ruleParse } from '../src/parse/ruleParser';
import { fullId, S } from '../src/stats/stats';
import { blank, loadData } from './helpers';

loadData();

function ids(text: string) {
  const st = blank();
  applyParsed(st, ruleParse(text));
  return { st, f: st.groups[0].rows.map((r) => [fullId(S[r.k], r.t), r.min]) };
}

test('ring with life, ele res and price', () => {
  const { st, f } = ids('แหวน แรร์ ชีวิต 60 ต้านธาตุรวม 70 ไม่เกิน 5 ex');
  assert.equal(st.cat, 'accessory.ring');
  assert.equal(st.rarity, 'rare');
  assert.equal(st.pmax, '5');
  assert.equal(st.cur, 'exalted');
  assert.deepEqual(f, [['pseudo.pseudo_total_life', 60], ['pseudo.pseudo_total_elemental_resistance', 70]]);
});

test('boots with movement speed', () => {
  const { st, f } = ids('รองเท้า ความเร็วเคลื่อนที่ 30 ชีวิต 80 ต้านทาน 60');
  assert.equal(st.cat, 'armour.boots');
  assert.equal(f.length, 3);
  assert.equal(f[0][1], 30);
  assert.match(String(f[0][0]), /movement_speed/);
});

test('amulet +2 spell, spirit, divine budget', () => {
  const { st, f } = ids('สร้อย +2 สกิลเวท พลังวิญญาณ 30 ไม่เกิน 3 div');
  assert.equal(st.cat, 'accessory.amulet');
  assert.equal(st.cur, 'divine');
  assert.deepEqual(f.map((x) => x[1]), [2, 30]);
  assert.equal(f[1][0], 'explicit.stat_3981240776');
});

test('english request', () => {
  const { st, f } = ids('amulet +3 minion skills, 50 spirit, under 2 divine');
  assert.equal(st.cat, 'accessory.amulet');
  assert.equal(st.pmax, '2');
  assert.deepEqual(f.map((x) => x[1]), [3, 50]);
});

test('ilvl and empty prefix', () => {
  const { st, f } = ids('gloves attack speed 10 ilvl 80 open prefix');
  assert.equal(st.ilvl, '80');
  assert.equal(f.length, 2);
  assert.equal(f[1][1], 1);
});

const grp = (st: ReturnType<typeof blank>) =>
  st.groups.map((g) => [g.type, g.min, g.rows.map((r) => [fullId(S[r.k], r.t).replace(/^pseudo\.pseudo_/, ''), r.min, r.w ?? ''])]);

test('sum: resistance plus life 150', () => {
  const { st } = ids('แหวน รวมต้านกับเลือด 150 ไม่ corrupted ไม่เกิน 3 ex');
  assert.deepEqual(grp(st), [['weight2', 150, [['total_resistance', '', 1], ['total_life', '', 1]]]]);
  assert.deepEqual(st.filters, { 'misc_filters.corrupted': { option: 'false' } });
  assert.equal(st.pmax, '3');
});

test('"ชีวิตรวม" is total life, not a sum', () => {
  const { st } = ids('สร้อย ชีวิตรวม 100 ต้านเคออส 20');
  assert.deepEqual(grp(st), [['and', '', [['total_life', 100, ''], ['total_chaos_resistance', 20, '']]]]);
});

test('count: 3 of 4 resistances, 20 each, listed within a day', () => {
  const { st } = ids('รองเท้า วิ่งเร็ว 25 ต้าน 3 ใน 4 อย่างละ 20 ลงขายใน 1 วัน');
  assert.deepEqual(grp(st), [
    ['and', '', [['increased_movement_speed', 25, '']]],
    ['count', 3, [['total_fire_resistance', 20, ''], ['total_cold_resistance', 20, ''], ['total_lightning_resistance', 20, ''], ['total_chaos_resistance', 20, '']]],
  ]);
  assert.deepEqual(st.filters, { 'trade_filters.indexed': { option: '1day' } });
});

test('english count keeps earlier stats in the main group', () => {
  const { st } = ids('gloves life 40 at least 2 of these: fire res 30, cold res 30, lightning res 30, listed within 3 days, unid');
  assert.equal(st.groups.length, 2);
  assert.equal(st.groups[1].type, 'count');
  assert.equal(st.groups[1].min, 2);
  assert.equal(st.groups[1].rows.length, 3);
  assert.deepEqual(st.filters, { 'trade_filters.indexed': { option: '3days' }, 'misc_filters.identified': { option: 'false' } });
});

test('not group, pdps and required level', () => {
  const { st } = ids('หน้าไม้ pdps 300 เลเวลใส่ไม่เกิน 65 ไม่เอาต้านเคออส');
  assert.equal(st.cat, 'weapon.crossbow');
  assert.equal(st.pmax, '');
  assert.deepEqual(grp(st), [['not', '', [['total_chaos_resistance', '', '']]]]);
  assert.deepEqual(st.filters, { 'req_filters.lvl': { min: '', max: 65 }, 'equipment_filters.pdps': { min: 300, max: '' } });
});

test('negation carries over "หรือ", armour, quality, price range', () => {
  const { st } = ids('เสื้อ ค่าเกราะ 800 เลือด 100 quality 20 ไม่เอา ต้านไฟ หรือ ต้านเย็น ราคาตั้งแต่ 1 ex ไม่เกิน 10 ex');
  assert.deepEqual(grp(st), [['and', '', [['total_life', 100, '']]], ['not', '', [['total_fire_resistance', '', ''], ['total_cold_resistance', '', '']]]]);
  assert.equal(st.filters['equipment_filters.ar'].min, 800);
  assert.equal(st.filters['type_filters.quality'].min, 20);
  assert.equal(st.pmin, '1');
  assert.equal(st.pmax, '10');
});

test('waystone tier, pack size, rarity, one per seller', () => {
  const { st } = ids('waystone t15 pack size 30 rarity 40 คนละคน');
  assert.equal(st.cat, 'map.waystone');
  assert.equal(st.groups[0].rows.length, 0);
  assert.deepEqual(st.filters, {
    'trade_filters.collapse': { option: 'true' },
    'map_filters.map_tier': { min: 15, max: '' },
    'map_filters.map_packsize': { min: 30, max: '' },
    'map_filters.map_iir': { min: 40, max: '' },
  });
});

test('item state words', () => {
  const { st } = ids('amulet life 50, no mirrored, fractured item, corrupted');
  assert.deepEqual(st.filters, {
    'misc_filters.corrupted': { option: 'true' },
    'misc_filters.fractured_item': { option: 'true' },
    'misc_filters.mirrored': { option: 'false' },
  });
});

test('armour that also applies to elemental damage is its own stat, not the armour filter', () => {
  for (const text of ['เสื้อ เกราะกันธาตุ 20', 'เสื้อ เกราะส่งผลต่อดาเมจธาตุ 20', 'chest armour applies to elemental damage 20']) {
    const req = ruleParse(text);
    assert.deepEqual(req.stats.map((s) => [s.ref, s.min]), [['#% of Armour also applies to Elemental Damage', 20]], text);
    assert.equal(req.filters?.['equipment_filters.ar'], undefined, text);
  }
});
