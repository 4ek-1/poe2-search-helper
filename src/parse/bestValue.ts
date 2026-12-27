/**
 * "Best value" and priorities: one weighted sum (the trade site's "Weighted Sum v2")
 * over the stats the request names.
 *
 * Each stat is put on one scale first: its weight is 100 ÷ a target value, so a stat at
 * its target scores 100 points, whatever its size (100 life and 25% chaos res count the
 * same). The target is the number the person gave, the pasted item's own value, or a
 * typical good roll (rules.ts TYPICAL). Priorities multiply that: with 3 ranked stats the
 * first counts ×3, the second ×2, the third ×1; a stat with no rank counts ×1.
 * The sum must reach a share of the full score: 90% of the targets the person or the
 * item gave, 60% of typical rolls.
 *
 * Players do the same by hand (weights like chaos res 2, ele res 1, mana 0.5 and a minimum
 * on the total); see README for sources.
 */
import { findRef, S } from '../stats/stats';
import type { ParsedGroup, ParsedRequest, ParsedStat } from '../types';
import { TYPICAL } from './rules';

export interface WStat extends ParsedStat {
  /** 1 = most important */
  rank?: number;
  /** the value that scores 100 points */
  target?: number;
  /** where target came from: the person or an item (strict), or a typical roll */
  from?: 'user' | 'item' | 'typical';
}

/** How much each part of the full score the sum has to reach. */
export const KEEP_USER = 0.9;
export const KEEP_TYPICAL = 0.6;

const r2 = (v: number) => Math.round(v * 100) / 100;

/** Priority multiplier for each stat: ranked first highest, unranked ×1. */
export function factors(stats: WStat[]): number[] {
  const ranks = stats.map((s) => s.rank).filter((r): r is number => !!r);
  if (!ranks.length) return stats.map(() => 1);
  // squeeze ranks to 1..n so "อันดับ 1, อันดับ 3" works like 1 and 2
  const order = [...new Set(ranks)].sort((a, b) => a - b);
  const n = order.length;
  const extra = stats.some((s) => !s.rank) ? 1 : 0;
  return stats.map((s) => (s.rank ? n - order.indexOf(s.rank) + extra : 1));
}

const refOf = (s: WStat): string | undefined =>
  s.ref ?? (typeof s.key === 'number' ? S[s.key]?.r : undefined);

/**
 * Builds the weighted-sum group. With `sumMin` (the person gave the total, "ผลรวม 150"),
 * weights are the plain priority multipliers and the total is theirs.
 */
export function weightedGroup(stats: WStat[], sumMin?: number | null): ParsedGroup {
  const f = factors(stats);
  if (sumMin != null) {
    return { type: 'weight2', min: sumMin, stats: stats.map((s, i) => strip(s, f[i])) };
  }
  const tg = stats.map((s) => {
    if (s.target && s.target > 0) return { v: s.target, keep: s.from === 'typical' ? KEEP_TYPICAL : KEEP_USER };
    if (s.min != null && s.min > 0) return { v: s.min, keep: KEEP_USER };
    const ref = refOf(s);
    const t = ref ? TYPICAL[ref] : undefined;
    return t ? { v: t, keep: KEEP_TYPICAL } : null;
  });
  if (tg.some((x) => !x)) {
    // a stat with no scale: plain multipliers, no total (the site sorts nothing for us)
    return { type: 'weight2', min: null, stats: stats.map((s, i) => strip(s, f[i])) };
  }
  let min = 0;
  const out = stats.map((s, i) => {
    const t = tg[i]!;
    min += f[i] * 100 * t.keep;
    return strip(s, r2((f[i] * 100) / t.v));
  });
  return { type: 'weight2', min: Math.floor(min), stats: out };
}

/** Weighted rows carry no own min/max: in Weighted Sum v2 a stat outside its range scores 0. */
function strip(s: WStat, weight: number): ParsedStat {
  const { rank: _r, target: _t, from: _f, min: _m, max: _x, ...rest } = s;
  return { ...rest, weight };
}

/**
 * The words asked for the best roll but the reader (Claude) gave plain conditions:
 * turn them into the sum the words ask for. One stat: a sum of just that stat.
 */
export function toBest(p: ParsedRequest): void {
  if (p.groups?.some((g) => g.type === 'weight' || g.type === 'weight2')) return;
  // the reader already split the request (must-have + "at least N"): keep that, add a sum to sort by
  const grouped = (p.groups ?? []).filter((g) => g.type === 'count' || g.type === 'and').flatMap((g) => g.stats);
  if (grouped.length) {
    p.groups!.push({ ...weightedGroup([...p.stats, ...grouped]), min: null });
    p.best = true;
    return;
  }
  if (!p.stats.length) return;
  const [first] = p.stats;
  const { min, max: _max, ...rest } = first;
  const group: ParsedGroup = p.stats.length === 1
    ? { type: 'weight2', min: min ?? 1, stats: [{ ...rest, weight: 1 }] }
    : weightedGroup(p.stats);
  p.groups = [group, ...(p.groups ?? [])];
  p.stats = [];
  p.best = true;
}

/**
 * A stat the person typed in the site's own words wins over the reader's look-alike
 * ("total Resistance" typed, "total Elemental Resistance" picked).
 */
export function keepTyped(p: ParsedRequest, typed: ParsedStat[]): void {
  if (!typed.length) return;
  const rows = [...p.stats, ...(p.groups ?? []).flatMap((g) => g.stats)];
  const used = new Set(rows.map((s) => s.key));
  const own = new Set(typed.map((t) => t.key));
  const swap = new Map<number, ParsedStat>();
  for (const row of rows) {
    const k = row.key;
    if (typeof k !== 'number' || own.has(k) || swap.has(k)) continue;
    const missing = typed.filter((t) => !used.has(t.key) && sameStat(t, k));
    if (missing.length === 1) swap.set(k, missing[0]);
  }
  for (const row of rows) {
    const t = typeof row.key === 'number' ? swap.get(row.key) : undefined;
    if (t) { row.key = t.key; row.type = t.type; }
  }
}

/** Same stat or the same family (any resistance → total elemental resistance, life → life). */
export function sameStat(a: ParsedStat, key: number): boolean {
  const k = typeof a.key === 'number' ? a.key : a.ref ? findRef(a.ref, a.want) : -1;
  if (k === key) return true;
  const ra = S[k]?.r || '', rb = S[key]?.r || '';
  const fam = (r: string) => /Resistance/.test(r) && !/Chaos|Maximum/.test(r) ? 'eleres'
    : /Chaos Resistance/.test(r) ? 'chaos' : /maximum Life$/.test(r) && !/%/.test(r) ? 'life'
      : /maximum Energy Shield$/.test(r) && !/%/.test(r) ? 'es' : /maximum Mana$/.test(r) && !/%/.test(r) ? 'mana' : r;
  return !!ra && fam(ra) === fam(rb);
}
