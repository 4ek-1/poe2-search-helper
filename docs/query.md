# ลิงก์และ JSON ของเว็บเทรด (src/trade/query.ts)

ลิงก์: `https://www.pathofexile.com/trade2/search/poe2/{ลีก}?q={JSON เข้ารหัส URL}` เปิดแล้วเว็บค้นหาทันที เรียงราคาถูกสุดก่อน

```json
{ "query": {
    "status": { "option": "available" },
    "name": "Kaom's Heart", "type": "Sapphire Ring",
    "stats": [
      { "type": "and", "filters": [ { "id": "pseudo.pseudo_total_life", "value": { "min": 60 } } ] },
      { "type": "weight2", "value": { "min": 180 }, "filters": [ { "id": "...", "value": { "weight": 1.25 } } ] }
    ],
    "filters": {
      "type_filters": { "filters": { "category": { "option": "accessory.ring" }, "rarity": { "option": "rare" } } },
      "trade_filters": { "filters": { "price": { "max": 5, "option": "exalted" } } }
    } },
  "sort": { "price": "asc" } }
```

- กลุ่ม: and, not, if, count (`value.min/max` = จำนวน), weight, weight2 (`value.min/max` = ผลรวม, แถวมี `value.weight`)
- ฟิลเตอร์ (`filterDefs.ts`): type_filters (category rarity ilvl), equipment_filters (dps pdps edps ar ev es block spirit crit aps rune_sockets ...),
  req_filters, misc_filters (quality gem_level corrupted identified mirrored fractured ...), map_filters (map_tier ...), trade_filters (price indexed collapse sale_type)
- ราคา: `trade_filters.price` พร้อม `option` สกุลเงิน; ว่าง = เทียบ Exalted

หน้านี้ไม่เรียก API ของเว็บเอง แค่สร้างลิงก์ `?q=` ให้คนกดเปิด

## ข้อจำกัดที่รู้
- สั่งเรียงตามผลรวม (statgroup) ผ่านลิงก์ไม่ได้ เว็บใช้ sort ราคาเสมอ (ทดสอบแล้ว ธ.ค. 2026) คนค้นกดคำว่า "Sum: n" ใต้ไอเทมเอง
- ผลการไล่เช็กฟิลเตอร์ทุกตัว: [trade-site.md](trade-site.md)
- ใส่สเตตัสมากเกินไปเว็บอาจตอบว่าค้นหาซับซ้อนเกิน ลดจำนวนแถวที่เปิด

## ชื่อและสเตตัสที่เว็บไม่รับ (v2.5.3, ตรวจบนเว็บจริง 25 ธ.ค. 2026)
- `# to Spirit` มีสองรหัส: `stat_2704225257` ไม่มีของชิ้นไหนใช้ (`unused()` ใน stats.ts ตัดทิ้ง) ใช้ `stat_3981240776`
- `parse/siteFix.ts` (ทำหลังตัวอ่านทุกแบบ): ซองธนู คริ → "for Attacks"; คทา Spirit → `equipment_filters.spirit` หรือในกลุ่มผลรวม "% increased Spirit" (local)
- `siteItem()` ใน trade/query.ts ใช้ตารางใน config.ts: `SITE_NAME` (สะกดต่างกัน), `SITE_UNKNOWN` (เว็บยังไม่รู้จัก ใส่ชื่อแล้วลิงก์พังทั้งลิงก์ จึงค้นยูนิคของฐานแทน),
  `UNCUT_LEVELS` (หิน Uncut เป็น type แยกตามเลเวล ใส่แค่ชื่อ หรือใช้ฟิลเตอร์ gem_level ได้ 0 ชิ้น)
