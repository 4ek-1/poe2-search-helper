import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { itemToRequest, looksLikeItem, minOf, modKey, parseItemText, setMods, splitItemText } from '../src/parse/itemText';
import { S } from '../src/stats/stats';
import type { ParsedRequest } from '../src/types';
import { loadData } from './helpers';

loadData();
setMods(JSON.parse(readFileSync(join(process.cwd(), 'data/mods.json'), 'utf8')));
/** Item texts from Exiled Exchange 2's tests (copied in game with Ctrl+Alt+C). */
const FX = JSON.parse(readFileSync(join(process.cwd(), 'tests/fixtures/ee2-items.json'), 'utf8')) as Record<string, string>;

const rows = (r: ParsedRequest, on = true) =>
  r.stats.filter((s) => !s.off === on).map((s) => `${S[s.key!].r}${S[s.key!].l ? ' (local)' : ''}=${s.min}`);
const pick = (t: string) => itemToRequest(parseItemText(t)).req;

test('mod key matches the build script', () => {
  assert.equal(modKey('+56(50-70)% to Fire Resistance'.replace(/\(.*?\)/, '')), '#% to fire resistance');
  assert.equal(modKey('Adds 5 to 82 Lightning Damage'), 'adds # to # lightning damage');
});

test('minimums: 90%, small whole numbers exact', () => {
  assert.equal(minOf(100), 90);
  assert.equal(minOf(3), 3);
  assert.equal(minOf(8), 8);
  assert.equal(minOf(7.59), 6.8);
});

test('finds the item in pasted text with words around it', () => {
  const t = 'อยากได้ราคาไม่เกิน 5 div\n' + FX.RareWithImplicit + '\n\nคุ้มค่าที่สุด';
  assert.ok(looksLikeItem(t));
  const { item, extra } = splitItemText(t);
  assert.ok(item.startsWith('Item Class: Rings'));
  assert.equal(extra, 'อยากได้ราคาไม่เกิน 5 div\nคุ้มค่าที่สุด');
  assert.ok(!looksLikeItem('ring life 70'));
});

test('ring: resistances added into one total, junk switched off', () => {
  const r = pick(FX.RareWithImplicit);
  assert.equal(r.category, 'accessory.ring');
  assert.equal(r.rarity, 'nonunique');
  // 8 all res (×3) + 15 cold = 39 → min 35
  assert.deepEqual(rows(r), ['#% total Elemental Resistance=35']);
  assert.ok(rows(r, false).includes('#% increased Light Radius=5'));
});

test('bow: DPS filter instead of added damage lines', () => {
  const r = pick(FX.RareItem);
  assert.equal(r.category, 'weapon.bow');
  assert.ok(r.filters?.['equipment_filters.dps']);
  assert.ok(!r.stats.some((s) => /Adds/.test(S[s.key!].r)));
  assert.deepEqual(rows(r), []);
});

test('physical bow: pdps, attack skill levels kept exact', () => {
  const r = pick(FX.FracturedItem);
  assert.equal(r.filters?.['equipment_filters.pdps']?.min, 561);
  assert.ok(rows(r).includes('# to Level of all Attack Skills=3'));
});

test('body armour: armour value filter instead of % armour lines', () => {
  const r = pick(FX.ArmourHighValueRareItem);
  assert.equal(r.filters?.['equipment_filters.ar']?.min, 2767);
  assert.ok(!r.stats.some((s) => /Armour/.test(S[s.key!].r)));
  assert.deepEqual(rows(r), []);
});

test('amulet: at most 5 rows on, the ones that matter', () => {
  const r = pick(FX.NewExplicitTypeDefinitions);
  const on = rows(r);
  assert.ok(on.length <= 5);
  assert.ok(on.includes('# to Level of all Spell Skills=3'));
  assert.ok(on.includes('# to Spirit=27'));
  assert.ok(on.some((x) => x.startsWith('#% total Elemental Resistance')));
});

test('belt: life and resistances on, charm lines off', () => {
  const r = pick(FX.TwoImplicitItem);
  assert.deepEqual(rows(r), ['+# total maximum Life=144', '#% total Elemental Resistance=28']);
});

