/**
 * Website, public lane: a small Cloudflare Turnstile box shows once when the site opens (at the end
 * of the page, never over it) and goes away when it is passed; the device is then remembered for a
 * while (web/worker.ts PASS_MS). Only when it needs a tick does it come up above the bottom bar.
 * Not passed, blocked or offline: searching works all the same and nothing is sent.
 */
import { getLang } from '../i18n';
import { getPass, pass, siteKey } from '../web/client';
import { $ } from './dom';

const API = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
interface Turnstile { render(el: HTMLElement, options: Record<string, unknown>): string; remove(id: string): void }
declare global { interface Window { turnstile?: Turnstile } }

let wantsTick = false;
/** The first-visit note sits in the same place; the box waits until it is answered. */
export function showTick(): void {
  $('botbox').classList.toggle('ask', wantsTick && $('firstnote').classList.contains('hidden'));
}
const ask = (on: boolean): void => { wantsTick = on; showTick(); };
const box = (on: boolean): void => { $('botbox').classList.toggle('hidden', !on); if (!on) ask(false); };

const loadApi = (): Promise<void> => new Promise((ok, fail) => {
  if (window.turnstile) { ok(); return; }
  const s = document.createElement('script');
  s.src = API;
  s.onload = () => ok();
  s.onerror = () => fail(new Error('turnstile'));
  document.head.append(s);
});

/** 'ok' = this device has a pass; 'off' = the public lane is not set up; 'no' = not passed now. */
export type Checked = 'ok' | 'off' | 'no';
let running: Promise<Checked> | null = null;
let stop: () => void = () => {};
/** At most this many checks per visit, so a refused pass can never loop. */
let left = 5;

/** Runs the check, or joins the one that is on screen. */
export function check(): Promise<Checked> {
  if (pass()) return Promise.resolve('ok');
  if (running) return running;
  if (left <= 0) return Promise.resolve('no');
  left--;
  const mine = run().catch((): Checked => 'no').finally(() => { if (running === mine) { running = null; box(false); } });
  running = mine;
  return mine;
}

/** Takes the box away (the person switched sending off). */
export function cancelCheck(): void { stop(); }

/** Brings the box up if one is waiting (feedback was sent from another tab). */
export function raise(): void { if (running) ask(true); }

async function run(): Promise<Checked> {
  let cancelled = false;
  stop = () => { cancelled = true; };
  const key = await siteKey();
  if (key === 'off') return 'off';
  if (!key) return 'no';
  await loadApi();
  if (cancelled) return 'no';
  box(true);
  let id = '';
  const done = await new Promise<Checked>((end) => {
    stop = () => end('no');
    id = window.turnstile!.render($('botwidget'), {
      sitekey: key, theme: 'dark', language: getLang(),
      callback: (token: string) => { void getPass(token).then((ok) => end(ok ? 'ok' : 'no')); },
      'before-interactive-callback': () => ask(true),
      // true = handled here, nothing in the console; the page goes on without the log
      'error-callback': () => { end('no'); return true; },
    });
  });
  try { window.turnstile?.remove(id); } catch { /* already gone */ }
  return done;
}

export function initBotCheck(): void {
  stop();
  running = null;
  wantsTick = false;
  left = 5;
  $('botlater').onclick = () => ask(false);
}
