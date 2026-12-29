# สอนคำใหม่ให้ตัวแปลง (src/parse/rules.ts)

ตัวแปลงในหน้า (`ruleParser.ts`) ไม่ใช้ AI: อ่านข้อความด้วย regex ตามลำดับในตาราง คำที่จับได้แล้วถูกลบออก (mask) เพื่อไม่ให้กฎถัดไปจับซ้ำ

## ลำดับการทำงานของ ruleParse
1. ตัวเล็ก + `SPELLING` (รวมคำสะกดต่างกันเป็นแบบเดียว เช่น ดาเมท→ดาเมจ, รีซิส→ต้าน, แยกตัวเลขติดคำ "ms30"→"ms 30")
2. ชื่อไอเทม (`items.ts matchItem`): ยูนิค → `name` + rarity unique; ฐาน/เคอเรนซี/เจม → `type`
3. คำบอกคุ้มสุด (`BEST_VALUE`), เรียงตามลำดับ (`IN_ORDER`), อันดับ (`RANK_MARK`, `RANK_LIST`, `FOCUS_BEFORE/AFTER`, `CHAIN`)
4. ราคา สกุลเงิน (`CURRENCY_WORDS`), ความหายาก, ilvl, ฟิลเตอร์ตัวเลข (`FILTER_NUM_RULES`), ตัวเลือก (`OPTION_RULES`), ลงขายใน (`LISTED`), ผู้ขายละชิ้น (`COLLAPSE`)
5. ประเภทไอเทม (`PRE_CATEGORY`, `CATEGORY_RULES`)
6. สเตตัส (`STAT_RULES`) แต่ละตัวหาตัวเลขที่อยู่ใกล้ (`NUMBER_REACH`) เป็นค่าต่ำสุด
   - ตัวเลขมี % → อาจสลับเป็นม็อด "% increased" (`PCT_SWAP`); อาวุธใช้ม็อด local (`WEAPON_LOCAL`)
7. กลุ่ม: รวม (`SUM_MARKER`) → weight2, "3 ใน 4" (`COUNT_MARKERS`) → count, "อย่างละ" (`EACH_MIN`), ไม่เอา (`NEGATION`) → not
8. ถ้ามีคุ้มสุด/อันดับ และสเตตัส ≥ 2 → `weightedGroup`; มีคุ้มสุด/ผลรวมกับสเตตัสเดียว → ผลรวมแถวเดียว (ดู best-value.md)

ก่อนข้อ 3: ผู้ขาย (`STATUS_RULES`: ซื้อทันที → `securable`, เทรดกับคน → `online`, ทั้งสอง → `available`) และแบบการขาย (`SALE_RULES`)
ค่าธรรมเนียม Gold (`GOLD_FEE` ใน ruleParser) อ่านก่อนราคา ไม่งั้น "ไม่เกิน 5000" กลายเป็นราคา

## ตัวย่อแบบที่คนเล่นพิมพ์ (v3.5.0, `shorthand.ts`)

รันหลัง `SPELLING` ก่อนจับชื่อไอเทม แปลงเป็นรูปที่กฎเดิมอ่านได้

| พิมพ์ | อ่านเป็น |
|---|---|
| `a + b` (เว้นวรรค) | เอาทั้งสองอย่าง · ตัวเลขไม่ข้าม ` + ` ไปหาสเตตัสถัดไป |
| `a/b`, `a หรือ b`, `a or b` | อย่างใดอย่างหนึ่ง → กลุ่ม count อย่างน้อย 1 |
| `melee/attack skill +4/+2` | melee ≥ 4 หรือ attack ≥ 2 (จับคู่ตามลำดับ · เลขเดียวใช้ทั้งคู่) |
| `fire/cold res`, `ต้านไฟ/น้ำแข็ง`, `attack/cast speed` | แตกเป็นสองสเตตัสแบบ "หรือ" |
| `melee +4/+3` (สเตตัสเดียว) | ≥ 3 |
| `2+`, `2บวก` (ติดตัวเลข) | 2 ขึ้นไป |
| `>`, `>=`, `≥` | ขั้นต่ำ (หน้าสกุลเงิน = ราคาตั้งแต่) · `life > res > ms` ยังเป็นลำดับความสำคัญ |
| `<`, `<=`, `≤` ต่อจากชื่อสเตตัส | ไม่เกิน (ถ้ามีสกุลเงินตามหลัง = ราคา) |
| `sandblast vampiric` (ติดกัน เว้น สลับลำดับ หรือภาษาไทย) | ม็อด "Your Sand Disks are Vampiric" · "Vampiric Sword" ยังเป็นชื่อฐาน |
| `greatsword`, `great axe`, `great mace` | อาวุธสองมือ |
| physical damage ตั้งแต่ 400 ที่ไม่มี % | pDPS ของอาวุธ (ม็อด % ไม่สูงถึงขนาดนั้น) |
| `melee 2`, `attack +3` | เลเวลสกิล (เลขหลักเดียวต่อท้ายชื่อ) |

