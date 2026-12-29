import type { GroupType, ModType } from './types';

/**
 * Leagues shown in the league menu. Update this list when a new league starts
 * (names must match https://www.pathofexile.com/api/trade2/data/leagues).
 */
export const LEAGUES: readonly string[] = [
  'Conquerors of Wraeclast',
  'HC Conquerors of Wraeclast',
  'Standard',
  'Hardcore',
];

/** Uniques the trade site spells differently from the item data (checked Dec 2026). */
export const SITE_NAME: Readonly<Record<string, string>> = {
  Brynabas: 'Byrnabas',
  'Splinter of Loratta': 'Splinter of Lorrata',
};
/**
 * Uniques the trade site does not know yet: sending the name makes the whole link fail,
 * so the link searches unique items of the base type instead. Remove a line once the
 * site lists it (https://www.pathofexile.com/api/trade2/data/items).
 */
export const SITE_UNKNOWN: Readonly<Record<string, string>> = {
  'The Immortan': 'Raider Plate',
};
/** Uncut gems are listed on the site as one base type per level: these levels exist. */
export const UNCUT_LEVELS: Readonly<Record<string, readonly [number, number]>> = {
  'Uncut Skill Gem': [1, 20], 'Uncut Spirit Gem': [4, 20], 'Uncut Support Gem': [1, 5],
};

/** Item categories in the menu: [trade id, Thai label, English label]. '' = any. */
export const CATS: ReadonlyArray<readonly [string, string, string]> = [
  ['', 'ทุกประเภท', 'All categories'],
  ['accessory.ring', 'แหวน', 'Ring'], ['accessory.amulet', 'สร้อยคอ', 'Amulet'], ['accessory.belt', 'เข็มขัด', 'Belt'],
  ['armour.chest', 'เสื้อเกราะ', 'Body armour'], ['armour.helmet', 'หมวก', 'Helmet'], ['armour.gloves', 'ถุงมือ', 'Gloves'], ['armour.boots', 'รองเท้า', 'Boots'],
  ['armour.shield', 'โล่', 'Shield'], ['armour.buckler', 'บัคเลอร์', 'Buckler'], ['armour.focus', 'โฟกัส', 'Focus'], ['armour.quiver', 'ซองธนู', 'Quiver'],
  ['weapon.bow', 'ธนู', 'Bow'], ['weapon.crossbow', 'หน้าไม้', 'Crossbow'], ['weapon.wand', 'วานด์', 'Wand'], ['weapon.sceptre', 'เซปเตอร์', 'Sceptre'],
  ['weapon.staff', 'ไม้เท้าเวท (staff)', 'Staff'], ['weapon.warstaff', 'ไม้พลอง (quarterstaff)', 'Quarterstaff'], ['weapon.spear', 'หอก', 'Spear'],
  ['weapon.onemace', 'กระบองมือเดียว', 'One-handed mace'], ['weapon.twomace', 'กระบองสองมือ', 'Two-handed mace'],
  ['weapon.onesword', 'ดาบมือเดียว', 'One-handed sword'], ['weapon.twosword', 'ดาบสองมือ', 'Two-handed sword'],
  ['weapon.oneaxe', 'ขวานมือเดียว', 'One-handed axe'], ['weapon.twoaxe', 'ขวานสองมือ', 'Two-handed axe'],
  ['weapon.dagger', 'มีดสั้น', 'Dagger'], ['weapon.claw', 'กรงเล็บ', 'Claw'], ['weapon.flail', 'เฟลล์', 'Flail'], ['weapon.talisman', 'ทาลิสแมน', 'Talisman'],
  ['armour.towershield', 'โล่ใหญ่ (tower shield)', 'Tower shield'], ['armour.targe', 'โล่ targe', 'Targe'], ['armour.crestshield', 'โล่ crest', 'Crest shield'],
  ['weapon', 'อาวุธทุกชนิด', 'Any weapon'], ['weapon.onemelee', 'อาวุธประชิดมือเดียวทุกชนิด', 'Any one-handed melee weapon'], ['weapon.twomelee', 'อาวุธประชิดสองมือทุกชนิด', 'Any two-handed melee weapon'],
  ['weapon.ranged', 'อาวุธยิงทุกชนิด', 'Any ranged weapon'], ['weapon.caster', 'อาวุธสายเวททุกชนิด', 'Any caster weapon'],
  ['armour', 'เกราะทุกชนิด', 'Any armour'], ['accessory', 'เครื่องประดับทุกชนิด', 'Any accessory'],
  ['jewel', 'จิวเวล', 'Jewel'], ['flask.life', 'ขวดยาเลือด', 'Life flask'], ['flask.mana', 'ขวดยามานา', 'Mana flask'], ['flask.charm', 'ชาร์ม', 'Charm'],
  ['map', 'ของลงเอนด์เกมทุกชนิด (กุญแจ แมพ)', 'Any endgame item (keys, maps)'], ['map.waystone', 'เวย์สโตน (แมพ)', 'Waystone (map)'], ['map.tablet', 'แท็บเล็ต', 'Tablet'],
  ['map.fragment', 'แฟรกเมนต์', 'Fragment'], ['map.breachstone', 'บรีชสโตน', 'Breachstone'], ['map.logbook', 'ล็อกบุ๊ก (Expedition)', 'Logbook (Expedition)'],
  ['map.barya', 'บาร์ย่า (Trial of the Sekhemas)', 'Barya (Trial of the Sekhemas)'], ['map.ultimatum', 'อัลติเมทั่ม (Trial of Chaos)', 'Ultimatum (Trial of Chaos)'],
  ['map.bosskey', 'กุญแจบอส (Pinnacle)', 'Boss key (Pinnacle)'], ['sanctum.relic', 'เรลิค (Sekhemas)', 'Relic (Sekhemas)'],
  ['currency.omen', 'โอเมน', 'Omen'], ['currency.rune', 'รูน', 'Rune'], ['currency.soulcore', 'โซลคอร์', 'Soul core'], ['currency.idol', 'ไอดอล', 'Idol'],
  ['gem.activegem', 'หินสกิล', 'Skill gem'], ['gem.supportgem', 'หินซัพพอร์ต', 'Support gem'], ['gem.metagem', 'หินเมต้า', 'Meta gem'], ['gem', 'หินทุกชนิด', 'Any gem'],
  ['flask', 'ขวดยาทุกชนิด', 'Any flask'], ['currency', 'เคอเรนซีทุกชนิด', 'Any currency'], ['currency.socketable', 'ของใส่ช่อง (augment) ทุกชนิด', 'Any socketable (augment)'],
];
export const CAT_IDS: readonly string[] = CATS.map((c) => c[0]).filter(Boolean);

