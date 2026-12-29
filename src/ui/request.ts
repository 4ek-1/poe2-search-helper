import { EXAMPLES, EXAMPLES_EN } from '../config';
import { getLang, onLang, t } from '../i18n';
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
const sortTip = (): string => t('บนเว็บเทรด กดคำว่า Sum ใต้ไอเทมชิ้นไหนก็ได้ เพื่อเรียงค่าสูงสุดก่อน',
  'On the trade site, click "Sum" under any item to sort the highest first');
const noStatTip = (): string => t('ยังใส่ผลรวมให้ไม่ได้ บอกชื่อค่าที่อยากได้สูงสุดด้วย (ถ้าเป็นเกราะ หลบหลีก หรือ ES บนชิ้น ใส่ตัวเลขขั้นต่ำ)',
  'No sum added yet: name the stat you want highest (for armour, evasion or ES on the item, give a minimum number)');

/** The extra line a "best" request needs after the usual status. Decided now, worded when shown. */
function bestTip(wantsBest: boolean): () => string {
  if (!wantsBest) return () => '';
  const summed = st.groups.some((g) => g.type === 'weight2' && g.rows.length);
  return () => ` · ${summed ? sortTip() : noStatTip()}`;
}

const openBelow = (): string => t(' กดเปิดเว็บเทรดด้านล่างได้เลย', '. Open the trade site below.');
const noStats = (): string => t('ยังจับสเตตัสไม่ได้ ลองเขียนชื่อสเตตัสให้ชัดขึ้น หรือเพิ่มเองที่แท็บสเตตัส',
  'No stats found. Try naming the stat more clearly, or add it yourself in the Stats tab.');

/** Read the request box: the bot when chosen and allowed (ui/reader), the script otherwise. */
export async function doParse(): Promise<void> {
  const text = $in('req').value.trim();
  if (!text || busy || !S.length) return;
  logEnd();
  // item text copied in game (Ctrl+C): read it here, no need to ask Claude
  if (looksLikeItem(text)) {
    busy = true;
    setStatus(() => t('กำลังอ่านไอเทม...', 'Reading the item...'));
    try {
      await loadMods();
      const { item, extra } = splitItemText(text);
      const n = applyAndShow(pastedRequest(item, extra).req);
      const tip = bestTip(!!ruleParse(extra).best);
      // the note is worded again each time, so it follows a language change
      setStatus(n ? () => `${t('สคริปต์อ่านไอเทมแล้ว', 'Item read by the script')} · ${pastedRequest(item, extra).note}${tip()}${openBelow()}`
        : () => t('อ่านไอเทมไม่ออก ลองก๊อปใหม่ด้วย Ctrl+Alt+C', 'Could not read the item. Copy it again with Ctrl+Alt+C.'), !n);
      logSearch({ src: 'item', how: 'item', text, ok: !!n, q: query() });
    } catch {
      setStatus(() => t('โหลดข้อมูลม็อดไม่ได้ ลองรีเฟรชหน้า', 'Could not load the mod data. Try reloading the page.'), true);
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
    setStatus(() => t('บอทกำลังอ่านความต้องการ... รอสักครู่', 'The bot is reading your request... one moment'));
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
      const tip = bestTip(!!named.best);
      setStatus(n ? () => t('บอทอ่านแล้ว', 'Read by the bot') + (p.note_th ? ` · ${p.note_th}` : '') + tip() + openBelow() : noStats, !n);
      logSearch({ src: 'typed', how: 'claude', text, ok: !!n, ...(p.note_th ? { cant: p.note_th } : {}), q: query() });
    } catch (err) {
      const e = err as { code?: string; reason?: string };
      if (NO_BOT_CODES.includes(e?.code ?? '')) setSample(null);
      const why = (): string => (e?.reason === 'usage_limit'
        ? t('โควตา Claude เต็มตอนนี้', 'Claude usage is at its limit right now')
        : t('บอทตอบไม่ได้ครั้งนี้', 'The bot could not answer this time'));
      const n = applyAndShow(ruleParse(text));
      if (n) remember(text);
      const tip = bestTip(!!rules.best);
      setStatus(n ? () => `${why()}${t(' สคริปต์อ่านแทน', ', so the script read it')}${tip()}${openBelow()}` : noStats, !n);
      logSearch({ src: 'typed', how: 'rules', text, ok: !!n, cant: `Claude อ่านไม่สำเร็จ (${(err as { code?: string })?.code ?? 'ไม่ทราบสาเหตุ'})`, q: query() });
    } finally {
      busy = false;
      $<HTMLButtonElement>('parse').disabled = false;
      snap();
    }
  } else {
    const n = applyAndShow(rules);
    // always say the script read it, and why when the bot is the chosen reader
    const botMissing = !!noBot();
    const who = (): string => (botMissing ? `${noBot() || t('หน้านี้เรียกบอทไม่ได้', 'This page cannot call the bot')}${t(' สคริปต์อ่านแทน', ', so the script read it')}`
      : sample ? t('สคริปต์อ่านแล้ว (คำขอแบบจัดอันดับใช้สคริปต์เสมอ)', 'Read by the script (ranked requests always use it)')
        : t('สคริปต์อ่านแล้ว', 'Read by the script'));
    const single = st.groups.some((g) => g.type === 'weight2' && g.rows.length === 1);
    const how = (): string => (weighted ? t(' · ผลรวมถ่วงน้ำหนักตามอันดับ (อันดับ 1 นับมากสุด)', ' · weighted sum by rank (rank 1 counts most)')
      : single ? t(' · ใส่ผลรวมของค่าที่เล็งให้แล้ว', ' · added a sum of the stat you want') : '');
    const tip = bestTip(!!rules.best);
    setStatus(n ? () => `${who()}${how()}${tip()}${openBelow()}` : noStats, !n);
    logSearch({ src: 'typed', how: 'rules', text, ok: !!n, q: query() });
    if (n) remember(text);
    snap();
  }
}

/** Read the clipboard into the box and search. Called on a tap of the paste button. */
export async function pasteNow(): Promise<void> {
  try {
    const text = await navigator.clipboard.readText();
    if (!text.trim()) { setStatus(() => t('คลิปบอร์ดว่าง ก๊อปไอเทมในเกมด้วย Ctrl+C ก่อน แล้วกดวางอีกครั้ง', 'The clipboard is empty. Copy an item in game with Ctrl+C, then press Paste again.')); return; }
    $in('req').value = text; st.req = text;
    void doParse();
  } catch {
    setStatus(() => t('เบราว์เซอร์ไม่ให้อ่านคลิปบอร์ด กดค้างในช่องด้านล่างแล้วเลือก "วาง" แทน', 'The browser will not read the clipboard. Press and hold the box and choose "Paste".'));
  }
}

const examples = (): readonly string[] => (getLang() === 'en' ? EXAMPLES_EN : EXAMPLES);
function renderExamples(): void {
  $('ex').innerHTML = examples().map((x, i) => `<button class="chip" data-x="${i}">${esc(x)}</button>`).join('');
}

/** Quick search: request box, example chips, search and clear buttons. */
export function initRequest(): void {
  renderExamples();
  onLang(renderExamples);
  $('ex').onclick = (ev) => {
    const b = (ev.target as HTMLElement).closest<HTMLElement>('[data-x]');
    if (!b) return;
    openMode('type');
    $in('req').value = examples()[Number(b.dataset.x)];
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
