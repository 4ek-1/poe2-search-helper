# ฟิลเตอร์บนเว็บเทรดจริง (ตรวจ 26 ธ.ค. 2026 ลีก Conquerors of Wraeclast)

ตรวจด้วยมือในเบราว์เซอร์ปกติ อ่านอย่างเดียว
วิธีพิสูจน์ว่าเว็บใช้ฟิลเตอร์จริง: ใส่ค่าเกินจริง (ขั้นต่ำ 999999) ต้องได้ 0 ชิ้น หรือจำนวนต้องลดจากฐาน

## ผู้ขาย (`status`) — จำนวนของ Wanderlust
| ค่าในลิงก์ | บนเว็บ | ชิ้น |
|---|---|---|
| `available` (ค่าเริ่มต้นของเรา) | Instant Buyout and In Person | 5,857 |
| `securable` | Instant Buyout (ซื้อทันที) | 4,851 |
| `online` | In Person (Online) เทรดกับคน | 1,005 |
| `onlineleague` | In Person (Online in League) | ตรวจแค่ว่าเว็บรับ |
| `any` | Any รวมออฟไลน์ | 8,940 |

## การลงขาย (`trade_filters`)
| id | ความหมาย | ผลตรวจ |
|---|---|---|
| `price` | ราคา; `option` สกุล (ว่าง = เทียบ Exalted) และมี exalted_divine, regal, vaal, alch, annul, aug, transmute, mirror | ลดผลจริง |
| `sale_type` | ว่าง = Buyout or Fixed Price; `any`; `priced_with_info` = Price with Note; `unpriced` = No Listed Price | **priced_with_info และ unpriced ได้ 0** กับของซื้อทันที |
| `indexed` | ลงขายภายใน | ลดผลจริง (1 วัน: 1,134 จาก 4,851) |
| `collapse` | แสดงผู้ขายละ 1 ชิ้น | เว็บรับ (จำนวนที่แจ้งไม่เปลี่ยน) |
| `fee` | ค่าธรรมเนียม Gold | กรองจริง |
| `account` | ชื่อบัญชีผู้ขาย | ไม่ได้ใส่ในตัวช่วย |

## ค่าบนตัวไอเทม (ทุกตัวกรองจริง)
`equipment_filters`: damage, aps, crit, dps, pdps, edps, reload_time, ar, ev, es, ward, block, spirit, rune_sockets, total_augment_sockets
(ar/ev/es/ward/spirit/dps รวมคุณภาพสูงสุดแล้ว)
`type_filters`: category, rarity, ilvl, quality · `req_filters`: lvl, str, dex, int
`map_filters`: map_tier, map_packsize, map_magic_monsters (Monster Effectiveness), map_iir (rarity), map_rare_monsters (Monster Rarity), map_revives, map_bonus (Waystone Drop Chance)
`misc_filters` ตัวเลข: gem_level, gem_sockets, area_level, stack_size, sanctum_gold (Sacred Water), unidentified_tier

## ตัวเลือกใช่/ไม่ใช่ (`misc_filters`)
identified, corrupted, twice_corrupted, fractured_item, mirrored, desecrated, sanctified, crafted, mutated (Cultivated Vaal Unique), veiled (Unrevealed), foreseeing
เว็บรับทุกตัวและจำนวนผลของยูนิคตัวอย่างลดลง (ส่วนใหญ่เป็น 0 เพราะยูนิคนั้นไม่มีสถานะนั้น)

## ยังพิสูจน์ไม่ได้
`map_filters.ultimatum_hint` (Victorious, Cowardly, Deadly): เว็บรับ แต่จำนวนผลติดเพดาน 10,000 ทั้งมีและไม่มีฟิลเตอร์

## สเตตัส
- รหัสสเตตัสที่กฎ ชุดสำเร็จรูป และชุดตามช่องสร้างได้ 135 รหัส (pseudo/explicit/implicit) มีอยู่บนเว็บครบ
- กลุ่มที่เว็บมี: pseudo 36, explicit 3,848, implicit 271, fractured 1,401, crafted 1,153, enchant 1,094, rune 627, desecrated 824, sanctum 164, skill 222
  ตัวช่วยยังไม่มีชนิด crafted / sanctum / skill ให้เลือก
- ความเร็วรองเท้า: `pseudo_increased_movement_speed` รวมรูนและ enchant ด้วย ส่วน `explicit` นับเฉพาะม็อดของตัวไอเทม ในกลุ่มผลรวมใช้ได้ทั้งสองแบบ
