import { TYPE_NAME } from '../config';
import type { ModType, StatEntry } from '../types';

/** The loaded stat list and its search index. Filled by `setStats`. */
export let S: StatEntry[] = [];
let IDX: string[] = [];

export const norm = (s: string): string =>
  s.toLowerCase().replace(/[+#%]/g, ' ').replace(/\s+/g, ' ').trim();

export function setStats(list: StatEntry[]): void {
  S = list;
  IDX = S.map((e) => norm(e.r + ' ' + (e.h || '') + ' ' + (e.l ? 'local' : '')));
}

export const types = (e: StatEntry): ModType[] =>
  (e.i ? Object.keys(e.i) : (e.k || '').split('')) as ModType[];

/** Full trade stat id, e.g. "pseudo.pseudo_total_life". */
export const fullId = (e: StatEntry, t: ModType): string =>
  TYPE_NAME[t] + '.' + (e.i ? e.i[t] : e.s);

/** Default mod type: pseudo, then explicit, then the first one. */
export const defType = (e: StatEntry): ModType => {
  const t = types(e);
  return t.includes('p') ? 'p' : t.includes('x') ? 'x' : t[0];
};

/** Listed by the trade site but carried by no item: flat Spirit under its "base" id (checked on the site, Dec 2026). */
export const unused = (e: StatEntry): boolean => e.e === 'base_spirit';

export const label = (e: StatEntry): string =>
  e.r + (e.l || e.e === 'base_spirit' ? ' (local)' : '');

/** Token search over English + Thai text. Returns stat indexes, best first. */
export function search(query: string, n = 12): number[] {
  const q = norm(query);
  if (!q) return [];
  const toks = q.split(' ');
  const res: Array<[number, number]> = [];
  for (let i = 0; i < S.length; i++) {
    const hay = IDX[i];
    if (!toks.every((t) => hay.includes(t))) continue;
    const e = S[i];
    if (unused(e)) continue;
    let sc = 100 - e.r.length / 4;
    if (types(e).includes('p')) sc += 25;
    if (e.l) sc -= 6;
    if (norm(e.r).startsWith(q) || (e.h && norm(e.h).startsWith(q))) sc += 10;
    res.push([sc, i]);
  }
  return res.sort((a, b) => b[0] - a[0]).slice(0, n).map((r) => r[1]);
}

/**
 * Find a stat by its exact English text. When several share the text,
 * `want` (EE2 id or trade suffix) picks one; otherwise the non-local one.
 */
export function findRef(ref: string, want?: string): number {
  const c: Array<[StatEntry, number]> = [];
  S.forEach((e, i) => { if (e.r === ref && (!unused(e) || want === e.e || want === e.s)) c.push([e, i]); });
  if (!c.length) return -1;
  if (want === 'local' || want === 'global') {
    const m = c.find(([e]) => !!e.l === (want === 'local'));
    if (m) return m[1];
  } else if (want) {
    const m = c.find(([e]) => (e.e || '') === want || (e.s || '') === want);
    if (m) return m[1];
  }
  return (c.find(([e]) => !e.l) || c[0])[1];
}
