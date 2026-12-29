import { CATS, LEAGUES } from '../config';
import { onLang, t } from '../i18n';
import { save, snap, st } from '../state';
import type { AppState } from '../types';
import { $, $in, $sel, esc } from './dom';
import { renderOutput } from './output';
import { syncReader } from './reader';

/** Fields in section 3 that map 1:1 to the state. */
const FIELDS = ['status', 'cat', 'rarity', 'cur', 'pmin', 'pmax', 'ilvl', 'iname', 'itype'] as const;
const CUSTOM = '__c';

/** The two menus whose words come from config.ts. */
function fillMenus(): void {
  $('league').innerHTML = LEAGUES.map((l) => `<option>${esc(l)}</option>`).join('') + `<option value="${CUSTOM}">${t('ลีกอื่น...', 'Other league...')}</option>`;
  $('cat').innerHTML = CATS.map(([v, th, en]) => `<option value="${v}">${esc(t(th, en))}</option>`).join('');
}

/** Fill the league and category menus from config.ts. */
export function initSettings(): void {
  fillMenus();
  onLang(() => { fillMenus(); syncSettings(); });

  for (const id of [...FIELDS, 'lgcustom'] as const) {
    $(id).addEventListener('input', () => {
      (st as unknown as Record<string, string>)[id] = $in(id).value;
      if (id === 'status') st.statusBase = ''; // picked by hand: that is the person's choice now
      renderOutput(); save(); snap();
    });
  }
  $('league').addEventListener('input', () => {
    const v = $sel('league').value;
    st.league = v;
    $('lgc').classList.toggle('hidden', v !== CUSTOM);
    renderOutput(); save(); snap();
  });
}

/** Copy the state into section 3's fields. */
export function syncSettings(): void {
  const lg = $sel('league');
  lg.value = LEAGUES.includes(st.league) ? st.league : CUSTOM;
  $in('lgcustom').value = st.lgcustom;
  $('lgc').classList.toggle('hidden', lg.value !== CUSTOM);
  syncReader();
  for (const id of FIELDS) ($(id) as HTMLInputElement).value = String(st[id as keyof AppState] ?? '');
}
