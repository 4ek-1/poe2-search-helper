/**
 * Some stats people name never roll on the item type they are searching, so the
 * link finds nothing. This swaps them for what that item really carries, after any
 * of the three readers (built-in rules, Claude, slot kits) has filled the state.
 *  - quivers roll "Critical ... for Attacks", never the plain crit stats;
 *  - a sceptre's Spirit is the item's own value (equipment filter), raised by its
 *    local "% increased Spirit"; flat "+# to Spirit" is for amulets and armour.
 */
import { defType, findRef, S } from '../stats/stats';
import type { AppState, Row } from '../types';

/** Spirit a sceptre has with no roll: the minimum when the request gives no number. */
export const SCEPTRE_SPIRIT = 100;

const QUIVER: ReadonlyArray<readonly [string, string]> = [
  ['#% increased Critical Hit Chance', '#% increased Critical Hit Chance for Attacks'],
  ['#% increased Critical Damage Bonus', '#% increased Critical Damage Bonus for Attack Damage'],
];

function swap(r: Row, ref: string, want?: string): void {
  const k = findRef(ref, want);
  if (k < 0 || k === r.k) return;
  r.k = k;
  r.t = defType(S[k]);
}

export function siteFix(st: AppState): void {
  for (const g of st.groups) {
    for (let i = g.rows.length - 1; i >= 0; i--) {
      const r = g.rows[i], e = S[r.k];
      if (!e) continue;
      if (st.cat === 'armour.quiver') {
        const hit = QUIVER.find(([from]) => from === e.r);
        if (hit) swap(r, hit[1]);
      }
      if (st.cat !== 'weapon.sceptre' || g.type === 'not') continue;
      if (e.r === '#% increased Spirit') swap(r, e.r, 'local');
      else if (e.r === '# to Spirit') {
        if (g.type === 'and') {
          st.filters['equipment_filters.spirit'] ??= { min: r.min === '' ? SCEPTRE_SPIRIT : r.min, max: r.max };
          g.rows.splice(i, 1);
        } else {
          // inside a sum or a count: the % roll; a flat minimum means nothing for it
          swap(r, '#% increased Spirit', 'local');
          r.min = ''; r.max = '';
        }
      }
    }
  }
}
