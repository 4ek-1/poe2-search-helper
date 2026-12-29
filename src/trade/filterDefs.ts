/**
 * Extra filters from the trade site (/api/trade2/data/filters), with Thai and English labels.
 * Each one is stored in AppState.filters under its key, "group.id",
 * e.g. "equipment_filters.dps". Add or relabel filters here.
 */
export type FilterGroup =
  | 'type_filters' | 'equipment_filters' | 'req_filters' | 'map_filters' | 'misc_filters' | 'trade_filters';

export interface FilterDef {
  group: FilterGroup;
  id: string;
  th: string;
  en: string;
  kind: 'range' | 'option';
  /** For kind 'option': [value, Thai label, English label]. '' = not set. */
  options?: ReadonlyArray<readonly [string, string, string]>;
}

export interface FilterSection {
  title: string;
  titleEn: string;
  hint?: string;
  hintEn?: string;
  defs: FilterDef[];
}

const YN: ReadonlyArray<readonly [string, string, string]> = [['', 'ไม่สนใจ', 'Any'], ['true', 'ใช่', 'Yes'], ['false', 'ไม่ใช่', 'No']];
const r = (group: FilterGroup, id: string, th: string, en: string): FilterDef => ({ group, id, th, en, kind: 'range' });
const yn = (id: string, th: string, en: string): FilterDef => ({ group: 'misc_filters', id, th, en, kind: 'option', options: YN });

