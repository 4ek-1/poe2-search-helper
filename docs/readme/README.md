# ภาพในหน้า README

ทุกภาพสร้างจากสคริปต์ จึงทำใหม่ได้เมื่อหน้าตาเว็บเปลี่ยน อย่าแก้มือ

| ไฟล์ | คืออะไร |
|---|---|
| `banner.png` | แบนเนอร์แนวกว้าง ภาพขยับ (APNG 6 วินาที วนต่อเนื่อง) |
| `banner-phone.png` | แบนเนอร์แนวตั้ง GitHub เลือกให้เองเมื่อจอกว้างไม่เกิน 600px |
| `computer.png` | เว็บจริงบนจอคอม 16:9 ในกรอบเบราว์เซอร์ที่วาดเอง |
| `phones.png`, `phones-small.png` | หน้าจอจริง 4 หน้า แบบแถวเดียว และแบบ 2×2 สำหรับมือถือ คำบรรยายสองภาษา |
| `computer-en.png`, `phones-en.png`, `phones-small-en.png` | ชุดเดียวกันตอนหน้าเว็บเป็น English ใช้ในครึ่งอังกฤษของ README หน้าแรกของชุดคือที่สลับภาษาในตั้งค่า |
| `social-preview.png` | ภาพที่ขึ้นตอนแชร์ลิงก์รีโป 1280×640 ไม่เกิน 1 MB ต้องอัปโหลดเองที่ Settings → General → Social preview การ push ไม่ได้เปลี่ยนให้ |
| `btn-*.png` (`-en` = ปุ่มฝั่งอังกฤษ), `ico-*.png`, `divider.png` | ปุ่ม ไอคอนหัวข้อ เส้นคั่น |

## ทำใหม่
ต้องมี Python 3 กับ Pillow และ numpy และเตรียมโฟลเดอร์ชั่วคราว (เบราว์เซอร์ + ฟอนต์ไทย) ตาม [../visual-check.md](../visual-check.md) ก่อน

```
npm run build
REPO=$PWD bash scripts/visual/prep.sh
node scripts/readme/make.mjs             # ทั้งหมด
node scripts/readme/make.mjs banner      # เฉพาะชิ้น: screens banner banner-phone phones social bits
STILL=1 node scripts/readme/make.mjs     # แบนเนอร์นิ่ง ไว้ลองจัดวางเร็วๆ
```

## กฎ
- คำค้นในภาพใช้จาก `EXAMPLES` และ `EXAMPLES_EN` ใน `src/config.ts` เท่านั้น ห้ามใช้คำที่มีคนพิมพ์จริง · สคริปต์กด "ไม่ส่งข้อมูล" ก่อนถ่าย จึงไม่มีคำค้นทดสอบไปลงบันทึก
- แบนเนอร์และภาพแชร์ลิงก์ต้องเห็นทั้งจอคอมและมือถือ · มือถือต้องเห็นเต็มเครื่อง ไม่ถูกขอบตัด
- README มีสองภาษา ไทยก่อนแล้วอังกฤษ แก้ฝั่งหนึ่งต้องแก้อีกฝั่งด้วย
- วาดเองทั้งหมด (`scripts/art/`, `scripts/readme/scene.mjs`) ห้ามใช้โลโก้หรือภาพของเกม · สีและฟอนต์ตาม [../design.md](../design.md)
- ก่อน push เปิดดูทุกภาพ: ต้องไม่มีชื่อ อีเมล รหัส หรือข้อความของคนจริง
