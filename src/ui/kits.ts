/**
 * Shortcuts tab: "start from a slot". A style switch (ทั่วไป, สายตี, สายเวท, มิเนียน, ES)
 * and one chip per gear slot; pressing a slot builds that kit's search (src/kits.ts).
 */
import { onLang, t } from '../i18n';
import { kitNote, kitRequest, SLOTS, STYLES, type Style } from '../kits';
import { applyParsed } from '../parse/apply';
import { snap, st } from '../state';
import { $, esc, setStatus } from './dom';
import { renderFilters } from './filters';
import { renderGroups } from './groups';
import { syncSettings } from './settings';


const KEY = 'poe2-search-helper-style';
let style: Style = 'life';

function loadStyle(): void {
  try {
    const v = localStorage.getItem(KEY) as Style | null;
    if (v && STYLES.some(([s]) => s === v)) style = v;
  } catch { /* storage off */ }
}

function renderStyles(): void {
  $('styles').innerHTML = STYLES.map(([id, th, , en]) =>
    `<button role="radio" aria-checked="${id === style}" class="${id === style ? 'on' : ''}" data-style="${id}">${esc(t(th, en))}</button>`).join('');
  const s = STYLES.find(([id]) => id === style);
  $('stylenote').textContent = s ? t(s[2], s[4]) : '';
}

function renderSlots(): void {
  $('slots').innerHTML = SLOTS.map((s) => `<button class="chip slot" data-slot="${s.id}">${esc(t(s.th, s.en))}</button>`).join('');
}

export function initKits(): void {
  loadStyle();
  renderStyles();
  renderSlots();
  onLang(() => { renderStyles(); renderSlots(); });
  $('styles').addEventListener('click', (ev) => {
    const b = (ev.target as HTMLElement).closest<HTMLElement>('[data-style]');
    if (!b) return;
    style = b.dataset.style as Style;
    try { localStorage.setItem(KEY, style); } catch { /* storage off */ }
    renderStyles();
  });
  $('slots').addEventListener('click', (ev) => {
    const b = (ev.target as HTMLElement).closest<HTMLElement>('[data-slot]');
    if (!b) return;
    const req = kitRequest(b.dataset.slot!, style);
    if (!req) return;
    applyParsed(st, req);
    syncSettings(); renderGroups(); renderFilters(); snap();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    const slot = b.dataset.slot!, picked = style;
    setStatus(() => `${kitNote(slot, picked)} ${t('แก้ตัวเลขหรือน้ำหนักได้ที่แท็บสเตตัส', 'Numbers and weights can be changed in the Stats tab.')}`);
  });
}
