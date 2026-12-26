import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kitNote, kitRequest, SLOTS, STYLES } from '../src/kits';
import { applyParsed } from '../src/parse/apply';
import { CAT_IDS } from '../src/config';
import { findRef, S } from '../src/stats/stats';
import { buildQuery } from '../src/trade/query';
import { blank, loadData } from './helpers';

loadData();

test('every slot kit names real stats and categories, for every style', () => {
  for (const slot of SLOTS) {
    assert.ok(CAT_IDS.includes(slot.cat), `${slot.id} category ${slot.cat}`);
    for (const [style] of STYLES) {
      const req = kitRequest(slot.id, style)!;
      const all = [...req.stats, ...(req.groups ?? []).flatMap((g) => g.stats)];
      for (const s of all) assert.ok(findRef(s.ref!, s.want) >= 0, `${slot.id}/${style}: ${s.ref}`);
      const g = req.groups![0];
      assert.equal(g.type, 'weight2');
      assert.ok((g.min ?? 0) > 0, `${slot.id}/${style} has a total`);
      // weapons use the local version of their damage stats
      if (['weapon.bow', 'weapon.twosword', 'weapon.dagger'].includes(slot.cat)) assert.ok(g.stats.some((x) => x.want === 'local'));
      const st = blank();
      const n = applyParsed(st, req);
      assert.ok(n >= 2, `${slot.id}/${style} applied`);
      const q = buildQuery(st) as { query: { stats: Array<{ type: string; filters: unknown[] }> } };
      assert.ok(q.query.stats.some((x) => x.type === 'weight2' && x.filters.length >= 2));
      assert.ok(kitNote(slot.id, style).startsWith('ชุด'));
    }
  }
});

test('boots must have movement speed; the slot stat counts double', () => {
  const b = kitRequest('boots', 'life')!;
  assert.equal(b.stats[0].ref, '#% increased Movement Speed');
  assert.equal(b.stats[0].min, 25);
  const a = kitRequest('amulet', 'spell')!.groups![0];
  const lv = a.stats.find((x) => x.ref === '# to Level of all Spell Skills')!;
  const es = a.stats.find((x) => x.ref === '+# total maximum Energy Shield')!;
  // +3 spell levels scores 200 (×2 priority), 80 ES scores 100
  assert.equal(lv.weight, Math.round(200 / 3 * 100) / 100);
  assert.equal(es.weight, 1.25);
  const life = kitRequest('ring', 'life')!.groups![0];
  assert.deepEqual(life.stats.map((x) => x.ref), ['+# total maximum Life', '#% total Elemental Resistance', '#% total to Chaos Resistance']);
  assert.equal(life.min, 180);
  assert.equal(kitRequest('nope', 'life'), null);
  void S;
});

test('melee and ranged styles want their own skill levels, not crit', () => {
  const refs = (slot: string, style: 'attack' | 'ranged') => kitRequest(slot, style)!.groups![0].stats.map((x) => x.ref!);
  assert.equal(refs('amulet', 'attack')[0], '# to Level of all Melee Skills');
  assert.equal(refs('amulet', 'ranged')[0], '# to Level of all Projectile Skills');
  assert.equal(refs('gloves', 'attack')[0], '# to Level of all Melee Skills');
  assert.ok(!refs('gloves', 'attack').some((r) => /Critical/.test(r)));
  assert.ok(refs('chest', 'attack').includes('#% of Armour also applies to Elemental Damage'));
  assert.ok(refs('twosword', 'attack').includes('# to Level of all Melee Skills'));
});
