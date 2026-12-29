import { t } from '../i18n';
import { buildQuery, buildUrl } from '../trade/query';
import { st } from '../state';
import { $ } from './dom';

/** Things to redraw whenever the link changes (summary, tab badges). */
const after: Array<() => void> = [];
export function onOutput(fn: () => void): void { after.push(fn); }

/** Refresh the link, the open button, the JSON view, then the hooks. */
export function renderOutput(): void {
  const q = buildQuery(st);
  const url = buildUrl(st, q);
  $<HTMLAnchorElement>('go').href = url;
  $('url').textContent = url;
  $('json').textContent = JSON.stringify(q, null, 2);
  for (const fn of after) fn();
}

/** Short message above the bottom bar; clears itself. */
let toastT: ReturnType<typeof setTimeout> | undefined;
export function toast(msg: string): void {
  $('cst').textContent = msg;
  clearTimeout(toastT);
  toastT = setTimeout(() => { $('cst').textContent = ''; }, 2600);
}

export function initCopy(): void {
  $('copy').onclick = () => {
    const u = $('url').textContent || '';
    const selectIt = () => {
      // Clipboard API can be missing (e.g. some embedded frames): show the link and select it.
      document.dispatchEvent(new CustomEvent('goto-tab', { detail: 'set' }));
      const r = document.createRange();
      r.selectNodeContents($('url'));
      const s = getSelection();
      s?.removeAllRanges(); s?.addRange(r);
      toast(t('คัดลอกเองไม่ได้ เลือกลิงก์ไว้ให้แล้ว กดค้างเพื่อคัดลอก', 'Could not copy. The link is selected: press and hold to copy it.'));
    };
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(u).then(() => toast(t('คัดลอกลิงก์แล้ว', 'Link copied')), selectIt);
    else selectIt();
  };
}
