/**
 * Page language: Thai (default) or English, picked in settings and kept on this device.
 * Words only: the typed box reads Thai and English in both.
 *
 *   t(th, en)     the words in the current language (call it when drawing, never at import time)
 *   say(el, fn)   write fn() into el, and write it again after a language change
 *   onLang(fn)    redraw something after a language change
 *   page.html     data-en, data-en-html, data-en-placeholder, data-en-aria, data-en-title hold the
 *                 English of fixed text; data-th-only hides a Thai line that already has an English one
 */
export type Lang = 'th' | 'en';
export const LANG_KEY = 'poe2-search-helper-lang';

function stored(): Lang {
  try { return localStorage.getItem(LANG_KEY) === 'en' ? 'en' : 'th'; } catch { return 'th'; }
}

let lang: Lang = stored();
const redraws: Array<() => void> = [];
const said = new Map<Element, () => string>();

export const getLang = (): Lang => lang;
export const t = (th: string, en: string): string => (lang === 'en' ? en : th);

export function onLang(fn: () => void): void { redraws.push(fn); }

export function say(el: Element, words: () => string): void {
  said.set(el, words);
  el.textContent = words();
}

/** [data attribute, attribute it replaces]; '' = the element's text, 'html' = its markup. */
const PARTS = [
  ['data-en', ''], ['data-en-html', 'html'], ['data-en-placeholder', 'placeholder'],
  ['data-en-aria', 'aria-label'], ['data-en-title', 'title'],
] as const;
/** The Thai words as page.html has them, saved before the first change. */
const thai = new WeakMap<Element, Record<string, string>>();

/** Puts the page's fixed text into the current language. */
export function applyPage(): void {
  document.documentElement.lang = lang;
  for (const [data, target] of PARTS) {
    for (const el of document.querySelectorAll(`[${data}]`)) {
      const read = (): string => (target === '' ? el.textContent : target === 'html' ? el.innerHTML : el.getAttribute(target)) ?? '';
      const kept = thai.get(el) ?? {};
      kept[data] ??= read();
      thai.set(el, kept);
      const words = lang === 'en' ? el.getAttribute(data)! : kept[data];
      if (target === '') el.textContent = words;
      else if (target === 'html') el.innerHTML = words;
      else el.setAttribute(target, words);
    }
  }
  for (const el of document.querySelectorAll('[data-th-only]')) el.classList.toggle('hidden', lang === 'en');
}

export function setLang(next: Lang): void {
  if (next === lang) return;
  lang = next;
  try { localStorage.setItem(LANG_KEY, lang); } catch { /* storage off */ }
  applyPage();
  for (const [el, words] of said) el.textContent = words();
  for (const fn of redraws) fn();
}
