/**
 * Slot kits: pick a gear slot and a build style, get a ready search.
 * Each kit = item category + rarity + stats the slot must have (an "and" group)
 * + one "best value" weighted sum (parse/bestValue.ts) over what that slot rolls
 * and that style wants. A stat the item lacks scores 0, so the sum favours items
 * with more of the wanted stats at good rolls.
 *
 * What each slot rolls and what builds value comes from player guides (see
 * docs/research.md): boots want movement speed first, amulets carry +skill levels,
 * sceptres carry minion levels and Spirit, rings and belts are life and resistances.
 * Stats are named by their English trade text (as in parse/rules.ts).
 */
import { weightedGroup, type WStat } from './parse/bestValue';
import type { ParsedRequest, ParsedStat } from './types';

export type Style = 'life' | 'attack' | 'ranged' | 'spell' | 'minion' | 'es';

export const STYLES: ReadonlyArray<readonly [Style, string, string]> = [
  ['life', 'ทั่วไป', 'ชีวิต + ต้านทาน เหมาะกับแทบทุกบิลด์'],
  ['attack', 'ตีประชิด', 'ชีวิต + ต้านทาน + เลเวลสกิลประชิด ตีไว'],
  ['ranged', 'ธนู/ยิง', 'ชีวิต + ต้านทาน + เลเวลสกิลโพรเจกไทล์ ตีไว'],
  ['spell', 'สายเวท', 'โล่พลังงาน + ต้านทาน + สกิลเวท ร่ายเร็ว'],
  ['minion', 'มิเนียน', 'ชีวิต + ต้านทาน + สกิลมิเนียน Spirit'],
  ['es', 'ES ล้วน', 'โล่พลังงาน + ต้านทาน'],
];

const LIFE = '+# total maximum Life', ES = '+# total maximum Energy Shield';
const ELE = '#% total Elemental Resistance', CHAOS = '#% total to Chaos Resistance';
const MS = '#% increased Movement Speed', SPIRIT = '# to Spirit';
const AS = '#% increased Attack Speed', CS = '#% increased Cast Speed';
const CRIT = '#% increased Critical Hit Chance', MELEE_LV = '# to Level of all Melee Skills';
const ARMOUR_ELE = '#% of Armour also applies to Elemental Damage';
const SPELL_LV = '# to Level of all Spell Skills', MINION_LV = '# to Level of all Minion Skills';
const PROJ_LV = '# to Level of all Projectile Skills', SPELL_DMG = '#% increased Spell Damage';
const SPELL_CRIT = '#% increased Critical Hit Chance for Spells', ACC = '# to Accuracy Rating';
const PHYS = '#% increased Physical Damage';
// quivers roll the "for Attacks" crit stats, sceptres roll "% increased Spirit" (see parse/siteFix.ts)
const ATK_CRIT = '#% increased Critical Hit Chance for Attacks', ATK_CDMG = '#% increased Critical Damage Bonus for Attack Damage';
const SPIRIT_PCT = '#% increased Spirit';

const s = (ref: string, extra: Partial<WStat> = {}): WStat => ({ ref, ...extra });
const local = (ref: string): WStat => ({ ref, want: 'local' });

export interface Slot {
  id: string;
  th: string;
  cat: string;
  /** rarity to search (rare unless the slot is mostly bought as something else) */
  rarity?: string;
  /** no life/ES/resistance rolls here (weapons, quivers) */
  noDefence?: boolean;
  /** stats the item must have, with a minimum */
  must?: ParsedStat[];
  /** extra value stats per style ("*" = every style) */
  extra: Partial<Record<Style | '*', WStat[]>>;
}

