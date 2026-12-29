/**
 * One-tap reset for every way of searching (typed, slot kits, presets, examples):
 * a "ล้าง" button in the bottom bar next to copy (greyed out when there is nothing to clear),
 * plus the × in the typed box.
 * Clears the search (text, stat groups, filters, item/price fields) but keeps league
 * and seller. No confirm dialog: a thin see-through "ย้อนคืน" (undo) strip shows right on top of the
 * bottom bar for 5 seconds, the seconds counting down on its button and a gold line shrinking.
 */
import { t } from '../i18n';
import { logEnd } from '../log';
import { dropStatusOverride } from '../parse/apply';
import { newGroup, snap, st } from '../state';
import { $, $in, setStatus } from './dom';
import { renderFilters } from './filters';
import { renderGroups } from './groups';
import { onOutput } from './output';
import { syncSettings } from './settings';
import { conditionCount } from './summary';

let saved: string | null = null;
const SECONDS = 5;
let timer: ReturnType<typeof setInterval> | undefined;
let left = 0;

function redraw(): void {
  $in('req').value = st.req || '';
  syncSettings(); renderGroups(); renderFilters(); snap();
}

function hideUndo(): void {
  clearInterval(timer);
  $('undo').classList.add('hidden');
  saved = null;
}

function showUndo(): void {
  left = SECONDS;
  $('undocnt').textContent = String(left);
  const box = $('undo');
  // sit right on top of the bottom bar, whatever height it has
  const dock = document.querySelector<HTMLElement>('.dock');
  if (dock) document.documentElement.style.setProperty('--dock-h', `${dock.offsetHeight}px`);
  box.classList.remove('hidden');
  // restart the shrinking line
  const bar = $('undobar');
  bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = '';
  clearInterval(timer);
  timer = setInterval(() => {
    left -= 1;
    if (left <= 0) { hideUndo(); return; }
    $('undocnt').textContent = String(left);
  }, 1000);
}

/** Clear the search; offer undo when something was actually cleared. */
export function clearAll(): void {
  const had = conditionCount() > 0 || !!st.req.trim();
  if (had) saved = JSON.stringify(st);
  Object.assign(st, { req: '', groups: [newGroup()], active: 0, filters: {}, cat: '', rarity: '', pmin: '', pmax: '', ilvl: '', cur: '', iname: '', itype: '' });
  dropStatusOverride(st);
  logEnd();
  redraw();
  setStatus('');
  if (!had) return;
  showUndo();
}

export function initReset(): void {
  $('reset').addEventListener('click', clearAll);
  $('clear').addEventListener('click', clearAll);
  $('undobtn').addEventListener('click', () => {
    if (!saved) return;
    Object.assign(st, JSON.parse(saved));
    hideUndo();
    redraw();
    setStatus(() => t('คืนเงื่อนไขเดิมแล้ว', 'Your search is back.'));
  });
  onOutput(() => { $<HTMLButtonElement>('reset').disabled = conditionCount() === 0; });
}
