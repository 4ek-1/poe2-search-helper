import { LEAGUES, STORAGE_KEY } from './config';
import type { AppState, Group, Row } from './types';

export const newGroup = (type: Group['type'] = 'and', rows: Row[] = []): Group =>
  ({ type, min: '', max: '', on: true, rows });

export const blankState = (): AppState => ({
  league: LEAGUES[0], lgcustom: '', status: 'available', statusBase: '', reader: 'bot', cat: '', rarity: '', cur: '',
  pmin: '', pmax: '', ilvl: '', iname: '', itype: '', req: '', groups: [newGroup()], active: 0, filters: {},
});

export const st: AppState = blankState();

/** Host hot-reload helper (claude.hot), when the artifact host provides it. */
interface Hot { ready?: (cb: (d: unknown) => void) => void; snapshot?: (fn: () => unknown) => void; data?: unknown }
declare global {
  interface Window { claude?: { hot?: Hot; use?: (cap: string) => Promise<unknown> } }
}
export const hot = (): Hot | undefined => window.claude?.hot;

/** Keep the state across the host's live reloads. */
export function snap(): void { hot()?.snapshot?.(() => st); }

let saveT: ReturnType<typeof setTimeout> | undefined;
/** Remember league, seller and who-reads choices in this browser. */
export function save(): void {
  clearTimeout(saveT);
  saveT = setTimeout(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ league: st.league, lgcustom: st.lgcustom, status: st.statusBase || st.status, reader: st.reader })); } catch { /* storage off */ }
  }, 300);
}

/** Make sure there is at least one group and `active` points at one. */
export function fixGroups(s: AppState): void {
  if (!Array.isArray(s.groups) || !s.groups.length) s.groups = [newGroup()];
  if (!(s.active >= 0 && s.active < s.groups.length)) s.active = 0;
  if (!s.filters || typeof s.filters !== 'object') s.filters = {};
  if (s.reader !== 'script') s.reader = 'bot';
}

/** Restore saved choices, then a hot-reload snapshot if there is one. */
export function restore(snapshot: unknown): void {
  try {
    const ls = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (ls) Object.assign(st, ls);
  } catch { /* ignore */ }
  if (snapshot && typeof snapshot === 'object') {
    const s = snapshot as Partial<AppState> & { rows?: Row[] };
    // older pages kept one list of rows instead of groups
    if (s.rows && !s.groups) { const { rows, ...rest } = s; Object.assign(st, rest, { groups: [newGroup('and', rows)] }); }
    else if (s.groups) Object.assign(st, s);
  }
  fixGroups(st);
}
