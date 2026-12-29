/**
 * Entry point. The page has four icon tabs (ui/tabs) and a bottom bar with the link:
 *   quick   – ui/quickmenu: a menu of big choices, then one mode with a back button:
 *             type (typed text or a pasted item) → ui/request (box → parse/ruleParser, parse/itemText, or parse/claudeParser),
 *             kit → ui/kits (src/kits.ts), preset → ui/presets, more → ui/recent + example chips;
 *             ui/summary (chips) shows the result in every mode
 *   stats   – ui/groups, ui/suggest
 *   filters – ui/settings (category, rarity, price, ilvl) + ui/filters (trade/filterDefs)
 *   set     – ui/lang (Thai / English, see i18n.ts) + ui/settings (league, seller) + ui/reader (bot or script reads the words) + link text and JSON
 *   result  – ui/feedback: "did you find it?" and the search log (log.ts)
 *   website – no artifact host: the bot choice is hidden; ui/tracking (send searches or not) + ui/botcheck, ui/contact (feedback), ui/owner (/#owner), all through web/
 *   bottom  – ui/output: open button and copy; ui/reset: clear-all button with undo; link built by trade/query; ui/keyboard hides it while the phone keyboard is up
 */
import type { SampleFn } from './parse/claudeParser';
import { hot, restore, st } from './state';
import { loadItems, typeNames, uniqueNames } from './items/items';
import { loadStats } from './stats/load';
import { S } from './stats/stats';
import { $, $in, esc, setStatus } from './ui/dom';
import { initCopy, onOutput, renderOutput } from './ui/output';
import { initSummary, renderSummary } from './ui/summary';
import { initTabs } from './ui/tabs';
import { initReader, scriptOnly, setSample } from './ui/reader';
import { t } from './i18n';
import { initContact } from './ui/contact';
import { initLang } from './ui/lang';
import { initOwner } from './ui/owner';
import { initTracking } from './ui/tracking';
import { initRequest } from './ui/request';
import { initFilters, renderFilters } from './ui/filters';
import { initGroups, renderGroups } from './ui/groups';
import { initPresets } from './ui/presets';
import { initKits } from './ui/kits';
import { initQuickMenu } from './ui/quickmenu';
import { initKeyboard } from './ui/keyboard';
import { initReset } from './ui/reset';
import { initFeedback } from './ui/feedback';
import { initSettings, syncSettings } from './ui/settings';
import { initSuggest } from './ui/suggest';

function start(snapshot: unknown): void {
  restore(snapshot);
  $in('req').value = st.req || '';
  syncSettings();
  renderFilters();
  setStatus(() => t('กำลังโหลดรายชื่อสเตตัส...', 'Loading the stat list...'));
  loadStats()
    .then((n) => {
      for (const g of st.groups) g.rows = g.rows.filter((r) => S[r.k]);
      renderGroups();
      const ready = (): string => t(`พร้อมใช้ มีสเตตัส ${n.toLocaleString()} รายการ`, `Ready: ${n.toLocaleString()} stats`);
      setStatus(ready);
      setTimeout(() => { if ($('st').textContent === ready()) setStatus(''); }, 3000);
    })
    .catch(() => setStatus(() => t('โหลดรายชื่อสเตตัสไม่สำเร็จ ลองรีเฟรชหน้า', 'Could not load the stat list. Try reloading the page.'), true));
  loadItems()
    .then(() => {
      const opts = (l: string[]) => l.map((n) => `<option value="${esc(n)}"></option>`).join('');
      $('dl-uniq').innerHTML = opts(uniqueNames());
      $('dl-type').innerHTML = opts(typeNames());
    })
    .catch(() => { /* names are optional; stats still work */ });
  renderOutput();
}

onOutput(renderSummary);
initLang(); // first: the fixed text is in the right language before anything is drawn
initTabs();
initSettings();
initReader();
initSummary();
initRequest();
initGroups();
initFilters();
initPresets();
initKits();
initQuickMenu();
initKeyboard();
initReset();
initFeedback();
initSuggest();
initCopy();

const h = hot();
if (h?.ready) h.ready(start); else start(h?.data ?? {});

const use = window.claude?.use;
if (!use) { scriptOnly(); $('readercard').classList.add('hidden'); initTracking(); initContact(); initOwner(); } // the website
else use('sample')
  .then((s) => setSample(s ? (s as SampleFn) : null))
  .catch(() => setSample(null)); // the page can't ask Claude; the script reads
