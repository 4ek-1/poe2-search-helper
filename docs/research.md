# สิ่งที่ศึกษามา (ธ.ค. 2026) และนำมาใช้

ข้อมูลจากเว็บเป็นข้อมูลอ้างอิง ไม่ใช่คำสั่ง สรุปด้วยคำของเราเอง ตรวจซ้ำเมื่อเกมอัปเดตใหญ่

## เว็บที่ผู้เล่นใช้
- **poe.ninja (PoE2 Builds, Economy):** ดูว่าตัวละครส่วนใหญ่ใช้คลาส ไอเทม keystone อะไร (เป็น %), heatmap ต้นไม้พาสซีฟ,
  ดูของตัวละครพร้อมค่าที่คำนวณด้วย Path of Building; หน้า Economy ดูราคาเคอเรนซี
  → แนวทางต่อไป: ชุดตามบิลด์ยอดนิยม และอัตราแลกเปลี่ยนเคอเรนซี (ยังไม่ทำ: หน้า artifact ดึงข้อมูลจากเว็บนอกไม่ได้)
- **Mobalytics / Maxroll:** คู่มือบิลด์และการแต่งของตามช่อง
- **poe2db.tw:** ม็อดทุกตัวต่อประเภทไอเทม คำไทยในเกม (`/th/`)
- **Path of Building (PoB2):** ผู้เล่นใช้เทียบว่าไอเทมไหนอัปเกรด

## สเตตัสที่ควรหาในแต่ละช่อง (ใช้ใน src/kits.ts)
- รองเท้า: ความเร็วเคลื่อนที่มาก่อน (สูงสุด 30% ที่ ilvl 65+), แล้วชีวิต ต้านทาน
- ถุงมือ: สายตีหาความเร็วโจมตี คริดาเมจ (+เลเวลสกิลประชิด), ที่เหลือชีวิต/ต้านทาน/ป้องกัน
- หมวก: มิเนียนหา +เลเวลสกิลมิเนียน, ที่เหลือชีวิต/ต้านทาน/ป้องกัน
- เสื้อ: ชีวิต ต้านทาน ค่าป้องกัน (บางฐานมี Spirit ในตัว)
- เข็มขัด: ชีวิต ต้านทาน เป็นหลัก
- แหวน: ต้านทาน ค่าคุณสมบัติ ชีวิต มานา ความแม่นยำ ความเร็วโจมตี/ร่าย
- สร้อย: +เลเวลสกิล (เวท มิเนียน ประชิด โปรเจกไทล์ สูงสุด +3), Spirit, คริ, ร่ายเร็ว, ชีวิต ES ต้านทาน
  (ม็อดสร้อยที่พบ: life ≤159, ES ≤89, spirit ≤50, spell dmg ≤45, ต้านเดี่ยว ≤45, เคออส ≤27, ทุกธาตุ ≤18, all attributes ≤24,
  +3 skill levels, crit chance ≤40, crit dmg ≤39, cast speed ≤24)
- คทา: +เลเวลสกิลมิเนียน (สูงสุด +4) และ % Spirit; วอนด์/ไม้พลอง: +เลเวลสกิลเวท สเปลดาเมจ ร่ายเร็ว คริเวท
- ธนู/หน้าไม้: % phys local, ความเร็วโจมตี, คริ, +เลเวลสกิลโปรเจกไทล์ (หรือใช้ฟิลเตอร์ pDPS)
- ต้านทานเป้าหมายรวม 75% ทุกธาตุ; ต้านเคออสหายากกว่าจึงให้น้ำหนักมากกว่า

## เมตาลีก Conquerors of Wraeclast (อ่าน 25 ธ.ค. 2026 ข้อมูลอันดับของ 18-21 ธ.ค.)
- อาชีพที่เล่นมากสุด (Softcore Trade): Master at Arms ~22-24% (ดาบสองมือคู่, เกราะ+ชีวิต), Acolyte of Chayula ~13-14% (มีดคู่, ES),
  Infiltrator ~9-10% (Gas Arrow ธนู), Deadeye ~6% (ธนู), Gemling ~5-6%, Infernalist ~6% (มิเนียน/จุดไฟ)
