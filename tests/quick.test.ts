import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyParsed } from '../src/parse/apply';
import { ruleParse } from '../src/parse/ruleParser';
import { S } from '../src/stats/stats';
import { blank, loadData } from './helpers';

loadData();

/**
 * Quick-search requests people type, and what each must turn into.
 * stats: main-group rows as "stat text=min", with " (local)" for local mods.
 * filters: "group_filters.id=min or option".
 */
interface Want { iname?: string; itype?: string; cat?: string; rarity?: string; stats?: string[]; filters?: string[] }
const CASES: Array<[string, Want]> = [
  ["เสื้อ armour 1000 ชีวิต 100", { cat: "armour.chest", stats: ["+# total maximum Life=100"], filters: ["equipment_filters.ar=1000"] }],
  ["หมวก es 200 ชีวิต 70", { cat: "armour.helmet", stats: ["+# total maximum Life=70"], filters: ["equipment_filters.es=200"] }],
  ["focus +2 spell es 150", { cat: "armour.focus", stats: ["# to Level of all Spell Skills=2"], filters: ["equipment_filters.es=150"] }],
  ["quiver +2 projectile attack speed 10", { cat: "armour.quiver", stats: ["# to Level of all Projectile Skills=2","#% increased Attack Speed=10"] }],
  ["gloves life 60 armour 200", { cat: "armour.gloves", stats: ["+# total maximum Life=60"], filters: ["equipment_filters.ar=200"] }],
  ["ชีวิต 10%", { stats: ["#% increased maximum Life=10"] }],
  ["8% increased maximum life", { stats: ["#% increased maximum Life=8"] }],
  ["จิวเวล ชีวิต 8%", { cat: "jewel", stats: ["#% increased maximum Life=8"] }],
  ["mana 10%", { stats: ["#% increased maximum Mana=10"] }],
  ["เสื้อ es 20% ชีวิต 80", { cat: "armour.chest", stats: ["#% increased Energy Shield (local)=20","+# total maximum Life=80"] }],
  ["หมวก evasion 30%", { cat: "armour.helmet", stats: ["#% increased Evasion Rating (local)=30"] }],
  ["increased armour 80", { stats: ["#% increased Armour (local)=80"] }],
  ["ring es 10%", { cat: "accessory.ring", stats: ["#% increased maximum Energy Shield=10"] }],
  ["life regen 20", { stats: ["# Life Regeneration per second=20"] }],
  ["ดูดเลือด 6", { stats: ["Leech #% of Physical Attack Damage as Life=6"] }],
  ["mana leech 4", { stats: ["Leech #% of Physical Attack Damage as Mana=4"] }],
  ["เลือดตอนฆ่า 20", { stats: ["Gain # Life per enemy killed=20"] }],
  ["stun threshold 100", { stats: ["# to Stun Threshold=100"] }],
  ["ขวาน adds fire 20", { cat: "weapon.oneaxe", stats: ["Adds # to # Fire Damage (local)=20"] }],
  ["ธนู adds lightning 30 attack speed 15", { cat: "weapon.bow", stats: ["Adds # to # Lightning Damage (local)=30","#% increased Attack Speed (local)=15"] }],
  ["adds cold damage 15", { stats: ["Adds # to # Cold damage to Attacks=15"] }],
  ["ดาเมจไฟ 30", { stats: ["#% increased Fire Damage=30"] }],
  ["ดาเมจไฟฟ้า 40", { stats: ["#% increased Lightning Damage=40"] }],
  ["ต้านไฟ 30 ต้านไฟฟ้า 30", { stats: ["#% total to Fire Resistance=30","#% total to Lightning Resistance=30"] }],
  ["elemental damage 30", { stats: ["#% increased Elemental Damage=30"] }],
  ["wand crit 30", { cat: "weapon.wand", stats: ["#% to Critical Hit Chance (local)=30"] }],
  ["ไม้เท้า เวท +3 คริเวท 100", { cat: "weapon.staff", stats: ["# to Level of all Spell Skills=3","#% increased Critical Hit Chance for Spells=100"] }],
  ["quiver +1 arrows", { cat: "armour.quiver", stats: ["Bow Attacks fire # additional Arrows=1"] }],
  ["ลูกธนู +1", { stats: ["Bow Attacks fire # additional Arrows=1"] }],
  ["projectile speed 30", { stats: ["#% increased Projectile Speed=30"] }],
  ["cooldown recovery 20", { stats: ["#% increased Cooldown Recovery Rate=20"] }],
  ["thorns 20 เกราะ 500", { stats: ["# to # Physical Thorns damage=20"], filters: ["equipment_filters.ar=500"] }],
  ["ต้านทุกธาตุ 15", { stats: ["#% total to all Elemental Resistances=15"] }],
  ["all res 15", { stats: ["#% total to all Elemental Resistances=15"] }],
  ["max fire res 2", { stats: ["#% to Maximum Fire Resistance=2"] }],
  ["ดาเมจมิเนียน 30", { stats: ["Minions deal #% increased Damage=30"] }],
  ["minion life 20", { stats: ["Minions have #% increased maximum Life=20"] }],
  ["+3 minion", { stats: ["# to Level of all Minion Skills=3"] }],
  ["Kaom's Heart", { iname: "Kaom's Heart", rarity: "unique" }],
  ["kaoms heart corrupted", { iname: "Kaom's Heart", rarity: "unique", filters: ["misc_filters.corrupted=true"] }],
  ["Headhunter ไม่เกิน 5 div", { iname: "Headhunter", rarity: "unique" }],
  ["sapphire ring ต้าน 60", { itype: "Sapphire Ring", cat: "accessory.ring", stats: ["#% total Resistance=60"] }],
  ["divine orb", { itype: "Divine Orb" }],
  ["บอลไฟ level 20", { itype: "Fireball", filters: ["misc_filters.gem_level=20"] }],
  ["fireball gem quality 20", { itype: "Fireball", filters: ["type_filters.quality=20"] }],
  ["ธนู ดูดเลือด 6", { cat: "weapon.bow", stats: ["Leeches #% of Physical Damage as Life (local)=6"] }],
  ["mana leech", { stats: ["Leech #% of Physical Attack Damage as Mana=null"] }],
  ["spark", { itype: "Spark" }],
  // Thai transliterations, slang and glued numbers (Dec 18)
  ["ไลฟ์ 90", { stats: ["+# total maximum Life=90"] }],
  ["อีเอส 300 หมวก", { cat: "armour.helmet", filters: ["equipment_filters.es=300"] }],
  ["รีซิส 80", { stats: ["#% total Resistance=80"] }],
  ["รีซิสไฟ 40", { stats: ["#% total to Fire Resistance=40"] }],
  ["เรซิสเคออส 20", { stats: ["#% total to Chaos Resistance=20"] }],
  ["allres 15", { stats: ["#% total to all Elemental Resistances=15"] }],
  ["cres 20", { stats: ["#% total to Chaos Resistance=20"] }],
  ["มูฟสปีด 25", { stats: ["#% increased Movement Speed=25"] }],
  ["วิ่งไว 30", { stats: ["#% increased Movement Speed=30"] }],
  ["ตีไว 15", { stats: ["#% increased Attack Speed=15"] }],
  ["ias 12", { stats: ["#% increased Attack Speed=12"] }],
  ["ร่ายไว 20", { stats: ["#% increased Cast Speed=20"] }],
  ["แคสสปีด 15", { stats: ["#% increased Cast Speed=15"] }],
  ["คริดาเมจ 30", { stats: ["#% increased Critical Damage Bonus=30"] }],
  ["คริมัลติ 25", { stats: ["#% increased Critical Damage Bonus=25"] }],
  ["คริเรต 30", { stats: ["#% increased Critical Hit Chance=30"] }],
  ["สเปลดาเมจ 80", { stats: ["#% increased Spell Damage=80"] }],
  ["แดเมทเวท 60", { stats: ["#% increased Spell Damage=60"] }],
  ["+3 มินเนี่ยน", { stats: ["# to Level of all Minion Skills=3"] }],
  ["ค่าคุณสมบัติทั้งหมด 10", { stats: ["+# total to all Attributes=10"] }],
  ["เด็กซ์ 30", { stats: ["+# total to Dexterity=30"] }],
  ["อินท์ 30", { stats: ["+# total to Intelligence=30"] }],
  ["ฟิสิคอล 100%", { stats: ["#% increased Physical Damage (local)=100"] }],
  ["mp 80", { stats: ["+# total maximum Mana=80"] }],
  ["อาเมอร์ 500", { filters: ["equipment_filters.ar=500"] }],
  ["อีวา 400", { filters: ["equipment_filters.ev=400"] }],
  ["บล็อค 25", { filters: ["equipment_filters.block=25"] }],
  ["คทา spirit 100", { cat: "weapon.sceptre", filters: ["equipment_filters.spirit=100"] }],
  ["ไม้พลอง +3 สเปล", { cat: "weapon.staff", stats: ["# to Level of all Spell Skills=3"] }],
  ["ไม้พลองวรยุทธ์ pdps 300", { cat: "weapon.warstaff", filters: ["equipment_filters.pdps=300"] }],
  ["qs pdps 300", { cat: "weapon.warstaff", filters: ["equipment_filters.pdps=300"] }],
  ["ครอสโบว์ pdps 400", { cat: "weapon.crossbow", filters: ["equipment_filters.pdps=400"] }],
  ["xbow pdps 400", { cat: "weapon.crossbow", filters: ["equipment_filters.pdps=400"] }],
  ["บู๊ท ms 30", { cat: "armour.boots", stats: ["#% increased Movement Speed=30"] }],
  ["อมูเลต +3 สเปล", { cat: "accessory.amulet", stats: ["# to Level of all Spell Skills=3"] }],
  ["ริง ชีวิต 60", { cat: "accessory.ring", stats: ["+# total maximum Life=60"] }],
  ["เบลท์ ชีวิต 100", { cat: "accessory.belt", stats: ["+# total maximum Life=100"] }],
  ["กลัฟ ชีวิต 60", { cat: "armour.gloves", stats: ["+# total maximum Life=60"] }],
  ["ค้อน pdps 300", { cat: "weapon.onemace", filters: ["equipment_filters.pdps=300"] }],
  ["แมพ t15", { cat: "map.waystone", filters: ["map_filters.map_tier=15"] }],
  ["อีเลเมนทัล ดาเมจ 30", { stats: ["#% increased Elemental Damage=30"] }],
  ["ms30 life80", { stats: ["#% increased Movement Speed=30","+# total maximum Life=80"] }],
  ["ชีวิต80 ต้าน70", { stats: ["+# total maximum Life=80","#% total Resistance=70"] }],
  ["hp 100+ res 80+", { stats: ["+# total maximum Life=100","#% total Resistance=80"] }],
  ["ไม่เกิน 2 ดิ", { }],
  ["ไม่เกิน 300 เอ็กซ์ซอลท์", { }],
  // v2.5.0: endgame keys and dungeon entries
  ["บาร์ย่า ไม่เกิน 1 ex", { cat: "map.barya" }],
  ["ตั๋วซังตัม", { cat: "map.barya" }],
  ["จินน์บาร์ย่า", { itype: "Djinn Barya" }],
  ["djinn barya ไม่เกิน 2 ex", { itype: "Djinn Barya" }],
  ["trial of chaos key", { cat: "map.ultimatum" }],
  ["อัลติเมทั่ม", { cat: "map.ultimatum" }],
  ["inscribed ultimatum", { itype: "Inscribed Ultimatum" }],
  ["บรีชสโตน", { itype: "Breachstone" }],
  ["เศษบรีช", { itype: "Breach Splinter" }],
  ["ซิมูลาครัม", { itype: "Simulacrum" }],
  ["logbook", { cat: "map.logbook" }],
  ["ล็อกบุ๊ก", { cat: "map.logbook" }],
  ["กุญแจบอส", { cat: "map.bosskey" }],
  ["คูเลแมค", { itype: "Kulemak's Invitation" }],
  ["kulemak's invitation", { itype: "Kulemak's Invitation" }],
  ["fragment", { cat: "map.fragment" }],
  ["แฟรกเมนต์", { cat: "map.fragment" }],
  ["แท็บเล็ตบรีช", { itype: "Breach Tablet" }],
  ["breach tablet", { itype: "Breach Tablet" }],
  ["แท็บเล็ต", { cat: "map.tablet" }],
  ["เรลิค", { cat: "sanctum.relic" }],
  ["กุญแจ", { cat: "map" }],
  ["ของลงดัน ไม่เกิน 1 div", { cat: "map" }],
  ["โอเมน", { cat: "currency.omen" }],
  // v2.5.1: whole sentences that mix Thai and English; the dungeon named decides the key type
  ["กุญแจ ลง Trials of chaos", { cat: "map.ultimatum" }],
  ["ตั๋ว ลง Trial of chaos", { cat: "map.ultimatum" }],
  ["กุญแจลงtrial of chaos", { cat: "map.ultimatum" }],
  ["ตั๋วไทรอัลเคออส", { cat: "map.ultimatum" }],
  ["กุญแจเคออส ไม่เกิน 1 ex", { cat: "map.ultimatum" }],
  ["คีย์ ลง ดัน เคออส", { cat: "map.ultimatum" }],
  ["ทดสอบแห่งเคออส", { cat: "map.ultimatum" }],
  ["ตั๋วอัลติ", { cat: "map.ultimatum" }],
  ["อินสคริปต์อัลติเมทั่ม", { itype: "Inscribed Ultimatum" }],
  ["ตั๋วลง Trial of Seikemat", { cat: "map.barya" }],
  ["ตั๋วลง trial of the sekhemas", { cat: "map.barya" }],
  ["ตั๋วเข้า sekhemas ไม่เกิน 1 ex", { cat: "map.barya" }],
  ["ตั๋วเซเคม่า", { cat: "map.barya" }],
  ["ไทรอัล ออฟ เซเคม่า", { cat: "map.barya" }],
  ["ticket sekhemas", { cat: "map.barya" }],
  ["บาร์ย่าจินน์", { itype: "Djinn Barya" }],
  ["ตั๋วจินน์ ไม่เกิน 3 ex", { itype: "Djinn Barya" }],
  ["กุญแจเข้าบอส", { cat: "map.bosskey" }],
  ["ของเปิดบอส", { cat: "map.bosskey" }],
  ["key boss", { cat: "map.bosskey" }],
  ["กุญแจบรีช", { cat: "map.breachstone" }],
  ["ลงบรีช", { cat: "map.breachstone" }],
  ["xesht", { itype: "Breachstone" }],
  ["เศษซิมู", { itype: "Simulacrum Splinter" }],
  ["กุญแจลงเดลิเรียม", { itype: "Simulacrum" }],
  ["แท็บเล็ต เดลิเรียม", { itype: "Delirium Tablet" }],
  ["แทบเล็ตอะบิส", { itype: "Abyss Tablet" }],
  ["tablet ritual", { itype: "Ritual Tablet" }],
  ["กุญแจ expedition", { cat: "map.logbook" }],
  ["ตั๋ว เอ็กซ์เพดิชั่น", { cat: "map.logbook" }],
  ["crisis fragment", { cat: "map.fragment" }],
  ["ของลงแมพ", { cat: "map" }],
  ["เวสโตน t15", { cat: "map.waystone", filters: ["map_filters.map_tier=15"] }],
  ["กุญแจ คูเลแมค", { itype: "Kulemak's Invitation" }],
  // chaos resistance stays a stat
  ["ชีวิต 80 ต้านเคออส 15", { stats: ["+# total maximum Life=80","#% total to Chaos Resistance=15"] }],
  // v2.5.2: "level" on an endgame item is its own level, not a gem level
  ["กุญแจ ลง trial of chaos ขอเลเวล60", { cat: "map.ultimatum", filters: ["misc_filters.area_level=60"] }],
  ["ตัวเคออส เลเวล 60", { cat: "map.ultimatum", filters: ["misc_filters.area_level=60"] }],
  ["อัลติเมทั่ม lv 80", { cat: "map.ultimatum", filters: ["misc_filters.area_level=80"] }],
  ["กุญแจ ลง trial of chaos เลเวลดัน 60", { cat: "map.ultimatum", filters: ["misc_filters.area_level=60"] }],
  ["บาร์ย่า เลเวล 81", { cat: "map.barya", filters: ["misc_filters.area_level=81"] }],
  ["ตั๋วเซเคม่า ระดับ 65", { cat: "map.barya", filters: ["misc_filters.area_level=65"] }],
  ["จินน์บาร์ย่า เลเวล 80", { itype: "Djinn Barya", filters: ["misc_filters.area_level=80"] }],
  ["แมพ เลเวล 79", { cat: "map.waystone", filters: ["map_filters.map_tier=15"] }],
  ["เวสโตน เลเวลแมพ 80", { cat: "map.waystone", filters: ["map_filters.map_tier=16"] }],
  ["ล็อกบุ๊ก เลเวล 80", { cat: "map.logbook" }],
  ["เจม เลเวล 20", { filters: ["misc_filters.gem_level=20"] }],
];

