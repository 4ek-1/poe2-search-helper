# เวอร์ชัน CHANGELOG และการเผยแพร่

ไม่ทำไฟล์ zip แล้ว (ตั้งแต่ 27 ธ.ค. 2026): รุ่นเก่าอยู่ในประวัติ git บน GitHub

1. `version` ใน package.json ตาม semver: แก้บั๊ก/คำ → patch (2.1.0→2.1.1), ฟีเจอร์ → minor (→2.2.0), เปลี่ยนโครงใหญ่ → major
2. เพิ่มหัวข้อบนสุดของ CHANGELOG.md: `## x.y.z — YYYY-MM-DD` แยก ฟีเจอร์ใหม่ / แก้ไข / หน้าตา / เอกสาร / เทสต์
3. `npm run check` แล้วจดรอบงานลง `memory/log.md` และอัปเดต `memory/index.md`
4. ให้เจ้าของลองและกดรับก่อน
5. commit แล้ว push ขึ้น `main` เว็บอัปเดตเองทันที (docs/web.md)

ย้อนกลับ: ใช้ประวัติ git (`git log`, `git revert`)
