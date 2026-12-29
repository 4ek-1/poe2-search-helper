/** Settings: the page's language. Fixed text is swapped here; each part redraws itself (i18n.onLang). */
import { applyPage, getLang, type Lang, onLang, setLang } from '../i18n';
import { $ } from './dom';

function sync(): void {
  for (const b of $('lang').querySelectorAll<HTMLElement>('[data-lang]')) {
    const on = b.dataset.lang === getLang();
    b.classList.toggle('on', on);
    b.setAttribute('aria-checked', String(on));
  }
}

export function initLang(): void {
  applyPage();
  onLang(sync);
  $('lang').addEventListener('click', (ev) => {
    const b = (ev.target as HTMLElement).closest<HTMLElement>('[data-lang]');
    if (b) setLang(b.dataset.lang as Lang);
  });
  sync();
}
