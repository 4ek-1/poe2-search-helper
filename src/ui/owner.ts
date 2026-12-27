/**
 * Website only: the owner turns the search log on for one device by typing their code. A padlock
 * next to the code box locks the box and its buttons, so nobody types or sends a code again by
 * accident; it locks by itself once a code is accepted. A visitor without the code is never logged.
 */
import { logEnd, useDb } from '../log';
import { CODE_KEY, checkCode, webDb, type CodeCheck } from '../web/client';
import { $, $in } from './dom';

const SAY: Record<CodeCheck, string> = {
  ok: 'เครื่องนี้จดบันทึกการค้นหาแล้ว',
  wrong: 'รหัสไม่ตรง ลองใหม่อีกครั้ง',
  wait: 'ใส่รหัสผิดหลายครั้ง รอ 15 นาทีแล้วลองใหม่',
  unset: 'ยังไม่ได้ตั้ง OWNER_CODE ใน Cloudflare หรือสั้นกว่า 12 ตัว',
  offline: 'ต่อกับที่เก็บบันทึกไม่ได้ ลองใหม่อีกครั้ง',
};

const read = (): string => { try { return localStorage.getItem(CODE_KEY) ?? ''; } catch { return ''; } };
const keep = (code: string): void => {
  try { if (code) localStorage.setItem(CODE_KEY, code); else localStorage.removeItem(CODE_KEY); } catch { /* private mode */ }
};

export const LOCK_KEY = 'poe2-owner-lock';
const readLock = (): boolean => { try { return localStorage.getItem(LOCK_KEY) === '1'; } catch { return false; } };

function setLock(locked: boolean): void {
  try { if (locked) localStorage.setItem(LOCK_KEY, '1'); else localStorage.removeItem(LOCK_KEY); } catch { /* private mode */ }
  $in('ownercode').disabled = locked;
  $<HTMLButtonElement>('ownersave').disabled = locked;
  $<HTMLButtonElement>('owneroff').disabled = locked;
  const lock = $('ownerlock');
  lock.setAttribute('aria-pressed', String(locked));
  const label = locked ? 'ปลดล็อกช่องรหัส' : 'ล็อกช่องรหัส';
  lock.setAttribute('aria-label', label);
  lock.setAttribute('title', label);
  lock.querySelector('use')?.setAttribute('href', locked ? '#i-lock' : '#i-unlock');
}

function show(on: boolean, note: string): void {
  $('ownernote').textContent = note;
  $('ownersave').classList.toggle('hidden', on);
  $('owneroff').classList.toggle('hidden', !on);
  $('logline').classList.toggle('hidden', !on);
}

async function turnOn(code: string, typed = false): Promise<void> {
  const result = await checkCode(code);
  // a saved code survives a network problem; a refused one is dropped
  if (result === 'ok') keep(code);
  else if (result === 'wrong') keep('');
  useDb(result === 'ok' ? webDb(code) : null);
  show(result === 'ok', SAY[result]);
  if (typed && result === 'ok') setLock(true);
  else if (result === 'wrong') setLock(false); // the saved code was refused: let them type the new one
}

export function initOwner(): void {
  const saved = read();
  $('ownercard').classList.remove('hidden');
  setLock(readLock());
  $('ownerlock').addEventListener('click', () => setLock(!readLock()));
  // arriving by the #owner link: open the settings tab, where the card is
  const arrive = (): void => {
    if (location.hash !== '#owner') return;
    document.querySelector<HTMLElement>('.tabs [data-tab="set"]')?.click();
    if (!read() && !readLock()) $in('ownercode').focus();
  };
  const send = (): void => {
    const code = $in('ownercode').value.trim();
    if (!code || readLock()) return;
    $in('ownercode').value = '';
    void turnOn(code, true);
  };
  $('ownersave').addEventListener('click', send);
  $('ownercode').addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); send(); } });
  $('owneroff').addEventListener('click', () => {
    keep(''); logEnd(); useDb(null);
    show(false, 'ปิดการจดในเครื่องนี้แล้ว');
  });
  if (saved) void turnOn(saved);
  arrive();
  // adding #owner to a page that is already open does not reload it
  window.addEventListener('hashchange', arrive);
}
