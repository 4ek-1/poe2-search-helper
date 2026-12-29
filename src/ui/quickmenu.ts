/**
 * Quick tab = a menu of big choices first, then one mode at a time with a back button.
 * Modes: type (one box for typed text or an item pasted from the game), kit (slot × style),
 * preset, more (recent + examples + tips).
 * Any element with data-qmode="<mode>" opens that mode (also from other tabs).
 * Pressing the quick-search tab icon while already on it goes back to the menu.
 */
import { onLang, t } from '../i18n';
import { $ } from './dom';
import { currentTab, showTab } from './tabs';

export type QMode = 'type' | 'kit' | 'preset' | 'more';
const TITLES: Record<QMode, readonly [string, string]> = {
  type: ['พิมพ์หรือวางไอเทม', 'Type or paste an item'], kit: ['เริ่มจากช่องไอเทม', 'Start from a gear slot'],
  preset: ['ชุดสำเร็จรูป', 'Presets'], more: ['ตัวอย่างและที่ค้นล่าสุด', 'Examples and recent'],
};
const title = (m: QMode): void => { $('qtitle').textContent = t(...TITLES[m]); };
const LIST: QMode[] = ['kit', 'preset', 'more'];
let mode: QMode | null = null;

export const quickMode = (): QMode | null => mode;

export function openMode(m: QMode): void {
  mode = m;
  if (currentTab() !== 'quick') showTab('quick');
  $('qmenu').classList.add('hidden');
  const box = $('qmode');
  box.classList.remove('hidden');
  box.dataset.mode = m;
  box.classList.toggle('listmode', LIST.includes(m));
  box.querySelectorAll<HTMLElement>('.qpanel').forEach((p) => p.classList.toggle('on', (p.dataset.qp || '').split(' ').includes(m)));
  title(m);
  window.scrollTo({ top: 0 });
}

export function showMenu(): void {
  mode = null;
  $('qmode').classList.add('hidden');
  $('qmenu').classList.remove('hidden');
  window.scrollTo({ top: 0 });
}

/** The back bar sticks right under the header; measure the header so it fits any height. */
function syncTop(): void {
  const h = document.querySelector<HTMLElement>('.top')?.offsetHeight;
  if (h) document.documentElement.style.setProperty('--toph', `${h}px`);
}

export function initQuickMenu(): void {
  onLang(() => { if (mode) title(mode); syncTop(); });
  syncTop();
  window.addEventListener('resize', syncTop);
  document.addEventListener('click', (ev) => {
    const el = ev.target as HTMLElement;
    const b = el.closest<HTMLElement>('[data-qmode]');
    if (b) {
      openMode(b.dataset.qmode as QMode);
    }
  });
  document.addEventListener('click', (ev) => {
    const t = (ev.target as HTMLElement).closest<HTMLElement>('.tabs [data-tab="quick"]');
    if (t && currentTab() === 'quick' && mode) showMenu();
  }, true);
  $('qback').addEventListener('click', showMenu);
}
