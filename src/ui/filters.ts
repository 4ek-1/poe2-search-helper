import { save, snap, st } from '../state';
import { FILTER_SECTIONS, filterKey } from '../trade/filterDefs';
import type { FilterValue } from '../types';
import { $, esc } from './dom';
import { renderOutput } from './output';

const isSet = (v?: FilterValue): boolean =>
  !!v && (!!v.option || (v.min !== '' && v.min != null) || (v.max !== '' && v.max != null));

/** How many filters in one section are set, shown on its heading. */
function countIn(si: number): number {
  return FILTER_SECTIONS[si].defs.filter((d) => isSet(st.filters[filterKey(d)])).length;
}

function sectionHtml(si: number, open: boolean): string {
  const s = FILTER_SECTIONS[si];
  const n = countIn(si);
  const items = s.defs.map((d) => {
    const k = filterKey(d);
    const v = st.filters[k] || {};
    const id = 'flt-' + k.replace('.', '-');
    if (d.kind === 'option') {
      const opts = (d.options || []).map(([o, th]) => `<option value="${o}"${(v.option || '') === o ? ' selected' : ''}>${esc(th)}</option>`).join('');
      return `<div class="fi"><label for="${id}">${esc(d.th)}</label><select id="${id}" data-fk="${k}" data-fv="option">${opts}</select></div>`;
    }
    return `<div class="fi"><label for="${id}">${esc(d.th)}</label><div class="mm2"><input id="${id}" type="number" step="any" data-fk="${k}" data-fv="min" placeholder="ต่ำสุด" aria-label="${esc(d.th)} ต่ำสุด" value="${esc(v.min ?? '')}"><input type="number" step="any" data-fk="${k}" data-fv="max" placeholder="สูงสุด" aria-label="${esc(d.th)} สูงสุด" value="${esc(v.max ?? '')}"></div></div>`;
  }).join('');
  return `<details data-s="${si}"${open || n ? ' open' : ''}><summary>${esc(s.title)}<span class="cnt" data-cnt="${si}">${n ? `ตั้งไว้ ${n}` : ''}</span></summary>${s.hint ? `<p class="note">${esc(s.hint)}</p>` : ''}<div class="fgrid">${items}</div></details>`;
}

/** Redraw the extra filters (section 3) from the state. */
export function renderFilters(): void {
  const box = $('filters');
  const open = new Set([...box.querySelectorAll<HTMLDetailsElement>('details[open]')].map((d) => Number(d.dataset.s)));
  box.innerHTML = FILTER_SECTIONS.map((_, si) => sectionHtml(si, open.has(si))).join('');
}

export function initFilters(): void {
  const box = $('filters');
  box.addEventListener('input', (ev) => {
    const el = ev.target as HTMLInputElement;
    const k = el.dataset.fk, which = el.dataset.fv as keyof FilterValue | undefined;
    if (!k || !which) return;
    const v = (st.filters[k] ??= {});
    v[which] = el.value;
    if (!isSet(v)) delete st.filters[k];
    const si = Number(el.closest<HTMLElement>('details')?.dataset.s);
    const c = box.querySelector(`[data-cnt="${si}"]`);
    if (c) { const n = countIn(si); c.textContent = n ? `ตั้งไว้ ${n}` : ''; }
    renderOutput(); save(); snap();
  });
  $('fclear').addEventListener('click', () => { st.filters = {}; renderFilters(); renderOutput(); snap(); });
}
