// v2.7.0: the three things a real search tripped on (price note, best of one stat, instant buyout).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyParsed, dropStatusOverride } from '../src/parse/apply';
import { pastedRequest } from '../src/parse/paste';
import { ruleParse } from '../src/parse/ruleParser';
import { buildQuery } from '../src/trade/query';
import type { AppState } from '../src/types';
import { blank, loadData } from './helpers';

loadData();

const run = (text: string, st: AppState = blank()) => {
  applyParsed(st, ruleParse(text));
  const q = buildQuery(st).query;
  return { st, q, trade: (q.filters.trade_filters?.filters ?? {}) as Record<string, { option?: string; max?: number }> };
};

test('the whole request: unique boots, highest percent, instant buyout, max 5 ex', () => {
  const { q, trade } = run('รองเท้า ยูนิค ความเร็วเคลื่อนที่ เปอร์เซ็นต์สูงสุด ซื้อทันที ราคาไม่เกิน 5 exalt');
  assert.equal(q.status.option, 'securable');
  assert.deepEqual(trade, { price: { max: 5, option: 'exalted' } });
  assert.equal(q.stats.length, 1);
  assert.equal(q.stats[0].type, 'weight2');
  assert.deepEqual(q.stats[0].filters.map((f) => f.value), [{ weight: 1 }]);
});

test('a price limit alone never asks for a price note', () => {
  for (const t of ['แหวน ไม่เกิน 5 ex', 'ราคาไม่เกิน 5 ex รองเท้า ยูนิค', 'ring price under 5 ex', 'แหวน ไม่เอาโน้ต ไม่เกิน 5 ex']) {
    assert.equal(run(t).trade.sale_type, undefined, t);
  }
});

test('price note only when asked for', () => {
  assert.equal(run('แหวน ชีวิต 60 มีโน้ต').trade.sale_type?.option, 'priced_with_info');
  assert.equal(run('ring price with note').trade.sale_type?.option, 'priced_with_info');
  assert.equal(run('แหวน ไม่ตั้งราคา').trade.sale_type?.option, 'unpriced');
});

test('seller words, Thai and English', () => {
  for (const t of ['ซื้อทันที', 'ขอแบบซื้อได้ทันที', 'เทรดแบบทันที', 'instant buy', 'instant buying', 'instant buyout', 'อินสแตนท์เทรด']) {
    assert.equal(run('แหวน ' + t).st.status, 'securable', t);
  }
  assert.equal(run('แหวน เทรดกับคน').st.status, 'online');
  assert.equal(run('แหวน เทรดปกติ').st.status, 'online');
  assert.equal(run('แหวน ซื้อทันทีหรือเทรดปกติ').st.status, 'available');
  assert.equal(run('แหวน ไม่เอาซื้อทันที').st.status, 'online');
  assert.equal(run('แหวน').st.status, 'available');
});

test('seller words last for one search; the own choice comes back', () => {
  const own = blank();
  own.status = 'online';
  run('แหวน ซื้อทันที', own);
  assert.equal(own.status, 'securable');
  assert.equal(own.statusBase, 'online');
  run('แหวน ซื้อทันที', own);
  assert.equal(own.statusBase, 'online', 'a second override keeps the first choice');
  run('แหวน ชีวิต 60', own);
  assert.equal(own.status, 'online');
  assert.equal(own.statusBase, '');
  run('แหวน ซื้อทันที', own);
  dropStatusOverride(own);
  assert.equal(own.status, 'online');
});

test('other best words', () => {
  for (const t of ['รองเท้า ms เยอะสุด', 'รองเท้า ms ค่าสูงสุด', 'รองเท้า ms %สูงสุด', 'boots ms highest roll', 'รองเท้า ms ดีสุด']) {
    assert.equal(run(t).q.stats[0].type, 'weight2', t);
  }
  for (const t of ['รองเท้า ความเร็วสูงสุด', 'รองเท้า Duskblight รัศมีแสงสูงสุด', 'boots ความเร็ว คุ้มสุด']) {
    assert.equal(run(t).q.stats[0].type, 'weight2', t);
  }
  assert.equal(run('สร้อย พลังชีวิตสูงสุด 80').q.stats[0].type, 'and');
  // "สูงสุด" in a stat name is the maximum, not "best"
  assert.equal(run('สร้อย ต้านไฟสูงสุด').q.stats[0].type, 'and');
  assert.equal(run('แหวน ชีวิต 80 ราคาสูงสุด 5 ex').q.stats[0].type, 'and');
});

test('a pasted item takes the seller words too', () => {
  const item = 'Item Class: Rings\nRarity: Rare\nGale Band\nRuby Ring\n--------\n+80 to maximum Life\n';
  assert.equal(pastedRequest(item, 'ซื้อทันที ไม่เกิน 5 ex').req.status, 'securable');
});

test('words for stats and filters the trade site lists (v2.7.0)', () => {
  const rows = (t: string) => run(t).st.groups.flatMap((g) => g.rows).length;
  for (const t of ['สร้อย เจาะต้านไฟ 10', 'amulet cold pen', 'แหวน เจาะธาตุ', 'สร้อย สกิลคำสาป +1', 'เข็มขัด ชาร์จขวดยา 20', 'รองเท้า deflection 10', 'คทา ระยะปรากฏกาย 30', 'แหวน วอร์ด 50']) {
    assert.equal(rows(t), 1, t);
  }
  assert.equal(run('สร้อย เจาะต้านไฟ 10').q.stats[0].filters.length, 1, 'penetration, not fire resistance');
  assert.equal(run('เสื้อ วอร์ด 200').st.filters['equipment_filters.ward']?.min, 200);
  assert.equal(run('รองเท้า twice corrupted').st.filters['misc_filters.twice_corrupted']?.option, 'true');
  assert.equal(run('รองเท้า twice corrupted').st.filters['misc_filters.corrupted'], undefined);
  assert.equal(run('รองเท้า cultivated').st.filters['misc_filters.mutated']?.option, 'true');
  const fee = run('รองเท้า ค่าธรรมเนียมไม่เกิน 5,000 ทอง ราคาไม่เกิน 5 ex');
  assert.deepEqual(fee.trade.fee, { max: 5000 });
  assert.equal(fee.trade.price?.max, 5);
  assert.equal(run('รองเท้า ความเร็ว 20 เปอร์เซ็นต์ คุ้มสุด').q.stats[0].value?.min, 20);
  assert.equal(run('รองเท้า ms ไม่เกิน 2 annul').trade.price?.option, 'annul');
});
