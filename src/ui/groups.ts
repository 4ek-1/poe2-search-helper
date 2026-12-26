import { GROUP_HAS_VALUE, GROUP_HAS_WEIGHT, GROUP_TYPES, TYPE_LABEL, TYPE_ORDER } from '../config';
import { newGroup, save, snap, st } from '../state';
import { label, S, types } from '../stats/stats';
import type { Group, GroupType, ModType } from '../types';
import { $, esc } from './dom';
import { renderOutput } from './output';

const GROUP_LABEL = Object.fromEntries(GROUP_TYPES.map(([id, th]) => [id, th])) as Record<GroupType, string>;
const GROUP_HELP = Object.fromEntries(GROUP_TYPES.map(([id, , help]) => [id, help])) as Record<GroupType, string>;
const VALUE_LABEL: Partial<Record<GroupType, string>> = { count: 'ผ่านอย่างน้อย', weight: 'ผลรวม', weight2: 'ผลรวม' };

function rowHtml(g: Group, i: number): string {
  const r = g.rows[i];
  const e = S[r.k];
  const ts = types(e).sort((a, b) => TYPE_ORDER.indexOf(a) - TYPE_ORDER.indexOf(b));
  const opts = ts.map((t) => `<option value="${t}"${t === r.t ? ' selected' : ''}>${esc(TYPE_LABEL[t])}</option>`).join('');
  const w = GROUP_HAS_WEIGHT.includes(g.type);
  return `<div class="f${w ? ' w' : ''}${r.on ? '' : ' off'}" data-i="${i}">
<input type="checkbox" class="sw" data-a="on" aria-label="เปิดใช้สเตตัสนี้" ${r.on ? 'checked' : ''}>
<div class="t"><b>${esc(label(e))}</b>${e.h ? `<span>${esc(e.h)}</span>` : ''}<select data-a="t" aria-label="ชนิดม็อด">${opts}</select></div>
<div class="mm"><input type="number" step="any" data-a="min" placeholder="ต่ำสุด" aria-label="ค่าต่ำสุด" value="${esc(r.min)}"><input type="number" step="any" data-a="max" placeholder="สูงสุด" aria-label="ค่าสูงสุด" value="${esc(r.max)}">${w ? `<input type="number" step="any" data-a="w" placeholder="น้ำหนัก 1" aria-label="น้ำหนัก" title="น้ำหนัก (เว้นว่าง = 1)" value="${esc(r.w ?? '')}">` : ''}</div>
<button class="x" data-a="del" aria-label="ลบสเตตัสนี้" title="ลบ"><svg class="ico"><use href="#i-trash"/></svg></button></div>`;
}

function groupHtml(gi: number): string {
  const g = st.groups[gi];
  const typeOpts = GROUP_TYPES.map(([id, th]) => `<option value="${id}"${id === g.type ? ' selected' : ''}>${esc(th)}</option>`).join('');
  const vl = VALUE_LABEL[g.type];
  const val = GROUP_HAS_VALUE.includes(g.type)
    ? `<div class="gv"><span>${vl}</span><input type="number" step="any" data-ga="min" placeholder="ต่ำสุด" aria-label="${vl} ต่ำสุด" value="${esc(g.min)}"><input type="number" step="any" data-ga="max" placeholder="สูงสุด" aria-label="${vl} สูงสุด" value="${esc(g.max)}"></div>`
    : '';
  const rows = g.rows.length
    ? g.rows.map((_, i) => rowHtml(g, i)).join('')
    : '<div class="empty">ยังไม่มีสเตตัสในกลุ่มนี้ พิมพ์ในช่อง "เพิ่มสเตตัส" ด้านบน</div>';
  const one = st.groups.length === 1;
  return `<div class="grp${g.on ? '' : ' off'}${gi === st.active ? ' act' : ''}" data-g="${gi}">
<div class="gh">
<span class="gnum">กลุ่ม ${gi + 1}</span>
<select data-ga="type" aria-label="ชนิดกลุ่ม">${typeOpts}</select>
<input type="checkbox" class="sw" data-ga="on" aria-label="เปิดใช้กลุ่ม" title="เปิด/ปิดกลุ่ม" ${g.on ? 'checked' : ''}>
${one ? '' : `<button class="x" data-ga="del" aria-label="ลบกลุ่ม" title="ลบกลุ่ม"><svg class="ico"><use href="#i-trash"/></svg></button>`}
</div>
<p class="gh-note">${esc(GROUP_HELP[g.type])}</p>
${val}
<div class="fl">${rows}</div>
${one ? '' : `<label class="pick"><input type="radio" name="act" data-ga="act" ${gi === st.active ? 'checked' : ''}> สเตตัสที่ค้นด้านบนจะเข้ากลุ่มนี้</label>`}
</div>`;
}

/** Name of the group the search box adds to, shown above the box. */
function activeLabel(): string {
  if (st.groups.length === 1) return '';
  return `จะเพิ่มเข้ากลุ่ม ${st.active + 1}: ${GROUP_LABEL[st.groups[st.active].type]}`;
}

/** Redraw the stat groups (section 2), then the link. */
export function renderGroups(): void {
  $('groups').innerHTML = st.groups.map((_, gi) => groupHtml(gi)).join('');
  $('actg').textContent = activeLabel();
  renderOutput();
  save();
}

/** Edits inside a group change the state without redrawing (keeps focus). */
export function initGroups(): void {
  const box = $('groups');
  box.addEventListener('input', (ev) => {
    const el = ev.target as HTMLInputElement;
    const gEl = el.closest<HTMLElement>('.grp');
    if (!gEl) return;
    const gi = Number(gEl.dataset.g);
    const g = st.groups[gi];
    const ga = el.dataset.ga;
    if (ga) {
      if (ga === 'on') { g.on = el.checked; gEl.classList.toggle('off', !g.on); }
      else if (ga === 'type') { g.type = el.value as GroupType; renderGroups(); snap(); return; }
      else if (ga === 'min' || ga === 'max') g[ga] = el.value;
      else if (ga === 'act') { st.active = gi; renderGroups(); snap(); return; }
      renderOutput(); snap();
      return;
    }
    const f = el.closest<HTMLElement>('.f');
    if (!f) return;
    const r = g.rows[Number(f.dataset.i)];
    const a = el.dataset.a;
    if (a === 'on') { r.on = el.checked; f.classList.toggle('off', !r.on); }
    else if (a === 't') r.t = el.value as ModType;
    else if (a === 'min' || a === 'max' || a === 'w') r[a] = el.value;
    renderOutput(); snap();
  });
  box.addEventListener('click', (ev) => {
    const t = ev.target as HTMLElement;
    const gEl = t.closest<HTMLElement>('.grp');
    if (!gEl) return;
    const gi = Number(gEl.dataset.g);
    if (t.closest('[data-a="del"]')) {
      st.groups[gi].rows.splice(Number(t.closest<HTMLElement>('.f')!.dataset.i), 1);
    } else if (t.closest('[data-ga="del"]')) {
      st.groups.splice(gi, 1);
      if (st.active >= st.groups.length || st.active === gi) st.active = 0;
      else if (st.active > gi) st.active--;
    } else return;
    renderGroups(); snap();
  });
  $('addgrp').addEventListener('click', () => {
    st.groups.push(newGroup('count'));
    st.active = st.groups.length - 1;
    renderGroups(); snap();
  });
}
