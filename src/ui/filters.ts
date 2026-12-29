import { onLang, t } from '../i18n';
import { save, snap, st } from '../state';
import { FILTER_SECTIONS, filterKey } from '../trade/filterDefs';
import type { FilterValue } from '../types';
import { $, esc } from './dom';
import { renderOutput } from './output';

const isSet = (v?: FilterValue): boolean =>
  !!v && (!!v.option || (v.min !== '' && v.min != null) || (v.max !== '' && v.max != null));

const setCount = (n: number): string => t(`ตั้งไว้ ${n}`, `${n} set`);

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
      const opts = (d.options || []).map(([o, th, en]) => `<option value="${o}"${(v.option || '') === o ? ' selected' : ''}>${esc(t(th, en))}</option>`).join('');
      return `<div class="fi"><label for="${id}">${esc(t(d.th, d.en))}</label><select id="${id}" data-fk="${k}" data-fv="option">${opts}</select></div>`;
    }
    const name = esc(t(d.th, d.en));
    return `<div class="fi"><label for="${id}">${name}</label><div class="mm2"><input id="${id}" type="number" step="any" data-fk="${k}" data-fv="min" placeholder="${t('ต่ำสุด', 'Min')}" aria-label="${name} ${t('ต่ำสุด', 'min')}" value="${esc(v.min ?? '')}"><input type="number" step="any" data-fk="${k}" data-fv="max" placeholder="${t('สูงสุด', 'Max')}" aria-label="${name} ${t('สูงสุด', 'max')}" value="${esc(v.max ?? '')}"></div></div>`;
  }).join('');
  return `<details data-s="${si}"${open || n ? ' open' : ''}><summary>${esc(t(s.title, s.titleEn))}<span class="cnt" data-cnt="${si}">${n ? setCount(n) : ''}</span></summary>${s.hint ? `<p class="note">${esc(t(s.hint, s.hintEn ?? s.hint))}</p>` : ''}<div class="fgrid">${items}</div></details>`;
}

/** Redraw the extra filters (section 3) from the state. */
export function renderFilters(): void {
  const box = $('filters');
  const open = new Set([...box.querySelectorAll<HTMLDetailsElement>('details[open]')].map((d) => Number(d.dataset.s)));
  box.innerHTML = FILTER_SECTIONS.map((_, si) => sectionHtml(si, open.has(si))).join('');
}

export function initFilters(): void {
  onLang(renderFilters);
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
    if (c) { const n = countIn(si); c.textContent = n ? setCount(n) : ''; }
    renderOutput(); save(); snap();
  });
  $('fclear').addEventListener('click', () => { st.filters = {}; renderFilters(); renderOutput(); snap(); });
}
