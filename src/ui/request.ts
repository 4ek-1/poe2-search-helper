import { EXAMPLES } from '../config';
import { applyParsed } from '../parse/apply';
import { keepTyped, toBest } from '../parse/bestValue';
import { listStats } from '../parse/listText';
import { claudeParse, RULES_ONLY_FILTERS } from '../parse/claudeParser';
import { loadMods, looksLikeItem, splitItemText } from '../parse/itemText';
import { pastedRequest } from '../parse/paste';
import { endgameLevel, ruleParse } from '../parse/ruleParser';
import { logEnd, logSearch } from '../log';
import { snap, st } from '../state';
import { S } from '../stats/stats';
import { buildQuery } from '../trade/query';
import { $, $in, esc, setStatus } from './dom';
import { renderFilters } from './filters';
import { renderGroups } from './groups';
import { syncSettings } from './settings';
import { initRecent, remember } from './recent';
import { openMode } from './quickmenu';
import { bot, noBot, setSample } from './reader';

let busy = false;

/** Claude failures that mean "not on this page view": stop asking. */
const NO_BOT_CODES = ['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled', 'capability_removed', 'tools_unavailable'];

function applyAndShow(p: Parameters<typeof applyParsed>[1]): number {
  const n = applyParsed(st, p);
  syncSettings();
  renderGroups();
  renderFilters();
  return n;
}

const query = (): string => JSON.stringify(buildQuery(st).query);

/** How to sort by the best roll: the link cannot carry a sort, the site sorts on a tap. */
const SORT_TIP = 'บนเว็บเทรด กดคำว่า Sum ใต้ไอเทมชิ้นไหนก็ได้ เพื่อเรียงค่าสูงสุดก่อน';
const NO_STAT_TIP = 'ยังใส่ผลรวมให้ไม่ได้ บอกชื่อค่าที่อยากได้สูงสุดด้วย (ถ้าเป็นเกราะ หลบหลีก หรือ ES บนชิ้น ใส่ตัวเลขขั้นต่ำ)';

/** The extra line a "best" request needs after the usual status. */
function bestTip(wantsBest: boolean): string {
  if (!wantsBest) return '';
  return st.groups.some((g) => g.type === 'weight2' && g.rows.length) ? ` · ${SORT_TIP}` : ` · ${NO_STAT_TIP}`;
}

