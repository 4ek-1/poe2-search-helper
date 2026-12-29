import { GROUP_HAS_VALUE, GROUP_HAS_WEIGHT, GROUP_TYPES, TYPE_LABEL, TYPE_LABEL_EN, TYPE_ORDER } from '../config';
import { getLang, onLang, t } from '../i18n';
import { newGroup, save, snap, st } from '../state';
import { label, S, types } from '../stats/stats';
import type { Group, GroupType, ModType } from '../types';
import { $, esc } from './dom';
import { renderOutput } from './output';

const WORDS = Object.fromEntries(GROUP_TYPES.map(([id, th, help, en, helpEn]) => [id, { th, help, en, helpEn }])) as
  Record<GroupType, { th: string; help: string; en: string; helpEn: string }>;
const groupLabel = (id: GroupType): string => t(WORDS[id].th, WORDS[id].en);
const groupHelp = (id: GroupType): string => t(WORDS[id].help, WORDS[id].helpEn);
const valueLabel = (id: GroupType): string => (id === 'count' ? t('ผ่านอย่างน้อย', 'At least') : t('ผลรวม', 'Sum'));

function rowHtml(g: Group, i: number): string {
  const r = g.rows[i];
  const e = S[r.k];
  const ts = types(e).sort((a, b) => TYPE_ORDER.indexOf(a) - TYPE_ORDER.indexOf(b));
  const opts = ts.map((m) => `<option value="${m}"${m === r.t ? ' selected' : ''}>${esc((getLang() === 'en' ? TYPE_LABEL_EN : TYPE_LABEL)[m])}</option>`).join('');
  const w = GROUP_HAS_WEIGHT.includes(g.type);
  return `<div class="f${w ? ' w' : ''}${r.on ? '' : ' off'}" data-i="${i}">
<input type="checkbox" class="sw" data-a="on" aria-label="${t('เปิดใช้สเตตัสนี้', 'Use this stat')}" ${r.on ? 'checked' : ''}>
<div class="t"><b>${esc(label(e))}</b>${e.h && getLang() === 'th' ? `<span>${esc(e.h)}</span>` : ''}<select data-a="t" aria-label="${t('ชนิดม็อด', 'Mod type')}">${opts}</select></div>
<div class="mm"><input type="number" step="any" data-a="min" placeholder="${t('ต่ำสุด', 'Min')}" aria-label="${t('ค่าต่ำสุด', 'Minimum')}" value="${esc(r.min)}"><input type="number" step="any" data-a="max" placeholder="${t('สูงสุด', 'Max')}" aria-label="${t('ค่าสูงสุด', 'Maximum')}" value="${esc(r.max)}">${w ? `<input type="number" step="any" data-a="w" placeholder="${t('น้ำหนัก 1', 'Weight 1')}" aria-label="${t('น้ำหนัก', 'Weight')}" title="${t('น้ำหนัก (เว้นว่าง = 1)', 'Weight (empty = 1)')}" value="${esc(r.w ?? '')}">` : ''}</div>
<button class="x" data-a="del" aria-label="${t('ลบสเตตัสนี้', 'Remove this stat')}" title="${t('ลบ', 'Remove')}"><svg class="ico"><use href="#i-trash"/></svg></button></div>`;
}

function groupHtml(gi: number): string {
  const g = st.groups[gi];
  const typeOpts = GROUP_TYPES.map(([id]) => `<option value="${id}"${id === g.type ? ' selected' : ''}>${esc(groupLabel(id))}</option>`).join('');
  const vl = valueLabel(g.type);
  const val = GROUP_HAS_VALUE.includes(g.type)
    ? `<div class="gv"><span>${vl}</span><input type="number" step="any" data-ga="min" placeholder="${t('ต่ำสุด', 'Min')}" aria-label="${vl} ${t('ต่ำสุด', 'min')}" value="${esc(g.min)}"><input type="number" step="any" data-ga="max" placeholder="${t('สูงสุด', 'Max')}" aria-label="${vl} ${t('สูงสุด', 'max')}" value="${esc(g.max)}"></div>`
    : '';
  const rows = g.rows.length
    ? g.rows.map((_, i) => rowHtml(g, i)).join('')
    : `<div class="empty">${t('ยังไม่มีสเตตัสในกลุ่มนี้ พิมพ์ในช่อง "เพิ่มสเตตัส" ด้านบน', 'No stats in this group yet. Type in the "Add a stat" box above.')}</div>`;
  const one = st.groups.length === 1;
  return `<div class="grp${g.on ? '' : ' off'}${gi === st.active ? ' act' : ''}" data-g="${gi}">
<div class="gh">
<span class="gnum">${t('กลุ่ม', 'Group')} ${gi + 1}</span>
<select data-ga="type" aria-label="${t('ชนิดกลุ่ม', 'Group type')}">${typeOpts}</select>
<input type="checkbox" class="sw" data-ga="on" aria-label="${t('เปิดใช้กลุ่ม', 'Use this group')}" title="${t('เปิด/ปิดกลุ่ม', 'Group on/off')}" ${g.on ? 'checked' : ''}>
${one ? '' : `<button class="x" data-ga="del" aria-label="${t('ลบกลุ่ม', 'Remove group')}" title="${t('ลบกลุ่ม', 'Remove group')}"><svg class="ico"><use href="#i-trash"/></svg></button>`}
</div>
<p class="gh-note">${esc(groupHelp(g.type))}</p>
${val}
<div class="fl">${rows}</div>
${one ? '' : `<label class="pick"><input type="radio" name="act" data-ga="act" ${gi === st.active ? 'checked' : ''}> ${t('สเตตัสที่ค้นด้านบนจะเข้ากลุ่มนี้', 'Stats picked above go into this group')}</label>`}
</div>`;
}

/** Name of the group the search box adds to, shown above the box. */
function activeLabel(): string {
  if (st.groups.length === 1) return '';
  return `${t('จะเพิ่มเข้ากลุ่ม', 'Adds to group')} ${st.active + 1}: ${groupLabel(st.groups[st.active].type)}`;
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
  onLang(renderGroups);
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
