import { CAT_IDS, GROUP_IDS, TYPE_NAME } from '../config';
import { getLang } from '../i18n';
import { S, search, types } from '../stats/stats';
import { FILTER_DEFS } from '../trade/filterDefs';
import type { ModType, ParsedRequest, ParsedStat } from '../types';

/** The `sample` capability the artifact host gives the page (ask Claude). */
export type SampleFn = (prompt: string, opts: {
  tools?: Array<{ name: string; description: string; inputSchema: object; execute: (a: any) => unknown }>;
  modelTier?: string;
}) => Promise<{ text?: string }>;

const REV_TYPE = Object.fromEntries(Object.entries(TYPE_NAME).map(([k, v]) => [v, k])) as Record<string, ModType>;

/**
 * Filters Claude may not set: the built-in words own them, because a wrong guess empties the
 * search ("price with note" matches almost nothing).
 */
export const RULES_ONLY_FILTERS: readonly string[] = ['trade_filters.sale_type', 'trade_filters.collapse'];

/** Filter keys, what each one is (its Thai label) and allowed options, listed for Claude. */
function filterList(): string {
  return [...FILTER_DEFS.entries()].filter(([k]) => !RULES_ONLY_FILTERS.includes(k)).map(([k, d]) =>
    d.kind === 'option' ? `${k} "${d.th}" (option: ${(d.options || []).map((o) => o[0]).filter(Boolean).join('|')})` : `${k} "${d.th}" (min/max)`).join('; ');
}

function prompt(text: string): string {
  return `You turn a Path of Exile 2 trade request into trade-site search filters. The request may be in Thai or English, with gamer slang.
Request: """${text}"""

Item names (uniques, base types, currency, gems) are handled by the page; do not put them in stats.
Steps: call search_stats for each stat the request mentions (try another wording if nothing fits). Prefer pseudo "total" stats for life, mana, energy shield, resistances and attributes. When the request writes a stat in the trade site's own words, use exactly that stat: "+#% total Resistance" counts chaos too and is not "total Elemental Resistance". Prefer non-local stats unless the item is a weapon/armour and the stat is a local item property. "+2 spell" means "+# to Level of all Spell Skills". A bare number next to a stat is the minimum.
Then answer with ONLY one JSON object, no prose:
{"category": one of [${CAT_IDS.join(', ')}] or null,
 "rarity": "rare"|"unique"|"magic"|"normal"|"nonunique"|null,
 "ilvl_min": number|null,
 "price_max": number|null,
 "currency": "exalted"|"divine"|"chaos"|null,
 "price_min": number|null,
 "stats": [STAT, ...],
 "groups": [{"type": one of [${GROUP_IDS.join(', ')}], "min": number|null, "max": number|null, "stats": [STAT, ...]}],
 "filters": {"<key>": {"min": number|null, "max": number|null, "option": string|null}},
 "note_th": "one short ${getLang() === 'en' ? 'English' : 'Thai'} sentence about anything you could not map, or empty"}
where STAT = {"key": number from search_stats, "type": "pseudo"|"explicit"|"implicit"|"rune"|"enchant"|"desecrated"|"fractured", "min": number|null, "max": number|null, "weight": number|null}.
"stats" is the main group: every stat in it must match. Use "groups" only when the request needs it:
- count: "at least N of these" (e.g. "3 of 4 resistances 20+ each" = count group min 3, each stat min 20).
- weight2: a weighted sum, e.g. "resistances plus life total 150" = weight2 group min 150, each stat weight 1 (use other weights when asked). Prefer weight2 over weight.
- not: stats the item must not have ("no chaos res", "ไม่เอา ...").
- if: stats that are optional but must be in range when present.
Player shorthand: "a + b" with spaces means both; "a/b" or "หรือ" means either one, so use a count group with min 1 ("melee/attack skill +4/+2" = count min 1: melee skills min 4, attack skills min 2, in that order); a number with "+" stuck after it ("2+") means that much or more; ">" means more than, "<" after a stat means at most (set max).
"sandblast vampiric" (any spacing or order) is the single stat "Your Sand Disks are Vampiric". A greatsword is weapon.twosword. "Physical damage" of 400 or more with no % is the weapon's physical DPS: use the equipment_filters.pdps filter, not a stat.
A character level limit ("เลเวลตัวละครไม่เกิน 26", "level req 26") is the req_filters.lvl max, never a price.
A pasted list headed "Required" / "Optional" (a build site's filters): put every Required stat in "stats"; "≥ 1" is its minimum, "Local" means the local stat, "Pseudo" the pseudo type. Optional stats are not required: when the request asks for at least N of them all, put them in a count group with min N minus the number of Required stats; for "ผลรวม"/sum add a weight2 group with min null over all listed stats.
Set a filter, price, rarity or ilvl only when the request itself asks for it; never add one as a guess.
The page handles these by itself, so do not add them and do not mention them in note_th: seller mode (instant buyout "ซื้อทันที", in person), price with note, one item per seller, sorting and "best value".
Allowed filter keys: ${filterList()}. Use filters for weapon DPS/pDPS/eDPS, armour/evasion/ES on the item, quality, rune sockets, required level/attributes (usually max), corrupted/identified/fractured/mirrored state ("true"/"false"), listed within (trade_filters.indexed), and waystone tier/pack size/IIR (map_filters).`;
}

/** Asks Claude to read the request, giving it a stat-search tool over the bundled list. */
export async function claudeParse(sample: SampleFn, text: string): Promise<ParsedRequest> {
  const tools = [{
    name: 'search_stats',
    description: 'Search the Path of Exile 2 trade stat list. Use English item-mod wording such as "maximum Life", "Movement Speed", "Level of all Spell Skills", "total Elemental Resistance". Returns up to 10 candidates with key, text (# is the number), mod types, and local=true for stats that only count on the item itself (weapon/armour local).',
    inputSchema: { type: 'object', properties: { query: { type: 'string' } }, required: ['query'] },
    execute: ({ query }: { query?: unknown }) => search(String(query || ''), 10).map((i) => ({
      key: i, text: S[i].r, types: types(S[i]).map((c) => TYPE_NAME[c]), local: !!S[i].l, note: S[i].e || undefined,
    })),
  }];
  const r = await sample(prompt(text), { tools, modelTier: 'default' });
  const txt = r.text || '';
  const a = txt.indexOf('{'), b = txt.lastIndexOf('}');
  if (a < 0 || b < 0) throw new Error('no json');
  type RawStat = { key: unknown; type?: string; min?: number | null; max?: number | null; weight?: number | null };
  const p = JSON.parse(txt.slice(a, b + 1)) as Omit<ParsedRequest, 'stats' | 'groups'> & {
    stats?: RawStat[]; groups?: Array<{ type: string; min?: number | null; max?: number | null; stats?: RawStat[] }>;
  };
  const mapStats = (list?: RawStat[]): ParsedStat[] => (Array.isArray(list) ? list : []).map((s) => ({
    key: Number(s.key), type: s.type ? REV_TYPE[s.type] : undefined, min: s.min, max: s.max, weight: s.weight,
  }));
  return {
    ...p,
    stats: mapStats(p.stats),
    groups: (Array.isArray(p.groups) ? p.groups : [])
      .filter((g) => GROUP_IDS.includes(g.type as never))
      .map((g) => ({ type: g.type as never, min: g.min, max: g.max, stats: mapStats(g.stats) })),
    filters: p.filters && typeof p.filters === 'object' ? p.filters : undefined,
    // item names come from the bundled name list (see ui/request.ts), never from a guess
    name: undefined,
    type: undefined,
  };
}
