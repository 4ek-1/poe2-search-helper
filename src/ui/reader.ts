/**
 * Settings: who reads a typed request. The bot (Claude, through the page's `sample` capability,
 * on the viewer's own usage) or the built-in script (runs on this device). The bot is the
 * default; only ranked-priority requests and pasted game items go to the script (ui/request).
 * The choice is kept on this device (state.ts save).
 */
import type { SampleFn } from '../parse/claudeParser';
import { save, snap, st } from '../state';
import type { Reader } from '../types';
import { $ } from './dom';

let sample: SampleFn | null = null;
/** 'wait' until the host says whether the page may ask Claude. */
let host: 'wait' | 'yes' | 'no' | 'web' = 'wait';
let redraw: () => void = () => {};

/** Called when the host answers, and again if Claude turns out to be refused for this view. */
export function setSample(fn: SampleFn | null): void {
  sample = fn;
  host = fn ? 'yes' : 'no';
  redraw();
}

/** On the website there is no bot: the script reads, and nothing says the bot is missing. */
export function scriptOnly(): void {
  sample = null;
  host = 'web';
}

/** The bot to use for this search; null = the script reads it. */
export const bot = (): SampleFn | null => (st.reader === 'bot' ? sample : null);

/** The person chose the bot but it cannot be asked: the words to say so. '' otherwise. */
export function noBot(): string {
  if (st.reader !== 'bot' || sample || host === 'web') return '';
  return host === 'wait' ? 'บอทยังไม่พร้อม' : 'หน้านี้เรียกบอทไม่ได้';
}

/** What the card under the two choices says. */
export function readerNote(): string {
  if (st.reader === 'script') return 'สคริปต์อ่านในเครื่อง ตอบทันที ไม่ใช้โควตา Claude';
  if (sample) return 'บอทอ่านประโยคยาวได้ดีกว่า ใช้โควตา Claude ของคนที่เปิดหน้า คำขอแบบจัดอันดับความสำคัญ และไอเทมที่ก๊อปจากเกม ใช้สคริปต์เสมอ';
  return host === 'wait' ? 'กำลังเช็กว่าเรียกบอทได้ไหม ระหว่างนี้ใช้สคริปต์' : 'ตอนนี้หน้านี้เรียกบอทไม่ได้ จึงใช้สคริปต์อ่านแทน';
}

/** Copy the choice into the settings card. */
export function syncReader(): void {
  for (const b of $('reader').querySelectorAll<HTMLElement>('[data-reader]')) {
    const on = b.dataset.reader === st.reader;
    b.classList.toggle('on', on);
    b.setAttribute('aria-checked', String(on));
  }
  $('readernote').textContent = readerNote();
}

export function initReader(): void {
  redraw = syncReader;
  $('reader').addEventListener('click', (ev) => {
    const b = (ev.target as HTMLElement).closest<HTMLElement>('[data-reader]');
    if (!b) return;
    st.reader = b.dataset.reader as Reader;
    syncReader(); save(); snap();
  });
  syncReader();
}
