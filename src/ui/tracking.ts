/**
 * Website only: whether searches are sent from this device, and to which lane.
 *   settings switch  on by default; off = nothing is kept or sent, searching works the same
 *   first visit      one note above the bottom bar says so, with "no" right next to "ok"
 *   owner's device   sends to the owner's database (ui/owner.ts): no note, no bot check
 */
import { say, t } from '../i18n';
import { useSink } from '../log';
import { flush, forget, isOwner, onNeedPass, ownerPassOk, read, webSink, write } from '../web/client';
import { cancelCheck, check, initBotCheck, showTick } from './botcheck';
import { $ } from './dom';

export const OFF_KEY = 'poe2-log-off';
export const SEEN_KEY = 'poe2-log-seen';

/** The public lane is not set up on the server (or not yet). */
let unavailable = false;
export const sending = (): boolean => read(OFF_KEY) === null;

const show = (id: string, on: boolean): void => { $(id).classList.toggle('hidden', !on); };

function words(): string {
  if (!sending()) return t('เครื่องนี้ไม่ส่งข้อมูลการค้นหา ยังค้นหาได้ตามปกติ', 'This device sends no search data. Searching works as usual.');
  if (isOwner()) {
    return ownerPassOk() ? t('เครื่องนี้จดลงฐานของเจ้าของ', 'This device records to the owner\'s database')
      : t('รหัสเจ้าของใช้ไม่ได้แล้ว ใส่ใหม่ในการ์ดข้างล่าง ระหว่างนี้เก็บไว้ในเครื่องก่อน', 'The owner code no longer works. Enter it again in the card below; until then searches stay on this device.');
  }
  return t('จดคำที่พิมพ์ ฟิลเตอร์ที่ได้ และคำตอบว่าเจอไหม ไว้ปรับปรุงตัวช่วย ไม่เก็บชื่อหรือเลข IP อย่าพิมพ์ข้อมูลส่วนตัว',
    'Records what you type, the filters it becomes and your "found it?" answer, to improve the helper. No name or IP address is kept. Do not type personal information.');
}

let onChange: () => void = () => {};
/** The owner card follows the lane (ui/owner.ts). */
export function onLane(fn: () => void): void { onChange = fn; }

/** Call after anything that changes the lane or the switch. */
export function refresh(): void {
  onChange();
  const usable = isOwner() || !unavailable;
  const on = sending() && usable;
  useSink(on ? webSink : null);
  if (!on) { forget(); cancelCheck(); }
  show('senddatacard', usable);
  show('contactcard', usable);
  show('lognote', on && !isOwner());
  show('firstnote', on && !isOwner() && read(SEEN_KEY) === null);
  showTick();
  say($('senddatanote'), words);
  for (const b of $('senddata').querySelectorAll<HTMLElement>('[data-send]')) {
    const chosen = (b.dataset.send === 'on') === sending();
    b.classList.toggle('on', chosen);
    b.setAttribute('aria-checked', String(chosen));
  }
  if (!on) return;
  if (isOwner()) { cancelCheck(); void flush(); return; }
  void check().then((r) => {
    if (r === 'off' && !unavailable) { unavailable = true; refresh(); }
    if (r === 'ok') void flush();
  });
}

export function choose(on: boolean): void {
  write(OFF_KEY, on ? null : '1');
  write(SEEN_KEY, '1');
  refresh();
}

export function initTracking(): void {
  unavailable = false;
  initBotCheck();
  onNeedPass(refresh);
  $('senddata').addEventListener('click', (ev) => {
    const b = (ev.target as HTMLElement).closest<HTMLElement>('[data-send]');
    if (b) choose(b.dataset.send === 'on');
  });
  $('firstok').addEventListener('click', () => choose(true));
  $('firstoff').addEventListener('click', () => choose(false));
  refresh();
}
