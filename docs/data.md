# ไฟล์ข้อมูล (data/) และการสร้างใหม่

| ไฟล์ | มีอะไร | สร้างโดย |
|---|---|---|
| `data/stats.json` | สเตตัสของเว็บเทรด 2,750 รายการ: `r` ข้อความอังกฤษ, `h` ไทย, id ต่อชนิด (pseudo/explicit/implicit/...), `l` local | `scripts/build_stats.py` |
| `data/mods.json` | ข้อความม็อดในเกม (normalize แล้ว) → `[[index ใน stats, flags]]` flags: `n` กลับเครื่องหมาย, `v<n>` ค่าคงที่ | `scripts/build_stats.py` |
| `data/items.json` | ชื่อยูนิค ฐาน (พร้อมประเภท) เคอเรนซี เจม (ชื่อไทยของเจม) | `scripts/build_items.py` |

ข้อมูลต้นทางมาจาก [Exiled Exchange 2](https://github.com/Kvan7/Exiled-Exchange-2) โฟลเดอร์ `renderer/public/data` (en และ th)

## เมื่อเกมอัปเดต
```
git clone --depth 1 https://github.com/Kvan7/Exiled-Exchange-2 /tmp/ee2
python3 -I scripts/build_stats.py /tmp/ee2/renderer/public/data data/stats.json
EE2_DATA=/tmp/ee2/renderer/public/data python3 -I scripts/build_items.py data/items.json
npm run check
```
`modKey()` ใน itemText.ts ต้อง normalize ข้อความแบบเดียวกับ build_stats.py (ตัวเล็ก, ขึ้นบรรทัด→ช่องว่าง, ตัวเลข→#, +#/-#→#)
ถ้าแก้ฝั่งหนึ่งต้องแก้อีกฝั่ง แล้วรัน `tests/item.test.ts`

## เพิ่มเองใน items.json (v2.5.0)
ชื่อของในกลุ่ม Maps ของเว็บเทรดที่รายการของ Exiled Exchange 2 ยังไม่มี: Sevira's First/Second Signet,
Ornate/Banded/Revelatory/Lavish/Signet Wombgift (ใส่ไว้ในลิสต์ `c`) ถ้า build items.json ใหม่ ต้องใส่กลับด้วย
