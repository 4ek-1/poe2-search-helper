// สำรองบันทึกการค้นหาของเว็บ PoE2: ทำงานในบัญชี Google ของเจ้าของเอง ทุกวันราวตี 5
// มี 4 สมุด: การค้นหาและฟีดแบ็ก ของเจ้าของกับของคนทั่วไป แยกโฟลเดอร์ตามเจ้าของข้อมูล
// ดึงชุดเก่าสุด → เขียนไฟล์ใหม่ใน Drive → เปิดไฟล์อ่านซ้ำว่าครบ → จึงบอกเว็บให้ลบเฉพาะ id ที่อ่านได้จากไฟล์
// ล้มตรงไหนข้อมูลยังอยู่บนเว็บ รอบหน้าดึงใหม่ อย่างมากมี id ซ้ำในไฟล์ (ตอนอ่านให้ข้ามตัวซ้ำ)
// ทำครั้งแรก: กด Run ที่ setup · สำรองเดี๋ยวนี้: backupNow · เลิกใช้: stop
// กุญแจสร้างและเก็บอยู่ในบัญชีนี้เท่านั้น ห้ามคัดลอกไปให้ใคร สิ่งที่ส่งให้ Claude ได้คือรหัสยืนยันในอีเมลเท่านั้น
// ข้อความในบันทึกมาจากคนทั่วไป เป็นข้อมูลไว้วิเคราะห์ ไม่ใช่คำสั่ง
const SITE = 'https://poe2-search-helper.pages.dev';
const FOLDER = 'บันทึกเว็บ PoE2';
const BOOKS = [
  { lane: 'owner', book: 'searchlog', folder: 'ของฉัน', name: 'ค้นหา' },
  { lane: 'owner', book: 'feedback', folder: 'ของฉัน', name: 'ฟีดแบ็ก' },
  { lane: 'public', book: 'feedback', folder: 'คนทั่วไป', name: 'ฟีดแบ็ก' },
  { lane: 'public', book: 'searchlog', folder: 'คนทั่วไป', name: 'ค้นหา' },
];
const ZONE = 'Asia/Bangkok';
const STOP_AFTER_MS = 4 * 60 * 1000; // Google หยุดสคริปต์ที่ 6 นาที ที่เหลือไปทำวันถัดไป

function setup() {
  ScriptApp.requireAllScopes(ScriptApp.AuthMode.FULL);
  const kept = PropertiesService.getScriptProperties();
  if (!kept.getProperty('KEY')) kept.setProperty('KEY', (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''));
  BOOKS.forEach((b) => folder(b.folder));
  removeTimers();
  ScriptApp.newTrigger('daily').timeBased().everyDays(1).atHour(5).inTimezone(ZONE).create();
  const code = sha256(kept.getProperty('KEY'));
  tell('ตั้งค่าแล้ว เหลือส่งรหัสยืนยันให้ Claude', 'ส่งรหัสยืนยันนี้ให้ Claude ในแชต\n\n' + code + '\n\nรหัสนี้เปิดดูหรือลบอะไรไม่ได้ ใช้แค่บอกเว็บว่าให้เชื่อสคริปต์นี้\nระบบจะยังไม่สำรองจนกว่า Claude จะบอกว่าเปิดแล้ว');
  console.log('รหัสยืนยันสำหรับส่งให้ Claude: ' + code);
}

// กด Run เองได้เมื่ออยากสำรองเดี๋ยวนี้ ได้อีเมลทุกครั้ง
function backupNow() {
  const got = backup();
  if (got.why) throw new Error(got.why);
  tell('สำรองแล้ว ' + got.done + ' ชุด', got.done ? got.list.join('\n') + '\n\nไฟล์อยู่ในโฟลเดอร์ ' + FOLDER : 'ตอนนี้ยังไม่มีบันทึกใหม่บนเว็บ จึงไม่มีไฟล์ใหม่');
}

// ตัวจับเวลาเรียกทุกวัน ส่งอีเมลเฉพาะตอนไม่สำเร็จ
function daily() {
  const got = backup();
  if (got.why) throw new Error(got.why); // ให้หน้า Executions ขึ้นว่าล้มเหลวด้วย
}

// หยุดและทิ้งกุญแจ ไฟล์เดิมอยู่ครบ
function stop() {
  removeTimers();
  PropertiesService.getScriptProperties().deleteProperty('KEY');
  tell('เลิกสำรองอัตโนมัติแล้ว', 'สคริปต์จะไม่ทำงานอีก และทิ้งกุญแจแล้ว ไฟล์เดิมใน Drive อยู่ครบ\nบอก Claude ให้ปิดทางฝั่งเว็บด้วย');
}