export const FILTER_SECTIONS: readonly FilterSection[] = [
  {
    title: 'อาวุธและเกราะ',
    titleEn: 'Weapons and armour',
    hint: 'ค่าบนตัวไอเทม เช่น DPS ของอาวุธ หรือค่าเกราะของชุด',
    hintEn: 'Values on the item itself, such as weapon DPS or armour defence',
    defs: [
      r('equipment_filters', 'dps', 'DPS รวม', 'Total DPS'),
      r('equipment_filters', 'pdps', 'Physical DPS', 'Physical DPS'),
      r('equipment_filters', 'edps', 'Elemental DPS', 'Elemental DPS'),
      r('equipment_filters', 'aps', 'ตีต่อวินาที (APS)', 'Attacks per second'),
      r('equipment_filters', 'crit', 'โอกาสคริติคอล %', 'Critical hit chance %'),
      r('equipment_filters', 'damage', 'ดาเมจต่อครั้ง', 'Damage per hit'),
      r('equipment_filters', 'reload_time', 'เวลารีโหลด (หน้าไม้)', 'Reload time (crossbow)'),
      r('equipment_filters', 'ar', 'ค่าเกราะ (Armour)', 'Armour'),
      r('equipment_filters', 'ev', 'ค่าหลบหลีก (Evasion)', 'Evasion'),
      r('equipment_filters', 'es', 'โล่พลังงาน (ES) บนชิ้น', 'Energy shield on the item'),
      r('equipment_filters', 'block', 'โอกาสบล็อก %', 'Block chance %'),
      r('equipment_filters', 'spirit', 'Spirit บนชิ้น', 'Spirit on the item'),
      r('equipment_filters', 'ward', 'Runic Ward บนชิ้น', 'Runic Ward on the item'),
      r('equipment_filters', 'rune_sockets', 'ช่องรูน', 'Rune sockets'),
      r('equipment_filters', 'total_augment_sockets', 'ช่อง augment รวมทั้งหมด', 'Total augment sockets'),
      r('type_filters', 'quality', 'คุณภาพ (Quality)', 'Quality'),
    ],
  },
  {
    title: 'ค่าที่ต้องมีถึงจะใส่ได้',
    titleEn: 'Requirements to equip',
    hint: 'ใส่ค่าสูงสุด ถ้าอยากได้ของที่ตัวละครใส่ได้แล้ว',
    hintEn: 'Fill in the maximum to get items your character can already use',
    defs: [
      r('req_filters', 'lvl', 'เลเวลที่ต้องใช้', 'Required level'),
      r('req_filters', 'str', 'Str ที่ต้องใช้', 'Required Str'),
      r('req_filters', 'dex', 'Dex ที่ต้องใช้', 'Required Dex'),
      r('req_filters', 'int', 'Int ที่ต้องใช้', 'Required Int'),
    ],
  },
  {
    title: 'สถานะไอเทม',
    titleEn: 'Item state',
    defs: [
      yn('identified', 'ไอดีแล้ว (Identified)', 'Identified'),
      yn('corrupted', 'Corrupted', 'Corrupted'),
      yn('twice_corrupted', 'Corrupted 2 ครั้ง', 'Twice corrupted'),
      yn('fractured_item', 'Fractured', 'Fractured'),
      yn('desecrated', 'Desecrated', 'Desecrated'),
      yn('sanctified', 'Sanctified', 'Sanctified'),
      yn('mirrored', 'Mirrored', 'Mirrored'),
      yn('crafted', 'มีม็อดคราฟต์', 'Has crafted mod'),
      yn('mutated', 'ยูนิค Vaal แบบ Cultivated', 'Cultivated Vaal unique'),
      yn('veiled', 'มีม็อดยังไม่เปิด (Unrevealed)', 'Has unrevealed mod'),
      yn('foreseeing', 'Foreseeing', 'Foreseeing'),
      r('misc_filters', 'gem_level', 'เลเวลหิน', 'Gem level'),
      r('misc_filters', 'gem_sockets', 'ช่องซัพพอร์ตของหิน', 'Gem support sockets'),
      r('misc_filters', 'area_level', 'เลเวลพื้นที่', 'Area level'),
      r('misc_filters', 'stack_size', 'จำนวนในกอง', 'Stack size'),
      r('misc_filters', 'sanctum_gold', 'Sacred Water ในบาร์ย่า', 'Sacred Water in Barya'),
      r('misc_filters', 'unidentified_tier', 'ทีเออร์ของที่ยังไม่ไอดี', 'Unidentified tier'),
    ],
  },
  {
    title: 'การลงขาย',
    titleEn: 'Listing',
    defs: [
      {
        group: 'trade_filters', id: 'indexed', th: 'ลงขายภายใน', en: 'Listed within', kind: 'option', options: [
          ['', 'เมื่อไหร่ก็ได้', 'Any time'], ['1hour', '1 ชั่วโมง', '1 hour'], ['3hours', '3 ชั่วโมง', '3 hours'], ['12hours', '12 ชั่วโมง', '12 hours'],
          ['1day', '1 วัน', '1 day'], ['3days', '3 วัน', '3 days'], ['1week', '1 สัปดาห์', '1 week'], ['2weeks', '2 สัปดาห์', '2 weeks'],
          ['1month', '1 เดือน', '1 month'], ['2months', '2 เดือน', '2 months'],
        ],
      },
      r('trade_filters', 'fee', 'ค่าธรรมเนียม Gold', 'Gold fee'),
      { group: 'trade_filters', id: 'collapse', th: 'ผู้ขายละ 1 ชิ้น', en: 'One per seller', kind: 'option', options: [['', 'ไม่', 'No'], ['true', 'ใช่', 'Yes']] },
      {
        group: 'trade_filters', id: 'sale_type', th: 'แบบการขาย', en: 'Sale type', kind: 'option', options: [
          ['', 'มีราคาซื้อขาด (ค่าเริ่มต้น)', 'Buyout price (default)'], ['any', 'ทั้งหมด', 'Any'], ['priced_with_info', 'มีราคาพร้อมหมายเหตุ', 'Price with note'], ['unpriced', 'ไม่ตั้งราคา', 'No price'],
        ],
      },
    ],
  },
  {
    title: 'Waystone',
    titleEn: 'Waystone',
    hint: 'ใช้กับประเภทไอเทม เวย์สโตน',
    hintEn: 'For the Waystone item category',
    defs: [
      r('map_filters', 'map_tier', 'ทีเออร์', 'Tier'),
      r('map_filters', 'map_packsize', 'Pack size %', 'Pack size %'),
      r('map_filters', 'map_iir', 'Item rarity (IIR) %', 'Item rarity (IIR) %'),
      r('map_filters', 'map_magic_monsters', 'Monster effectiveness %', 'Monster effectiveness %'),
      r('map_filters', 'map_rare_monsters', 'Monster rarity %', 'Monster rarity %'),
      r('map_filters', 'map_revives', 'จำนวนชุบชีวิต', 'Revives'),
      r('map_filters', 'map_bonus', 'โอกาสดรอป Waystone %', 'Waystone drop chance %'),
      {
        group: 'map_filters', id: 'ultimatum_hint', th: 'คำใบ้ของ Ultimatum', en: 'Ultimatum hint', kind: 'option', options: [
          ['', 'ไม่สนใจ', 'Any'], ['Victorious', 'Victorious', 'Victorious'], ['Cowardly', 'Cowardly', 'Cowardly'], ['Deadly', 'Deadly', 'Deadly'],
        ],
      },
    ],
  },
];

export const filterKey = (d: FilterDef): string => d.group + '.' + d.id;

/** Every filter by key, for checks and for building the query. */
export const FILTER_DEFS: ReadonlyMap<string, FilterDef> = new Map(
  FILTER_SECTIONS.flatMap((s) => s.defs.map((d) => [filterKey(d), d] as const)),
);
