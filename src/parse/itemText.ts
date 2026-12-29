/**
 * Reads item text copied in game (Ctrl+C, or Ctrl+Alt+C for tiers and roll ranges),
 * in the English or Thai client, and turns it into a search for similar items.
 *
 * What it picks, like Exiled Exchange 2 does by default:
 *  - resistances, life, mana and attributes are added up into the trade site's
 *    "total" (pseudo) stats, so a ring with 30 fire + 10 all res searches "total res 54+";
 *  - armour/evasion/ES and weapon damage mods become the item's own Armour/ES/DPS value;
 *  - minimums are 90% of the item's value (small numbers like +2 skill levels stay exact);
 *  - only the stats that matter most are switched on (at most MAX_ON rows); the rest
 *    are added switched off, so one tick on the stats tab brings them in;
 *  - rune lines are left out (runes can be added to any item);
 *  - a unique searches by its name.
 * Words around the pasted item (price, "คุ้มค่าที่สุด", "เน้นชีวิต") are read by the normal
 * word rules: see splitItemText and ui/request.ts.
 */
import { t } from '../i18n';
import { findBase } from '../items/items';
import { findRef, S, unused } from '../stats/stats';
import type { ModType, ParsedRequest, ParsedStat } from '../types';
import { IMPORTANT_REFS } from './rules';

/** mods.json: normalised mod line → [[stat index, flags]] (flags: "n" negate, "v<n>" fixed value). */
export type ModMap = Record<string, Array<[number, string?]>>;
let MODS: ModMap | null = null;
export const setMods = (m: ModMap): void => { MODS = m; };
export const modsLoaded = (): boolean => !!MODS;

export async function loadMods(url = 'mods.json'): Promise<void> {
  if (MODS) return;
  const r = await fetch(url);
  if (!r.ok) throw new Error('mods ' + r.status);
  MODS = (await r.json()) as ModMap;
}

/** Most stat rows switched on for a pasted item. */
export const MAX_ON = 5;
/** Minimum = this share of the item's value. */
export const KEEP = 0.9;

