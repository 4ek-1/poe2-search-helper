/**
 * Phones: hide the bottom dock (open-trade bar + icon tabs) while the on-screen keyboard is up,
 * so it doesn't ride up over the text box (user report, Android, Dec 20 2026).
 * The keyboard can't be detected directly, so: the page is "short" when the visible height
 * drops well below the tallest height seen (keyboard open). The dock comes back when the
 * keyboard closes, e.g. after Enter (search) or the back key.
 */
const TEXT = 'textarea, input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]), [contenteditable]';
let tallest = 0;
let lastWidth = 0;

const viewH = (): number => window.visualViewport?.height ?? window.innerHeight;
const typing = (): boolean => !!document.activeElement?.matches?.(TEXT);

function update(): void {
  const w = window.innerWidth;
  if (w !== lastWidth) { tallest = 0; lastWidth = w; } // rotation: start over
  const h = viewH();
  tallest = Math.max(tallest, h, window.innerHeight);
  const short = tallest > 0 && h < tallest * 0.78;
  document.body.classList.toggle('kb', short && typing());
}

export function initKeyboard(): void {
  update();
  window.visualViewport?.addEventListener('resize', update);
  window.addEventListener('resize', update);
  document.addEventListener('focusin', () => setTimeout(update, 50));
  document.addEventListener('focusout', () => setTimeout(update, 50));
}
