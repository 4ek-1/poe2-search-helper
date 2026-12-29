import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyParsed } from '../src/parse/apply';
import { ruleParse } from '../src/parse/ruleParser';
import { S } from '../src/stats/stats';
import { buildQuery } from '../src/trade/query';
import { blank, loadData } from './helpers';

loadData();

/** A request as one line: category | filters | main stats | each extra group. */
function read(text: string): string {
  const st = blank();
  applyParsed(st, ruleParse(text));
  const range = (min: unknown, max: unknown): string => (max !== '' && max != null ? `<=${max}` : min !== '' && min != null ? `>=${min}` : '');
  const filters = Object.entries(st.filters).map(([k, v]) => `${k.split('.')[1]}${range(v.min, v.max)}`).sort();
  const groups = st.groups.map((g) => `${g.type}${g.min !== '' ? g.min : ''}[${g.rows.map((r) => S[r.k].r.replace(/^# to Level of all (\w+) Skills$/, '$1') + range(r.min, r.max)).join(', ')}]`);
  const price = st.pmin || st.pmax ? `price ${st.pmin}..${st.pmax} ${st.cur}` : '';
  return [st.cat, ...filters, price, ...groups].filter(Boolean).join(' | ');
}

const SAND = 'Your Sand Disks are Vampiric';
const FULL = `weapon.twosword | pdps>=950 | and[${SAND}] | count1[Melee>=4, Attack>=2]`;

test('the whole shorthand line, whatever the spacing', () => {
  for (const text of [
    'great sword phys damage 950 up + melee/attack skill +4/+2 + sand blast vampiric',
    'greatsword physical dmg 950+melee/attack skill +4/+2+sandblast vampiric',
    'Greatsword  physical damage 950+ + melee / attack skills +4 / +2 + Sandblast Vampire',
    'greatsword phys dmg950 melee/attack skill+4/+2 sandblastvampiric',
    'great sword pdps 950 +4/+2 melee/attack skill vampiric sand blast',
    'ดาบสองมือ ดาเมจกายภาพ 950 สกิลประชิด/โจมตี +4/+2 แซนบลาส แวมไพร์',
    'sand disk vampiric great sword pdps 950 melee skill +4 / attack skill +2',
  ]) assert.equal(read(text), FULL, text);
});

test('a changed number changes only that number', () => {
  assert.equal(read('greatsword physical dmg 700 + melee/attack skill +3/+1 + sandblast vampiric'),
    `weapon.twosword | pdps>=700 | and[${SAND}] | count1[Melee>=3, Attack>=1]`);
});

test('sandblast vampiric alone, and next to the Vampiric Sword base', () => {
  assert.equal(read('sandblast vampiric'), `and[${SAND}]`);
  assert.equal(read('greatsword sandblast vampiric 950'), `weapon.twosword | and[${SAND}]`);
  assert.equal(ruleParse('vampiric sword').type, 'Vampiric Sword');
  assert.equal(ruleParse('sandblast').type, 'Sandblast');
});

test('"/" and หรือ: either one', () => {
  for (const [text, want] of [
    ['melee/attack skill +4/+2', 'count1[Melee>=4, Attack>=2]'],
    ['melee/attack skill +4', 'count1[Melee>=4, Attack>=4]'],
    ['melee skill +4 หรือ attack skill +2', 'count1[Melee>=4, Attack>=2]'],
    ['melee +5/+4', 'and[Melee>=4]'],
    ['fire/cold res 30', 'count1[#% total to Fire Resistance>=30, #% total to Cold Resistance>=30]'],
    ['ต้านไฟ/น้ำแข็ง 30', 'count1[#% total to Fire Resistance>=30, #% total to Cold Resistance>=30]'],
    ['attack/cast speed 15', 'count1[#% increased Attack Speed>=15, #% increased Cast Speed>=15]'],
    ['ชีวิต 80 / มานา 60', 'count1[+# total maximum Life>=80, +# total maximum Mana>=60]'],
    ['ชีวิต 80 + มานา 60', 'and[+# total maximum Life>=80, +# total maximum Mana>=60]'],
  ]) assert.equal(read(text), want, text);
});

test('"+" after a number, comparison signs', () => {
  for (const [text, want] of [
    ['melee 2+', 'and[Melee>=2]'],
    ['melee +2', 'and[Melee>=2]'],
    ['2+ melee', 'and[Melee>=2]'],
    ['เมรี3บวก', 'and[Melee>=3]'],
    ['เมลี 2+', 'and[Melee>=2]'],
    ['ชีวิต 80+', 'and[+# total maximum Life>=80]'],
    ['life > 100', 'and[+# total maximum Life>=100]'],
    ['life >= 100', 'and[+# total maximum Life>=100]'],
    ['life < 50', 'and[+# total maximum Life<=50]'],
    ['melee skill <= 3', 'and[Melee<=3]'],
    ['pdps < 500', 'pdps<=500 | and[]'],
    ['boots ms 30 <10ex', 'armour.boots | price ..10 exalted | and[#% increased Movement Speed>=30]'],
    ['life 80 < 5 div', 'price ..5 divine | and[+# total maximum Life>=80]'],
    ['ring > 5 div', 'accessory.ring | price 5.. divine | and[]'],
  ]) assert.equal(read(text), want, text);
});

test('physical damage with % stays the % mod', () => {
  assert.equal(read('sword physical damage 150%'), 'weapon.onesword | and[#% increased Physical Damage>=150]');
  assert.equal(read('sword physical damage 150'), 'weapon.onesword | and[#% increased Physical Damage>=150]');
});

test('the link asks for at least one of the either-pair', () => {
  const st = blank();
  applyParsed(st, ruleParse('melee/attack skill +4/+2'));
  const stats = buildQuery(st).query.stats;
  assert.equal(stats.length, 1);
  assert.equal(stats[0].type, 'count');
  assert.deepEqual(stats[0].value, { min: 1 });
});
