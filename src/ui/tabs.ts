/**
 * Icon tabs at the bottom: quick search, shortcuts, stats, filters, settings.
 * Any element with data-goto="<tab>" also switches tab.
 */
export type Tab = 'quick' | 'short' | 'stats' | 'filters' | 'set';
const TABS: readonly Tab[] = ['quick', 'short', 'stats', 'filters', 'set'];
let current: Tab = 'quick';

export const currentTab = (): Tab => current;

export function showTab(t: Tab): void {
  if (!TABS.includes(t)) return;
  current = t;
  document.querySelectorAll<HTMLElement>('[data-pane]').forEach((p) => p.classList.toggle('hidden', p.dataset.pane !== t));
  document.querySelectorAll<HTMLElement>('.tabs [data-tab]').forEach((b) => {
    const on = b.dataset.tab === t;
    b.classList.toggle('on', on);
    if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
  window.scrollTo({ top: 0 });
}

export function initTabs(): void {
  document.addEventListener('click', (ev) => {
    const b = (ev.target as HTMLElement).closest<HTMLElement>('[data-tab],[data-goto]');
    if (b) showTab((b.dataset.tab || b.dataset.goto) as Tab);
  });
  document.addEventListener('goto-tab', (ev) => showTab((ev as CustomEvent<Tab>).detail));
}
