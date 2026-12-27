/**
 * Website only: the owner turns the search log on for one device by typing their code. The card
 * opens from the lock button in the settings tab or a #owner address, and shows by itself once a
 * code is saved. A visitor without the code is never logged.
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

function show(on: boolean, note: string): void {
  $('ownernote').textContent = note;
  $('ownerform').classList.toggle('hidden', on);
  $('owneroff').classList.toggle('hidden', !on);
  $('logline').classList.toggle('hidden', !on);
}

async function turnOn(code: string): Promise<void> {
  const result = await checkCode(code);
  // a saved code survives a network problem; a refused one is dropped
  if (result === 'ok') keep(code);
  else if (result === 'wrong') keep('');
  useDb(result === 'ok' ? webDb(code) : null);
  show(result === 'ok', SAY[result]);
}

export function initOwner(): void {
  const saved = read();
  const open = (on: boolean): void => {
    $('ownercard').classList.toggle('hidden', !on);
    $('ownerlock').setAttribute('aria-expanded', String(on));
  };
  const reveal = (): void => { open(true); };
  $('ownerlock').classList.remove('hidden');
  // the lock opens the card and closes it again; with a saved code the card stays
  $('ownerlock').addEventListener('click', () => {
    const show = !!read() || $('ownercard').classList.contains('hidden');
    open(show);
    if (!show) return;
    $('ownercard').scrollIntoView({ block: 'center' });
    if (!read()) $in('ownercode').focus();
  });
  // arriving by the #owner link: open the settings tab, where the card is
  const arrive = (): void => {
    if (location.hash !== '#owner') return;
    reveal();
    document.querySelector<HTMLElement>('.tabs [data-tab="set"]')?.click();
    if (!read()) $in('ownercode').focus();
  };
  const send = (): void => {
    const code = $in('ownercode').value.trim();
    if (!code) return;
    $in('ownercode').value = '';
    void turnOn(code);
  };
  $('ownersave').addEventListener('click', send);
  $('ownercode').addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); send(); } });
  $('owneroff').addEventListener('click', () => {
    keep(''); logEnd(); useDb(null);
    show(false, 'ปิดการจดในเครื่องนี้แล้ว');
  });
  if (saved) { reveal(); void turnOn(saved); }
  arrive();
  // adding #owner to a page that is already open does not reload it
  window.addEventListener('hashchange', arrive);
}
