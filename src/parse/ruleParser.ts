import { matchItem, norm } from '../items/items';
import type { ParsedRequest, ParsedStat } from '../types';
import { weightedGroup } from './bestValue';
import { parseList } from './listText';
import {
  BEST_VALUE, CHAIN, FOCUS_AFTER, FOCUS_BEFORE, IN_ORDER, RANK_LIST, RANK_MARK, RANK_WORDS,
  CATEGORY_RULES, COLLAPSE, COUNT_MARKERS, CURRENCY_WORDS, EACH_MIN, FILTER_NUM_RULES, INDEXED_OPTIONS,
  LISTED, LISTED_TODAY, LISTED_UNITS, NEG_JOIN, NEGATION, NUMBER_REACH, OPTION_RULES, PRE_CATEGORY,
  PCT_GLOBAL, PCT_SWAP, PCT_WORDS, RARITY_BLANK, RARITY_WORDS, REQ_LEVEL, SPELLING, ENDGAME_SPELLING, STAT_RULES, SUM_BARE, SUM_MARKER,
  WEAPON_LOCAL, SALE_RULES, STATUS_RULES,
} from './rules';
import { MAX_MARK, shorthand } from './shorthand';

const NUM = '(\\d+(?:\\.\\d+)?)';
const PRICE_BEFORE = new RegExp(
  '(?:ไม่เกิน|ต่ำกว่า|ไม่ถึง|under|below|max(?:imum)?|budget|งบ|ราคา(?:ไม่เกิน|สูงสุด)?|<=?)\\s*' + NUM + '\\s*([a-zก-๙]+)?');
const PRICE_NAMED = new RegExp(
  '(?:ราคา|งบ|budget|price)\\s*(?:ไม่เกิน|ต่ำกว่า|ไม่ถึง|สูงสุด|under|below|max(?:imum)?|<=?)?\\s*' + NUM + '\\s*([a-zก-๙]+)?');
const PRICE_AFTER = new RegExp(
  NUM + '\\s*(div(?:ine)?s?|ดิไวน์?|ดีไวน์|ดิฟ|ดิว|ดิ|ex(?:alt(?:ed|s)?)?|เอ็กซ์?ซอล\\S*|เอ็กซ์?ซ่า|เอ็กซ์?)(?![a-z])');
const PRICE_MIN = new RegExp('(?:ราคา)?(?:ตั้งแต่|ขั้นต่ำ|at least|from|min(?:imum)? price)\\s*' + NUM + '\\s*(div(?:ine)?s?|ดิไวน์?|ex(?:alt(?:ed|s)?)?|เอ็กซ์?)(?![a-z])');
const BOOTS = /รองเท้า|\bboots?\b|บู[๊้]?ท/;
const BARE_SPEED = /ความเร็ว(?!\s?(?:ใน|การ|โจมตี|ร่าย|สกิล|กระสุน|โพรเจกไทล์|รีโหลด|เคลื่อนที่|วิ่ง|ของ|มิเนียน|สมุน))/g;
const TOP_AFTER = /สูง\s?สุด/;
const GOLD_FEE = /(?:gold\s?fee|ค่าธรรมเนียม(?:ทอง)?|ค่าโกลด์?)\s*(?:ไม่เกิน|under|max|<=?)?\s*(\d[\d,]*)(?:\s?(?:gold|ทอง|โกลด์?))?/;
const ILVL = new RegExp('(?:ilvl|item level|ไอเทมเลเวล|ilv|ไอเลเวล)\\s*' + NUM);

/** A matched stat or filter word. Positions are in the lower-cased text. */
interface Hit { s: number; e: number; ref?: string; want?: string; fkey?: string; bound?: 'min' | 'max'; neg?: boolean; rank?: number }
/** A priority word: a rank for the stat next to it, or rank 1 for the stat before/after. */
interface Mark { s: number; e: number; rank: number; dir: 'near' | 'next' | 'prev' }
interface Num { s: number; e: number; v: number; used: boolean }

