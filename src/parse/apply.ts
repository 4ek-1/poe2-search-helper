import { CAT_IDS, CURRENCIES, GROUP_IDS, RARITIES, STATUSES } from '../config';
import { newGroup } from '../state';
import { defType, findRef, S, search, types } from '../stats/stats';
import { FILTER_DEFS } from '../trade/filterDefs';
import { siteFix } from './siteFix';
import type { AppState, Currency, Group, ParsedRequest, ParsedStat, Rarity, TradeStatus } from '../types';

const isIn = <T extends string>(list: readonly T[], v: unknown): v is T => list.includes(v as T);
const num = (v: unknown): number | '' => (v != null && v !== '' && isFinite(Number(v)) ? Number(v) : '');

/** Adds parsed stats to a group. Returns how many rows were added. */
export function addStats(g: Group, stats: ParsedStat[]): number {
  let added = 0;
  for (const s of stats || []) {
    let k = typeof s.key === 'number' && !Number.isNaN(s.key) ? s.key : (s.ref ? findRef(s.ref, s.want) : -1);
    if (k < 0 && s.q) { const r = search(s.q, 1); if (r.length) k = r[0]; }
    const e = S[k];
    if (k < 0 || !e) continue;
    const ty = s.type && types(e).includes(s.type) ? s.type : defType(e);
    if (g.rows.some((r) => r.k === k && r.t === ty)) continue;
    const row: Group['rows'][0] = { k, t: ty, min: num(s.min), max: num(s.max), on: !s.off };
    if (s.weight != null) row.w = num(s.weight);
    g.rows.push(row);
    added++;
  }
  return added;
}

/** Puts parsed filters into the state, keeping only known keys and options. */
export function applyFilters(st: AppState, f: ParsedRequest['filters']): number {
  let n = 0;
  for (const [key, v] of Object.entries(f || {})) {
    const d = FILTER_DEFS.get(key);
    if (!d || !v) continue;
    if (d.kind === 'option') {
      const o = v.option == null ? '' : String(v.option);
      if (o && d.options?.some(([x]) => x === o)) { st.filters[key] = { option: o }; n++; }
    } else {
      const val = { min: num(v.min), max: num(v.max) };
      if (val.min !== '' || val.max !== '') { st.filters[key] = val; n++; }
    }
  }
  return n;
}

/** Ends a seller mode the last typed search asked for, back to the person's own choice. */
export function dropStatusOverride(st: AppState): void {
  if (st.statusBase) { st.status = st.statusBase; st.statusBase = ''; }
}

/**
 * Puts a parsed request into the state: settings it names, the main group,
 * extra groups and extra filters. With `replace`, earlier groups and filters go.
 * Returns how many stat rows and filters were added.
 */
export function applyParsed(st: AppState, p: ParsedRequest, replace = true): number {
  // a new request replaces the item settings of the last one (league and seller stay;
  // a seller mode asked for in words lasts for that search only)
  if (replace) dropStatusOverride(st);
  if (replace) Object.assign(st, { cat: '', rarity: '', pmin: '', pmax: '', cur: '', ilvl: '', iname: '', itype: '' });
  let named = 0;
  if (isIn<TradeStatus>(STATUSES, p.status)) {
    st.statusBase ||= st.status;
    st.status = p.status;
    named++;
  }
  // an item type alone ("บาร์ย่า", "กุญแจ ลง trial of chaos") is a search too
  if (p.category != null && CAT_IDS.includes(p.category)) { st.cat = p.category; named++; }
  if (isIn<Rarity>(RARITIES, p.rarity)) st.rarity = p.rarity;
  if (p.price_max != null && isFinite(p.price_max)) st.pmax = String(p.price_max);
  if (p.price_min != null && isFinite(p.price_min)) st.pmin = String(p.price_min);
  if (isIn<Currency>(CURRENCIES, p.currency)) st.cur = p.currency;
  if (p.ilvl_min != null && isFinite(p.ilvl_min)) st.ilvl = String(p.ilvl_min);
  if (typeof p.name === 'string' && p.name.trim()) { st.iname = p.name.trim(); named++; }
  if (typeof p.type === 'string' && p.type.trim()) { st.itype = p.type.trim(); named++; }
  if (replace) { st.groups = [newGroup()]; st.active = 0; st.filters = {}; }
  let added = addStats(st.groups[0], p.stats);
  for (const pg of p.groups || []) {
    if (!isIn(GROUP_IDS, pg.type)) continue;
    const g = newGroup(pg.type);
    g.min = num(pg.min); g.max = num(pg.max);
    const n = addStats(g, pg.stats);
    if (!n) continue;
    st.groups.push(g);
    added += n;
  }
  // drop an empty main group when other groups carry the stats
  if (!st.groups[0].rows.length && st.groups.length > 1) st.groups.shift();
  added += applyFilters(st, p.filters);
  siteFix(st);
  return added + named;
}
