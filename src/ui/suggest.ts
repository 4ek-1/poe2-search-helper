import { getLang, onLang, t } from '../i18n';
import { snap, st } from '../state';
import { defType, label, S, search, types } from '../stats/stats';
import { $, $in, esc } from './dom';
import { renderGroups } from './groups';

let sugI: number[] = [];
let sugOn = -1;

function show(): void {
  const q = $in('q').value;
  const b = $('sug');
  sugI = search(q, 12);
  sugOn = -1;
  if (!q.trim()) { b.style.display = 'none'; return; }
  b.innerHTML = sugI.length
    ? sugI.map((i) => {
      const e = S[i];
      return `<button data-s="${i}" role="option">${esc(label(e))}${types(e).includes('p') ? '<span class="tag">pseudo</span>' : ''}${e.h && getLang() === 'th' ? `<small>${esc(e.h)}</small>` : ''}</button>`;
    }).join('')
    : `<div class="empty" style="padding:10px 12px">${t('ไม่พบสเตตัสนี้ ลองคำอื่น', 'No such stat. Try other words.')}</div>`;
  b.style.display = 'block';
}

function pick(i: number): void {
  const e = S[i];
  if (!e) return;
  const g = st.groups[st.active] || st.groups[0];
  g.rows.push({ k: i, t: defType(e), min: '', max: '', on: true });
  $in('q').value = '';
  $('sug').style.display = 'none';
  renderGroups(); snap();
  const rows = $('groups').querySelectorAll<HTMLElement>(`.grp[data-g="${st.groups.indexOf(g)}"] .f`);
  rows[rows.length - 1]?.querySelector<HTMLInputElement>('[data-a="min"]')?.focus();
}

/** Stat search box with suggestions (section 2). Arrow keys, Enter, Escape. */
export function initSuggest(): void {
  onLang(() => { if ($('sug').style.display === 'block') show(); });
  $('q').addEventListener('input', show);
  $('q').addEventListener('keydown', (ev) => {
    const bs = [...$('sug').querySelectorAll<HTMLButtonElement>('button')];
    if (!bs.length) return;
    if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
      ev.preventDefault();
      sugOn = (sugOn + (ev.key === 'ArrowDown' ? 1 : -1) + bs.length) % bs.length;
      bs.forEach((b, n) => b.classList.toggle('on', n === sugOn));
      bs[sugOn].scrollIntoView({ block: 'nearest' });
    } else if (ev.key === 'Enter') {
      ev.preventDefault();
      pick(sugI[Math.max(0, sugOn)]);
    } else if (ev.key === 'Escape') {
      $('sug').style.display = 'none';
    }
  });
  $('sug').addEventListener('click', (ev) => {
    const b = (ev.target as HTMLElement).closest<HTMLElement>('[data-s]');
    if (b) pick(Number(b.dataset.s));
  });
  document.addEventListener('click', (ev) => {
    if (!(ev.target as HTMLElement).closest('.ac')) $('sug').style.display = 'none';
  });
}