/** Words that may stand between a number and its stat in item-mod wording. */
const MOD_GAP = /^\s*%?(?:\s*(?:increased|inc\.?|reduced|more|less|to|total|maximum|max|of|global|additional|\+))*\s*$/;

/** A number this big for "physical damage" (no %) is the weapon's physical DPS: the % mod never rolls that high. */
const PDPS_FROM = 400;
/** What stands between two stats that are either one: "/", "หรือ", "or" (numbers aside). */
const OR_GAP = /^\s*(?:\/|หรือ|or)\s*$/;
const GAP_NUMBERS = new RegExp(`${MAX_MARK}?\\s*\\+?\\d+(?:\\.\\d+)?\\s*%?\\+?|ขึ้นไป`, 'g');
const ALL_RES = '#% total Resistance';
const EACH_RES = ['Fire', 'Cold', 'Lightning', 'Chaos'].map((e) => `#% total to ${e} Resistance`);

const dist = (a: { s: number; e: number }, b: { s: number; e: number }) =>
  b.e <= a.s ? a.s - b.e : b.s >= a.e ? b.s - a.e : 0;

/**
 * Built-in parser: turns Thai/English text into a ParsedRequest with no network.
 * Works on a lower-cased copy of the text and blanks out each part it uses,
 * so the order of the steps below matters.
 */