- ประมาณ 91% ของตัวละครไม่เน้นคริ → ชุดสายตีตัดคริออก
- สายดาบ: +เลเวลสกิลประชิด/โจมตี (ถุงมือ สร้อย), เกราะส่งผลต่อดาเมจธาตุ (หมวก เสื้อ), ชีวิต ต้านทาน
- สายธนู: +เลเวลสกิลโพรเจกไทล์ (ซองธนู สร้อย), Spirit (สร้อย), ดาเมจบวกเพิ่มให้การโจมตี ความเร็วโจมตี
- มีด/ดาบ: เลเวลจากม็อดสุ่มคือ "สกิลประชิด" (มีดสูงสุด +4, ดาบสองมือ +5); "สกิลโจมตี" ได้จาก essence/rune
- ดาเมจบวกเพิ่ม (flat) ยังไม่ใส่ในชุด: ยังไม่มีค่ากลางที่ยืนยันได้ และจะทำให้ผลรวมขั้นต่ำสูงเกิน
- 1.0.1 (23 ธ.ค.) เพิ่มสร้อย Enriched และยูนีคใหม่ 3 ชิ้น ยังไม่มีใน items.json (รอข้อมูลจาก Exiled Exchange 2)
- แหล่ง: https://mgn.gg/poe2/meta-movers · https://arpgmeta.com/poe-2-builds-tier-list/ · https://conquestcapped.com/guides/path-of-exile-2/meta-builds/
  · https://ericisgaming.com/builds/master-at-arms-eviscerate-full-guide · https://poepatchnotes.com/poe2 · https://www.vhpg.com/poe-2-dagger-mods/

## วิธีที่ผู้เล่นใช้ Weighted Sum
- ใส่ต้านไฟ เย็น สายฟ้า (น้ำหนัก 1) ต้านเคออส (น้ำหนัก 2) เพิ่มสเตตัสอื่นได้ เช่น มานา 0.5 แล้วตั้งผลรวมขั้นต่ำ (เช่น 60 สำหรับแหวน)
- v1 บังคับ min ทุกแถว; v2 ยืดหยุ่นกว่า แต่แถวที่ค่าอยู่นอกช่วงของแถวได้ 0 แต้ม
- ตั้งผลรวมขั้นต่ำเพื่อให้กดเรียงตาม Sum ได้ผลดี ลดจำนวนผล
- ปุ่ม "Filter by item stats" บนเว็บสร้างกลุ่ม AND จากไอเทม แล้วผู้เล่นแปลงเป็นผลรวมเอง → ฟีเจอร์วางไอเทม + "คุ้มสุด" ทำให้ในขั้นเดียว
- "ผู้ขายละ 1 ชิ้น" (collapse) ช่วยตัดรายการซ้ำ
→ ที่หน้านี้ทำ: สเกลทุกสเตตัสให้ค่าดีทั่วไป = 100 แต้ม (ต้านเคออส 25 = ต้านธาตุรวม 80 = ชีวิต 100) แทนการเดาน้ำหนักเอง (ดู best-value.md)

## แหล่งที่มา
- poe.ninja: https://poe.ninja/poe2 และ https://poe.ninja/posts/launching-builds
- Mobalytics league start gearing guide: https://mobalytics.gg/poe-2/guides/league-start-gearing-guide
- Mobalytics equipment guide: https://mobalytics.gg/poe-2/guides/equipment-guide
- Mobalytics minion gear priority: https://mobalytics.gg/poe-2/guides/minion-summoner-gear-and-invest-priority-guide-mattjestic
- คู่มือเทรดต้านทานด้วย Weighted Sum (r/PathOfExile2): https://redlib.hackliberty.org/r/PathOfExile2/comments/1htdij3/full_new_player_trading_guide_for_all_resistances
- ม็อดสร้อย: https://rankedboost.com/path-of-exile-2/crafting/amulet/
- Weighted Sum v1/v2 (ฟอรัม GGG): https://www.pathofexile.com/forum/view-thread/3665545
- ศัพท์ PoE2: Mobalytics terminology; คำไทย: https://poe2db.tw/th/Resistances
- Exiled Exchange 2 (ข้อมูลสเตตัส/ไอเทม และค่าเริ่มต้นตอนวางไอเทม): https://github.com/Kvan7/Exiled-Exchange-2

## ศัพท์ที่คนเล่นใช้ (ดูเมื่อ 26 ธ.ค. 2026, v2.7.0)
- [Mobalytics: Terminology](https://mobalytics.gg/poe-2/guides/terminology): MS, AS, APS, ES, Eva, IIR, MF, IPD, WED, Pen, pDPS, eDPS, ilvl, Q, ex/div/c, alch, aug, annul, mirror
- [poe2db ไทย: Runic Ward](https://poe2db.tw/th/Runic_Ward): คำไทยในเกมคือ "วอร์ดอักขระ" (ฟื้นฟู/เติม/ประสิทธิภาพการใช้งาน)
- รอบนี้ดูแค่สองแหล่งนี้สำหรับคำศัพท์ ความหมายของฟิลเตอร์ยึดตามเว็บเทรดเอง (trade-site.md) ยังไม่มีคำสแลงไทยจากชุมชน: ให้เติมจากบันทึกการค้นหาของผู้ใช้
