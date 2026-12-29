/**
 * Website only: makes one device the owner's. The card shows after five quick taps on the version
 * number at the foot of settings, when the site is opened with #owner (or /owner), and on a device
 * that already is the owner's; other visitors are shown nothing. That only keeps the page tidy, the
 * code is what protects the owner's database. The code is typed once and traded for a pass that this device keeps, also at the normal address. A padlock
 * next to the code box locks the box and its buttons, so nobody types or sends a code again by
 * accident; it locks by itself once a code is accepted.
 */
import { onLang, say, t } from '../i18n';
import { checkCode, type CodeCheck, forget, isOwner, leaveOwner, ownerPassOk, read, write } from '../web/client';
import { $, $in } from './dom';
import { onLane, refresh } from './tracking';

/** [Thai, English] */
type Words = readonly [string, string];
const SAY: Record<CodeCheck, Words> = {
  ok: ['เครื่องนี้ใช้ฐานของเจ้าของแล้ว กลับไปลิงก์ปกติก็ยังจำ', 'This device now uses the owner\'s database, also at the normal address'],
  wrong: ['รหัสไม่ตรง ลองใหม่อีกครั้ง', 'Wrong code. Try again.'],
  wait: ['ใส่รหัสผิดหลายครั้ง รอ 15 นาทีแล้วลองใหม่', 'Wrong code too many times. Wait 15 minutes and try again.'],
  unset: ['ยังไม่ได้ตั้ง OWNER_CODE ใน Cloudflare หรือสั้นกว่า 12 ตัว', 'OWNER_CODE is not set in Cloudflare, or is shorter than 12 characters'],
  offline: ['ต่อกับเว็บไม่ได้ ลองใหม่อีกครั้ง', 'Cannot reach the site. Try again.'],
};
const EXPIRED: Words = ['รหัสเจ้าของใช้ไม่ได้แล้ว ใส่รหัสใหม่', 'The owner code no longer works. Enter it again.'];
const NONE: Words = ['', ''];

export const LOCK_KEY = 'poe2-owner-lock';
/** Versions before 3.1 kept the code itself here. */
export const OLD_CODE_KEY = 'poe2-owner-code';
const locked = (): boolean => read(LOCK_KEY) === '1';

function setLock(on: boolean): void {
  write(LOCK_KEY, on ? '1' : null);
  $in('ownercode').disabled = on;
  $<HTMLButtonElement>('ownersave').disabled = on;
  $<HTMLButtonElement>('owneroff').disabled = on;
  const lock = $('ownerlock');
  lock.setAttribute('aria-pressed', String(on));
  const label = on ? t('ปลดล็อกช่องรหัส', 'Unlock the code box') : t('ล็อกช่องรหัส', 'Lock the code box');
  lock.setAttribute('aria-label', label);
  lock.setAttribute('title', label);
  lock.querySelector('use')?.setAttribute('href', on ? '#i-lock' : '#i-unlock');
}

/** Taps on the version number that bring the card out, each at most TAP_GAP ms after the one before. */
export const TAPS = 5;
export const TAP_GAP = 1000;
let tapped = false; // brought out by taps; forgotten when the page is opened again

const asked = (): boolean => tapped || location.hash === '#owner';
function show(note?: Words): void {
  $('ownercard').classList.toggle('hidden', !asked() && !isOwner());
  $('ownersave').classList.toggle('hidden', ownerPassOk());
  $('owneroff').classList.toggle('hidden', !isOwner());
  if (note !== undefined) say($('ownernote'), () => t(...note));
}

async function enter(code: string, typed: boolean): Promise<void> {
  const result = await checkCode(code);
  if (!typed && result !== 'offline' && result !== 'wait') write(OLD_CODE_KEY, null); // traded, or no longer right
  if (result === 'ok') setLock(true);
  if (typed || result === 'ok') show(SAY[result]);
  if (result === 'ok') refresh();
}

export function initOwner(): void {
  // poe2-search-helper.pages.dev/owner is the same page
  if (location.pathname.replace(/\/$/, '') === '/owner') history.replaceState(null, '', '/#owner');
  tapped = false;
  setLock(locked());
  onLang(() => setLock(locked()));
  onLane(() => { show(isOwner() && !ownerPassOk() ? EXPIRED : undefined); });
  show(ownerPassOk() ? SAY.ok : isOwner() ? EXPIRED : NONE);
  $('ownerlock').addEventListener('click', () => setLock(!locked()));
  const arrive = (): void => {
    show();
    if (!asked()) return;
    document.querySelector<HTMLElement>('.tabs [data-tab="set"]')?.click();
    $('ownercard').scrollIntoView({ block: 'center' });
    if (!isOwner() && !locked()) $in('ownercode').focus();
  };
  let taps = 0;
  let last = 0;
  $('appver').addEventListener('click', () => {
    const now = Date.now();
    taps = now - last > TAP_GAP ? 1 : taps + 1;
    last = now;
    if (taps < TAPS) return;
    taps = 0;
    tapped = true;
    arrive();
  });
  const send = (): void => {
    const code = $in('ownercode').value.trim();
    if (!code || locked()) return;
    $in('ownercode').value = '';
    void enter(code, true);
  };
  $('ownersave').addEventListener('click', send);
  $('ownercode').addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); send(); } });
  $('owneroff').addEventListener('click', () => {
    leaveOwner();
    forget(); // what still waited was the owner's: it does not go to the public database
    show(['เลิกใช้ฐานของเจ้าของในเครื่องนี้แล้ว', 'This device no longer uses the owner\'s database']);
    refresh();
  });
  const old = read(OLD_CODE_KEY);
  if (old) void enter(old, false);
  arrive();
  // adding #owner to a page that is already open does not reload it
  window.addEventListener('hashchange', arrive);
}
