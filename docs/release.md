> ทำ zip หลังเจ้าของโปรเจกต์อนุมัติเท่านั้น

# เวอร์ชัน CHANGELOG zip และการเผยแพร่

1. `version` ใน package.json ตาม semver: แก้บั๊ก/คำ → patch (2.1.0→2.1.1), ฟีเจอร์ → minor (→2.2.0), เปลี่ยนโครงใหญ่ → major
2. เพิ่มหัวข้อบนสุดของ CHANGELOG.md: `## x.y.z — YYYY-MM-DD` แยก ฟีเจอร์ใหม่ / แก้ไข / หน้าตา / เอกสาร / เทสต์
3. `npm run check` แล้วจดรอบงานลง `memory/log.md` และอัปเดต `memory/index.md` (หลังเจ้าของรับงาน อัปเดตอีกครั้ง)
4. `npm run release` → `releases/poe2-search-helper-v{version}.zip` (ทั้งโปรเจกต์ ยกเว้น node_modules, .test-out, releases)
   ใส่ `RELEASE_DIR=...` เพื่อเก็บที่อื่น สคริปต์ไม่ยอมทับไฟล์เดิม (ต้องเพิ่มเวอร์ชันก่อน หรือใส่ `--force`)
5. เผยแพร่โฟลเดอร์ `dist/` (index.html + stats.json + items.json + mods.json) ไปที่ host เดิม

เก็บแค่ zip ล่าสุดก็พอ: `npm run release -- --prune` ลบ zip เก่าให้
ย้อนกลับ: ใช้ประวัติ git
