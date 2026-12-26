/** Mod type letters used in the bundled stat list. */
export type ModType = 'p' | 'x' | 'i' | 'n' | 'r' | 'd' | 'f';

/**
 * One stat from data/stats.json (made by scripts/build_stats.py).
 * Short keys keep the file small.
 */
export interface StatEntry {
  /** English trade text, `#` stands for the number. */
  r: string;
  /** Thai text from Exiled Exchange 2, if any. */
  h?: string;
  /** 1 when the stat is local to the item (weapon/armour property). */
  l?: 1;
  /** Exiled Exchange 2 id, only kept when `r` is shared by several stats. */
  e?: string;
  /** Trade id suffix shared by all mod types, e.g. "stat_3299347043". */
  s?: string;
  /** Mod types available, as letters, e.g. "px". Used with `s`. */
  k?: string;
  /** Per-type trade id suffix, used instead of `s`/`k` when they differ. */
  i?: Partial<Record<ModType, string>>;
}

/** One editable stat row. `k` is the index into the stat list. */
export interface Row {
  k: number;
  t: ModType;
  min: number | string;
  max: number | string;
  on: boolean;
  /** Weight, used only in weight / weight2 groups (empty = 1). */
  w?: number | string;
}

/**
 * Stat group kinds, as the trade site names them in its JSON:
 * and = all must match, not = none may match, if = only checked when present,
 * count = at least N rows match, weight / weight2 = weighted sum (v1 / v2).
 */
export type GroupType = 'and' | 'not' | 'if' | 'count' | 'weight' | 'weight2';

/** One stat group box in section 2. `min`/`max` are the count or sum range. */
export interface Group {
  type: GroupType;
  min: number | string;
  max: number | string;
  on: boolean;
  rows: Row[];
}

/** Value of one extra filter, keyed "group_filters.id" in AppState.filters. */
export interface FilterValue {
  min?: number | string;
  max?: number | string;
  option?: string;
}
export type FilterState = Record<string, FilterValue>;

export type TradeStatus = 'available' | 'securable' | 'onlineleague' | 'online' | 'any';
export type Rarity = 'rare' | 'unique' | 'uniquefoil' | 'magic' | 'normal' | 'nonunique';
export type Currency = 'exalted' | 'divine' | 'chaos' | 'exalted_divine'
  | 'regal' | 'vaal' | 'alch' | 'annul' | 'aug' | 'transmute' | 'mirror';

/** Who reads a typed request: Claude when the page may ask it, or the built-in rules. */
export type Reader = 'bot' | 'script';

/** Everything the page keeps between edits (and across reloads). */
export interface AppState {
  league: string;
  lgcustom: string;
  status: TradeStatus;
  /** The person's own seller choice while the typed words override it for one search ('' = no override). */
  statusBase: TradeStatus | '';
  reader: Reader;
  cat: string;
  rarity: Rarity | '';
  cur: Currency | '';
  pmin: string;
  pmax: string;
  ilvl: string;
  /** Unique item name (trade query.name). */
  iname: string;
  /** Base type, currency or gem name (trade query.type). */
  itype: string;
  req: string;
  groups: Group[];
  /** Group that the stat search box adds to. */
  active: number;
  filters: FilterState;
}

/** A parsed request, from the rule parser or from Claude. */
export interface ParsedStat {
  /** Index into the stat list (Claude path). */
  key?: number;
  /** English stat text to look up (rule path). */
  ref?: string;
  /** Preferred EE2 id or suffix when `ref` is shared. */
  want?: string;
  /** Free text to search when nothing else matched. */
  q?: string;
  type?: ModType;
  min?: number | null;
  max?: number | null;
  weight?: number | null;
  /** Add the row switched off (pasted items: extra stats the user can tick). */
  off?: boolean;
  /** Priority the request gave this stat, 1 = most important. */
  rank?: number;
}

/** An extra stat group (count, sum, not, ...) from a parsed request. */
export interface ParsedGroup {
  type: GroupType;
  min?: number | null;
  max?: number | null;
  stats: ParsedStat[];
}

export interface ParsedRequest {
  category?: string | null;
  rarity?: string | null;
  ilvl_min?: number | null;
  price_max?: number | null;
  price_min?: number | null;
  /** Seller mode the words ask for ("ซื้อทันที"). Only the built-in rules set it. */
  status?: TradeStatus | null;
  currency?: string | null;
  /** Unique item name. */
  name?: string | null;
  /** Base type, currency or gem name. */
  type?: string | null;
  /** Stats for the main "and" group. */
  stats: ParsedStat[];
  /** Extra groups after the main one. */
  groups?: ParsedGroup[];
  /** Extra filters, keyed "group_filters.id" (see trade/filterDefs.ts). */
  filters?: Record<string, { min?: number | null; max?: number | null; option?: string | null }>;
  note_th?: string;
  /** The request asked for the best value / highest total. */
  best?: boolean;
  /** Priorities the request gave, by stat. */
  ranks?: ParsedStat[];
}