export function ruleParse(text: string): ParsedRequest {
  // a "Required / Optional" list from a build site has its own shape
  const list = parseList(text, (around) => {
    const w = ruleParse(around);
    // "ผลรวม" around a list asks for the sum even though the words name no stats
    if (SUM_MARKER.test(around.toLowerCase())) w.best = true;
    return w;
  });
  if (list) return list;
  const spelled = [...ENDGAME_SPELLING, ...SPELLING].reduce((x, [re, to]) => x.replace(re, to), norm(text).replace(/[，、]/g, ','));
  let t = ' ' + shorthand(spelled) + ' ';
  // on boots a bare "ความเร็ว" is movement speed
  if (BOOTS.test(t)) t = t.replace(BARE_SPEED, 'ความเร็วเคลื่อนที่');
  const orig = t;
  const out: ParsedRequest = { stats: [] };
  const filters: NonNullable<ParsedRequest['filters']> = {};
  const mask = (s: number, e: number) => { t = t.slice(0, s) + ' '.repeat(e - s) + t.slice(e); };
  const take = (re: RegExp): RegExpMatchArray | null => {
    const m = t.match(re);
    if (m && m.index !== undefined) mask(m.index, m.index + m[0].length);
    return m;
  };

  // item names: "Kaom's Heart", "Sapphire Ring", "divine orb", "ลูกไฟ"
  const item = matchItem(t, (x) => STAT_RULES.some(([re]) => re.test(x)));
  if (item) {
    if (item.name) { out.name = item.name; out.rarity = 'unique'; }
    if (item.type) out.type = item.type;
    if (item.cat && !item.unique) out.category = item.cat;
    mask(item.s, item.e);
  }

  // seller mode and sale type, before "best" and prices can eat their words
  for (const [re, status] of STATUS_RULES) if (take(re)) { out.status = status; break; }
  for (const [re, opt] of SALE_RULES) if (take(re)) {
    if (opt) filters['trade_filters.sale_type'] = { option: opt };
    break;
  }

  // best value and priorities (their numbers are ranks, not stat values)
  let best = !!take(BEST_VALUE);
  const inOrder = !!take(IN_ORDER);
  const marks: Mark[] = [];
  const scanMarks = (re: RegExp, make: (m: RegExpExecArray) => Omit<Mark, 's' | 'e'>) => {
    const g = new RegExp(re.source, 'g');
    let mm: RegExpExecArray | null;
    while ((mm = g.exec(t))) {
      if (!mm[0]) { g.lastIndex++; continue; }
      marks.push({ s: mm.index, e: mm.index + mm[0].length, ...make(mm) });
      mask(mm.index, mm.index + mm[0].length);
    }
  };
  const rankOf = (w: string) => /\d/.test(w) ? +w : RANK_WORDS[w] ?? 1;
  scanMarks(RANK_MARK, (mm) => ({ rank: rankOf(mm[1]), dir: 'near' }));
  scanMarks(RANK_LIST, (mm) => ({ rank: +mm[1], dir: 'next' }));
  scanMarks(FOCUS_BEFORE, () => ({ rank: 1, dir: 'next' }));
  scanMarks(FOCUS_AFTER, () => ({ rank: 1, dir: 'prev' }));
  let chain = false;
  while (take(CHAIN)) chain = true;

  // listed within ... (before price: "ไม่เกิน 3 วัน" is not a price)
  const ls = take(LISTED);
  if (ls) {
    const n = ls[1] ? +ls[1] : 1;
    const per = LISTED_UNITS.find(([re]) => re.test(ls[2]))?.[1] ?? 24;
    const hours = n * per;
    const opt = INDEXED_OPTIONS.find(([h]) => h >= hours) ?? INDEXED_OPTIONS[INDEXED_OPTIONS.length - 1];
    filters['trade_filters.indexed'] = { option: opt[1] };
  } else if (take(LISTED_TODAY)) filters['trade_filters.indexed'] = { option: '1day' };
  if (take(COLLAPSE)) filters['trade_filters.collapse'] = { option: 'true' };
  // required level (before price: "เลเวลใส่ไม่เกิน 65")
  const rl = take(REQ_LEVEL);
  if (rl) filters['req_filters.lvl'] = { max: +rl[1] };

  // gold fee (before price: "ค่าธรรมเนียมไม่เกิน 5000" is not a price)
  const fee = take(GOLD_FEE);
  if (fee) filters['trade_filters.fee'] = { max: +fee[1].replace(/,/g, '') };

  // price
  const pm = take(PRICE_MIN);
  if (pm) {
    out.price_min = +pm[1];
    for (const [re, v] of CURRENCY_WORDS) if (re.test(pm[2])) out.currency = v;
  }
  const m = t.match(PRICE_NAMED) || t.match(PRICE_BEFORE) || t.match(PRICE_AFTER);
  if (m && m.index !== undefined) {
    out.price_max = +m[1];
    const c = (m[2] || '').trim();
    for (const [re, v] of CURRENCY_WORDS) if (re.test(c)) out.currency = v;
    mask(m.index, m.index + m[0].length);
  }
  // item level
  const il = take(ILVL);
  if (il) out.ilvl_min = +il[1];
  // item state (negative forms first, and before the general "ไม่เอา")
  for (const [re, id, opt] of OPTION_RULES) {
    if (filters['misc_filters.' + id]) continue;
    if (take(re)) filters['misc_filters.' + id] = { option: opt };
  }

  const hits: Hit[] = [];
  const scan = (re: RegExp, make: (s: number, e: number) => Hit) => {
    const g = new RegExp(re.source, 'g');
    let mm: RegExpExecArray | null;
    while ((mm = g.exec(t))) {
      if (!mm[0]) { g.lastIndex++; continue; }
      hits.push(make(mm.index, mm.index + mm[0].length));
      mask(mm.index, mm.index + mm[0].length);
      g.lastIndex = mm.index + mm[0].length;
    }
  };
  // item properties with numbers (before rarity: "rare monsters")
  for (const [re, fkey, bound] of FILTER_NUM_RULES) scan(re, (s, e) => ({ s, e, fkey, bound }));

  // rarity
  for (const [re, r] of RARITY_WORDS) if (re.test(t)) { out.rarity = r; break; }
  t = t.replace(RARITY_BLANK, (s) => ' '.repeat(s.length));
  // categories whose words look like stats
  if (!out.category) for (const [re, c] of PRE_CATEGORY) if (take(re)) { out.category = c; break; }

  // group words: count, each, negation (their numbers are taken now)
  const each = take(EACH_MIN);
  let count: number | null = null;
  let countOf: number | null = null;
  let countAt = 0;
  for (const re of COUNT_MARKERS) {
    const cm = take(re);
    if (cm) { count = +cm[1]; countOf = cm[2] ? +cm[2] : null; countAt = cm.index ?? 0; break; }
  }
  const negs: Array<{ s: number; e: number }> = [];
  {
    const g = new RegExp(NEGATION.source, 'g');
    let mm: RegExpExecArray | null;
    while ((mm = g.exec(t))) negs.push({ s: mm.index, e: mm.index + mm[0].length });
    for (const n of negs) mask(n.s, n.e);
  }

  // stats
  for (const [re, ref, want] of STAT_RULES) scan(re, (s, e) => ({ s, e, ref, want }));

  // category
  if (!out.category) for (const [re, c] of CATEGORY_RULES) if (take(re)) {
    // an exact item ("Djinn Barya", "Breach Splinter") is enough on its own: a key word next to it
    // ("กุญแจ เศษบรีช") must not add a category the item may not be in
    if (!(out.type && /^(map|sanctum|currency)/.test(c))) out.category = c;
    break;
  }
  // a waystone's "rarity" is its own filter
  if (out.category?.startsWith('map.')) {
    for (const h of hits) if (h.ref === '#% increased Rarity of Items found') { delete h.ref; h.fkey = 'map_filters.map_iir'; h.bound = 'min'; }
  }

  // sum word, found after stats so "ต้านรวม" stays a stat
  let sumAt: { s: number; e: number } | null = null;
  const sm = t.match(SUM_MARKER);
  if (sm && sm.index !== undefined) sumAt = { s: sm.index, e: sm.index + sm[0].length };
  else {
    const g = new RegExp(SUM_BARE.source, 'g');
    let mm: RegExpExecArray | null;
    while ((mm = g.exec(t))) {
      const s = mm.index + mm[0].length - mm[1].length;
      if (s === 0 || /\s/.test(orig[s - 1])) { sumAt = { s, e: s + mm[1].length }; break; }
      g.lastIndex = s + 1;
    }
  }
  if (sumAt) mask(sumAt.s, sumAt.e);

  hits.sort((a, b) => a.s - b.s);
  // priorities: a rank word goes to the stat right after it (or right before)
  {
    const live = hits.filter((h) => h.ref);
    const GAP_NEXT = /^[\s:=,-]*(?:คือ|is|=)?[\s:=,-]*$/;
    const GAP_PREV = /^[\s:=,-]*(?:[+]?\d+(?:\.\d+)?\s*%?)?[\s,:=-]*$/;
    const JOIN = /^\s*(?:[+]?\d+(?:\.\d+)?\s*%?)?\s*(?:และ|กับ|,|and|&|\+)\s*$/;
    // "อันดับ 1 ชีวิต" or "ชีวิตอันดับ 1": the side the first rank word stands on wins
    const near = marks.filter((m) => m.dir === 'near');
    const before = !near.length || !live.length || near[0].s < live[0].s;
    for (const mk of marks) {
      const next = live.find((h) => h.s >= mk.e && h.s - mk.e <= 14 && GAP_NEXT.test(t.slice(mk.e, h.s)));
      const prev = [...live].reverse().find((h) => h.e <= mk.s && mk.s - h.e <= 14 && GAP_PREV.test(t.slice(h.e, mk.s)));
      const h = mk.dir === 'prev' ? prev : mk.dir === 'next' ? next : before ? next ?? prev : prev ?? next;
      if (!h || h.rank) continue;
      h.rank = mk.rank;
      // "เน้นชีวิตกับต้าน": stats joined to a focused one share its rank
      if (mk.dir === 'next' && mk.rank === 1 && marks.every((x) => x.dir !== 'near')) {
        let at = live.indexOf(h);
        while (live[at + 1] && !live[at + 1].rank && JOIN.test(t.slice(live[at].e, live[at + 1].s))) live[++at].rank = 1;
      }
    }
    if ((chain || inOrder) && !live.some((h) => h.rank)) live.forEach((h, i) => { h.rank = i + 1; });
  }
  // negation: a stat right after "ไม่เอา", or joined to a negated stat by "หรือ"
  let last: { e: number } | null = null;
  for (const h of hits) {
    if (!h.ref) { last = null; continue; }
    const n = negs.find((x) => x.e <= h.s && h.s - x.e <= 8 && /^\s*$/.test(t.slice(x.e, h.s)));
    if (n || (last && h.s - last.e <= 12 && NEG_JOIN.test(t.slice(last.e, h.s)))) { h.neg = true; last = h; } else last = null;
  }

  // numbers
  const nums: Num[] = [];
  const ng = /[+]?\d+(?:\.\d+)?/g;
  let nm: RegExpExecArray | null;
  while ((nm = ng.exec(t))) nums.push({ s: nm.index, e: nm.index + nm[0].length, v: parseFloat(nm[0].replace('+', '')), used: false });
  const nearest = (h: { s: number; e: number }, reach: number): Num | null => {
    let best: Num | null = null, bd = Infinity;
    for (const n of nums) {
      if (n.used) continue;
      const d = dist(h, n);
      if (d < bd && d <= reach) { bd = d; best = n; }
    }
    if (best) best.used = true;
    return best;
  };
  // "ความเร็วสูงสุด": "สูงสุด" left over after the stats means "the highest roll". Inside a stat
  // name ("ต้านไฟสูงสุด") it is already used up; after life/mana/ES it means the maximum.
  const top = t.search(TOP_AFTER);
  if (top >= 0 && !/(?:ชีวิต|เลือด|ไลฟ์|มานา|ชิลด์|พลังงาน|\bes)\s?$/.test(orig.slice(0, top))) best = true;
  // a count, or a sum of a given total, needs two stats or more
  const nPos = hits.filter((h) => h.ref && !h.neg).length;
  const useSum = !!sumAt && nPos >= 2;
  // the sum takes its number first (prefer the first one after the word)
  let sumMin: number | null = null;
  if (useSum && sumAt) {
    const n = nums.find((x) => !x.used && x.s >= sumAt.e && x.s - sumAt.e <= 30) ?? nearest(sumAt, 30);
    if (n) { n.used = true; sumMin = n.v; }
  }

  // pair stats with numbers: closest pairs first, a number just after its word wins a tie
  const pairs: Array<[Hit, Num, number]> = [];
  for (const h of hits) {
    // the Sand Disk mod is a yes/no line: it takes no number
    if (h.neg || (h.ref && !h.ref.includes('#'))) continue;
    for (const n of nums) {
      if (n.used) continue;
      // a number does not reach over a spaced "+" ("and") to the stat after it
      if (n.e <= h.s && /\s\+\s/.test(t.slice(n.e, h.s))) continue;
      let d = dist(h, n);
      // "8% increased maximum life": only mod words between the number and the stat
      if (d > NUMBER_REACH && n.e <= h.s && MOD_GAP.test(orig.slice(n.e, h.s))) d = NUMBER_REACH;
      if (d <= NUMBER_REACH) pairs.push([h, n, d + (n.s >= h.e ? 0 : 0.5)]);
    }
  }
  pairs.sort((a, b) => a[2] - b[2]);
  const numOf = new Map<Hit, Num>();
  for (const [h, n] of pairs) if (!n.used && !numOf.has(h)) { n.used = true; numOf.set(h, n); }

  const cat = out.category || '';
  const armourCat = cat.startsWith('armour') || !cat;
  const pos: ParsedStat[] = [];
  const posAt: number[] = [];
  const posHit: Hit[] = [];
  const neg: ParsedStat[] = [];
  for (const h of hits) {
    if (h.neg) { neg.push({ ref: h.ref, want: h.want }); continue; }
    const n = numOf.get(h) ?? null;
    const atMost = !!n && orig.slice(0, n.s).trimEnd().endsWith(MAX_MARK);
    // a percent ("ชีวิต 10%", "increased armour 80") means the "% increased" stat
    const pct = (n && /^\s*%/.test(orig.slice(n.e))) || PCT_WORDS.test(orig.slice(Math.max(0, h.s - 22), h.s));
    // "physical dmg 950"
    if (n && !pct && h.ref === '#% increased Physical Damage' && n.v >= PDPS_FROM) {
      filters['equipment_filters.pdps'] = atMost ? { max: n.v } : { min: n.v };
      continue;
    }
    const sw = pct ? PCT_SWAP.find(([from]) => from === (h.fkey || h.ref)) : undefined;
    if (sw) {
      h.fkey = undefined;
      h.ref = sw[1];
      h.want = sw[2] && armourCat ? sw[2] : 'global';
      if (!armourCat && PCT_GLOBAL[h.ref]) { h.ref = PCT_GLOBAL[h.ref]; h.want = undefined; }
    } else if (h.ref === '+# total maximum Energy Shield' && cat.startsWith('armour')) {
      // energy shield on an armour piece is the item's own ES value
      delete h.ref; h.fkey = 'equipment_filters.es'; h.bound = 'min';
    } else if (h.ref === '# to maximum Runic Ward' && cat.startsWith('armour') && cat !== 'armour.quiver') {
      delete h.ref; h.fkey = 'equipment_filters.ward'; h.bound = 'min';
    }
    if (h.ref && cat.startsWith('weapon') && WEAPON_LOCAL[h.ref]) { h.ref = WEAPON_LOCAL[h.ref]; h.want = 'local'; }
    // "คทา spirit 150": the sceptre's own Spirit, never part of a weighted sum
    if (n && cat === 'weapon.sceptre' && h.ref === '# to Spirit') { delete h.ref; h.fkey = 'equipment_filters.spirit'; h.bound = 'min'; }
    if (h.fkey) {
      if (n) filters[h.fkey] = { [atMost ? 'max' : h.bound || 'min']: n.v };
      continue;
    }
    const min = n ? n.v : (/Empty/.test(h.ref!) ? 1 : (count != null && each ? +each[1] : null));
    const range = atMost ? { min: null, max: min } : { min };
    pos.push(h.rank ? { ref: h.ref, want: h.want, ...range, rank: h.rank } : { ref: h.ref, want: h.want, ...range });
    posHit.push(h);
    posAt.push(h.e <= countAt && countAt - h.e <= 3 && !t.slice(h.e, countAt).trim() ? countAt : h.s);
  }

  out.groups = [];
  let inCount: ParsedStat[] = [];
  let main = pos;
  const ranked = pos.some((p) => p.rank);
  const weighted = pos.length >= 2 && (best || ranked || (useSum && sumMin == null));
  if (count != null && !useSum && !weighted) {
    // stats from the count words on (or just before them) are counted; the rest must all match
    inCount = pos.filter((_, i) => posAt[i] >= countAt);
    main = pos.filter((_, i) => posAt[i] < countAt);
    if (!inCount.length) { inCount = pos; main = []; }
    // "ต้าน 3 ใน 4": plain "resistance" means each resistance
    const i = inCount.findIndex((p) => p.ref === ALL_RES);
    if (i >= 0) {
      const list = countOf === 3 ? EACH_RES.slice(0, 3) : EACH_RES;
      const min = inCount[i].min ?? (each ? +each[1] : null);
      inCount.splice(i, 1, ...list.map((ref) => ({ ref, min })));
    }
    if (inCount.length < 2) { main = pos; inCount = []; }
  }
  // "a / b" or "a หรือ b": one of them is enough, each such chain is its own "at least 1" group
  const either: ParsedStat[][] = [];
  if (count == null && !useSum && !weighted) {
    for (let i = 0; i < pos.length;) {
      let j = i;
      while (j + 1 < pos.length && OR_GAP.test(t.slice(posHit[j].e, posHit[j + 1].s).replace(GAP_NUMBERS, ' '))) j++;
      if (j > i) {
        const chain = pos.slice(i, j + 1);
        // a number written once at the end ("life / es 100") covers the ones before it
        for (let k = chain.length - 2; k >= 0; k--) {
          if (chain[k].min == null && chain[k].max == null) Object.assign(chain[k], { min: chain[k + 1].min, max: chain[k + 1].max });
        }
        either.push(chain);
      }
      i = j + 1;
    }
    if (either.length) main = pos.filter((p) => !either.some((c) => c.includes(p)));
  }
  // "best" or "sum" with one stat: a sum of just that stat, so the site shows "Sum" on every
  // result and tapping it sorts by the roll (a link can't carry the sort itself)
  const single = pos.length === 1 && !inCount.length && (best || (!!sm && !!sumAt));
  if (single) {
    const { min, rank: _rank, ...rest } = pos[0];
    out.groups.push({ type: 'weight2', min: min ?? 1, stats: [{ ...rest, weight: 1 }] });
  } else if (weighted || (useSum && pos.length >= 2)) {
    out.groups.push(weightedGroup(pos, useSum ? sumMin : null));
  } else {
    out.stats = main;
    if (inCount.length) out.groups.push({ type: 'count', min: count, stats: inCount });
    for (const chain of either) out.groups.push({ type: 'count', min: 1, stats: chain });
  }
  if (neg.length) out.groups.push({ type: 'not', stats: neg });
  endgameLevel(out, filters);
  if (Object.keys(filters).length) out.filters = filters;
  if (best || useSum || single) out.best = true;
  if (ranked) out.ranks = pos.filter((p) => p.rank);
  return out;
}

