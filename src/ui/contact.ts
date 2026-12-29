/**
 * Website, settings tab: a message to the owner about the tool itself (not about one search; that
 * is ui/feedback). Sent only when the button is pressed, also while the search switch is off. On a
 * device without a pass the bot check comes first; the text stays in the box until it is stored.
 */
import { say, t } from '../i18n';
import { newId } from '../log';
import { isOwner, sendFeedback, type Sent } from '../web/client';
import { check, raise } from './botcheck';
import { $, $in } from './dom';

declare const __APP_VERSION__: string;

/** [Thai, English] for each way a send can end. */
const SAY: Record<Sent, readonly [string, string]> = {
  sent: ['ส่งแล้ว ขอบคุณ', 'Sent, thank you'],
  pass: ['ยังไม่ผ่านการเช็กว่าไม่ใช่บอท ข้อความยังอยู่ ลองกดส่งอีกครั้ง', 'The bot check has not passed. Your message is still here; press Send again.'],
  limit: ['ส่งถี่หรือครบจำนวนของวันนี้แล้ว ข้อความยังอยู่ ลองใหม่ภายหลัง', 'Too many in a short time, or today\'s limit is reached. Your message is still here; try later.'],
  offline: ['ส่งไม่สำเร็จ ข้อความยังอยู่ ลองใหม่อีกครั้ง', 'Could not send. Your message is still here; try again.'],
};

let id = '';
let busy = false;

async function send(): Promise<void> {
  const message = $in('contacttext').value.trim();
  if (!message || busy) return;
  busy = true;
  $<HTMLButtonElement>('contactsend').disabled = true;
  say($('contactnote'), () => t('กำลังส่ง...', 'Sending...'));
  id ||= newId();
  const entry = { at: new Date().toISOString(), v: __APP_VERSION__, message: message.slice(0, 1000) };
  let result = await sendFeedback(id, entry);
  if (result === 'pass' && !isOwner()) {
    say($('contactnote'), () => t('กำลังเช็กว่าไม่ใช่บอท...', 'Checking you are not a bot...'));
    const checked = check();
    raise();
    const r = await checked;
    if (r === 'ok') result = await sendFeedback(id, entry);
    else if (r === 'off') result = 'offline';
  }
  const expired = result === 'pass' && isOwner(), ended = result;
  say($('contactnote'), () => (expired
    ? t('รหัสเจ้าของใช้ไม่ได้แล้ว ใส่ใหม่ก่อนส่ง ข้อความยังอยู่', 'The owner code no longer works. Enter it again before sending; your message is still here.')
    : t(...SAY[ended])));
  if (result === 'sent') { $in('contacttext').value = ''; id = ''; }
  $<HTMLButtonElement>('contactsend').disabled = false;
  busy = false;
}

export function initContact(): void {
  $('contactsend').addEventListener('click', () => { void send(); });
  // another text is another message
  $('contacttext').addEventListener('input', () => { id = ''; });
}
