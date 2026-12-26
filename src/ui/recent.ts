/** Shortcuts tab: the last searches typed in this browser, as chips to run again. */
import { $, esc } from './dom';

const KEY = 'poe2-search-helper-recent';
const MAX = 8;
let list: string[] = [];
let run: (text: string) => void = () => {};

function render(): void {
  $('recentbox').classList.toggle('hidden', !list.length);
  $('recent').innerHTML = list.map((x, i) => `<button class="chip" data-r="${i}">${esc(x)}</button>`).join('');
}

/** Remember a typed request (newest first, no repeats). */
export function remember(text: string): void {
  const t = text.trim().replace(/\s+/g, ' ');
  if (!t || t.length > 120) return;
  list = [t, ...list.filter((x) => x !== t)].slice(0, MAX);
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* storage off */ }
  render();
}

export function initRecent(onPick: (text: string) => void): void {
  run = onPick;
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '[]');
    if (Array.isArray(v)) list = v.filter((x) => typeof x === 'string').slice(0, MAX);
  } catch { /* ignore */ }
  render();
  $('recent').addEventListener('click', (ev) => {
    const b = (ev.target as HTMLElement).closest<HTMLElement>('[data-r]');
    if (!b) return;
    run(list[Number(b.dataset.r)]);
  });
}