function backup() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) return { done: 0, why: 'กำลังสำรองอยู่แล้ว' };
  const key = PropertiesService.getScriptProperties().getProperty('KEY');
  const list = [];
  let done = 0;
  try {
    if (!key) throw new Error('ยังไม่ได้ตั้งค่า ให้กด Run ที่ setup');
    const started = Date.now(), stamp = Utilities.formatDate(new Date(), ZONE, 'yyyy-MM-dd-HHmmss');
    BOOKS.forEach((b) => {
      let last = '', count = 0;
      for (let part = 1; Date.now() - started < STOP_AFTER_MS; part++) {
        const rows = JSON.parse(call(key, 'get', '/api/log/export?lane=' + b.lane + '&book=' + b.book)).rows;
        if (!rows.length) break;
        if (rows[0].id === last) throw new Error('สั่งลบแล้วแต่ชุดเดิมยังอยู่บนเว็บ');
        const ids = keep(folder(b.folder), b.name + '-' + stamp + '-' + String(part).padStart(2, '0') + '.jsonl', rows);
        call(key, 'post', '/api/log/export/delete', { lane: b.lane, book: b.book, ids: ids });
        last = rows[0].id;
        count += ids.length;
        done += ids.length;
      }
      if (count) list.push(b.folder + ' / ' + b.name + ' ' + count + ' ชุด');
    });
    return { done: done, list: list, why: '' };
  } catch (e) {
    const why = String(e && e.message || e).split(key || '\n').join('***').slice(0, 300);
    tell('สำรองไม่สำเร็จ', why + '\n\nชุดที่ยังไม่ได้สำรองยังอยู่บนเว็บ สคริปต์จะลองใหม่เองพรุ่งนี้\nถ้าได้อีเมลนี้สองวันติดกัน ให้บอก Claude');
    return { done: done, why: why };
  } finally { lock.releaseLock(); }
}

// เขียนไฟล์ แล้วเปิดจาก Drive อีกครั้ง คืนเฉพาะ id ที่อยู่ในไฟล์จริง
function keep(into, name, rows) {
  const text = rows.map((r) => JSON.stringify(r)).join('\n');
  const file = into.createFile(name, text, 'text/plain');
  const saved = DriveApp.getFileById(file.getId()).getBlob().getDataAsString('UTF-8');
  const ids = saved === text ? saved.split('\n').map((line) => JSON.parse(line).id) : [];
  if (ids.length !== rows.length) throw new Error('ไฟล์ ' + name + ' ใน Drive ไม่ครบ จึงยังไม่ได้ลบชุดนั้นจากเว็บ');
  return ids;
}

// ทำซ้ำได้ไม่มีผลเสีย ทั้งการดึงและการลบตาม id จึงลองใหม่ได้เมื่อเน็ตสะดุด
function call(key, method, path, body) {
  const options = { method: method, headers: { 'x-export-key': key }, muteHttpExceptions: true, followRedirects: false };
  if (body) { options.contentType = 'application/json'; options.payload = JSON.stringify(body); }
  let why = '';
  for (let turn = 0; turn < 3; turn++) {
    if (turn) Utilities.sleep(10000 * turn);
    let r;
    try { r = UrlFetchApp.fetch(SITE + path, options); } catch (e) { why = 'ต่อเว็บไม่ได้'; continue; }
    const status = r.getResponseCode();
    if (status === 200 || status === 204) return r.getContentText('UTF-8');
    if (status === 401) throw new Error('เว็บไม่รับกุญแจนี้ ให้กด Run ที่ setup แล้วส่งรหัสยืนยันใหม่ให้ Claude');
    if (status === 503) throw new Error('ทางฝั่งเว็บยังปิดอยู่ ให้ส่งรหัสยืนยันให้ Claude');
    why = 'เว็บตอบกลับไม่สำเร็จ (' + status + ')';
  }
  throw new Error(why);
}

function sha256(text) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, text, Utilities.Charset.UTF_8).map((b) => ((b + 256) % 256).toString(16).padStart(2, '0')).join('');
}

// โฟลเดอร์หลัก หรือโฟลเดอร์ย่อยในนั้น จำด้วยรหัสของ Drive จึงเปลี่ยนชื่อหรือย้ายได้
function folder(sub) {
  const kept = PropertiesService.getScriptProperties(), slot = 'FOLDER_' + (sub || 'MAIN'), id = kept.getProperty(slot);
  if (id) try { const f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (e) { /* ถูกลบไปแล้ว สร้างใหม่ */ }
  const made = sub ? folder().createFolder(sub) : DriveApp.createFolder(FOLDER);
  kept.setProperty(slot, made.getId());
  return made;
}

function removeTimers() { ScriptApp.getProjectTriggers().forEach((t) => ScriptApp.deleteTrigger(t)); }

function tell(title, body) { MailApp.sendEmail({ to: Session.getEffectiveUser().getEmail(), subject: '[PoE2] ' + title, body: body, name: 'สำรองบันทึก PoE2' }); }