/** Must match modkey() in scripts/build_stats.py. */
export function modKey(t: string): string {
  return t.toLowerCase().replace(/\n/g, ' ')
    .replace(/[+-]?\d+(?:\.\d+)?/g, '#')
    .replace(/\+#/g, '#').replace(/-#/g, '#')
    .replace(/\s+/g, ' ').trim();
}

/* ---------- reading the text ---------- */

type Kind = 'explicit' | 'implicit' | 'rune' | 'enchant' | 'desecrated' | 'fractured' | 'crafted' | 'unique';
export interface ItemMod {
  line: string;
  kind: Kind;
  values: number[];
  /** roll range from Ctrl+Alt+C, for the first value */
  range?: [number, number];
  tier?: number;
  /** stat index, or -1 when the line is not a known mod */
  k: number;
  /** value the trade site compares (average for "Adds # to #", negative for "reduced") */
  v: number;
}
export interface PastedItem {
  cls?: string;
  rarity?: 'normal' | 'magic' | 'rare' | 'unique' | 'gem' | 'currency' | 'other';
  name?: string;
  base?: string;
  cat?: string;
  ilvl?: number;
  quality?: number;
  gemLevel?: number;
  mapTier?: number;
  /** waystone properties, keyed by trade map filter id */
  map: Record<string, number>;
  props: { ar?: number; ev?: number; es?: number; block?: number; spirit?: number; phys?: number; ele?: number; chaos?: number; aps?: number; crit?: number };
  corrupted?: boolean;
  unidentified?: boolean;
  mods: ItemMod[];
  unknown: string[];
}

const SEP = /^-{6,}$/;
const HEAD = {
  cls: /^(?:item class|ชนิดไอเทม)\s*:\s*(.+)$/i,
  rarity: /^(?:rarity|ความหายาก)\s*:\s*(.+)$/i,
};
const RARITY: Array<[RegExp, PastedItem['rarity']]> = [
  [/^(normal|ปกติ)/i, 'normal'], [/^(magic|เมจิก)/i, 'magic'], [/^(rare|แรร์)/i, 'rare'],
  [/^(unique|ยูนิค)/i, 'unique'], [/^(gem|หิน)/i, 'gem'], [/^(currency|เงินตรา)/i, 'currency'],
];
const N = '(-?\\d+(?:\\.\\d+)?)';
const prop = (words: string) => new RegExp(`^(?:${words})\\s*:\\s*\\+?${N}`, 'i');
const PROPS: Array<[RegExp, (p: PastedItem, v: number, line: string) => void]> = [
  [prop('item level|เลเวลไอเทม'), (p, v) => { p.ilvl = v; }],
  [prop('quality|ค่าคุณภาพ'), (p, v) => { p.quality = v; }],
  [prop('armou?r|ค่าเกราะ'), (p, v) => { p.props.ar = v; }],
  [prop('evasion rating|อัตราการหลบหลีก'), (p, v) => { p.props.ev = v; }],
  [prop('energy shield|โล่พลังงาน'), (p, v) => { p.props.es = v; }],
  [prop('block chance|โอกาสบล็อค|โอกาสบล็อก'), (p, v) => { p.props.block = v; }],
  [prop('spirit|พลังวิญญาณ|สปิริต'), (p, v) => { p.props.spirit = v; }],
  [prop('critical hit chance|โอกาสปะทะคริติคอล'), (p, v) => { p.props.crit = v; }],
  [prop('attacks per second|จำนวนครั้งการโจมตีต่อวินาที'), (p, v) => { p.props.aps = v; }],
  [prop('map tier|waystone tier|แผนที่ ระดับ|ระดับ'), (p, v) => { p.mapTier = v; }],
  [prop('level|เลเวล'), (p, v) => { p.gemLevel = v; }],
  [prop('pack size|ขนาดฝูง'), (p, v) => { p.map.map_packsize = v; }],
  [prop('item rarity|ความหายากของไอเทม'), (p, v) => { p.map.map_iir = v; }],
  [prop('rare monsters|มอนสเตอร์แรร์'), (p, v) => { p.map.map_rare_monsters = v; }],
  [prop('magic monsters|มอนสเตอร์เมจิก'), (p, v) => { p.map.map_magic_monsters = v; }],
  [prop('waystone drop chance|โอกาสดรอปเวย์สโตน'), (p, v) => { p.map.map_bonus = v; }],
  [prop('revives available|ชุบชีวิตได้'), () => undefined],
  [prop('monster rarity|monster effectiveness'), () => undefined],
];
/** Damage lines: "Physical Damage: 36-61", "Elemental Damage: 27-36 (fire), 9-13 (cold)". */
const DMG = /^(physical damage|ความเสียหายกายภาพ|elemental damage|ความเสียหายธาตุ|fire damage|ความเสียหายไฟ|cold damage|ความเสียหายน้ำแข็ง|lightning damage|ความเสียหายสายฟ้า|chaos damage|ความเสียหายเคออส)\s*:\s*(.+)$/i;
/** Other "Name: value" lines that are not mods. */
const OTHER_PROP = /^(requires|requirements|ต้องการ|เงื่อนไข|sockets|รู|stack size|ขนาดกอง|reload time|เวลารีโหลด|note|grants skill|limited to|radius|charm slots|experience|ประสบการณ์|เพิ่มขึ้น|area level|ด่านเลเวล)\b.*:/i;
const FLAGS: Array<[RegExp, (p: PastedItem) => void]> = [
  [/^(corrupted|มีมลทิน|มีมลทินคู่|twice corrupted)$/i, (p) => { p.corrupted = true; }],
  [/^(unidentified|ยังไม่ได้ตรวจสอบ)/i, (p) => { p.unidentified = true; }],
  [/^(fractured item|ไอเทมแตกร้าว|mirrored|ถูกสะท้อน|sanctified|พิสุทธิ์|unmodifiable|split|ถูกแยก)$/i, () => undefined],
];
/** Line endings that tell what kind of mod a line is. */
const SUFFIX: Array<[RegExp, Kind | null]> = [
  [/\((?:implicit|ม็อดแฝง|แฝง)\)$/i, 'implicit'],
  [/\((?:rune|รูน)\)$/i, 'rune'],
  [/\((?:enchant|เอนแชนท์)\)$/i, 'enchant'],
  [/\((?:desecrated|สามานย์)\)$/i, 'desecrated'],
  [/\((?:fractured|แตกร้าว)\)$/i, 'fractured'],
  [/\((?:crafted|คราฟท์)\)$/i, 'crafted'],
  [/\((?:augmented|unmet|เพิ่มขึ้น|ไม่ผ่าน)\)$/i, null],
];
/** Ctrl+Alt+C block headers: { Prefix Modifier "Hale" (Tier: 3) — Life } */
const BLOCK = /^\{(.+)\}$/;

export function looksLikeItem(text: string): boolean {
  return /(^|\n)\s*(item class|ชนิดไอเทม|rarity|ความหายาก)\s*:/i.test(text) && /\n-{6,}\s*(\n|$)/.test(text);
}

/**
 * Splits pasted item text from the words typed around it. The item runs from its
 * "Item Class:"/"Rarity:" line to the first empty line after it (or the end).
 */
export function splitItemText(text: string): { item: string; extra: string } {
  const lines = text.replace(/\r/g, '').split('\n');
  const a = lines.findIndex((l) => HEAD.cls.test(l.trim()) || HEAD.rarity.test(l.trim()));
  if (a < 0) return { item: '', extra: text };
  let b = lines.length;
  for (let i = a + 1; i < lines.length; i++) if (!lines[i].trim()) { b = i; break; }
  return { item: lines.slice(a, b).join('\n'), extra: [...lines.slice(0, a), ...lines.slice(b)].filter((l) => l.trim()).join('\n').trim() };
}

const avg = (s: string): number => {
  const m = s.match(/(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)/);
  return m ? (+m[1] + +m[2]) / 2 : 0;
};

/** Finds the stat for one mod line; picks the local version on weapons and armour. */
function matchLine(line: string, cat: string | undefined): { k: number; neg: boolean; fixed?: number } {
  if (!MODS) return { k: -1, neg: false };
  const all = MODS[modKey(line)];
  const hit = all?.filter(([i]) => !S[i] || !unused(S[i]));
  if (!hit?.length) return { k: -1, neg: false };
  const localItem = !!cat && /^(weapon|armour)/.test(cat);
  const pick = hit.find(([i]) => !!S[i]?.l === localItem) ?? hit.find(([i]) => !S[i]?.l) ?? hit[0];
  const f = pick[1] || '';
  const fv = f.match(/v(-?\d+(?:\.\d+)?)/);
  return { k: pick[0], neg: f.includes('n'), fixed: fv ? +fv[1] : undefined };
}

export function parseItemText(text: string): PastedItem {
  const p: PastedItem = { props: {}, map: {}, mods: [], unknown: [] };
  const lines = text.replace(/\r/g, '').split('\n').map((l) => l.trim()).filter(Boolean);
  let section = 0;
  const names: string[] = [];
  let blockKind: Kind | null = null;
  let blockTier: number | undefined;
  for (const raw of lines) {
    if (SEP.test(raw)) { section++; blockKind = null; blockTier = undefined; continue; }
    let m: RegExpMatchArray | null;
    if ((m = raw.match(HEAD.cls))) { p.cls = m[1].trim(); continue; }
    if ((m = raw.match(HEAD.rarity))) {
      p.rarity = RARITY.find(([re]) => re.test(m![1].trim()))?.[1] ?? 'other';
      continue;
    }
    if (section === 0) { names.push(raw); continue; }
    if ((m = raw.match(BLOCK))) {
      const h = m[1];
      blockKind = /implicit|ม็อดแฝง/i.test(h) ? 'implicit'
        : /fractured|แตกร้าว/i.test(h) ? 'fractured'
          : /desecrated|สามานย์/i.test(h) ? 'desecrated'
            : /unique|ยูนิค/i.test(h) ? 'unique'
              : /crafted|คราฟท์/i.test(h) ? 'crafted' : 'explicit';
      const t = h.match(/\((?:tier|อันดับ)\s*:\s*(\d+)\)/i);
      blockTier = t ? +t[1] : undefined;
      continue;
    }
    if (FLAGS.some(([re, f]) => re.test(raw) && (f(p), true))) continue;
    if ((m = raw.match(DMG))) {
      const w = m[1].toLowerCase(), rest = m[2];
      if (/physical|กายภาพ/.test(w)) p.props.phys = avg(rest);
      else if (/chaos|เคออส/.test(w)) p.props.chaos = (p.props.chaos || 0) + avg(rest);
      else for (const part of rest.split(',')) p.props.ele = (p.props.ele || 0) + avg(part);
      continue;
    }
    const pr = PROPS.find(([re]) => re.test(raw));
    if (pr) { pr[1](p, +raw.match(pr[0])![1], raw); continue; }
    if (OTHER_PROP.test(raw)) continue;

    // a mod line
    let line = raw.replace(/\s+—\s+(?:Unscalable Value|ค่าที่ปรับไม่ได้)$/i, ''), kind: Kind | null = blockKind;
    for (let again = true; again;) {
      again = false;
      for (const [re, k] of SUFFIX) {
        if (re.test(line)) { line = line.replace(re, '').trim(); if (k) kind = k; again = true; }
      }
    }
    // Ctrl+Alt+C rolls: "56(50-70)%" → value 56, range 50..70
    let range: [number, number] | undefined;
    line = line.replace(/(\d+(?:\.\d+)?)\((-?\d+(?:\.\d+)?)-(-?\d+(?:\.\d+)?)\)/g, (_s, v, lo, hi) => {
      if (!range) range = [+lo, +hi];
      return v;
    });
    const values = (line.match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
    const { k, neg, fixed } = matchLine(line, undefined);
    if (k < 0) { p.unknown.push(raw); continue; }
    let v = fixed ?? (/^adds\b|ถึง/i.test(line) && values.length >= 2 ? (values[0] + values[1]) / 2 : values[0] ?? 1);
    if (neg) v = -v;
    p.mods.push({ line, kind: kind ?? (p.rarity === 'unique' ? 'unique' : 'explicit'), values, range, tier: blockTier, k, v });
  }
  // names: rare and unique show "name" then "base"; normal and magic one line
  if (p.rarity === 'unique' || p.rarity === 'rare') { p.name = names[0]; p.base = names[1] ?? names[0]; }
  else p.base = names[names.length - 1];
  if (p.rarity === 'gem') p.name = names[0];
  const b = p.base ? findBase(p.base) : null;
  if (b) { p.cat = b.cat; if (b.type) p.base = b.type; }
  if (p.rarity === 'unique' && p.name) { const u = findBase(p.name); if (u?.unique && u.cat) p.cat = u.cat; }
  if (!p.cat && p.cls) p.cat = CLASS_CAT[p.cls.toLowerCase()];
  // local stats only exist on weapons and armour; pick again now the category is known
  if (p.cat) for (const m of p.mods) { const r = matchLine(m.line, p.cat); if (r.k >= 0) m.k = r.k; }
  return p;
}

/** English "Item Class:" values → trade category, for bases not in the item list. */
const CLASS_CAT: Record<string, string> = {
  'body armours': 'armour.chest', helmets: 'armour.helmet', gloves: 'armour.gloves', boots: 'armour.boots',
  shields: 'armour.shield', bucklers: 'armour.buckler', foci: 'armour.focus', quivers: 'armour.quiver',
  rings: 'accessory.ring', amulets: 'accessory.amulet', belts: 'accessory.belt',
  bows: 'weapon.bow', crossbows: 'weapon.crossbow', wands: 'weapon.wand', staves: 'weapon.staff',
  quarterstaves: 'weapon.warstaff', sceptres: 'weapon.sceptre', spears: 'weapon.spear', talismans: 'weapon.talisman',
  'one hand maces': 'weapon.onemace', 'two hand maces': 'weapon.twomace', 'one hand swords': 'weapon.onesword',
  'two hand swords': 'weapon.twosword', 'one hand axes': 'weapon.oneaxe', 'two hand axes': 'weapon.twoaxe',
  daggers: 'weapon.dagger', claws: 'weapon.claw', flails: 'weapon.flail', jewels: 'jewel', charms: 'flask.charm',
  'life flasks': 'flask.life', 'mana flasks': 'flask.mana', waystones: 'map.waystone', tablet: 'map.tablet',
  'skill gems': 'gem.activegem', 'support gems': 'gem.supportgem',
};

/* ---------- choosing what to search ---------- */

/** Resistance mods and how much each adds to [elemental total, chaos]. */
const RES: Record<string, [number, number]> = {
  '#% to Fire Resistance': [1, 0], '#% to Cold Resistance': [1, 0], '#% to Lightning Resistance': [1, 0],
  '#% to all Elemental Resistances': [3, 0],
  '#% to Fire and Cold Resistances': [2, 0], '#% to Fire and Lightning Resistances': [2, 0], '#% to Cold and Lightning Resistances': [2, 0],
  '#% to Chaos Resistance': [0, 1],
  '#% to Fire and Chaos Resistances': [1, 1], '#% to Cold and Chaos Resistances': [1, 1], '#% to Lightning and Chaos Resistances': [1, 1],
};
const ATTR: Record<string, string[]> = {
  '# to Strength': ['Strength'], '# to Dexterity': ['Dexterity'], '# to Intelligence': ['Intelligence'],
  '# to all Attributes': ['Strength', 'Dexterity', 'Intelligence'],
  '# to Strength and Dexterity': ['Strength', 'Dexterity'], '# to Strength and Intelligence': ['Strength', 'Intelligence'],
  '# to Dexterity and Intelligence': ['Dexterity', 'Intelligence'],
};

/** Mods that rarely decide what an item is worth: never switched on by tier alone. */
const LOW_VALUE = /Light Radius|Accuracy Rating|Attribute Requirements|Bleeding on You|Hits against you|Stun Threshold|Mana Regeneration|per enemy killed|Thorns|Projectile Range|Charm|as Mana|Flask|Poison on You|Ignite Duration|Freeze Duration|Chill Duration|Shock Duration|Slowing Potency|Dodge Roll/;

/** Minimum for a value: 90%, but small whole numbers (skill levels, +1 arrow, 8 Str) stay exact. */
export function minOf(v: number): number {
  if (v < 0) return v;
  if (Number.isInteger(v)) return v <= 10 ? v : Math.floor(v * KEEP);
  return Math.floor(v * KEEP * 10) / 10;
}

export interface ItemPick {
  req: ParsedRequest;
  /** Summary for the status line, in the page's language */
  note: string;
  /** rows that were switched on, with the item's own value (for weighted sums) */
  on: Array<{ stat: ParsedStat; value: number }>;
}

/** Turns a pasted item into a search for items like it. */
export function itemToRequest(p: PastedItem): ItemPick {
  const req: ParsedRequest = { stats: [], filters: {} };
  const filters = req.filters!;
  const cat = p.cat || '';
  const note: string[] = [];

  if (p.rarity === 'gem') {
    req.type = p.name || p.base;
    if (p.gemLevel) filters['misc_filters.gem_level'] = { min: p.gemLevel };
    if (p.quality) filters['type_filters.quality'] = { min: p.quality };
    return { req, note: t(`อ่านเจม ${req.type}`, `Read gem ${req.type}`), on: [] };
  }
  const uncut = (p.base || '').match(/^(Uncut \w+ Gem) \((?:Level|เลเวล) (\d+)\)$/);
  if (uncut) {
    req.type = uncut[1];
    filters['misc_filters.gem_level'] = { min: +uncut[2], max: +uncut[2] };
    return { req, note: t(`อ่าน ${uncut[1]} เลเวล ${uncut[2]}`, `Read ${uncut[1]}, level ${uncut[2]}`), on: [] };
  }
  if (p.rarity === 'currency' || (!cat && p.rarity === 'other')) {
    req.type = p.base || p.name;
    return { req, note: t(`อ่านไอเทม ${req.type}`, `Read item ${req.type}`), on: [] };
  }
  if (cat) req.category = cat;
  if (p.rarity === 'unique') { req.name = p.name; req.rarity = 'unique'; }
  else if (p.rarity === 'normal' || p.unidentified) {
    // a plain base (or an unidentified one): same base, same item level or higher
    req.type = p.base;
    if (p.ilvl) req.ilvl_min = p.ilvl;
    if (p.unidentified) filters['misc_filters.identified'] = { option: 'false' };
    if (p.rarity !== 'normal') req.rarity = p.rarity;
    if (!p.mods.length) {
      return { req, note: t(`อ่านไอเทม ${p.base}: ค้นฐานเดียวกัน${p.ilvl ? ` เลเวลไอเทม ${p.ilvl}+` : ''}`,
        `Read item ${p.base}: searching the same base${p.ilvl ? `, item level ${p.ilvl}+` : ''}`), on: [] };
    }
  }
  else req.rarity = 'nonunique';
  const tier = p.mapTier ?? +((p.base || '').match(/\((?:Tier|ระดับ) (\d+)\)/)?.[1] || 0);
  const isMap = cat === 'map.waystone';
  if (isMap && tier) filters['map_filters.map_tier'] = { min: tier, max: tier };
  if (isMap) for (const [k, v] of Object.entries(p.map)) if (v > 0) filters['map_filters.' + k] = { min: minOf(v) };

  type Cand = { stat: ParsedStat; value: number; score: number; on: boolean };
  const cands: Cand[] = [];
  const add = (ref: string, value: number, type: ModType, score: number, on: boolean) => {
    const k = findRef(ref);
    if (k < 0 || !value) return;
    cands.push({ stat: { key: k, type, min: minOf(value) }, value, score, on });
  };

  // add up resistances, life, mana, attributes (runes are left out)
  let ele = 0, chaos = 0, life = 0, mana = 0, esFlat = 0;
  const attr: Record<string, number> = {};
  const rest: ItemMod[] = [];
  for (const m of p.mods) {
    const e = S[m.k];
    if (!e || m.kind === 'rune') continue;
    const r = e.r;
    if (RES[r]) { ele += RES[r][0] * m.v; chaos += RES[r][1] * m.v; continue; }
    if (r === '# to maximum Life') { life += m.v; continue; }
    if (r === '# to maximum Mana') { mana += m.v; continue; }
    if (r === '# to maximum Energy Shield' && !e.l) { esFlat += m.v; continue; }
    if (ATTR[r]) { for (const a of ATTR[r]) attr[a] = (attr[a] || 0) + m.v; continue; }
    rest.push(m);
  }
  const isUnique = p.rarity === 'unique';
  add('+# total maximum Life', life, 'p', 100, !isUnique);
  add('#% total Elemental Resistance', ele, 'p', 95, !isUnique);
  add('#% total to Chaos Resistance', chaos, 'p', 90, !isUnique);
  add('+# total maximum Energy Shield', esFlat, 'p', 70, !isUnique);
  add('+# total maximum Mana', mana, 'p', 40, false);
  for (const [a, v] of Object.entries(attr)) add(`+# total to ${a}`, v, 'p', 20, false);

  // the item's own defence or damage, instead of its local mods
  const localDef = rest.filter((m) => S[m.k]?.l && /Armour|Evasion|Energy Shield/.test(S[m.k].r));
  const localDmg = rest.filter((m) => S[m.k]?.l && /Physical Damage$|^Adds # to #|Attack Speed/.test(S[m.k].r));
  if (cat.startsWith('armour') && localDef.length) {
    for (const [key, v] of [['ar', p.props.ar], ['ev', p.props.ev], ['es', p.props.es]] as const) {
      if (v) filters['equipment_filters.' + key] = { min: minOf(v) };
    }
  }
  if (cat.startsWith('weapon') && localDmg.length && p.props.aps) {
    const pd = (p.props.phys || 0) * p.props.aps, ed = (p.props.ele || 0) * p.props.aps;
    const total = pd + ed + (p.props.chaos || 0) * p.props.aps;
    const key = pd >= total * 0.75 ? 'pdps' : ed >= total * 0.75 ? 'edps' : 'dps';
    const v = key === 'pdps' ? pd : key === 'edps' ? ed : total;
    if (v) { filters['equipment_filters.' + key] = { min: minOf(Math.round(v)) }; note.push(`${key} ${Math.round(v)}`); }
  }
  // sceptres: Spirit on the item instead of its % Spirit mod
  const localSpirit = rest.filter((m) => S[m.k]?.l && /Spirit/.test(S[m.k].r));
  if (localSpirit.length && p.props.spirit) filters['equipment_filters.spirit'] = { min: minOf(p.props.spirit) };
  else localSpirit.length = 0;
  const hasDps = ['pdps', 'edps', 'dps'].some((k) => filters['equipment_filters.' + k]);
  const skip = new Set([...(cat.startsWith('armour') ? localDef : []), ...(hasDps ? localDmg : []), ...localSpirit]);

  for (const m of rest) {
    const e = S[m.k];
    if (skip.has(m)) continue;
    const imp = IMPORTANT_REFS.indexOf(e.r);
    let score = imp >= 0 ? 80 - imp : 10;
    let on: boolean;
    if (LOW_VALUE.test(e.r)) score -= 30;
    if (m.kind === 'implicit' || m.kind === 'enchant' || isMap) { on = false; score -= 50; }
    else if (isUnique) {
      // a unique's good rolls: top 30% of the range
      const r = m.range;
      on = !!r && r[0] !== r[1] && (m.values[0] - Math.min(...r)) / Math.abs(r[1] - r[0]) >= 0.7;
    } else if (m.tier != null) on = imp >= 0 || (m.tier <= 2 && !LOW_VALUE.test(e.r));
    else on = imp >= 0;
    const type: ModType = m.kind === 'implicit' ? 'i' : m.kind === 'enchant' ? 'n' : 'x';
    if (cands.some((c) => c.stat.key === m.k && c.stat.type === type)) continue;
    cands.push({ stat: { key: m.k, type, min: minOf(m.v) }, value: m.v, score, on });
  }
  // switch on at most MAX_ON rows, best first
  cands.sort((a, b) => Number(b.on) - Number(a.on) || b.score - a.score);
  let n = 0;
  for (const c of cands) {
    if (c.on && n < MAX_ON) n++; else c.on = false;
    req.stats.push({ ...c.stat, off: !c.on || undefined });
  }
  const on = cands.filter((c) => c.on).map((c) => ({ stat: c.stat, value: c.value }));
  const what = isUnique ? t(`ยูนิค ${p.name}`, `unique ${p.name}`) : `${p.base || t('ไอเทม', 'item')}`;
  const nf = Object.keys(filters).filter((k) => k.startsWith('equipment_filters')).length;
  note.unshift(t(`อ่านไอเทม ${what}: ใช้ ${n + nf} เงื่อนไข จาก ${cands.length + nf} (ที่เหลือติ๊กเพิ่มได้ในแท็บสเตตัส)`,
    `Read ${what}: using ${n + nf} of ${cands.length + nf} conditions (tick more in the Stats tab)`));
  if (p.unknown.length && !isUnique && !isMap) note.push(t(`อ่านไม่ออก ${p.unknown.length} บรรทัด`, `${p.unknown.length} ${p.unknown.length === 1 ? 'line' : 'lines'} not understood`));
  if (!Object.keys(filters).length) delete req.filters;
  return { req, note: note.join(' · '), on };
}
