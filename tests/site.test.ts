import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kitRequest } from '../src/kits';
import { applyParsed } from '../src/parse/apply';
import { itemToRequest, parseItemText, setMods } from '../src/parse/itemText';
import { ruleParse } from '../src/parse/ruleParser';
import { findRef, S, search } from '../src/stats/stats';
import { buildQuery } from '../src/trade/query';
import type { ParsedRequest } from '../src/types';
import { readFileSync } from 'node:fs';
import { blank, loadData } from './helpers';

/** Links that found nothing, or broke, on the real trade site (checked Dec 2026). */
loadData();
setMods(JSON.parse(readFileSync('data/mods.json', 'utf8')));

const run = (p: ParsedRequest) => { const st = blank(); applyParsed(st, p); return buildQuery(st).query; };
const typed = (t: string) => run(ruleParse(t));
const ids = (q: ReturnType<typeof typed>) => q.stats.flatMap((g) => g.filters.map((f) => f.id.split('.')[1]));
const DEAD_SPIRIT = 'stat_2704225257', SPIRIT = 'stat_3981240776', SPIRIT_PCT = 'stat_3984865854';

test('flat Spirit uses the id items carry, everywhere', () => {
  assert.equal(S[findRef('# to Spirit')].s, SPIRIT);
  assert.ok(search('spirit', 50).every((i) => S[i].s !== DEAD_SPIRIT));
  assert.deepEqual(ids(typed('สร้อย spirit 30')), [SPIRIT]);
  for (const style of ['life', 'minion'] as const) {
    assert.ok(ids(run(kitRequest('amulet', style)!)).every((id) => id !== DEAD_SPIRIT));
  }
  const amulet = `Item Class: Amulets\nRarity: Rare\nTest Charm\nGold Amulet\n--------\nItem Level: 80\n--------\n+38 to Spirit`;
  assert.deepEqual(ids(run(itemToRequest(parseItemText(amulet)).req)), [SPIRIT]);
});

test('sceptre: typed Spirit is the sceptre\'s own value', () => {
  const q = typed('คทา spirit 100');
  assert.deepEqual(q.filters.equipment_filters, { filters: { spirit: { min: 100 } } });
  assert.deepEqual(ids(q), []);
  assert.deepEqual(typed('คทา spirit').filters.equipment_filters, { filters: { spirit: { min: 100 } } });
  assert.deepEqual(ids(typed('คทา spirit 30%')), [SPIRIT_PCT]);
  const best = typed('คทา +3 มิเนียน spirit คุ้มสุด');
  assert.ok(ids(best).includes(SPIRIT_PCT) && !ids(best).includes(SPIRIT));
});

test('sceptre kit sums % increased Spirit', () => {
  const list = ids(run(kitRequest('sceptre', 'life')!));
  assert.ok(list.includes(SPIRIT_PCT) && !list.includes(SPIRIT) && !list.includes(DEAD_SPIRIT));
});

test('quiver: crit is "for Attacks"', () => {
  const want = ['stat_2194114101', 'stat_3714003708'];
  for (const q of [run(kitRequest('quiver', 'attack')!), typed('ซองธนู คริ 20 คริดาเมจ 20')]) {
    for (const id of want) assert.ok(ids(q).includes(id), id);
    assert.ok(!ids(q).includes('stat_587431675') && !ids(q).includes('stat_3556824919'));
  }
  assert.deepEqual(ids(typed('แหวน คริ 20')), ['stat_587431675']);
});

test('uncut gems search the base type with its level', () => {
  const pasted = `Item Class: Uncut Skill Gems\nRarity: Currency\nUncut Skill Gem (Level 19)\n--------\nCreates a Skill Gem`;
  for (const q of [run(itemToRequest(parseItemText(pasted)).req), typed('uncut skill gem level 19')]) {
    assert.equal(q.type, 'Uncut Skill Gem (Level 19)');
    assert.equal(q.filters.misc_filters, undefined);
  }
  assert.equal(typed('uncut skill gem').type, 'Uncut Skill Gem');
  // no support gem of level 19 exists: keep the filter rather than send an unknown type
  assert.equal(typed('uncut support gem level 19').type, 'Uncut Support Gem');
});

test('unique names the site spells differently or does not know', () => {
  assert.equal(typed('Brynabas').name, 'Byrnabas');
  assert.equal(typed('byrnabas').name, 'Byrnabas');
  assert.equal(typed('Splinter of Loratta').name, 'Splinter of Lorrata');
  assert.equal(typed('splinter of lorrata').name, 'Splinter of Lorrata');
  for (const [name, base] of [['The Immortan', 'Raider Plate']]) {
    const q = typed(name);
    assert.equal(q.name, undefined);
    assert.equal(q.type, base);
    assert.deepEqual(q.filters.type_filters?.filters.rarity, { option: 'unique' });
  }
});
