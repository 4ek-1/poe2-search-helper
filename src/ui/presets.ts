import { onLang, t } from '../i18n';
import { addStats, applyFilters } from '../parse/apply';
import { PRESETS } from '../presets';
import { newGroup, snap, st } from '../state';
import { $, esc, setStatus } from './dom';
import { renderFilters } from './filters';
import { renderGroups } from './groups';
import { openMode } from './quickmenu';

/** Ready-made search chips (shortcuts tab). Each press adds its group and filters. */
function render(): void {
  $('presets').innerHTML = PRESETS.map((p, i) => `<button class="chip" data-p="${i}" title="${esc(t(p.tip, p.tipEn))}">${esc(t(p.th, p.en))}</button>`).join('');
}

export function initPresets(): void {
  render();
  onLang(render);
  $('presets').addEventListener('click', (ev) => {
    const b = (ev.target as HTMLElement).closest<HTMLElement>('[data-p]');
    if (!b) return;
    const p = PRESETS[Number(b.dataset.p)];
    if (p.group) {
      const g = newGroup(p.group.type);
      g.min = p.group.min ?? ''; g.max = p.group.max ?? '';
      addStats(g, p.group.stats);
      // fill an empty first group instead of leaving it blank
      if (st.groups.length === 1 && !st.groups[0].rows.length) st.groups[0] = g;
      else st.groups.push(g);
    }
    if (p.filters) applyFilters(st, p.filters);
    renderGroups(); renderFilters(); snap();
    openMode('preset');
    setStatus(() => t(`เพิ่มชุด "${p.th}" แล้ว แก้ตัวเลขได้ที่แท็บสเตตัส กดเปิดเว็บเทรดด้านล่างได้เลย`,
      `Added "${p.en}". Change the numbers in the Stats tab, or open the trade site below.`));
  });
}
