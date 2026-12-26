# อ่านไอเทมที่ก๊อปจากเกม (src/parse/itemText.ts, src/parse/paste.ts)

ในเกม ชี้ไอเทมแล้วกด Ctrl+C (ข้อความปกติ) หรือ Ctrl+Alt+C (แบบละเอียด มีบล็อก `{ Prefix Modifier "..." (Tier: 1) }`)
วางในช่องค้นหาด่วน หน้าจะรู้เองด้วย `looksLikeItem` (มีบรรทัด Item Class/Rarity หรือแบบไทย และเส้น `--------`)

## ขั้นตอน
1. `splitItemText`: ไอเทม = ตั้งแต่บรรทัด Item Class/Rarity ถึงบรรทัดว่างแรก ที่เหลือคือคำที่พิมพ์ต่อท้าย
2. `parseItemText` → `PastedItem`: class, rarity, ชื่อ → ฐาน (`findBase`), ค่าคุณสมบัติ (ilvl, quality, AR/EV/ES, block,
   spirit, crit, APS, map tier, gem level, waystone), ดาเมจ (phys/ele/chaos), ป้าย (corrupted, unidentified, mirrored...)
   และม็อดทุกบรรทัด: จับชนิดจากคำท้ายบรรทัด (implicit, rune, enchant, desecrated, fractured, crafted) หรือหัวบล็อกแบบละเอียด (tier)
   ตัดช่วงค่า `56(50-70)` และ " — Unscalable Value" ออก แล้วหาใน `mods.json` ด้วย `modKey` (ตัวเล็ก, ตัวเลข→#)
   อาวุธ/เกราะเลือกสเตตัสแบบ local, "Adds # to #" ใช้ค่าเฉลี่ย
3. `itemToRequest` → คำขอค้นหา:
   - เจม: type + gem level; Uncut gem: type + level เท่ากัน (ตอนทำลิงก์รวมเป็นชื่อ type ที่มีเลเวล ดู query.md); เคอเรนซี: type
   - ยูนิค: ชื่อ + rarity unique; เปิดเฉพาะม็อดที่ค่าอยู่ช่วงบน 30%
   - ขาว/ยังไม่ identify: type + ilvl; Waystone: tier เท่ากัน + ค่าแมพ 90%
   - แรร์/เมจิก: ต้านทานรวมเป็น pseudo (ต้านเดี่ยว×1, คู่×2, ทุกธาตุ×3), ชีวิต/ES flat เป็น pseudo
     เกราะ: ม็อดป้องกัน local → ฟิลเตอร์ AR/EV/ES ของไอเทม 90%; อาวุธ: ม็อดดาเมจ local → pDPS/eDPS/DPS 90%
   - เลือกเปิดสูงสุด 5 ตัว (`MAX_ON`): สเตตัสใน `IMPORTANT_REFS` หรือ tier ≤ 2 และไม่อยู่ใน `LOW_VALUE`; ที่เหลือใส่แบบปิด
   - ค่าขั้นต่ำ = `minOf`: จำนวนเต็ม ≤ 10 ใช้ค่าเดิม, อื่นๆ 90% ปัดลง
4. `pastedRequest` (paste.ts) รวมคำที่พิมพ์ต่อท้าย: ราคา/ilvl/ฟิลเตอร์ใช้ของที่พิมพ์, สเตตัสที่พิมพ์แก้ค่าแถวเดิมและเปิดมัน,
   "คุ้มสุด"/อันดับ → กลุ่ม weight2 จากแถวที่เปิดอยู่ (เป้าหมาย = ค่าของไอเทม)

## แก้
- ม็อดที่ไม่ควรเปิดเอง: `LOW_VALUE` ใน itemText.ts; ม็อดที่ควรเปิดเสมอ: `IMPORTANT_REFS` ใน rules.ts
- ข้อความไอเทมใหม่ที่อ่านผิด: เพิ่มลง `tests/fixtures/ee2-items.json` แล้วเขียนเทสต์ใน `tests/item.test.ts`
- `mods.json` สร้างโดย `scripts/build_stats.py` (ดู data.md)