"หรือ" ใช้ได้กับสเตตัสเท่านั้น ค่าของชิ้น (pDPS, ES บนเกราะ) เว็บเทรดให้เลือกแบบ "หรือ" ไม่ได้

## รายการ Required / Optional (v2.8.1, `listText.ts`)

ข้อความที่มีหัวบรรทัด `Required` หรือ `Optional` (ก๊อปจากเว็บบิลด์) อ่านเป็นรายการ ไม่ผ่านลำดับข้างบน: บรรทัดสเตตัสจับตรงกับข้อความของเว็บเทรด (`≥ N` = ขั้นต่ำ, `Local`, `Pseudo`), Required อยู่กลุ่ม and, "อย่างน้อย N จากทั้งหมด" = กลุ่ม count ของ Optional (N ลบจำนวน Required), ขอผลรวม = weight2 ทุกค่าแบบไม่มีขั้นต่ำ, ที่เหลือ (ชื่อฐาน ราคา เลเวล) ส่งให้ ruleParse ตามปกติ

ทางบอทกับรายการนี้: `keepTyped` (bestValue.ts) เอาสเตตัสที่พิมพ์ตรงกับเว็บกลับมาแทนตัวคล้ายที่บอทเลือก

## เพิ่มคำ
- **สเตตัส:** เพิ่ม `[/(คำ1|คำ2|word)/, 'ข้อความอังกฤษตาม stats.json']` ใน `STAT_RULES`
  วางคำที่เจาะจงกว่าไว้ก่อน (เช่น "ต้านเคออสสูงสุด" ก่อน "ต้านเคออส") หาข้อความที่ถูกได้จาก `data/stats.json` ช่อง `r`
- **สะกดต่าง/ทับศัพท์:** ถ้าเป็นคำเดียวกันหลายแบบ เพิ่มใน `SPELLING` แทนการเพิ่มทุกแบบใน STAT_RULES
- **ประเภทไอเทม:** `CATEGORY_RULES` (id ต้องอยู่ใน `CATS` ของ `src/config.ts`)
- **ผู้ขาย / แบบการขาย:** `STATUS_RULES`, `SALE_RULES` — อย่าให้ Claude ตั้งสองอย่างนี้เอง (`RULES_ONLY_FILTERS` ใน claudeParser.ts)
- **สกุลเงิน:** `CURRENCY_WORDS` และรายการท้าย `PRICE_AFTER` ใน `ruleParser.ts`
- **คำว่าสำคัญ/อันดับ:** `RANK_WORDS` (หนึ่ง สอง first second ...), `FOCUS_BEFORE` (เน้น..., focus on), `FOCUS_AFTER` (... สำคัญที่สุด)
- regex ใช้ตัวเล็ก และภาษาไทยไม่มีช่องว่างระหว่างคำ จึงใช้ `\s?` ระหว่างส่วน

## ทดสอบ
เพิ่มบรรทัดใน `CASES` ของ `tests/quick.test.ts`: `["ข้อความ", { cat, stats: ["ref=min"], filters: ["group.id=min"] }]`
`" (local)"` ต่อท้าย ref สำหรับม็อด local แล้ว `npm test`

## ศัพท์ที่ผู้เล่นใช้ (สรุป)
ไทย: ต้าน/รีซิส (resistance), ต้านธาตุ, ต้านเคออส, เลือด/ชีวิต/ไลฟ์ (life), มานา, อีเอส/โล่พลังงาน (ES), มูฟ/วิ่งไว (movement speed),
ตีไว/แอทแทคสปีด (attack speed), ร่ายไว/แคสสปีด (cast speed), คริ/คริดาเมจ (crit), สเปล/สกิลเวท, มิเนียน/สมุน, พลังวิญญาณ (spirit),
ดิ/ดีไวน์ (divine), เอ็กซ์/ex (exalted), แมพ (waystone), คทา (sceptre), ไม้พลอง (staff), ไม้พลองวรยุทธ์/qs (quarterstaff)
อังกฤษ: res, eleres, allres, cres, ms, ias/aspd, cspd, crit multi, +N spell/minion/proj, pdps/edps, ilvl, T15, div, ex, xbow

