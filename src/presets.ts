/**
 * Ready-made searches shown as chips in section 2. Pressing one adds its group
 * (and filters) to the current search. Add your own here.
 * Stats are named by their English trade text, as in parse/rules.ts.
 */
import type { ParsedGroup, ParsedRequest } from './types';

export interface Preset {
  th: string;
  /** One-line help shown on hover. */
  tip: string;
  group?: ParsedGroup;
  filters?: ParsedRequest['filters'];
}

const RES = ['Fire', 'Cold', 'Lightning', 'Chaos'].map((e) => `#% total to ${e} Resistance`);

export const PRESETS: readonly Preset[] = [
  {
    th: 'ต้านธาตุ + เลือด รวม 150+',
    tip: 'ผลรวมของต้านธาตุทั้งหมดกับเลือด ต้องได้ 150 ขึ้นไป',
    group: { type: 'weight2', min: 150, stats: [{ ref: '#% total Elemental Resistance', weight: 1 }, { ref: '+# total maximum Life', weight: 1 }] },
  },
  {
    th: 'ต้าน 3 ใน 4 อย่างละ 20+',
    tip: 'มีต้านไฟ เย็น สายฟ้า เคออส อย่างน้อย 3 ตัว ตัวละ 20 ขึ้นไป',
    group: { type: 'count', min: 3, stats: RES.map((ref) => ({ ref, min: 20 })) },
  },
  {
    th: 'ค่าสถานะรวม 60+',
    tip: 'Str + Dex + Int รวมกัน 60 ขึ้นไป',
    group: {
      type: 'weight2', min: 60,
      stats: ['Strength', 'Dexterity', 'Intelligence'].map((a) => ({ ref: `+# total to ${a}`, weight: 1 })),
    },
  },
  {
    th: 'เลือด + ES ครึ่งค่า รวม 120+',
    tip: 'เลือดนับเต็ม ES นับครึ่ง รวมกัน 120 ขึ้นไป แก้น้ำหนักได้',
    group: { type: 'weight2', min: 120, stats: [{ ref: '+# total maximum Life', weight: 1 }, { ref: '+# total maximum Energy Shield', weight: 0.5 }] },
  },
  {
    th: 'ไม่เอา Corrupted',
    tip: 'ตัดไอเทมที่ Corrupted แล้วออก',
    filters: { 'misc_filters.corrupted': { option: 'false' } },
  },
  {
    th: 'ลงขายใน 1 วัน ผู้ขายละชิ้น',
    tip: 'เฉพาะของที่ลงขายภายใน 1 วัน และแสดงผู้ขายละ 1 ชิ้น',
    filters: { 'trade_filters.indexed': { option: '1day' }, 'trade_filters.collapse': { option: 'true' } },
  },
];
