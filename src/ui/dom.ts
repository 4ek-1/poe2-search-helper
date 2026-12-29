import { say } from '../i18n';

/** Get an element by id; throws if the page markup is missing it. */
export function $<T extends HTMLElement = HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error('missing #' + id);
  return el as T;
}
export const $in = (id: string) => $<HTMLInputElement>(id);
export const $sel = (id: string) => $<HTMLSelectElement>(id);

const ESC: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s: unknown): string => String(s ?? '').replace(/[&<>"']/g, (c) => ESC[c]);

/** Set the status line under the request box. Words given as a function follow a language change. */
export function setStatus(text: string | (() => string), err = false): void {
  const el = $('st');
  say(el, typeof text === 'string' ? () => text : text);
  el.classList.toggle('err', err);
}
