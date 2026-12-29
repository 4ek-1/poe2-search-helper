<p align="center">
  <a href="https://poe2-search-helper.pages.dev"><picture>
    <source media="(max-width: 600px)" srcset="docs/readme/banner-phone.png">
    <img src="docs/readme/banner.png" width="100%" alt="ตัวช่วยตั้งค่าค้นหาเทรด PoE2 (PoE2 trade search helper) พิมพ์ไทยได้ เปิดเว็บเทรดให้เลย">
  </picture></a>
</p>

<p align="center">
  <b>พิมพ์ว่าอยากได้ไอเทมแบบไหน แล้วเปิดเว็บเทรด Path of Exile 2 ที่ตั้งฟิลเตอร์ไว้ให้แล้ว</b><br>
  ทำมาให้ใช้บนมือถือ เปิดบนคอมก็ได้ ไม่ต้องสมัคร ไม่ต้องติดตั้ง
</p>

<p align="center">
  <a href="https://poe2-search-helper.pages.dev"><img src="docs/readme/btn-open.png" height="40" alt="เปิดเว็บ"></a>
  <a href="CHANGELOG.md"><img src="docs/readme/btn-new.png" height="40" alt="มีอะไรใหม่"></a>
  <a href="#dev"><img src="docs/readme/btn-dev.png" height="40" alt="รับงานต่อ"></a>
</p>

> [!NOTE]
> **สร้างลิงก์ค้นหาบนเว็บเทรดเท่านั้น ไม่เล่นแทน ไม่ซื้อขายแทน ไม่แตะตัวเกม**<br>
> ไม่เกี่ยวข้องและไม่ได้รับการรับรองจาก Grinding Gear Games<br>
> This product isn't affiliated with or endorsed by Grinding Gear Games in any way. It only builds trade-site search links. It doesn't play, buy or sell for you, or touch the game.

<p align="center">
  <picture>
    <source media="(max-width: 600px)" srcset="docs/readme/phones-small.png">
    <img src="docs/readme/phones.png" width="100%" alt="ภาพจากเว็บจริง 4 หน้า: เลือกวิธีค้นหา, พิมพ์หาไอเทม, ดูเงื่อนไขก่อนเปิด, เลือกจากช่องไอเทม">
  </picture>
</p>

## <img src="docs/readme/ico-how.png" width="32" align="top" alt=""> วิธีใช้