test('crossbow: enchant and explicit kept apart, runes left out', () => {
  const r = pick(FX.ItemAllTheModifierTypes);
  assert.ok(rows(r).includes('#% increased Elemental Damage with Attacks=98'));
  assert.ok(!r.stats.some((s) => s.type === 'r'));
});

test('sceptre: Spirit on the item', () => {
  const r = pick(FX.SpectreIncSpirit);
  assert.ok(r.filters?.['equipment_filters.spirit']);
});

test('unique: name only, its rolls switched off unless near the top', () => {
  const r = pick(FX.UniqueItem);
  assert.equal(r.name, 'The Eternal Spark');
  assert.equal(r.rarity, 'unique');
  assert.deepEqual(rows(r), []);
});

test('waystone: tier and its properties, monster mods off', () => {
  const r = pick(FX.RareMap);
  assert.equal(r.category, 'map.waystone');
  assert.deepEqual(r.filters?.['map_filters.map_tier'], { min: 14, max: 14 });
  assert.equal(r.filters?.['map_filters.map_packsize']?.min, 30);
  assert.deepEqual(rows(r), []);
});

test('gems and plain bases', () => {
  const g = pick(FX.UncutSkillGem);
  assert.equal(g.type, 'Uncut Skill Gem');
  assert.deepEqual(g.filters?.['misc_filters.gem_level'], { min: 19, max: 19 });
  assert.equal(pick(FX.MetaSkillGem).type, 'Mirage Archer');
  const n = pick(FX.NormalItem);
  assert.equal(n.type, 'Divine Crown');
  const u = pick(FX.UnidentifiedBase);
  assert.equal(u.type, 'Volatile Wand');
});

test('Thai client text', () => {
  const t = `ชนิดไอเทม: รองเท้า
ความหายาก: แรร์
Gale Stride
Dunerunner Sandals
--------
อัตราการหลบหลีก: 245
--------
เลเวลไอเทม: 82
--------
เพิ่มความเร็วในการเคลื่อนที่ 30%
พลังชีวิตสูงสุด +85
ค่าต้านทาน ไฟ +35%
ค่าต้านทาน น้ำแข็ง +28%
ค่าต้านทาน เคออส +17%
เพิ่มอัตราการหลบหลีก 60%`;
  assert.ok(looksLikeItem(t));
  const p = parseItemText(t);
  assert.equal(p.rarity, 'rare');
  assert.equal(p.ilvl, 82);
  assert.deepEqual(p.unknown, []);
  const r = itemToRequest(p).req;
  assert.equal(r.category, 'armour.boots');
  assert.equal(r.filters?.['equipment_filters.ev']?.min, 220);
  assert.deepEqual(rows(r), ['+# total maximum Life=76', '#% total Elemental Resistance=56', '#% total to Chaos Resistance=15', '#% increased Movement Speed=27']);
});

import { pastedRequest } from '../src/parse/paste';

test('pasted item + words: price, a changed minimum, best value', () => {
  const t = FX.NewExplicitTypeDefinitions;
  const a = pastedRequest(t, 'ไม่เกิน 3 div').req;
  assert.equal(a.price_max, 3);
  assert.equal(a.currency, 'divine');

  const b = pastedRequest(t, 'คุ้มค่าที่สุด').req;
  const g = b.groups?.[0];
  assert.equal(g?.type, 'weight2');
  assert.equal(g?.stats.length, 5);
  // each stat at this item's value scores 100; the sum must reach 90% of 500
  assert.equal(g?.min, 450);
  assert.ok(!b.stats.some((s) => !s.off));

  const c = pastedRequest(t, 'อันดับ 1 spirit อันดับ 2 ต้านเคออส').req;
  const w = Object.fromEntries(c.groups![0].stats.map((s) => [S[s.key!].r, s.weight]));
  // spirit 30 ×3 → 300/30; chaos 17 ×2 → 200/17; the rest ×1
  assert.equal(w['# to Spirit'], 10);
  assert.equal(w['#% total to Chaos Resistance'], 11.76);

  const d = pastedRequest(FX.TwoImplicitItem, 'ชีวิตอย่างน้อย 150').req;
  assert.ok(rows(d).includes('+# total maximum Life=150'));
});
