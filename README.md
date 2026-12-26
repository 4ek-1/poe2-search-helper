# ตัวช่วยตั้งค่าค้นหาเทรด PoE2 (poe2-search-helper)

> **สร้างลิงก์ค้นหาบนเว็บเทรดเท่านั้น ไม่เล่นแทน ไม่ซื้อขายแทน ไม่แตะตัวเกม**
> Only builds trade-site search links. It doesn't play, buy or sell for you, or touch the game.
>
> This product isn't affiliated with or endorsed by Grinding Gear Games in any way. (ไม่เกี่ยวข้องและไม่ได้รับการรับรองจาก Grinding Gear Games)

เวอร์ชันปัจจุบัน: ดู `version` ใน `package.json` · ประวัติ: `CHANGELOG.md` · คู่มือแยกส่วน: `docs/`

หน้าเว็บหน้าเดียวสำหรับมือถือ พิมพ์ว่าอยากได้ไอเทมแบบไหน (ไทย อังกฤษ คำย่อ หรือวางข้อความไอเทมที่ก๊อปจากเกม)
แล้วได้ลิงก์เปิดเว็บเทรด Path of Exile 2 (`pathofexile.com/trade2`) ที่ตั้งฟิลเตอร์ไว้แล้ว
ไม่ต้องมีเซิร์ฟเวอร์ ไม่ต้องล็อกอิน ทำงานในเบราว์เซอร์ทั้งหมด (ถ้าหน้าได้รับอนุญาตให้ถาม Claude จะใช้ช่วยอ่านคำขอที่ซับซ้อน ถ้าไม่ได้ ใช้กฎในหน้าเอง)

A one-page, phone-first PoE2 trade search builder: Thai/English free text or an item copied in game (Ctrl+C)
→ a `trade2` search link with stats, weighted sums and filters set. TypeScript, no framework, no runtime
dependencies; built into `dist/` (one HTML file + three JSON data files). **Other AIs: start with `AGENTS.md`.**

## ทำอะไรได้

- **ค้นหาด่วน (แว่นสายฟ้า):** พิมพ์ เช่น `แหวน ชีวิต 60 ต้านธาตุรวม 70 ไม่เกิน 5 ex` แล้วกด Enter
  - ศัพท์ไทย อังกฤษ คำย่อ คำทับศัพท์ และพิมพ์ผิดที่พบบ่อย (`มูฟ 30`, `ไลฟ์`, `รีซิส`, `allres`, `ias`, `+2 สเปล`, `ดิ`, `ex`) → `docs/parser-rules.md`
  - **คุ้มสุด / ผลรวมดีที่สุด / best value** → กลุ่มผลรวมถ่วงน้ำหนัก (Weighted Sum v2) ทุกสเตตัสนับเท่ากันเมื่อได้ค่าดี
  - ขอค่าเดียวให้ดีที่สุด (`รองเท้า ความเร็ว เยอะสุด`) → ผลรวมของค่านั้นค่าเดียว กดคำว่า Sum บนเว็บเทรดเพื่อเรียง
  - **ซื้อทันที / เทรดกับคน** → ตั้งช่องผู้ขายให้เฉพาะการค้นครั้งนั้น
  - **อันดับ 1 2 3 / เน้น / A > B > C** → น้ำหนักตามลำดับ อันดับ 1 นับมากสุด → `docs/best-value.md`
  - **วางไอเทมจากเกม** (Ctrl+C หรือ Ctrl+Alt+C) → เลือกสเตตัสที่สำคัญสูงสุด 5 ตัว ค่าขั้นต่ำ 90% ของไอเทม ที่เหลือใส่ไว้แบบปิด → `docs/item-paste.md`
  - วางไอเทมแล้วพิมพ์ต่อท้ายได้ เช่น `คุ้มสุด` หรือ `ไม่เกิน 3 div`
  - **เมนูเลือกวิธีค้นหา:** เปิดหน้าค้นหาด่วนมาเจอการ์ดใหญ่ 4 แบบ (พิมพ์หรือวางไอเทม / ช่องไอเทม / ชุดสำเร็จรูป / ตัวอย่างและล่าสุด) กดแล้วเข้าโหมดนั้น มีปุ่มย้อนกลับ → `docs/ui.md`
  - **กุญแจลงดัน:** พิมพ์เป็นประโยคก็ได้ เช่น "ตั๋ว ลง Trial of chaos", "กุญแจลงเดลิเรียม" หรือ บาร์ย่า / อัลติเมทั่ม / บรีชสโตน / ล็อกบุ๊ก / แฟรกเมนต์ / กุญแจบอส / แท็บเล็ต / เรลิค ได้ตรงประเภทของเว็บเทรด → `docs/parser-rules.md`
  - **เริ่มจากช่องไอเทม:** เลือกสไตล์บิลด์ (ทั่วไป ตีประชิด ธนู/ยิง สายเวท มิเนียน ES) แล้วกดช่อง (รองเท้า แหวน สร้อย ... 17 ช่อง) ได้การค้นหาที่ตั้งไว้ตามที่ผู้เล่นนิยม → `docs/kits.md`
  - ค้นหาล่าสุด 8 รายการ ปุ่มวางจากคลิปบอร์ด ตัวอย่างคำค้น
