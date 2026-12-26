// Settings "who reads the request": bot or script (v2.7.0).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { blankState, fixGroups, st } from '../src/state';
import { bot, noBot, readerNote, setSample } from '../src/ui/reader';

const fake = async () => ({ text: '' });

test('the bot is the default, and a stored unknown value falls back to it', () => {
  assert.equal(blankState().reader, 'bot');
  const s = { ...blankState(), reader: 'x' as never };
  fixGroups(s);
  assert.equal(s.reader, 'bot');
});

test('bot chosen: used when the page may ask it, and said so when it may not', () => {
  st.reader = 'bot';
  assert.equal(bot(), null);
  assert.equal(noBot(), 'บอทยังไม่พร้อม');
  setSample(fake);
  assert.equal(bot(), fake);
  assert.equal(noBot(), '');
  setSample(null);
  assert.equal(noBot(), 'หน้านี้เรียกบอทไม่ได้');
  assert.match(readerNote(), /เรียกบอทไม่ได้/);
});

test('script chosen: the bot is never asked', () => {
  setSample(fake);
  st.reader = 'script';
  assert.equal(bot(), null);
  assert.equal(noBot(), '');
  assert.match(readerNote(), /สคริปต์/);
  st.reader = 'bot';
});

test('the settings card is in the page', () => {
  const page = readFileSync(join(process.cwd(), 'src/page.html'), 'utf8');
  for (const id of ['reader', 'readernote']) assert.ok(page.includes(`id="${id}"`), id);
  for (const v of ['bot', 'script']) assert.ok(page.includes(`data-reader="${v}"`), v);
});
