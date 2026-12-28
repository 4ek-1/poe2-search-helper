/**
 * Website, settings tab: a message to the owner about the tool itself (not about one search; that
 * is ui/feedback). Sent only when the button is pressed, also while the search switch is off. On a
 * device without a pass the bot check comes first; the text stays in the box until it is stored.
 */
import { newId } from '../log';
import { isOwner, sendFeedback, type Sent } from '../web/client';
import { check, raise } from './botcheck';
import { $, $in } from './dom';

declare const __APP_VERSION__: string;

const SAY: Record<Sent, string> = {
  sent: 'ส่งแล้ว ขอบคุณ',
  pass: 'ยังไม่ผ่านการเช็กว่าไม่ใช่บอท ข้อความยังอยู่ ลองกดส่งอีกครั้ง',
  limit: 'ส่งถี่หรือครบจำนวนของวันนี้แล้ว ข้อความยังอยู่ ลองใหม่ภายหลัง',
  offline: 'ส่งไม่สำเร็จ ข้อความยังอยู่ ลองใหม่อีกครั้ง',
};

let id = '';
let busy = false;

async function send(): Promise<void> {
  const message = $in('contacttext').value.trim();
  if (!message || busy) return;
  busy = true;
  $<HTMLButtonElement>('contactsend').disabled = true;
  $('contactnote').textContent = 'กำลังส่ง...';
  id ||= newId();
  const entry = { at: new Date().toISOString(), v: __APP_VERSION__, message: message.slice(0, 1000) };
  let result = await sendFeedback(id, entry);
  if (result === 'pass' && !isOwner()) {
    $('contactnote').textContent = 'กำลังเช็กว่าไม่ใช่บอท...';
    const checked = check();
    raise();
    const r = await checked;
    if (r === 'ok') result = await sendFeedback(id, entry);
    else if (r === 'off') result = 'offline';
  }
  $('contactnote').textContent = result === 'pass' && isOwner() ? 'รหัสเจ้าของใช้ไม่ได้แล้ว ใส่ใหม่ก่อนส่ง ข้อความยังอยู่' : SAY[result];
  if (result === 'sent') { $in('contacttext').value = ''; id = ''; }
  $<HTMLButtonElement>('contactsend').disabled = false;
  busy = false;
}

export function initContact(): void {
  $('contactsend').addEventListener('click', () => { void send(); });
  // another text is another message
  $('contacttext').addEventListener('input', () => { id = ''; });
}
