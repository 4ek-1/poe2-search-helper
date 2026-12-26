/**
 * Extra filters from the trade site (/api/trade2/data/filters), with Thai labels.
 * Each one is stored in AppState.filters under its key, "group.id",
 * e.g. "equipment_filters.dps". Add or relabel filters here.
 */
export type FilterGroup =
  | 'type_filters' | 'equipment_filters' | 'req_filters' | 'map_filters' | 'misc_filters' | 'trade_filters';

export interface FilterDef {
  group: FilterGroup;
  id: string;
  th: string;
  kind: 'range' | 'option';
  /** For kind 'option': [value, Thai label]. '' = not set. */
  options?: ReadonlyArray<readonly [string, string]>;
}

export interface FilterSection {
  title: string;
  hint?: string;
  defs: FilterDef[];
}

const YN: ReadonlyArray<readonly [string, string]> = [['', 'ไม่สนใจ'], ['true', 'ใช่'], ['false', 'ไม่ใช่']];
const r = (group: FilterGroup, id: string, th: string): FilterDef => ({ group, id, th, kind: 'range' });
const yn = (id: string, th: string): FilterDef => ({ group: 'misc_filters', id, th, kind: 'option', options: YN });

export const FILTER_SECTIONS: readonly FilterSection[] = [
  {
    title: 'อาวุธและเกราะ',
    hint: 'ค่าบนตัวไอเทม เช่น DPS ของอาวุธ หรือค่าเกราะของชุด',
    defs: [
      r('equipment_filters', 'dps', 'DPS รวม'),
      r('equipment_filters', 'pdps', 'Physical DPS'),
      r('equipment_filters', 'edps', 'Elemental DPS'),
      r('equipment_filters', 'aps', 'ตีต่อวินาที (APS)'),
      r('equipment_filters', 'crit', 'โอกาสคริติคอล %'),
      r('equipment_filters', 'damage', 'ดาเมจต่อครั้ง'),
      r('equipment_filters', 'reload_time', 'เวลารีโหลด (หน้าไม้)'),
      r('equipment_filters', 'ar', 'ค่าเกราะ (Armour)'),
      r('equipment_filters', 'ev', 'ค่าหลบหลีก (Evasion)'),
      r('equipment_filters', 'es', 'โล่พลังงาน (ES) บนชิ้น'),
      r('equipment_filters', 'block', 'โอกาสบล็อก %'),
      r('equipment_filters', 'spirit', 'Spirit บนชิ้น'),
      r('equipment_filters', 'ward', 'Runic Ward บนชิ้น'),
      r('equipment_filters', 'rune_sockets', 'ช่องรูน'),
      r('equipment_filters', 'total_augment_sockets', 'ช่อง augment รวมทั้งหมด'),
      r('type_filters', 'quality', 'คุณภาพ (Quality)'),
    ],
  },
  {
    title: 'ค่าที่ต้องมีถึงจะใส่ได้',
    hint: 'ใส่ค่าสูงสุด ถ้าอยากได้ของที่ตัวละครใส่ได้แล้ว',
    defs: [
      r('req_filters', 'lvl', 'เลเวลที่ต้องใช้'),
      r('req_filters', 'str', 'Str ที่ต้องใช้'),
      r('req_filters', 'dex', 'Dex ที่ต้องใช้'),
      r('req_filters', 'int', 'Int ที่ต้องใช้'),
    ],
  },
  {
    title: 'สถานะไอเทม',
    defs: [
      yn('identified', 'ไอดีแล้ว (Identified)'),
      yn('corrupted', 'Corrupted'),
      yn('twice_corrupted', 'Corrupted 2 ครั้ง'),
      yn('fractured_item', 'Fractured'),
      yn('desecrated', 'Desecrated'),
      yn('sanctified', 'Sanctified'),
      yn('mirrored', 'Mirrored'),
      yn('crafted', 'มีม็อดคราฟต์'),
      yn('mutated', 'ยูนิค Vaal แบบ Cultivated'),
      yn('veiled', 'มีม็อดยังไม่เปิด (Unrevealed)'),
      yn('foreseeing', 'Foreseeing'),
      r('misc_filters', 'gem_level', 'เลเวลหิน'),
      r('misc_filters', 'gem_sockets', 'ช่องซัพพอร์ตของหิน'),
      r('misc_filters', 'area_level', 'เลเวลพื้นที่'),
      r('misc_filters', 'stack_size', 'จำนวนในกอง'),
      r('misc_filters', 'sanctum_gold', 'Sacred Water ในบาร์ย่า'),
      r('misc_filters', 'unidentified_tier', 'ทีเออร์ของที่ยังไม่ไอดี'),
    ],
  },
  {
    title: 'การลงขาย',
    defs: [
      {
        group: 'trade_filters', id: 'indexed', th: 'ลงขายภายใน', kind: 'option', options: [
          ['', 'เมื่อไหร่ก็ได้'], ['1hour', '1 ชั่วโมง'], ['3hours', '3 ชั่วโมง'], ['12hours', '12 ชั่วโมง'],
          ['1day', '1 วัน'], ['3days', '3 วัน'], ['1week', '1 สัปดาห์'], ['2weeks', '2 สัปดาห์'],
          ['1month', '1 เดือน'], ['2months', '2 เดือน'],
        ],
      },
      r('trade_filters', 'fee', 'ค่าธรรมเนียม Gold'),
      { group: 'trade_filters', id: 'collapse', th: 'ผู้ขายละ 1 ชิ้น', kind: 'option', options: [['', 'ไม่'], ['true', 'ใช่']] },
      {
        group: 'trade_filters', id: 'sale_type', th: 'แบบการขาย', kind: 'option', options: [
          ['', 'มีราคาซื้อขาด (ค่าเริ่มต้น)'], ['any', 'ทั้งหมด'], ['priced_with_info', 'มีราคาพร้อมหมายเหตุ'], ['unpriced', 'ไม่ตั้งราคา'],
        ],
      },
    ],
  },
  {
    title: 'Waystone',
    hint: 'ใช้กับประเภทไอเทม เวย์สโตน',
    defs: [
      r('map_filters', 'map_tier', 'ทีเออร์'),
      r('map_filters', 'map_packsize', 'Pack size %'),
      r('map_filters', 'map_iir', 'Item rarity (IIR) %'),
      r('map_filters', 'map_magic_monsters', 'Monster effectiveness %'),
      r('map_filters', 'map_rare_monsters', 'Monster rarity %'),
      r('map_filters', 'map_revives', 'จำนวนชุบชีวิต'),
      r('map_filters', 'map_bonus', 'โอกาสดรอป Waystone %'),
      {
        group: 'map_filters', id: 'ultimatum_hint', th: 'คำใบ้ของ Ultimatum', kind: 'option', options: [
          ['', 'ไม่สนใจ'], ['Victorious', 'Victorious'], ['Cowardly', 'Cowardly'], ['Deadly', 'Deadly'],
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
