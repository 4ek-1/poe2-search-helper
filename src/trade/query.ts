import { GROUP_HAS_VALUE, GROUP_HAS_WEIGHT, LEAGUES, SITE_NAME, SITE_UNKNOWN, TRADE_BASE, UNCUT_LEVELS } from '../config';
import { fullId, S } from '../stats/stats';
import type { AppState, GroupType } from '../types';
import { FILTER_DEFS } from './filterDefs';

type Range = { min?: number; max?: number };
type StatFilter = { id: string; disabled: boolean; value?: Range & { weight?: number } };
type FilterBody = Record<string, Range | { option: string }>;

/** Shape of the JSON the trade site reads from `?q=`. Only the parts we set. */
export interface TradeQuery {
  query: {
    status: { option: string };
    name?: string;
    type?: string;
    stats: Array<{ type: GroupType; filters: StatFilter[]; value?: Range }>;
    filters: Partial<Record<string, { filters: FilterBody }>>;
  };
  sort: { price: 'asc' };
}

const has = (v: unknown): boolean => v !== '' && v != null && isFinite(Number(v));

function range(min: unknown, max: unknown): Range | undefined {
  const v: Range = {};
  if (has(min)) v.min = +(min as number);
  if (has(max)) v.max = +(max as number);
  return Object.keys(v).length ? v : undefined;
}

const lookup = <T>(map: Readonly<Record<string, T>>, name: string): T | undefined =>
  Object.entries(map).find(([k]) => k.toLowerCase() === name.toLowerCase())?.[1];

/** The item name and base type as the trade site knows them. */
export function siteItem(st: AppState): { name: string; type: string; unknown?: boolean; uncutLevel?: boolean } {
  const typed = st.iname.trim();
  let name = lookup(SITE_NAME, typed) ?? typed, type = st.itype.trim();
  const base = lookup(SITE_UNKNOWN, name);
  if (base) return { name: '', type: type || base, unknown: true };
  // "Uncut Skill Gem" + gem level 19 finds nothing: the site's type is "Uncut Skill Gem (Level 19)"
  const m = type.match(/^(Uncut \w+ Gem)(?: \(Level (\d+)\))?$/i);
  if (m) {
    const gem = Object.keys(UNCUT_LEVELS).find((k) => k.toLowerCase() === m[1].toLowerCase());
    const lv = Number(m[2] ?? st.filters['misc_filters.gem_level']?.min);
    if (gem && lv >= UNCUT_LEVELS[gem][0] && lv <= UNCUT_LEVELS[gem][1]) return { name, type: `${gem} (Level ${lv})`, uncutLevel: true };
  }
  return { name, type };
}

export function buildQuery(st: AppState): TradeQuery {
  const stats: TradeQuery['query']['stats'] = [];
  for (const g of st.groups) {
    if (!g.on) continue;
    const weighted = GROUP_HAS_WEIGHT.includes(g.type);
    const filters = g.rows.filter((r) => r.on && S[r.k]).map((r) => {
      const f: StatFilter = { id: fullId(S[r.k], r.t), disabled: false };
      const v: StatFilter['value'] = range(r.min, r.max) || {};
      if (weighted) v.weight = has(r.w) ? +(r.w as number) : 1;
      if (Object.keys(v).length) f.value = v;
      return f;
    });
    if (!filters.length) continue;
    const grp: TradeQuery['query']['stats'][0] = { type: g.type, filters };
    const gv = GROUP_HAS_VALUE.includes(g.type) ? range(g.min, g.max) : undefined;
    if (gv) grp.value = gv;
    stats.push(grp);
  }
  if (!stats.length) stats.push({ type: 'and', filters: [] });

  const q: TradeQuery = { query: { status: { option: st.status }, stats, filters: {} }, sort: { price: 'asc' } };
  const put = (group: string, id: string, body: Range | { option: string }) => {
    (q.query.filters[group] ??= { filters: {} }).filters[id] = body;
  };

  const item = siteItem(st);
  if (item.name) q.query.name = item.name;
  if (item.type) q.query.type = item.type;
  if (st.cat) put('type_filters', 'category', { option: st.cat });
  const rarity = st.rarity || (item.unknown ? 'unique' : '');
  if (rarity) put('type_filters', 'rarity', { option: rarity });
  if (has(st.ilvl)) put('type_filters', 'ilvl', { min: +st.ilvl });

  for (const [key, val] of Object.entries(st.filters)) {
    const d = FILTER_DEFS.get(key);
    if (!d || !val || (item.uncutLevel && key === 'misc_filters.gem_level')) continue;
    if (d.kind === 'option') {
      if (val.option && d.options?.some(([o]) => o === val.option)) put(d.group, d.id, { option: val.option });
    } else {
      const v = range(val.min, val.max);
      if (v) put(d.group, d.id, v);
    }
  }

  const p: Range & { option?: string } = range(st.pmin, st.pmax) || {};
  if (st.cur) p.option = st.cur;
  if (Object.keys(p).length) put('trade_filters', 'price', p as Range);
  return q;
}

/** League name to use in the link: a listed one, the custom name, or Standard. */
export function leagueName(st: AppState): string {
  return LEAGUES.includes(st.league) ? st.league : (st.lgcustom.trim() || 'Standard');
}

/** The link that opens the trade site with the search already set. */
export function buildUrl(st: AppState, q: TradeQuery = buildQuery(st)): string {
  return TRADE_BASE + encodeURIComponent(leagueName(st)) + '?q=' + encodeURIComponent(JSON.stringify(q));
}
