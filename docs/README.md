# คู่มือแยกส่วน (docs/)

แต่ละไฟล์อธิบายส่วนเดียว: ทำอะไร อยู่ไฟล์ไหน แก้/เพิ่มยังไง ทดสอบยังไง
อ่าน `../AGENTS.md`, `../memory/index.md` และ `../README.md` ก่อน

| ไฟล์ | เรื่อง | โค้ดที่เกี่ยว |
|---|---|---|
| [architecture.md](architecture.md) | ภาพรวม: ข้อความ → คำขอ → สถานะ → ลิงก์ | `src/main.ts`, `src/types.ts`, `src/state.ts` |
| [parser-rules.md](parser-rules.md) | สอนคำใหม่ (ไทย/อังกฤษ/คำย่อ/สะกดผิด) | `src/parse/rules.ts`, `src/parse/ruleParser.ts` |
| [best-value.md](best-value.md) | คุ้มสุด อันดับความสำคัญ สูตรน้ำหนัก | `src/parse/bestValue.ts` |
| [item-paste.md](item-paste.md) | อ่านไอเทมที่ก๊อปจากเกม | `src/parse/itemText.ts`, `src/parse/paste.ts` |
| [kits.md](kits.md) | ชุดตามช่องไอเทม × สไตล์บิลด์ | `src/kits.ts`, `src/ui/kits.ts` |
| [data.md](data.md) | ไฟล์ข้อมูลและการสร้างใหม่เมื่อเกมอัปเดต | `data/*.json`, `scripts/*.py` |
| [query.md](query.md) | รูปแบบลิงก์และ JSON ของเว็บเทรด, ข้อจำกัด | `src/trade/query.ts`, `src/trade/filterDefs.ts` |
| [trade-site.md](trade-site.md) | ฟิลเตอร์แต่ละตัวบนเว็บเทรดจริงทำอะไร และผลการตรวจ (26 ธ.ค. 2026) | `src/trade/filterDefs.ts`, `src/config.ts` |
| [search-log.md](search-log.md) | บันทึกการค้นหาของเจ้าของ: เก็บอะไร อ่านและล้างยังไง | `src/log.ts`, `src/ui/feedback.ts` |
| [design.md](design.md) | ธีม 8 บิต กฎหน้าตา สี ฟอนต์ ภาพเคลื่อนไหว | `src/theme.css` |
| [visual-check.md](visual-check.md) | ถ่ายภาพจอด้วย headless Chromium เช็คทีละหน้า | `scripts/visual/` |
| [readme/](readme/README.md) | แบนเนอร์และภาพในหน้า README: ทำใหม่ยังไง กฎของภาพ | `scripts/readme/` |
| [ui.md](ui.md) | หน้าเว็บ แท็บ สไตล์ การเพิ่มส่วนใหม่ | `src/page.html`, `src/styles.css`, `src/ui/*` |
| [web.md](web.md) | เว็บของตัวเองบน Cloudflare: ตั้งค่า บันทึกการค้นหา ฟีดแบ็ก สองฐาน เช็กบอท ลิมิต ความปลอดภัย | `wrangler.jsonc`, `src/web/*`, `src/ui/{tracking,botcheck,contact,owner}.ts` |
| [drive-backup.md](drive-backup.md) | ดึงบันทึกลง Google Drive รายวันแล้วลบเฉพาะที่ดึง | `scripts/google/Code.gs` |
| [leagues.md](leagues.md) | เปลี่ยนลีกเมื่อลีกใหม่เริ่ม | `src/config.ts` |
| [testing.md](testing.md) | เทสต์ และการลองลิงก์บนเว็บจริง | `tests/*`, `scripts/test.mjs` |
| [research.md](research.md) | สิ่งที่ศึกษาจากเว็บบิวด์และคู่มือผู้เล่น พร้อมแหล่งที่มา | — |
| [release.md](release.md) | เวอร์ชัน CHANGELOG และการเผยแพร่ | — |
