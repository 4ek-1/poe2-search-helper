/**
 * A build site's filter list pasted with words around it:
 *   Required / 1 / # to Level of all Minion Skills≥ 1 / Optional / 1 / Pseudo+#% total Resistance ...
 * The lines are the trade site's own stat texts, so they are matched exactly.
 * Required stats must all match; "at least N of them all" counts the optional ones;
 * asking for a sum adds a weighted sum over every listed stat, with no minimum.
 */
import { S, types, unused } from '../stats/stats';
import type { ModType, ParsedRequest, ParsedStat } from '../types';
import { weightedGroup } from './bestValue';

const HEADER = /^\s*(required|optional)\s*:?\s*$/i;
/** "อย่างน้อย 2 ออฟจากทั้งหมด", "at least 2 of all": group 1 is N. */
const AT_LEAST = /(?:อย่างน้อย|ขั้นต่ำ|at least|min(?:imum)?)\s*(\d+)\s*(?:ออฟ|อย่าง|ค่า|ตัว|ชนิด|affix(?:es)?|aff?s?|mods?|stats?)?\s*(?:(?:จาก|ใน|of|from)\s*(ทั้งหมด|all))?/i;

const key = (s: string): string => s.toLowerCase().replace(/\+(?=#)/g, '').replace(/\s+/g, ' ').trim();

/** One list line → a stat, or null when it is not a stat text. */
function statLine(line: string): ParsedStat | null {
  let s = line.trim();
  const bound = s.match(/\s*(≥|>=|≤|<=)\s*(\d+(?:\.\d+)?)\s*$/);
  if (bound) s = s.slice(0, bound.index);
  const pseudo = /^pseudo\s*/i.test(s);
  s = s.replace(/^pseudo\s*/i, '');
  const local = /\s*(?:\(local\)|local)\s*$/i.test(s);
  s = s.replace(/\s*(?:\(local\)|local)\s*$/i, '');
  if (!s.includes('#')) return null;
  const want = key(s);
  const hits: number[] = [];
  for (let i = 0; i < S.length; i++) if (!unused(S[i]) && key(S[i].r) === want) hits.push(i);
  if (pseudo && !hits.some((i) => types(S[i]).includes('p'))) {
    for (let i = 0; i < S.length; i++) if (types(S[i]).includes('p') && key(S[i].r).replace('total ', '') === want) hits.push(i);
  }
  if (!hits.length) return null;
  const k = hits.find((i) => (pseudo ? types(S[i]).includes('p') : !!S[i].l === local)) ?? hits[0];
  const t = types(S[k]);
  const type: ModType = pseudo && t.includes('p') ? 'p' : t.includes('x') ? 'x' : t[0];
  const v = bound ? Number(bound[2]) : null;
  const upper = bound ? bound[1] === '≤' || bound[1] === '<=' : false;
  return { key: k, type, min: upper ? null : v, max: upper ? v : null };
}

/** The stats a list names, in the site's own words; [] when the text is not a list. */
export function listStats(text: string): ParsedStat[] {
  const lines = text.split(/\r?\n/);
  const at = lines.findIndex((l) => HEADER.test(l));
  return at < 0 ? [] : lines.slice(at + 1).map(statLine).filter((s): s is ParsedStat => !!s);
}

/** null when the text is not such a list. `words` reads the text around the list. */
export function parseList(text: string, words: (t: string) => ParsedRequest): ParsedRequest | null {
  const lines = text.split(/\r?\n/);
  if (!lines.some((l) => HEADER.test(l))) return null;
  const required: ParsedStat[] = [], optional: ParsedStat[] = [], rest: string[] = [];
  let section: ParsedStat[] | null = null;
  for (const line of lines) {
    const h = line.match(HEADER);
    if (h) { section = h[1].toLowerCase() === 'required' ? required : optional; continue; }
    if (section && /^\s*\d*\s*$/.test(line)) continue;
    const st = section ? statLine(line) : null;
    if (st) section!.push(st);
    else rest.push(line);
  }
  if (!required.length && !optional.length) return null;

  const around = rest.join(' \n ');
  const n = around.match(AT_LEAST);
  const out = words(n ? around.replace(AT_LEAST, ' ') : around);
  const extra = out.stats.filter((x) => ![...required, ...optional].some((y) => y.key === x.key));
  out.stats = [...required, ...extra];
  out.groups = (out.groups ?? []).filter((g) => g.type === 'not');
  const count = n ? Number(n[1]) - (n[2] ? required.length : 0) : 0;
  if (optional.length && count > 0) {
    out.groups.push({ type: 'count', min: Math.min(count, optional.length), stats: optional });
  }
  const listed = [...required, ...optional];
  if (out.best && listed.length) {
    out.groups.push({ ...weightedGroup(listed), min: null });
  } else if (optional.length && count <= 0) {
    // nothing asks for them: keep them as rows the person can tick
    out.stats.push(...optional.map((x) => ({ ...x, off: true })));
  }
  return out;
}
