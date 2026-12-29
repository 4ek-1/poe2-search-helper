/**
 * One line under the result: "did you find it?". Two small buttons; the text box shows only
 * after "no". It shows where answers are saved: to everybody on the website, to the owner on the
 * claude.ai page (../log.ts).
 */
import { say, t } from '../i18n';
import { logEnd, logEntry, logFeedback, logOn, logOpen, onLog, initLog } from '../log';
import { st } from '../state';
import { buildQuery } from '../trade/query';
import { $, $in } from './dom';

function show(): void {
  const e = logEntry();
  $('fb').classList.toggle('hidden', !e);
  $('fbmore').classList.toggle('hidden', !e || e.found !== 'no' || !!e.why);
  $('fbask').classList.toggle('hidden', !!e?.found);
  $('fbdone').classList.toggle('hidden', !e?.found);
  const bare = e?.found === 'no' && !e.why;
  say($('fbdone'), () => (bare ? t('จดไว้แล้ว ว่ายังไม่เจอ', 'Noted: not found yet') : t('จดไว้แล้ว ขอบคุณ', 'Noted, thank you')));
}

function send(): void {
  const why = $in('fbtext').value;
  if (!why.trim()) return;
  logFeedback('no', why);
  $in('fbtext').value = '';
  show();
}

export function initFeedback(): void {
  onLog(() => { $in('fbtext').value = ''; show(); });
  $('fb').addEventListener('click', (ev) => {
    const b = (ev.target as HTMLElement).closest<HTMLElement>('[data-fb]');
    if (!b) return;
    logFeedback(b.dataset.fb === 'yes' ? 'yes' : 'no');
    show();
  });
  $('fbsend').addEventListener('click', send);
  $('fbtext').addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); send(); } });
  $('go').addEventListener('click', () => logOpen(JSON.stringify(buildQuery(st).query), st.req.trim()));
  // any other way of starting a search begins a new entry
  $('slots').addEventListener('click', logEnd);
  $('presets').addEventListener('click', logEnd);
  const use = window.claude?.use;
  if (use) void initLog(use).then((on) => $('logline').classList.toggle('hidden', !on || !logOn()));
}