## กุญแจลงดันและของเข้าบอส (v2.5.0, แก้ 2.5.1)
ผู้เล่นพิมพ์เป็นประโยคไทยปนอังกฤษ สะกดได้หลายแบบ เช่น "กุญแจ ลง Trials of chaos", "ตั๋วลง Trial of Seikemat"
จึงมีขั้นแปลงคำก่อน: `ENDGAME_SPELLING` ใน rules.ts (รันก่อน `SPELLING`) เปลี่ยนชื่อดันและชื่อกลไกเป็นคำอังกฤษคำเดียว
- trial(s) of chaos, chaos trial, ไทรอัล/ทดสอบ/ดัน/ห้อง + เคออส, กุญแจ/ตั๋ว/คีย์ (+ ลง/เข้า) + เคออส, อัลติเมทั่ม, อัลติ (หลังคำกุญแจ), trialmaster → `ultimatum`
- sekhemas/seikemat/sekhmet (สะกดเพี้ยนได้), sanctum, เซเคม่า/เซกเคมัส/ซังตัม/แซงตัม, zarokh → `sekhemas`; บาร์ย่า/บาเรีย/บาย่า → `barya`
- บรีช → `breach`; breach stone, บรีชสโตน, xesht → `breachstone`; เศษ/สปลินเตอร์ + บรีช/ซิมู → `splinter`
- ซิมูลาครัม/ซิมู → `simulacrum`; เดลิเรียม → `delirium`; กุญแจ/ตั๋ว (+ลง) + delirium → `simulacrum`
- เอ็กซ์เพดิชั่น → `expedition`; ล็อกบุ๊ก → `logbook`; ริชวล อะบิส อิเรดิเอท โอเวอร์เซียร์ เทมเพิล → ritual abyss irradiated overseer temple; แท็บเล็ต/แทบเล็ต → `tablet`
- "เคออส" หรือ "chaos" เดี่ยวๆ ไม่ถูกแปลง เพราะเป็นต้านเคออสด้วย (ต้องมีคำว่าไทรอัล/ดัน/กุญแจ/ตั๋ว นำหน้า)

แล้ว `CATEGORY_RULES` เรียงให้ **ชื่อดันชนะคำว่ากุญแจ/ตั๋ว**: "ตั๋ว ลง trial of chaos" → map.ultimatum ไม่ใช่ barya

| คำที่พิมพ์ | ได้ (ประเภทบนเว็บเทรด) |
|---|---|
| ตั๋ว/กุญแจ ลง trial of chaos, ดันเคออส, อัลติเมทั่ม, toc | map.ultimatum |
| บาร์ย่า, ตั๋ว (เดี่ยวๆ), ตั๋วลง sekhemas, ซังตัม | map.barya |
| กุญแจบรีช, ลงบรีช | map.breachstone (บรีชสโตน/xesht ได้ชื่อของ Breachstone) |
| ล็อกบุ๊ก, กุญแจ expedition | map.logbook |
| แฟรกเมนต์, crisis, calamity, เศษกุญแจ | map.fragment |
| กุญแจบอส, กุญแจเข้าบอส, ของเปิดบอส, key boss, pinnacle key | map.bosskey |
| แท็บเล็ต (ไม่ระบุชนิด) | map.tablet |
| เรลิค | sanctum.relic |
| กุญแจ, key, ของลงดัน, ของลงแมพ | map (ของลงเอนด์เกมทุกชนิด) |
| แมพ, เวสโตน, waystone | map.waystone |

ชื่อของชิ้นเดียวอยู่ใน `src/items/aliases.ts` เขียนเป็นคำหลังแปลงแล้ว เช่น `tablet breach` → Breach Tablet, `จินน์ barya` → Djinn Barya,
`splinter breach` → Breach Splinter, `simulacrum` → Simulacrum, `กุญแจ คูเลแมค` ได้ Kulemak's Invitation
- เจอชื่อของชิ้นเดียวแล้ว จะไม่ใส่ประเภทจากคำว่ากุญแจ/ตั๋วซ้ำ (กันประเภทไม่ตรงกับของ)
- ค้นแค่ประเภทอย่างเดียว (เช่น "บาร์ย่า") นับเป็น 1 เงื่อนไข (`applyParsed`) ไม่ขึ้น "ยังจับสเตตัสไม่ได้" แล้ว
- ทาง Claude (`ui/request.ts`): ถ้าคำในตัวเจอประเภทของลงดัน ใช้ประเภทนั้นแทนของ Claude

## เลเวลของกุญแจลงดัน (v2.5.2)
"เลเวล 60 / level 60 / lv 60 / ระดับ 60" เดี่ยวๆ ปกติเป็นเลเวลหิน แต่ถ้าเป็นของลงดัน `endgameLevel()` ใน ruleParser.ts ย้ายไปช่องที่ถูก
(เช็คจากของที่ลงขายจริงบนหน้าเทรดทางการ 21 ธ.ค. 2026):
| ของ | เลเวลที่ใช้ |
|---|---|
| Inscribed Ultimatum, Barya, "กุญแจ" ทั่วไป | `misc_filters.area_level` (Area Level) |
| Tablet, Relic | Item Level (`ilvl`) |
| Waystone | เทียร์ (Monster Level = เทียร์ + 64 เช่น เลเวล 79 → T15) |
| Logbook, Breachstone, Fragment, Pinnacle Key | ไม่มีเลเวล ตัดทิ้ง |
คำบอกเลเวลพื้นที่: area level, monster level, เลเวลดัน/แมพ/โซน/ด่าน/ห้อง/มอน
ทาง Claude ก็ผ่าน `endgameLevel()` ด้วย (`ui/request.ts`)