- **สเตตัส:** กลุ่ม And, Count, Weighted Sum v1/v2, Not, If หลายกลุ่ม ชุดสำเร็จรูป ค้นหาสเตตัสไทย/อังกฤษ
- **ฟิลเตอร์:** ชื่อยูนิค ชนิดฐาน ประเภท ความหายาก ราคา สกุลเงิน ilvl DPS เกราะ ความต้องการ สถานะไอเทม การลงขาย Waystone
- **ตั้งค่า (เฟือง):** ลีก ผู้ขาย ใครอ่านคำค้น (บอทหรือสคริปต์) ดูลิงก์และ JSON
- **บันทึกการค้นหา (เฉพาะเจ้าของหน้า):** คำที่พิมพ์ ฟิลเตอร์ที่ได้ และ "เจอไหม" เก็บในฐานข้อมูลของ artifact → `docs/search-log.md`

## เว็บของตัวเอง
รันบน Cloudflare Workers ได้ (`wrangler.jsonc`): วิธีตั้ง การจดบันทึก และข้อควรระวังอยู่ใน [docs/web.md](docs/web.md)

## เริ่มใช้ (สำหรับคนพัฒนาต่อ)

ต้องมี Node.js 22 ขึ้นไป (Python 3 เฉพาะตอนสร้างข้อมูลใหม่)

```
npm install
npm run check        # typecheck + เทสต์ทั้งหมด + build  ← รันก่อนส่งงานทุกครั้ง
npm run build        # สร้าง dist/index.html + dist/stats.json + dist/items.json + dist/mods.json
npm run watch        # build ใหม่อัตโนมัติ
npm test             # เทสต์ (node:test, tests/*.test.ts)
npm run release      # ทำ zip ทั้งโปรเจกต์ → releases/poe2-search-helper-v{version}.zip
```

ดูหน้าในเครื่อง: `python3 -m http.server -d dist` แล้วเปิด http://localhost:8000 (ต้องผ่านเซิร์ฟเวอร์ เพราะหน้าโหลดไฟล์ JSON ด้วย fetch)

## โครงสร้าง

```
AGENTS.md              กฎสั้นสำหรับ AI/คนที่มาทำต่อ (อ่านก่อน)
CHANGELOG.md           ประวัติแต่ละเวอร์ชัน
memory/                ความจำของโปรเจกต์: ตอนนี้ถึงไหน บันทึกงาน สิ่งที่เจ้าของตัดสินใจ (เริ่มที่ index.md)
.agents/skills/        สกิลวิธีจดความจำ (project-memory)
docs/                  คู่มือแยกส่วน (ดู docs/README.md)
src/
  main.ts              จุดเริ่ม: ผูกทุกส่วน
  config.ts            ลีก ประเภทไอเทม ตัวอย่างคำค้น ชนิดม็อด ชนิดกลุ่ม  ← แก้บ่อย
  presets.ts           ชุดสำเร็จรูป (โหมดในค้นหาด่วน)
  items/aliases.ts     ชื่อไทยของกุญแจและของลงดันแต่ละชิ้น
  kits.ts              ชุดตามช่องไอเทม × สไตล์บิลด์ (โหมดในค้นหาด่วน)
  types.ts             ชนิดข้อมูลกลาง
  state.ts             สถานะหน้า, localStorage, hot reload
  items/items.ts       ชื่อยูนิค ฐาน เคอเรนซี เจม (items.json), findBase สำหรับไอเทมที่วาง
  stats/stats.ts       รายการสเตตัส, search, findRef, fullId
  stats/load.ts        โหลด stats.json
  parse/
    rules.ts           คำ → สเตตัส/ประเภท/สกุลเงิน/ฟิลเตอร์, SPELLING, อันดับ, TYPICAL  ← สอนคำใหม่ที่นี่
    ruleParser.ts      ตัวแปลงข้อความในหน้า
    bestValue.ts       สร้างกลุ่มผลรวมถ่วงน้ำหนัก (คุ้มสุด, อันดับ)
    itemText.ts        อ่านข้อความไอเทมจากเกม (mods.json) → คำขอค้นหา
    paste.ts           รวมไอเทมที่วาง + คำที่พิมพ์ต่อท้าย
    claudeParser.ts    ให้ Claude อ่านคำขอ (เมื่อหน้าได้รับอนุญาต)
    apply.ts           ใส่ผลที่แปลงได้ลงสถานะ
  log.ts               บันทึกการค้นหาของเจ้าของหน้า (db ของ artifact หรือของเว็บ)
  web/                 เว็บของตัวเอง: Worker, ตาราง D1, ตัวส่งบันทึก → docs/web.md
  trade/
    query.ts           JSON ค้นหาและลิงก์ trade2
    filterDefs.ts      ฟิลเตอร์อื่นพร้อมชื่อไทย
  theme.css            สี ฟอนต์ กรอบสไตล์เกม (ต่อท้าย styles.css) → docs/design.md
  ui/                  หนึ่งไฟล์ต่อส่วนของหน้า (tabs, quickmenu, request, kits, recent, summary, groups, presets,
                       suggest, filters, settings, output, feedback, reader, dom) → docs/ui.md
  page.html            โครง HTML + ไอคอน SVG (build แทน /* @STYLES */ และ /* @APP */)
  styles.css           สไตล์ (ธีมมืดทอง)
data/
  stats.json           สเตตัส 2,750 รายการ พร้อมคำไทย
  items.json           ชื่อยูนิค ฐาน เคอเรนซี เจม
  mods.json            ข้อความม็อดในเกม → สเตตัส (สำหรับไอเทมที่วาง)
scripts/
  build.mjs            esbuild รวมเป็นหน้าเดียว + คัดลอก JSON ไป dist/
  test.mjs             รันเทสต์
  release.mjs          ทำ zip ตามเวอร์ชัน
  build_stats.py       สร้าง stats.json และ mods.json จากข้อมูล Exiled Exchange 2
  build_items.py       สร้าง items.json
tests/                 เทสต์ทั้งหมด + fixtures/ee2-items.json (ข้อความไอเทมจริง 29 ชิ้น)
dist/                  หน้าเว็บที่ build แล้ว (ไม่อยู่ใน repo)
```

