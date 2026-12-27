# ภาพรวมการทำงาน

```
ข้อความในช่องค้นหาด่วน
  ├─ ดูเหมือนไอเทมจากเกม? (looksLikeItem) → itemText.ts → paste.ts ─┐
  ├─ จัดอันดับความสำคัญ (หรือเลือกสคริปต์) → ruleParser.ts (+ bestValue.ts) ──────────┤
  ├─ หน้าได้สิทธิ์ถาม Claude → claudeParser.ts (ชื่อไอเทมยังใช้ ruleParser) ┤
  └─ อื่นๆ → ruleParser.ts ───────────────────────────────────────────┤
ชุดตามช่อง (kits.ts) / ชุดสำเร็จรูป (presets.ts) ──────────────────────┤
                                                                        ▼
                                              ParsedRequest (src/types.ts)
                                                                        ▼
                                              apply.ts → AppState (state.ts)
                                                                        ▼
                                  trade/query.ts → JSON + ลิงก์ trade2 → ui/output.ts
```

- `ParsedRequest` คือภาษากลาง: category, rarity, ราคา, ilvl, name/type, `stats` (กลุ่ม and หลัก), `groups` (กลุ่มอื่น), `filters`
  ทุกตัวแปลงคืนค่านี้ เพิ่มแหล่งใหม่ (เช่น นำเข้าจาก PoB) ก็ให้คืน `ParsedRequest` แล้วเรียก `applyParsed`
- สเตตัสอ้างด้วยข้อความอังกฤษของเว็บเทรด (`ref`, ตรงกับช่อง `r` ใน `data/stats.json`) แล้ว `findRef` หา index
  ถ้าข้อความเดียวมีหลายตัว (local/global, pseudo/explicit) ใช้ `want`
- `AppState` เก็บทุกอย่างที่หน้าแสดง; ทุกครั้งที่เปลี่ยน ui เรียก render แล้ว `snap()` (hot reload) และ output คำนวณลิงก์ใหม่
- ลีก ผู้ขาย สไตล์บิลด์ ค้นหาล่าสุด จำใน localStorage

ไฟล์ข้อมูล 3 ตัวโหลดตอนเปิดหน้า: `stats.json` (ทันที), `items.json` (ทันที), `mods.json` (ตอนวางไอเทมครั้งแรก เพราะใหญ่)
