/**
 * Ready-made searches shown as chips in section 2. Pressing one adds its group
 * (and filters) to the current search. Add your own here.
 * Stats are named by their English trade text, as in parse/rules.ts.
 */
import type { ParsedGroup, ParsedRequest } from './types';

export interface Preset {
  th: string;
  en: string;
  /** One-line help shown on hover. */
  tip: string;
  tipEn: string;
  group?: ParsedGroup;
  filters?: ParsedRequest['filters'];
}

const RES = ['Fire', 'Cold', 'Lightning', 'Chaos'].map((e) => `#% total to ${e} Resistance`);

export const PRESETS: readonly Preset[] = [
  {
    th: 'ต้านธาตุ + เลือด รวม 150+',
    en: 'Ele res + life, total 150+',
    tip: 'ผลรวมของต้านธาตุทั้งหมดกับเลือด ต้องได้ 150 ขึ้นไป',
    tipEn: 'All elemental resistance plus life must add up to 150 or more',
    group: { type: 'weight2', min: 150, stats: [{ ref: '#% total Elemental Resistance', weight: 1 }, { ref: '+# total maximum Life', weight: 1 }] },
  },
  {
    th: 'ต้าน 3 ใน 4 อย่างละ 20+',
    en: '3 of 4 resistances, 20+ each',
    tip: 'มีต้านไฟ เย็น สายฟ้า เคออส อย่างน้อย 3 ตัว ตัวละ 20 ขึ้นไป',
    tipEn: 'At least 3 of fire, cold, lightning and chaos resistance, 20 or more each',
    group: { type: 'count', min: 3, stats: RES.map((ref) => ({ ref, min: 20 })) },
  },
  {
    th: 'ค่าสถานะรวม 60+',
    en: 'Attributes total 60+',
    tip: 'Str + Dex + Int รวมกัน 60 ขึ้นไป',
    tipEn: 'Str + Dex + Int add up to 60 or more',
    group: {
      type: 'weight2', min: 60,
      stats: ['Strength', 'Dexterity', 'Intelligence'].map((a) => ({ ref: `+# total to ${a}`, weight: 1 })),
    },
  },
  {
    th: 'เลือด + ES ครึ่งค่า รวม 120+',
    en: 'Life + half ES, total 120+',
    tip: 'เลือดนับเต็ม ES นับครึ่ง รวมกัน 120 ขึ้นไป แก้น้ำหนักได้',
    tipEn: 'Life counts in full, energy shield counts half, 120 or more together. The weights can be changed',
    group: { type: 'weight2', min: 120, stats: [{ ref: '+# total maximum Life', weight: 1 }, { ref: '+# total maximum Energy Shield', weight: 0.5 }] },
  },
  {
    th: 'ไม่เอา Corrupted',
    en: 'Not corrupted',
    tip: 'ตัดไอเทมที่ Corrupted แล้วออก',
    tipEn: 'Leaves out corrupted items',
    filters: { 'misc_filters.corrupted': { option: 'false' } },
  },
  {
    th: 'ลงขายใน 1 วัน ผู้ขายละชิ้น',
    en: 'Listed within 1 day, one per seller',
    tip: 'เฉพาะของที่ลงขายภายใน 1 วัน และแสดงผู้ขายละ 1 ชิ้น',
    tipEn: 'Only items listed in the last day, one per seller',
    filters: { 'trade_filters.indexed': { option: '1day' }, 'trade_filters.collapse': { option: 'true' } },
  },
];