1. เปิด **[poe2-search-helper.pages.dev](https://poe2-search-helper.pages.dev)** แล้วเลือกวิธีค้นหา
2. พิมพ์สิ่งที่อยากได้ หรือก๊อปไอเทมในเกมด้วย `Ctrl+C` แล้ววาง
3. ดูเงื่อนไขที่ได้ แก้ได้ทุกตัว แล้วกด **เปิดเว็บเทรด**

| พิมพ์แบบนี้ | ได้แบบนี้ |
|---|---|
| `รองเท้า ความเร็วเคลื่อนที่ 30 ชีวิต 80 ต้านทาน 60` | รองเท้า · ความเร็ว 30%+ · ชีวิต 80+ · ต้านทานรวม 60%+ |
| `แหวน คุ้มสุด ชีวิต ต้านธาตุ ต้านเคออส ไม่เกิน 10 ex` | แหวนที่ผลรวมค่าพวกนี้สูง · ราคาไม่เกิน 10 Exalted |
| `จินน์บาร์ย่า ไม่เกิน 2 ex ลงขายใน 1 วัน` | Djinn Barya · ลงขายภายใน 1 วัน · ไม่เกิน 2 Exalted |
| `amulet +3 minion skills, 50 spirit, under 2 divine` | สร้อยคอ · สกิลมิเนียน 3+ · พลังวิญญาณ 50+ · ไม่เกิน 2 Divine |

<p align="center"><img src="docs/readme/divider.png" width="216" alt=""></p>

## <img src="docs/readme/ico-can.png" width="32" align="top" alt=""> ทำอะไรได้

- **พิมพ์ภาษาคน:** ไทย อังกฤษ คำย่อ คำทับศัพท์ และคำที่พิมพ์ผิดบ่อย เช่น `มูฟ 30` `allres` `ias` ([คำที่รู้จัก](docs/parser-rules.md))
- **วางไอเทมจากเกม:** เลือกค่าสำคัญให้สูงสุด 5 ตัว ตั้งขั้นต่ำที่ 90% ของชิ้นนั้น ([วิธีอ่าน](docs/item-paste.md))
- **หาของคุ้มสุด:** พิมพ์ `คุ้มสุด` หรือ `อันดับ 1 2 3` แล้วเว็บคิดคะแนนรวมให้ ([วิธีคิด](docs/best-value.md))
- **เริ่มจากช่องไอเทม:** เลือกสไตล์บิลด์ 6 แบบ แล้วกดช่องที่อยากหา มี 17 ช่อง ([ชุดทั้งหมด](docs/kits.md))
- **กุญแจและของลงดัน:** บาร์ย่า อัลติเมทั่ม บรีชสโตน แท็บเล็ต เรลิค และอีกหลายอย่าง ([รายชื่อ](docs/parser-rules.md))
- **แก้ละเอียดเอง:** เพิ่มสเตตัสเป็นกลุ่ม และตั้งฟิลเตอร์ราคา เลเวล DPS ผู้ขาย ลีก ได้ครบในแท็บด้านล่าง

<p align="center"><img src="docs/readme/divider.png" width="216" alt=""></p>

## <img src="docs/readme/ico-know.png" width="32" align="top" alt=""> ควรรู้

- **เรียงตามผลรวม:** ลิงก์สั่งเรียงให้ไม่ได้ บนเว็บเทรดให้กดคำว่า **Sum** ใต้ไอเทมชิ้นไหนก็ได้
- **ข้อมูลที่เก็บ:** เว็บจดคำที่ค้น เงื่อนไขที่ได้ และคำตอบว่าเจอไหม ไว้ปรับปรุงตัวช่วย ปิดได้ตั้งแต่เข้าครั้งแรกหรือในแท็บตั้งค่า ([เก็บอะไร เก็บยังไง](docs/web.md))
- **เจอที่ผิดหรืออยากได้อะไรเพิ่ม:** ส่งข้อความได้ในแท็บ **ตั้งค่า** ของเว็บ

<p align="center"><img src="docs/readme/divider.png" width="216" alt=""></p>

<a id="dev"></a>

## <img src="docs/readme/ico-dev.png" width="32" align="top" alt=""> สำหรับคนหรือ AI ที่รับงานต่อ

In short: Thai or English text, or an item copied in game, becomes a `trade2` search link. TypeScript and esbuild, no framework, no runtime dependencies. **AI agents: start with [AGENTS.md](AGENTS.md).**

| อยากรู้ | อ่าน |
|---|---|
| กฎการทำงาน และเรื่องที่พลาดง่าย | [AGENTS.md](AGENTS.md) |
| ตอนนี้ถึงไหน ทำอะไรไปแล้ว | [memory/index.md](memory/index.md) |
| แต่ละรุ่นเปลี่ยนอะไร | [CHANGELOG.md](CHANGELOG.md) |
| คู่มือแต่ละส่วน | [docs/](docs/README.md) |
| เว็บบน Cloudflare และบันทึกการค้นหา | [docs/web.md](docs/web.md) |
| ภาพในหน้านี้ทำยังไง | [docs/readme/](docs/readme/README.md) |

<details>
<summary><b>รันในเครื่อง</b></summary>

ต้องมี Node.js 22 ขึ้นไป (Python 3 ใช้เฉพาะตอนสร้างข้อมูลหรือภาพใหม่)

```
npm install
npm run check        # typecheck + เทสต์ทั้งหมด + build รันก่อนส่งงานทุกครั้ง
npm run build        # สร้างหน้าเว็บลง dist/
npm run watch        # build ใหม่อัตโนมัติ
npm test             # เทสต์อย่างเดียว
```

ดูหน้าในเครื่อง: `python3 -m http.server -d dist` แล้วเปิด http://localhost:8000 (เปิดไฟล์ตรงๆ ไม่ได้ เพราะหน้าโหลดไฟล์ JSON)

</details>

<details>
<summary><b>โครงสร้างไฟล์</b></summary>

```
src/
  main.ts              จุดเริ่ม ผูกทุกส่วนเข้าด้วยกัน
  config.ts            ลีก ประเภทไอเทม ตัวอย่างคำค้น              (แก้บ่อย)
  presets.ts, kits.ts  ชุดสำเร็จรูป และชุดตามช่องไอเทม × สไตล์บิลด์
  types.ts, state.ts   ชนิดข้อมูลกลาง และสถานะของหน้า
  log.ts               บันทึกการค้นหา
  items/               ชื่อยูนิค ฐาน เคอเรนซี เจม และชื่อไทยของกุญแจ
  stats/               รายการสเตตัสและการค้นหาสเตตัส
  parse/
    rules.ts           คำ → สเตตัส ประเภท ราคา ฟิลเตอร์          (สอนคำใหม่ที่นี่)
    ruleParser.ts      ตัวแปลงข้อความ
    listText.ts        อ่านรายการแบบ Required / Optional
    bestValue.ts       ผลรวมถ่วงน้ำหนัก (คุ้มสุด อันดับ)
    itemText.ts        อ่านข้อความไอเทมจากเกม
    paste.ts           รวมไอเทมที่วางกับคำที่พิมพ์ต่อท้าย
    siteFix.ts         เปลี่ยนสเตตัสที่ไอเทมชนิดนั้นไม่มี เป็นตัวที่มีจริง
    claudeParser.ts    ให้ Claude อ่านคำขอ (เฉพาะหน้าบน claude.ai)
    apply.ts           ใส่ผลที่แปลงได้ลงสถานะ
  trade/               JSON ค้นหา ลิงก์ trade2 และฟิลเตอร์
  ui/                  หนึ่งไฟล์ต่อส่วนของหน้า
  web/                 ฝั่งเว็บ: Worker ตาราง D1 ตัวส่งบันทึก
  page.html, styles.css, theme.css, assets/     โครงหน้า ขนาด ธีม 8 บิต ฟอนต์
data/                  สเตตัส 2,750 รายการ ชื่อไอเทม ข้อความม็อด (สร้างจากสคริปต์ อย่าแก้มือ)
scripts/               build เทสต์ สร้างข้อมูล ภาพพิกเซล (art/) ภาพหน้านี้ (readme/)
tests/                 เทสต์ และข้อความไอเทมตัวอย่าง 29 ชิ้น
docs/                  คู่มือแยกส่วน
memory/                ความจำของโปรเจกต์: ถึงไหน ทำอะไรไป ตัดสินใจอะไร
.agents/skills/        วิธีจดความจำ
```

</details>

<details>
<summary><b>ขั้นตอนทุกครั้งที่แก้</b></summary>

1. แก้โค้ด แล้วเพิ่มเทสต์ใน `tests/` (คำใหม่ → `quick.test.ts`, ไอเทม → `item.test.ts`, น้ำหนัก → `best.test.ts`, ชุดตามช่อง → `kits.test.ts`)
2. `npm run check` ต้องผ่านหมด
3. อัปเดต README และไฟล์ใน `docs/` ที่เกี่ยวข้อง แล้วจดลง `memory/log.md` กับ `memory/index.md`
4. เพิ่มหัวข้อบนสุดของ `CHANGELOG.md` และเพิ่ม `version` ใน `package.json` (แก้บั๊ก 2.1.0 → 2.1.1, ฟีเจอร์ → 2.2.0, เปลี่ยนโครงใหญ่ → 3.0.0)
5. **ให้เจ้าของโปรเจกต์กดรับก่อน** แล้วค่อย push ขึ้น `main` เพราะเว็บจะอัปเดตทันที
6. ถ้าหน้าตาเว็บเปลี่ยน ทำภาพใน README ใหม่ ([docs/readme/](docs/readme/README.md))

รุ่นเก่าดูและย้อนกลับได้จากประวัติ git

</details>

<details>
<summary><b>ลิงก์ที่สร้าง และที่มาของข้อมูล</b></summary>

- รูปแบบลิงก์: `https://www.pathofexile.com/trade2/search/poe2/{ลีก}?q={JSON}` รายละเอียดใน [docs/query.md](docs/query.md)
- สเตตัส ชื่อไอเทม ข้อความม็อด: [Exiled Exchange 2](https://github.com/Kvan7/Exiled-Exchange-2)
- คำไทยในเกม: [poe2db.tw/th](https://poe2db.tw/th/Resistances)
- ค่าที่ควรหาในแต่ละช่อง และวิธีใช้ผลรวม: [docs/research.md](docs/research.md)

</details>

## ลิขสิทธิ์

ข้อมูลและชื่อในเกมเป็นของ Grinding Gear Games ที่มาของไฟล์ข้อมูลและสัญญาอนุญาตอยู่ใน [NOTICE.md](NOTICE.md) ภาพพิกเซลในหน้านี้และในเว็บวาดขึ้นเองทั้งหมด ไม่ได้ใช้โลโก้หรือภาพของเกม
