/**
 * Quick-search summary: what the link will search for, as chips the user can
 * remove with ×, plus the counts on the tab icons and the open button.
 */
import { CATS, STATUS_EN, STATUS_TH, UNCUT_LEVELS } from '../config';
import { getLang, onLang, t } from '../i18n';
import { dropStatusOverride } from '../parse/apply';
import { snap, st } from '../state';
import { S } from '../stats/stats';
import { FILTER_DEFS } from '../trade/filterDefs';
import { siteItem } from '../trade/query';
import type { FilterValue, Group, Row } from '../types';
import { $, $sel, esc } from './dom';
import { renderFilters } from './filters';
import { renderGroups } from './groups';
import { syncSettings } from './settings';
import { renderOutput } from './output';

const X = '<svg class="ico"><use href="#i-x"/></svg>';
const has = (v: unknown): boolean => v !== '' && v != null;

/** "60+", "≤ 5", "60–80" for a min/max pair. */
function range(min: unknown, max: unknown): string {
  if (has(min) && has(max)) return `${min}–${max}`;
  if (has(min)) return `${min}+`;
  if (has(max)) return `≤ ${max}`;
  return '';
}

/** Short stat name (Thai when there is one, on the Thai page) and its range, e.g. "ค่าต้านทาน ไฟ 30%+". */
function statText(r: Row): string {
  const e = S[r.k];
  if (!e) return '?';
  const en = getLang() === 'en';
  const txt = (!en && e.h) || e.r;
  const pct = txt.includes('#%') ? '%' : '';
  let name = txt.replace(/[+-]?#%?/g, ' ').replace(/(^|\s)(ทั้งหมด|total)(?=\s|$)/g, ' ').replace(/\s+/g, ' ').trim();
  if (en) name = name.replace(/^to /, '');
  const v = has(r.min) && has(r.max) ? `${r.min}–${r.max}${pct}` : has(r.min) ? `${r.min}${pct}+` : has(r.max) ? `≤ ${r.max}${pct}` : '';
  const w = has(r.w) && Number(r.w) !== 1 ? ` ×${r.w}` : '';
  return (v ? `${name} ${v}` : name) + w;
}

const chip = (html: string, rm: string, cls = ''): string =>
  `<span class="sc${cls}">${html}<button class="rm" data-rm="${rm}" aria-label="${t('เอาออก', 'Remove')}">${X}</button></span>`;

/** A sum of one unweighted stat: the helper's "best roll of this stat". */
const singleSum = (g: Group): boolean => {
  const rows = g.rows.filter((r) => r.on && S[r.k]);
  return g.type === 'weight2' && rows.length === 1 && (!has(rows[0].w) || Number(rows[0].w) === 1) && !has(g.max);
};

function groupLead(g: Group): string {
  switch (g.type) {
    case 'count': return t(`ผ่านอย่างน้อย ${has(g.min) ? g.min : '?'} อย่างจาก`, `At least ${has(g.min) ? g.min : '?'} of`);
    case 'weight': case 'weight2':
      if (singleSum(g)) {
        const from = has(g.min) && Number(g.min) > 1;
        return t(`ค่าที่ดีที่สุดของ${from ? ` (ตั้งแต่ ${g.min})` : ''}`, `Best roll of${from ? ` (from ${g.min})` : ''}`);
      } else {
        const weighted = g.rows.some((r) => has(r.w) && Number(r.w) !== 1);
        return t(`ผลรวม${weighted ? 'ถ่วงน้ำหนัก' : ''} ${range(g.min, g.max) || 'ไม่กำหนด'} จาก`,
          `${weighted ? 'Weighted sum' : 'Sum'} ${range(g.min, g.max) || '(any)'} of`);
      }
    case 'not': return t('ห้ามมี', 'Must not have');
    case 'if': return t('ถ้ามี ต้องอยู่ในช่วง', 'If present, in range');
    default: return '';
  }
}

function filterText(key: string, v: FilterValue): string {
  const d = FILTER_DEFS.get(key);
  if (!d) return key;
  if (d.kind === 'option') {
    const o = d.options?.find(([val]) => val === v.option);
    return `${t(d.th, d.en)}: ${o ? t(o[1], o[2]) : v.option}`;
  }
  return `${t(d.th, d.en)} ${range(v.min, v.max)}`;
}

const filterSet = (v: FilterValue): boolean => !!v.option || has(v.min) || has(v.max);

/** Chips for everything the link searches for. */
function chips(): string[] {
  const out: string[] = [];
  if (st.iname.trim()) {
    const item = siteItem(st);
    const note = item.unknown ? ` <em>(${t(`เว็บเทรดยังไม่รู้จักชื่อนี้ จะค้นยูนิคฐาน ${esc(item.type)} แทน`, `the trade site does not know this name yet, so it searches ${esc(item.type)} uniques`)})</em>` : '';
    out.push(chip(`<span>${esc(st.iname.trim())}${note}</span>`, 's:iname', note ? ' g' : ''));
  }
  if (st.itype.trim()) {
    const item = siteItem(st);
    const lv = Object.entries(UNCUT_LEVELS).find(([k]) => k.toLowerCase() === item.type.toLowerCase())?.[1];
    // without a level (or with one that does not exist) the site finds nothing
    const note = lv ? ` <em>(${t(`ใส่เลเวลด้วย ${lv[0]}–${lv[1]} เว็บเทรดถึงจะหาเจอ`, `add a level ${lv[0]}–${lv[1]}, or the trade site finds nothing`)})</em>` : '';
    out.push(chip(`<span>${esc(st.itype.trim())}${note}</span>`, 's:itype', note ? ' g' : ''));
  }
  if (st.cat) {
    const c = CATS.find(([v]) => v === st.cat);
    out.push(chip(esc(c ? t(c[1], c[2]) : st.cat), 's:cat'));
  }
  if (st.rarity) out.push(chip(esc($sel('rarity').selectedOptions[0]?.text ?? st.rarity), 's:rarity'));
  st.groups.forEach((g, gi) => {
    if (!g.on) return;
    const rows = g.rows.map((r, ri) => [r, ri] as const).filter(([r]) => r.on && S[r.k]);
    if (!rows.length) return;
    if (g.type === 'and') {
      for (const [r, ri] of rows) out.push(chip(esc(statText(r)), `r:${gi}:${ri}`));
    } else {
      out.push(chip(`<span><em>${esc(groupLead(g))}</em> ${rows.map(([r]) => esc(statText(r))).join(', ')}</span>`, `g:${gi}`, ' g'));
    }
  });
  for (const [k, v] of Object.entries(st.filters)) if (filterSet(v)) out.push(chip(esc(filterText(k, v)), `f:${k}`));
  if (has(st.ilvl)) out.push(chip(`Item level ${esc(st.ilvl)}+`, 's:ilvl'));
  if (st.statusBase) out.push(chip(`${t('ผู้ขาย', 'Seller')}: ${esc(t(STATUS_TH[st.status], STATUS_EN[st.status]))}`, 's:status'));
  const p = range(st.pmin, st.pmax);
  if (p) {
    const cur = st.cur ? $sel('cur').selectedOptions[0]?.text ?? st.cur : 'Exalted';
    out.push(chip(`${t('ราคา', 'Price')} ${esc(p)} ${esc(cur)}`, 's:price'));
  }
  return out;
}

function statCount(): number {
  return st.groups.filter((g) => g.on).reduce((n, g) => n + g.rows.filter((r) => r.on && S[r.k]).length, 0);
}

let lastCount = 0;
/** How many conditions the link has right now (after the last redraw). */
export const conditionCount = (): number => lastCount;

export function renderSummary(): void {
  const c = chips();
  lastCount = c.length;
  const sum = $('sum');
  if (!c.length) {
    sum.innerHTML = st.req.trim() ? `<p class="none">${t('ยังไม่มีเงื่อนไข กดปุ่มค้นหาเพื่อแปลงข้อความ', 'No conditions yet. Press Search to read your words.')}</p>` : '';
  } else {
    sum.innerHTML = `<h3>${t(`จะค้นหาแบบนี้ (${c.length} เงื่อนไข)`, `Searching for (${c.length} ${c.length === 1 ? 'condition' : 'conditions'})`)}</h3><div class="chips">${c.join('')}</div>
<div class="more"><button class="ghost" data-goto="stats"><svg class="ico"><use href="#i-stats"/></svg>${t('แก้สเตตัส', 'Edit stats')}</button><button class="ghost" data-goto="filters"><svg class="ico"><use href="#i-filter"/></svg>${t('ฟิลเตอร์เพิ่ม', 'More filters')}</button></div>`;
  }
  const open = t('เปิดเว็บเทรด', 'Open trade site');
  $('golbl').textContent = c.length ? `${open} (${c.length})` : open;
  const ns = statCount();
  $('b-stats').textContent = ns ? String(ns) : '';
  const nf = Object.values(st.filters).filter(filterSet).length
    + [st.cat, st.rarity, st.ilvl].filter(has).length + [st.iname, st.itype].filter((x) => x.trim()).length + (range(st.pmin, st.pmax) ? 1 : 0);
  $('b-filters').textContent = nf ? String(nf) : '';
  $('lgname').textContent = st.league === '__c' ? (st.lgcustom || t('ลีกอื่น', 'Other league')) : st.league;
}

/** × on a chip removes that condition everywhere. */
export function initSummary(): void {
  onLang(renderSummary);
  $('sum').addEventListener('click', (ev) => {
    const b = (ev.target as HTMLElement).closest<HTMLElement>('[data-rm]');
    if (!b) return;
    const [kind, a, c] = (b.dataset.rm || '').split(':');
    if (kind === 'r') st.groups[Number(a)]?.rows.splice(Number(c), 1);
    else if (kind === 'g') {
      st.groups.splice(Number(a), 1);
      if (!st.groups.length) st.groups.push({ type: 'and', min: '', max: '', on: true, rows: [] });
      if (st.active >= st.groups.length) st.active = 0;
    } else if (kind === 'f') delete st.filters[b.dataset.rm!.slice(2)];
    else if (kind === 's') {
      if (a === 'price') { st.pmin = ''; st.pmax = ''; }
      else if (a === 'status') dropStatusOverride(st);
      else if (a === 'cat' || a === 'rarity' || a === 'ilvl' || a === 'iname' || a === 'itype') st[a] = '';
      syncSettings();
    }
    renderGroups(); renderFilters(); renderOutput(); snap();
  });
}
