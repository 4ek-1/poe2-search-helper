import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findRef } from '../src/stats/stats';
import { buildQuery, buildUrl } from '../src/trade/query';
import { newGroup } from '../src/state';
import { blank, loadData } from './helpers';

loadData();

test('query has stats, type and trade filters', () => {
  const st = blank();
  st.cat = 'accessory.ring'; st.rarity = 'rare'; st.pmax = '5'; st.cur = 'exalted'; st.ilvl = '75';
  st.groups[0].rows.push({ k: findRef('+# total maximum Life'), t: 'p', min: 60, max: '', on: true });
  st.groups[0].rows.push({ k: findRef('#% total Elemental Resistance'), t: 'p', min: '', max: '', on: false });
  const q = buildQuery(st);
  assert.deepEqual(q.query.stats[0].filters, [{ id: 'pseudo.pseudo_total_life', disabled: false, value: { min: 60 } }]);
  assert.deepEqual(q.query.filters.type_filters, { filters: { category: { option: 'accessory.ring' }, rarity: { option: 'rare' }, ilvl: { min: 75 } } });
  assert.deepEqual(q.query.filters.trade_filters, { filters: { price: { max: 5, option: 'exalted' } } });
});

test('url encodes league and custom league', () => {
  const st = blank();
  assert.ok(buildUrl(st).startsWith('https://www.pathofexile.com/trade2/search/poe2/Conquerors%20of%20Wraeclast?q='));
  st.league = '__c'; st.lgcustom = 'My League (PL1)';
  assert.ok(buildUrl(st).includes('/poe2/My%20League%20(PL1)?q='));
  st.lgcustom = '';
  assert.ok(buildUrl(st).includes('/poe2/Standard?q='));
});

test('groups: count and weighted sum with values and weights', () => {
  const st = blank();
  const life = findRef('+# total maximum Life'), es = findRef('+# total maximum Energy Shield');
  const sum = newGroup('weight2'); sum.min = 120;
  sum.rows.push({ k: life, t: 'p', min: '', max: '', on: true }, { k: es, t: 'p', min: '', max: '', on: true, w: '0.5' });
  const cnt = newGroup('count'); cnt.min = '2';
  cnt.rows.push({ k: life, t: 'p', min: 50, max: '', on: true });
  const off = newGroup('not'); off.on = false; off.rows.push({ k: es, t: 'p', min: '', max: '', on: true });
  st.groups = [newGroup(), sum, cnt, off];
  const q = buildQuery(st);
  assert.deepEqual(q.query.stats, [
    { type: 'weight2', value: { min: 120 }, filters: [
      { id: 'pseudo.pseudo_total_life', disabled: false, value: { weight: 1 } },
      { id: 'pseudo.pseudo_total_energy_shield', disabled: false, value: { weight: 0.5 } },
    ] },
    { type: 'count', value: { min: 2 }, filters: [{ id: 'pseudo.pseudo_total_life', disabled: false, value: { min: 50 } }] },
  ]);
});

test('no stats still sends an empty and group', () => {
  assert.deepEqual(buildQuery(blank()).query.stats, [{ type: 'and', filters: [] }]);
});

test('extra filters go to their groups; bad keys and options are dropped', () => {
  const st = blank();
  st.cat = 'weapon.bow'; st.pmin = '2'; st.pmax = ''; st.cur = 'divine';
  st.filters = {
    'equipment_filters.dps': { min: '300', max: '' },
    'type_filters.quality': { min: 20 },
    'misc_filters.corrupted': { option: 'false' },
    'trade_filters.indexed': { option: '1day' },
    'trade_filters.collapse': { option: 'true' },
    'misc_filters.mirrored': { option: 'maybe' },
    'equipment_filters.nope': { min: 1 },
    'req_filters.lvl': { min: '', max: '' },
  };
  const f = buildQuery(st).query.filters;
  assert.deepEqual(f, {
    type_filters: { filters: { category: { option: 'weapon.bow' }, quality: { min: 20 } } },
    equipment_filters: { filters: { dps: { min: 300 } } },
    misc_filters: { filters: { corrupted: { option: 'false' } } },
    trade_filters: { filters: { indexed: { option: '1day' }, collapse: { option: 'true' }, price: { min: 2, option: 'divine' } } },
  });
});
