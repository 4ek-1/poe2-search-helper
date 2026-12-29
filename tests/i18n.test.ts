// The page in Thai and in English: every fixed word has both, and the English examples search the same.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { CATS, EXAMPLES, EXAMPLES_EN, GROUP_TYPES, STATUS_EN, TYPE_LABEL_EN } from '../src/config';
import { getLang, say, setLang, t } from '../src/i18n';
import { kitNote, SLOTS, STYLES } from '../src/kits';
import { applyParsed } from '../src/parse/apply';
import { buildQuery } from '../src/trade/query';
import { ruleParse } from '../src/parse/ruleParser';
import { PRESETS } from '../src/presets';
import { FILTER_SECTIONS } from '../src/trade/filterDefs';
import { blank, loadData } from './helpers';

loadData();
const THAI = /[\u0e00-\u0e7f]/;

test('each English example makes the same search as the Thai one in its place', () => {
  assert.equal(EXAMPLES_EN.length, EXAMPLES.length);
  const search = (words: string) => { const st = blank(); applyParsed(st, ruleParse(words)); return buildQuery(st).query; };
  EXAMPLES.forEach((th, i) => {
    assert.doesNotMatch(EXAMPLES_EN[i], THAI);
    assert.deepEqual(search(EXAMPLES_EN[i]), search(th), `${EXAMPLES_EN[i]} ≠ ${th}`);
  });
});

test('every label in the tables has English words', () => {
  const english = [
    ...CATS.map((c) => c[2]), ...Object.values(STATUS_EN), ...Object.values(TYPE_LABEL_EN),
    ...GROUP_TYPES.flatMap((g) => [g[3], g[4]]), ...STYLES.flatMap((s) => [s[3], s[4]]), ...SLOTS.map((s) => s.en),
    ...PRESETS.flatMap((p) => [p.en, p.tipEn]),
    ...FILTER_SECTIONS.flatMap((s) => [s.titleEn, ...(s.hint ? [s.hintEn] : []), ...s.defs.flatMap((d) => [d.en, ...(d.options || []).map((o) => o[2])])]),
  ];
  for (const w of english) { assert.ok(w, 'missing English'); assert.doesNotMatch(w!, THAI); }
});

test('every Thai word fixed in page.html has its English beside it', () => {
  const page = readFileSync(join(process.cwd(), 'src/page.html'), 'utf8')
    .replace(/<!--[\s\S]*?-->|<style>[\s\S]*?<\/style>|<script>[\s\S]*?<\/script>/g, '');
  /** Words code writes itself (ui/owner.ts, ui/summary.ts), and the Thai button's own name. */
  const byCode = ['ล็อกช่องรหัส', 'เปิดเว็บเทรด', 'ไทย', 'ภาษา / Language'];
  const VOID = /^(meta|link|input|br|img|use|path)$/;
  const open: Array<{ name: string; done: boolean }> = [];
  for (const m of page.matchAll(/<(\/?)([a-z0-9]+)((?:\s+[^\s=<>"/]+(?:="[^"]*")?)*)\s*(\/?)>|([^<]+)/gi)) {
    const [, close, name, attrs = '', selfClosed, text] = m;
    if (text !== undefined) {
      const words = text.trim();
      if (THAI.test(words) && !byCode.includes(words)) assert.ok(open.some((e) => e.done), `no English for: ${words}`);
      continue;
    }
    if (close) { while (open.length && open.pop()!.name !== name) { /* unwind */ } continue; }
    for (const [attr, data] of [['placeholder', 'data-en-placeholder'], ['aria-label', 'data-en-aria'], ['title', 'data-en-title']]) {
      const v = new RegExp(`\\s${attr}="([^"]*)"`).exec(attrs)?.[1];
      if (v && THAI.test(v) && !byCode.includes(v)) assert.ok(attrs.includes(`${data}="`), `no ${data} on <${name}> ${v}`);
    }
    if (!selfClosed && !VOID.test(name)) open.push({ name, done: /\sdata-en(-html)?="|\sdata-th-only/.test(attrs) });
  }
});

test('a language change rewrites what was said, and Thai is the default', () => {
  assert.equal(getLang(), 'th');
  const el = { textContent: '', getAttribute: () => null } as unknown as Element;
  const g = globalThis as unknown as { document?: unknown };
  const before = g.document;
  g.document = { documentElement: { lang: 'th' }, querySelectorAll: () => [] };
  say(el, () => t('ลองดู', 'Try it'));
  assert.equal(el.textContent, 'ลองดู');
  setLang('en');
  assert.equal(el.textContent, 'Try it');
  assert.match(kitNote('boots', 'life'), /movement speed/);
  assert.doesNotMatch(kitNote('amulet', 'spell'), THAI);
  setLang('th');
  assert.equal(el.textContent, 'ลองดู');
  g.document = before;
});

test('the source link goes to the public repository and opens apart from this page', () => {
  const page = readFileSync(join(process.cwd(), 'src/page.html'), 'utf8');
  const link = /<a [^>]*id="sourcelink"[^>]*>/.exec(page)?.[0] ?? '';
  assert.match(link, /href="https:\/\/github\.com\/4ek-1\/poe2-search-helper"/);
  assert.match(link, /target="_blank"/);
  assert.match(link, /rel="noopener noreferrer"/);
});