export const SLOTS: readonly Slot[] = [
  { id: 'boots', th: 'รองเท้า', cat: 'armour.boots', must: [{ ref: MS, min: 25 }], extra: {} },
  { id: 'gloves', th: 'ถุงมือ', cat: 'armour.gloves', extra: { attack: [s(MELEE_LV), s(AS)], ranged: [s(AS)] } },
  { id: 'helmet', th: 'หมวก', cat: 'armour.helmet', extra: { attack: [s(ARMOUR_ELE)], minion: [s(MINION_LV)] } },
  { id: 'chest', th: 'เสื้อ', cat: 'armour.chest', extra: { attack: [s(ARMOUR_ELE)], minion: [s(SPIRIT)] } },
  { id: 'shield', th: 'โล่', cat: 'armour.shield', extra: {} },
  { id: 'focus', th: 'โฟกัส', cat: 'armour.focus', extra: { spell: [s(SPELL_LV), s(CS)], es: [s(SPELL_LV)], minion: [s(SPELL_LV)] } },
  { id: 'belt', th: 'เข็มขัด', cat: 'accessory.belt', extra: {} },
  { id: 'ring', th: 'แหวน', cat: 'accessory.ring', extra: { attack: [s(AS), s(ACC)], ranged: [s(AS), s(ACC)], spell: [s(CS)] } },
  {
    id: 'amulet', th: 'สร้อย', cat: 'accessory.amulet',
    extra: { attack: [s(MELEE_LV)], ranged: [s(PROJ_LV), s(SPIRIT)], spell: [s(SPELL_LV), s(CS)], minion: [s(MINION_LV), s(SPIRIT)], es: [s(SPELL_LV)] },
  },
  { id: 'quiver', th: 'ซองธนู', cat: 'armour.quiver', noDefence: true, extra: { '*': [s(PROJ_LV), s(AS), s(ATK_CRIT), s(ATK_CDMG)] } },
  { id: 'sceptre', th: 'คทา', cat: 'weapon.sceptre', noDefence: true, extra: { '*': [s(MINION_LV), local(SPIRIT_PCT)] } },
  { id: 'wand', th: 'วอนด์', cat: 'weapon.wand', noDefence: true, extra: { '*': [s(SPELL_LV), s(SPELL_DMG), s(CS), s(SPELL_CRIT)] } },
  { id: 'staff', th: 'ไม้พลอง', cat: 'weapon.staff', noDefence: true, extra: { '*': [s(SPELL_LV), s(SPELL_DMG), s(CS), s(SPELL_CRIT)] } },
  { id: 'twosword', th: 'ดาบสองมือ', cat: 'weapon.twosword', noDefence: true, extra: { '*': [local(PHYS), s(MELEE_LV), local(AS)] } },
  { id: 'dagger', th: 'มีดสั้น', cat: 'weapon.dagger', noDefence: true, extra: { '*': [s(MELEE_LV), local(PHYS), local(AS)] } },
  { id: 'bow', th: 'ธนู', cat: 'weapon.bow', noDefence: true, extra: { '*': [local(PHYS), local(AS), local(CRIT), s(PROJ_LV)] } },
  { id: 'crossbow', th: 'หน้าไม้', cat: 'weapon.crossbow', noDefence: true, extra: { '*': [local(PHYS), local(AS), local(CRIT), s(PROJ_LV)] } },
];

/** The defence part of the sum: life builds want life, ES builds want energy shield. */
function defence(style: Style): WStat[] {
  const pool = style === 'spell' || style === 'es' ? ES : LIFE;
  return [s(pool), s(ELE), s(CHAOS)];
}

/** The search for one slot and style. */
export function kitRequest(slotId: string, style: Style): ParsedRequest | null {
  const slot = SLOTS.find((x) => x.id === slotId);
  if (!slot) return null;
  const value: WStat[] = [
    ...(slot.extra['*'] ?? slot.extra[style] ?? []),
    ...(slot.noDefence ? [] : defence(style)),
  ];
  // the stat the slot is bought for comes first and counts more
  const ranked = value.map((v, i) => (slot.extra['*'] || slot.extra[style]) && i === 0 ? { ...v, rank: 1 } : v);
  const req: ParsedRequest = {
    category: slot.cat,
    rarity: slot.rarity ?? 'rare',
    stats: (slot.must ?? []).map((m) => ({ ...m })),
    groups: value.length >= 2 ? [weightedGroup(ranked)] : [],
    best: true,
  };
  return req;
}

/** Short Thai line saying what the kit searches for. */
export function kitNote(slotId: string, style: Style): string {
  const slot = SLOTS.find((x) => x.id === slotId);
  const st = STYLES.find((x) => x[0] === style);
  if (!slot || !st) return '';
  const must = slot.must?.length ? 'ต้องมีความเร็วเคลื่อนที่ 25%+ แล้ว' : '';
  const who = slot.extra['*'] ? '' : ` ${st[1]}`;
  return `ชุด${slot.th}${who}: ${must}หาผลรวมคุ้มสุดของสเตตัสที่ช่องนี้ควรมี ไอเทมที่ได้หลายตัวและค่าสูงจะผ่าน`;
}