/**
 * A bare "เลเวล 60 / level 60" reads as a gem's level, but on an endgame item it means the item's own
 * level (v2.5.2). From listings on the official trade site (Dec 21, 2026):
 * Inscribed Ultimatum and Barya show "Area Level"; tablets and relics have only an item level;
 * waystones go by tier (Monster Level = tier + 64); logbooks, breachstones, fragments and boss keys have no level.
 */
export function endgameLevel(out: ParsedRequest, filters: NonNullable<ParsedRequest['filters']>): void {
  const gl = filters['misc_filters.gem_level'] || filters['misc_filters.area_level'];
  if (!gl) return;
  const cat = out.category || '';
  const type = out.type || '';
  const v = gl.min ?? gl.max ?? null;
  let kind: 'area' | 'ilvl' | 'tier' | 'none' | '' = '';
  if (/^map\.(ultimatum|barya)$|^map$/.test(cat) || /Barya$|Ultimatum$/.test(type)) kind = 'area';
  else if (/^(map\.tablet|sanctum\.relic)$/.test(cat) || /Tablet$|Relic$/.test(type)) kind = 'ilvl';
  else if (cat === 'map.waystone' || /^Waystone/.test(type)) kind = 'tier';
  else if (/^(map|sanctum|currency)/.test(cat)) kind = 'none';
  if (!kind) return;
  delete filters['misc_filters.gem_level'];
  if (kind !== 'area') delete filters['misc_filters.area_level'];
  if (v == null) return;
  if (kind === 'area') filters['misc_filters.area_level'] = { ...(gl.max != null && gl.min == null ? { max: gl.max } : { min: v }) };
  else if (kind === 'ilvl') { if (out.ilvl_min == null) out.ilvl_min = v; }
  else if (kind === 'tier' && !filters['map_filters.map_tier']) {
    const tier = v > 16 ? v - 64 : v;
    if (tier >= 1 && tier <= 16) filters['map_filters.map_tier'] = { min: tier };
  }
}
