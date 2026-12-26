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

/** Item categories in the menu: [trade id, Thai label]. '' = any. */
export const CATS: ReadonlyArray<readonly [string, string]> = [
  ['', 'ทุกประเภท'],
  ['accessory.ring', 'แหวน'], ['accessory.amulet', 'สร้อยคอ'], ['accessory.belt', 'เข็มขัด'],
  ['armour.chest', 'เสื้อเกราะ'], ['armour.helmet', 'หมวก'], ['armour.gloves', 'ถุงมือ'], ['armour.boots', 'รองเท้า'],
  ['armour.shield', 'โล่'], ['armour.buckler', 'บัคเลอร์'], ['armour.focus', 'โฟกัส'], ['armour.quiver', 'ซองธนู'],
  ['weapon.bow', 'ธนู'], ['weapon.crossbow', 'หน้าไม้'], ['weapon.wand', 'วานด์'], ['weapon.sceptre', 'เซปเตอร์'],
  ['weapon.staff', 'ไม้เท้าเวท (staff)'], ['weapon.warstaff', 'ไม้พลอง (quarterstaff)'], ['weapon.spear', 'หอก'],
  ['weapon.onemace', 'กระบองมือเดียว'], ['weapon.twomace', 'กระบองสองมือ'],
  ['weapon.onesword', 'ดาบมือเดียว'], ['weapon.twosword', 'ดาบสองมือ'],
  ['weapon.oneaxe', 'ขวานมือเดียว'], ['weapon.twoaxe', 'ขวานสองมือ'],
  ['weapon.dagger', 'มีดสั้น'], ['weapon.claw', 'กรงเล็บ'], ['weapon.flail', 'เฟลล์'], ['weapon.talisman', 'ทาลิสแมน'],
  ['armour.towershield', 'โล่ใหญ่ (tower shield)'], ['armour.targe', 'โล่ targe'], ['armour.crestshield', 'โล่ crest'],
  ['weapon', 'อาวุธทุกชนิด'], ['weapon.onemelee', 'อาวุธประชิดมือเดียวทุกชนิด'], ['weapon.twomelee', 'อาวุธประชิดสองมือทุกชนิด'],
  ['weapon.ranged', 'อาวุธยิงทุกชนิด'], ['weapon.caster', 'อาวุธสายเวททุกชนิด'],
  ['armour', 'เกราะทุกชนิด'], ['accessory', 'เครื่องประดับทุกชนิด'],
  ['jewel', 'จิวเวล'], ['flask.life', 'ขวดยาเลือด'], ['flask.mana', 'ขวดยามานา'], ['flask.charm', 'ชาร์ม'],
  ['map', 'ของลงเอนด์เกมทุกชนิด (กุญแจ แมพ)'], ['map.waystone', 'เวย์สโตน (แมพ)'], ['map.tablet', 'แท็บเล็ต'],
  ['map.fragment', 'แฟรกเมนต์'], ['map.breachstone', 'บรีชสโตน'], ['map.logbook', 'ล็อกบุ๊ก (Expedition)'],
  ['map.barya', 'บาร์ย่า (Trial of the Sekhemas)'], ['map.ultimatum', 'อัลติเมทั่ม (Trial of Chaos)'],
  ['map.bosskey', 'กุญแจบอส (Pinnacle)'], ['sanctum.relic', 'เรลิค (Sekhemas)'],
  ['currency.omen', 'โอเมน'], ['currency.rune', 'รูน'], ['currency.soulcore', 'โซลคอร์'], ['currency.idol', 'ไอดอล'],
  ['gem.activegem', 'หินสกิล'], ['gem.supportgem', 'หินซัพพอร์ต'], ['gem.metagem', 'หินเมต้า'], ['gem', 'หินทุกชนิด'],
  ['flask', 'ขวดยาทุกชนิด'], ['currency', 'เคอเรนซีทุกชนิด'], ['currency.socketable', 'ของใส่ช่อง (augment) ทุกชนิด'],
];
export const CAT_IDS: readonly string[] = CATS.map((c) => c[0]).filter(Boolean);

export const RARITIES = ['rare', 'unique', 'uniquefoil', 'magic', 'normal', 'nonunique'] as const;
export const STATUSES = ['available', 'securable', 'onlineleague', 'online', 'any'] as const;
export const CURRENCIES = [
  'exalted', 'divine', 'chaos', 'exalted_divine', 'regal', 'vaal', 'alch', 'annul', 'aug', 'transmute', 'mirror',
] as const;

/** Seller modes as the trade site names them (the status menu), with Thai labels. */
export const STATUS_TH: Readonly<Record<(typeof STATUSES)[number], string>> = {
  available: 'ซื้อทันที + ออนไลน์',
  securable: 'ซื้อทันทีเท่านั้น',
  onlineleague: 'ผู้ขายออนไลน์ในลีกนี้',
  online: 'ผู้ขายออนไลน์ (เทรดกับคน)',
  any: 'ผู้ขายทั้งหมด',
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

/** Stat group kinds in the group menu: [id, Thai label, short help]. */
export const GROUP_TYPES: ReadonlyArray<readonly [GroupType, string, string]> = [
  ['and', 'ต้องมีทุกตัว (And)', 'ไอเทมต้องมีทุกสเตตัสในกลุ่มนี้ตามช่วงที่ตั้ง'],
  ['count', 'มีอย่างน้อย N ตัว (Count)', 'ใส่ N ที่ช่อง "ผ่านอย่างน้อย" ไอเทมต้องมีสเตตัสในกลุ่มนี้ตามช่วงที่ตั้งอย่างน้อย N ตัว'],
  ['weight2', 'ผลรวมถ่วงน้ำหนัก (Sum v2)', 'คูณค่าแต่ละสเตตัสด้วยน้ำหนัก แล้วรวมกัน ผลรวมต้องอยู่ในช่วงของกลุ่ม สเตตัสที่ค่าอยู่นอกช่วงของแถวจะนับเป็น 0'],
  ['weight', 'ผลรวมถ่วงน้ำหนัก แบบเดิม (Sum v1)', 'แบบเดิมของเว็บเทรด ส่วนใหญ่แนะนำให้ใช้ v2'],
  ['not', 'ห้ามมี (Not)', 'ไอเทมต้องไม่มีสเตตัสในกลุ่มนี้'],
  ['if', 'ถ้ามี ต้องอยู่ในช่วง (If)', 'ไม่บังคับให้มี แต่ถ้าไอเทมมีสเตตัสนี้ ค่าต้องอยู่ในช่วงที่ตั้ง'],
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
/** Order of mod types in the row's type menu. */
export const TYPE_ORDER = 'pxirndf';

export const TRADE_BASE = 'https://www.pathofexile.com/trade2/search/poe2/';
export const STORAGE_KEY = 'poe2-search-helper';