for (const [q, want] of CASES) {
  test(`quick search: ${q}`, () => {
    const st = blank();
    applyParsed(st, ruleParse(q));
    const got: Want = {};
    for (const k of ['iname', 'itype', 'cat', 'rarity'] as const) if (st[k]) got[k] = st[k];
    const rows = st.groups.filter((g) => g.type === 'and').flatMap((g) => g.rows.map((r) => `${S[r.k].r}${S[r.k].l ? ' (local)' : ''}=${r.min === '' ? 'null' : r.min}`));
    if (rows.length) got.stats = rows;
    const f = Object.entries(st.filters).map(([k, v]) => `${k}=${'option' in v && v.option ? v.option : (v as { min: unknown }).min}`);
    if (f.length) got.filters = f;
    assert.deepEqual(got, want);
  });
}

test('a new quick search replaces the last item type and price', () => {
  const st = blank();
  applyParsed(st, ruleParse('แหวน ชีวิต 60 ไม่เกิน 2 div'));
  applyParsed(st, ruleParse('ชีวิต 80'));
  assert.equal(st.cat, '');
  assert.equal(st.pmax, '');
});

test('level on a tablet or relic is its item level', () => {
  for (const [q, lv] of [['แท็บเล็ตบรีช เลเวล 79', '79'], ['เรลิค เลเวล 60', '60']] as const) {
    const st = blank();
    applyParsed(st, ruleParse(q));
    assert.equal(st.ilvl, lv, q);
    assert.equal(Object.keys(st.filters).length, 0, q);
  }
});