export const RARITIES = ['rare', 'unique', 'uniquefoil', 'magic', 'normal', 'nonunique'] as const;
export const STATUSES = ['available', 'securable', 'onlineleague', 'online', 'any'] as const;
export const CURRENCIES = [
  'exalted', 'divine', 'chaos', 'exalted_divine', 'regal', 'vaal', 'alch', 'annul', 'aug', 'transmute', 'mirror',
] as const;

/** Seller modes as the trade site names them (the status menu), in both languages. */
export const STATUS_TH: Readonly<Record<(typeof STATUSES)[number], string>> = {
  available: 'ซื้อทันที + ออนไลน์',
  securable: 'ซื้อทันทีเท่านั้น',
  onlineleague: 'ผู้ขายออนไลน์ในลีกนี้',
  online: 'ผู้ขายออนไลน์ (เทรดกับคน)',
  any: 'ผู้ขายทั้งหมด',
};
export const STATUS_EN: Readonly<Record<(typeof STATUSES)[number], string>> = {
  available: 'Instant buyout + online',
  securable: 'Instant buyout only',
  onlineleague: 'Online in this league',
  online: 'Online (trade in person)',
  any: 'Any seller',
};

/** Example requests shown as chips under the text box. */
export const EXAMPLES: readonly string[] = [
  'แหวน แรร์ ชีวิต 60 ต้านธาตุรวม 70 ไม่เกิน 5 ex',
  'รองเท้า ความเร็วเคลื่อนที่ 30 ชีวิต 80 ต้านทาน 60',
  'สร้อย +2 สกิลเวท พลังวิญญาณ 30 ไม่เกิน 3 div',
  'amulet +3 minion skills, 50 spirit, under 2 divine',
  'เข็มขัด ชีวิต 100 มานา 50 ต้านเคออส 20',
  'แหวน รวมต้านกับเลือด 150 ไม่ corrupted ไม่เกิน 3 ex',
  'รองเท้า วิ่งเร็ว 25 ต้าน 3 ใน 4 อย่างละ 20 ลงขายใน 1 วัน',
  'หน้าไม้ pdps 300 เลเวลใส่ไม่เกิน 65 ไม่เอาต้านเคออส',
  'waystone t15 pack size 30 คนละคน',
  'จินน์บาร์ย่า ไม่เกิน 2 ex ลงขายใน 1 วัน',
  'แท็บเล็ตบรีช ไม่เกิน 1 ex ลงขายใน 1 วัน',
  'แหวน คุ้มสุด ชีวิต ต้านธาตุ ต้านเคออส ไม่เกิน 10 ex',
  'สร้อย อันดับ 1 สกิลเวท อันดับ 2 es อันดับ 3 ต้าน',
  'รองเท้า ms 30 เน้นต้านเคออส แล้วก็ไลฟ์',
  'ring best value life ele res chaos res',
  'ถุงมือ ตีไว คริดาเมจ ไลฟ์ 80 ต้าน 60',
  'ถุงมือ +2 สกิลประชิด เลือด 80 ต้านทาน 40',
];