## ขั้นตอนทุกครั้งที่แก้หรือเพิ่มฟีเจอร์ (ทำต่อแบบเดียวกันทุกครั้ง)

1. แก้โค้ดในโมดูลที่เกี่ยวข้อง เพิ่มเทสต์ใน `tests/` (คำใหม่ → `tests/quick.test.ts`, ไอเทม → `tests/item.test.ts`, น้ำหนัก → `tests/best.test.ts`, ชุดตามช่อง → `tests/kits.test.ts`)
2. `npm run check` ต้องผ่านหมด
3. อัปเดตเอกสาร: README (ถ้าความสามารถหรือโครงสร้างเปลี่ยน) และไฟล์ใน `docs/` ที่เกี่ยวข้อง และจดลง `memory/log.md` กับ `memory/index.md`
4. เพิ่มหัวข้อใหม่บนสุดของ `CHANGELOG.md` และเพิ่ม `version` ใน `package.json`
   (แก้เล็ก/แก้บั๊ก: เลขท้าย 2.1.0 → 2.1.1; ฟีเจอร์ใหม่: เลขกลาง → 2.2.0; เปลี่ยนโครงใหญ่: เลขหน้า → 3.0.0)
5. **รอเจ้าของโปรเจกต์อนุมัติก่อน** แล้วค่อย `npm run release` → ได้ `releases/poe2-search-helper-v{version}.zip` แล้ว **เก็บแค่ zip ล่าสุด**: สคริปต์จะบอกรายชื่อ zip เก่าที่ต้องลบ ใช้ `-- --prune` ให้ลบเองได้

6. เผยแพร่ `dist/` ไปที่ host (แผนเว็บของตัวเอง: `docs/web-plan.md`)

ย้อนกลับเวอร์ชันเก่า: ใช้ประวัติ git

## ลิงก์ที่สร้าง (สรุป)

`https://www.pathofexile.com/trade2/search/poe2/{ลีก}?q={JSON}` รายละเอียด → `docs/query.md`
ข้อจำกัด: ลิงก์สั่งเรียงตามผลรวมไม่ได้ (เว็บเรียงตามราคา) บนเว็บเทรดให้กดคำว่า Sum ใต้ไอเทมชิ้นไหนก็ได้

## ที่มาของข้อมูลและความรู้

- รายการสเตตัส ชื่อไอเทม ข้อความม็อด: [Exiled Exchange 2](https://github.com/Kvan7/Exiled-Exchange-2) (ข้อมูลที่ดึงจากเกมและเว็บเทรด)
- คำไทยในเกม: [poe2db.tw/th](https://poe2db.tw/th/Resistances)
- วิธีใช้ผลรวมถ่วงน้ำหนักและสเตตัสที่ควรหาในแต่ละช่อง: ดู `docs/research.md`

## ลิขสิทธิ์
ข้อมูลเกมเป็นของ Grinding Gear Games ส่วนที่มาของไฟล์ข้อมูลและสัญญาอนุญาตอยู่ใน [NOTICE.md](NOTICE.md)