/** Read the request box: the bot when chosen and allowed (ui/reader), the script otherwise. */
export async function doParse(): Promise<void> {
  const text = $in('req').value.trim();
  if (!text || busy || !S.length) return;
  logEnd();
  // item text copied in game (Ctrl+C): read it here, no need to ask Claude
  if (looksLikeItem(text)) {
    busy = true;
    setStatus('กำลังอ่านไอเทม...');
    try {
      await loadMods();
      const { item, extra } = splitItemText(text);
      const { req, note } = pastedRequest(item, extra);
      const n = applyAndShow(req);
      setStatus(n ? `สคริปต์อ่านไอเทมแล้ว · ${note}${bestTip(!!ruleParse(extra).best)} กดเปิดเว็บเทรดด้านล่างได้เลย` : 'อ่านไอเทมไม่ออก ลองก๊อปใหม่ด้วย Ctrl+Alt+C', !n);
      logSearch({ src: 'item', how: 'item', text, ok: !!n, q: query() });
    } catch {
      setStatus('โหลดข้อมูลม็อดไม่ได้ ลองรีเฟรชหน้า', true);
      logSearch({ src: 'item', how: 'item', text, ok: false, cant: 'โหลดข้อมูลม็อดไม่ได้', q: '' });
    } finally { busy = false; snap(); }
    return;
  }
  const rules = ruleParse(text);
  // only ranked priorities stay with the script: it weighs them the same way every time
  const weighted = !!rules.ranks?.length && !!rules.groups?.some((g) => g.type === 'weight2');
  const sample = bot();
  if (sample && !weighted) {
    busy = true;
    $<HTMLButtonElement>('parse').disabled = true;
    setStatus('บอทกำลังอ่านความต้องการ... รอสักครู่');
    try {
      const p = await claudeParse(sample, text);
      // names ("Kaom's Heart", "Divine Orb") are matched against the item list
      const named = ruleParse(text);
      p.name = named.name; p.type = named.type;
      // seller mode and "price with note" come from the words themselves, never from a guess
      p.status = named.status;
      for (const k of RULES_ONLY_FILTERS) {
        if (p.filters) delete p.filters[k];
        const own = named.filters?.[k];
        if (own) (p.filters ||= {})[k] = own;
      }
      // stat lines typed in the site's own words are used as typed
      keepTyped(p, listStats(text));
      // a level limit the words plainly state is kept even if the bot missed it
      const lvl = named.filters?.['req_filters.lvl'];
      if (lvl) (p.filters ||= {})['req_filters.lvl'] = lvl;
      if (named.best) toBest(p);
      // endgame keys come from the built-in words, which know the trade site's own key types
      if (named.category && (!p.category || /^(map|sanctum)/.test(named.category))) p.category = named.category;
      if (named.type && /^(map|sanctum|currency)/.test(p.category || '') && !named.category) p.category = null;
      // "level 60" on a key is its area level, not a gem level, whoever read the request
      if (p.filters) endgameLevel(p, p.filters);
      if (named.name) p.rarity = 'unique';
      const n = applyAndShow(p);
      if (n) remember(text);
      setStatus(n ? 'บอทอ่านแล้ว' + (p.note_th ? ` · ${p.note_th}` : '') + bestTip(!!named.best) + ' กดเปิดเว็บเทรดด้านล่างได้เลย' : 'ยังจับสเตตัสไม่ได้ ลองเขียนชื่อสเตตัสให้ชัดขึ้น หรือเพิ่มเองที่แท็บสเตตัส', !n);
      logSearch({ src: 'typed', how: 'claude', text, ok: !!n, ...(p.note_th ? { cant: p.note_th } : {}), q: query() });
    } catch (err) {
      const e = err as { code?: string; reason?: string };
      if (NO_BOT_CODES.includes(e?.code ?? '')) setSample(null);
      const why = e?.reason === 'usage_limit' ? 'โควตา Claude เต็มตอนนี้' : 'บอทตอบไม่ได้ครั้งนี้';
      const n = applyAndShow(ruleParse(text));
      if (n) remember(text);
      setStatus(n ? `${why} สคริปต์อ่านแทน${bestTip(!!rules.best)} กดเปิดเว็บเทรดด้านล่างได้เลย` : 'ยังจับสเตตัสไม่ได้ ลองเขียนชื่อสเตตัสให้ชัดขึ้น หรือเพิ่มเองที่แท็บสเตตัส', !n);
      logSearch({ src: 'typed', how: 'rules', text, ok: !!n, cant: `Claude อ่านไม่สำเร็จ (${(err as { code?: string })?.code ?? 'ไม่ทราบสาเหตุ'})`, q: query() });
    } finally {
      busy = false;
      $<HTMLButtonElement>('parse').disabled = false;
      snap();
    }
  } else {
    const n = applyAndShow(rules);
    // always say the script read it, and why when the bot is the chosen reader
    const who = noBot() ? `${noBot()} สคริปต์อ่านแทน`
      : sample ? 'สคริปต์อ่านแล้ว (คำขอแบบจัดอันดับใช้สคริปต์เสมอ)' : 'สคริปต์อ่านแล้ว';
    const single = st.groups.some((g) => g.type === 'weight2' && g.rows.length === 1);
    const how = weighted ? ' · ผลรวมถ่วงน้ำหนักตามอันดับ (อันดับ 1 นับมากสุด)'
      : single ? ' · ใส่ผลรวมของค่าที่เล็งให้แล้ว' : '';
    setStatus(n ? `${who}${how}${bestTip(!!rules.best)} กดเปิดเว็บเทรดด้านล่างได้เลย` : 'ยังจับสเตตัสไม่ได้ ลองเขียนชื่อสเตตัสให้ชัดขึ้น หรือเพิ่มเองที่แท็บสเตตัส', !n);
    logSearch({ src: 'typed', how: 'rules', text, ok: !!n, q: query() });
    if (n) remember(text);
    snap();
  }
}

/** Read the clipboard into the box and search. Called on a tap of the paste button. */
export async function pasteNow(): Promise<void> {
  try {
    const text = await navigator.clipboard.readText();
    if (!text.trim()) { setStatus('คลิปบอร์ดว่าง ก๊อปไอเทมในเกมด้วย Ctrl+C ก่อน แล้วกดวางอีกครั้ง'); return; }
    $in('req').value = text; st.req = text;
    void doParse();
  } catch {
    setStatus('เบราว์เซอร์ไม่ให้อ่านคลิปบอร์ด กดค้างในช่องด้านล่างแล้วเลือก "วาง" แทน');
  }
}

/** Quick search: request box, example chips, search and clear buttons. */
export function initRequest(): void {
  $('ex').innerHTML = EXAMPLES.map((x, i) => `<button class="chip" data-x="${i}">${esc(x)}</button>`).join('');
  $('ex').onclick = (ev) => {
    const b = (ev.target as HTMLElement).closest<HTMLElement>('[data-x]');
    if (!b) return;
    openMode('type');
    $in('req').value = EXAMPLES[Number(b.dataset.x)];
    st.req = $in('req').value;
    void doParse();
  };
  $('req').oninput = () => { st.req = $in('req').value; snap(); };
  $('req').addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter' && !ev.shiftKey && !ev.isComposing) { ev.preventDefault(); ($('req') as HTMLTextAreaElement).blur(); void doParse(); }
  });
  $('parse').onclick = () => { void doParse(); };
  initRecent((text) => { openMode('type'); $in('req').value = text; st.req = text; void doParse(); });
  // read the clipboard (item copied in game with Ctrl+C); browsers may say no
  $('paste').onclick = () => { void pasteNow(); };
}