/** The same examples for the English page, in the same order. */
export const EXAMPLES_EN: readonly string[] = [
  'rare ring life 60 ele res 70 under 5 ex',
  'boots movement speed 30 life 80 res 60',
  'amulet +2 spell skills spirit 30 under 3 div',
  'amulet +3 minion skills, 50 spirit, under 2 divine',
  'belt life 100 mana 50 chaos res 20',
  'ring sum of res and life 150 not corrupted under 3 ex',
  'boots movement speed 25 3 of 4 resistances 20 each listed within 1 day',
  'crossbow pdps 300 level req max 65 no chaos res',
  'waystone t15 pack size 30 one per seller',
  'djinn barya under 2 ex listed within 1 day',
  'breach tablet under 1 ex listed within 1 day',
  'ring best value life ele res chaos res under 10 ex',
  'amulet rank 1 spell skills rank 2 es rank 3 res',
  'boots ms 30 prioritize chaos res, then life',
  'ring best value life ele res chaos res',
  'gloves attack speed crit damage life 80 res 60',
  'gloves +2 melee skills life 80 res 40',
];

/** Stat group kinds in the group menu: [id, Thai label, Thai help, English label, English help]. */
export const GROUP_TYPES: ReadonlyArray<readonly [GroupType, string, string, string, string]> = [
  ['and', 'ต้องมีทุกตัว (And)', 'ไอเทมต้องมีทุกสเตตัสในกลุ่มนี้ตามช่วงที่ตั้ง',
    'Has all (And)', 'The item must have every stat in this group, within the ranges set.'],
  ['count', 'มีอย่างน้อย N ตัว (Count)', 'ใส่ N ที่ช่อง "ผ่านอย่างน้อย" ไอเทมต้องมีสเตตัสในกลุ่มนี้ตามช่วงที่ตั้งอย่างน้อย N ตัว',
    'At least N (Count)', 'Put N in the "At least" box. The item must have at least N of the stats in this group, within the ranges set.'],
  ['weight2', 'ผลรวมถ่วงน้ำหนัก (Sum v2)', 'คูณค่าแต่ละสเตตัสด้วยน้ำหนัก แล้วรวมกัน ผลรวมต้องอยู่ในช่วงของกลุ่ม สเตตัสที่ค่าอยู่นอกช่วงของแถวจะนับเป็น 0',
    'Sum v2 (weighted)', 'Each stat value is multiplied by its weight and added up. The total must be in the group range. A stat outside its row range counts as 0.'],
  ['weight', 'ผลรวมถ่วงน้ำหนัก แบบเดิม (Sum v1)', 'แบบเดิมของเว็บเทรด ส่วนใหญ่แนะนำให้ใช้ v2',
    'Sum v1 (old)', 'The trade site\'s older sum. v2 is usually the better choice.'],
  ['not', 'ห้ามมี (Not)', 'ไอเทมต้องไม่มีสเตตัสในกลุ่มนี้',
    'Must not have (Not)', 'The item must have none of the stats in this group.'],
  ['if', 'ถ้ามี ต้องอยู่ในช่วง (If)', 'ไม่บังคับให้มี แต่ถ้าไอเทมมีสเตตัสนี้ ค่าต้องอยู่ในช่วงที่ตั้ง',
    'If present, in range (If)', 'The stat is optional, but when the item has it the value must be in range.'],
];
export const GROUP_IDS: readonly GroupType[] = GROUP_TYPES.map((g) => g[0]);
/** Groups whose own min/max mean something (count or sum). */
export const GROUP_HAS_VALUE: readonly GroupType[] = ['count', 'weight', 'weight2'];
/** Groups whose rows take a weight. */
export const GROUP_HAS_WEIGHT: readonly GroupType[] = ['weight', 'weight2'];

/** Mod type letter → trade id prefix. */
export const TYPE_NAME: Record<ModType, string> = {
  p: 'pseudo', x: 'explicit', i: 'implicit', n: 'enchant', r: 'rune', d: 'desecrated', f: 'fractured',
};
/** Mod type letter → label in the row's type menu. */
export const TYPE_LABEL: Record<ModType, string> = {
  p: 'pseudo (รวม)', x: 'explicit', i: 'implicit', n: 'enchant', r: 'rune', d: 'desecrated', f: 'fractured',
};
export const TYPE_LABEL_EN: Record<ModType, string> = { ...TYPE_LABEL, p: 'pseudo (total)' };
/** Order of mod types in the row's type menu. */
export const TYPE_ORDER = 'pxirndf';

export const TRADE_BASE = 'https://www.pathofexile.com/trade2/search/poe2/';
export const STORAGE_KEY = 'poe2-search-helper';
