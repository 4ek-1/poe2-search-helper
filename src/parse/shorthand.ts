/**
 * Player shorthand, rewritten before the rules read it (v3.5.0):
 *   "a/b"  = either one ("melee/attack skill +4/+2" = melee +4 or attack +2)
 *   "a + b" (spaced) = both; "2+" (stuck to the number) = 2 or more
 *   ">" "≥" = more than (the default); "<" "≤" after a stat = at most
 *   "sandblast vampiric" = the sword mod "Your Sand Disks are Vampiric"
 */
import { FILTER_NUM_RULES, STAT_RULES } from './rules';

/** Stands for the Sand Disk mod; STAT_RULES matches it. */
export const SAND_TOKEN = 'vampiricsanddisk';
/** Marks "at most" on a stat's number. Not "<", which the price rules read. */
export const MAX_MARK = '⩽';

const SAND = '(?:sand[\\s-]?blast\\w*|sand[\\s-]?dis[kc]s?|แซน(?:ด์|ด)?\\s?บลา(?:สต์|ส|ซ)?(?:ท์|ต์)?|แผ่นทราย)';
const VAMP = '(?:vamp(?:ir(?:e|ic|ism|ical)?)?(?![a-z])|แวมไพ(?:ร์|ริก|ริค)?)';
const GLUE = '(?:\\s*(?:is|are|แบบ|มีพลัง)?[\\s+/&_-]*)';
const ADJACENT = new RegExp(`${SAND}${GLUE}${VAMP}|${VAMP}${GLUE}${SAND}`, 'g');

/** "sandblast vampiric" in any order or spacing. A base name ("Vampiric Sword") stays a base. */
function sandDisk(t: string): string {
  const out = t.replace(ADJACENT, ` ${SAND_TOKEN} `);
  if (out !== t) return out;
  const vamp = new RegExp(`${VAMP}(?!\\s?(?:long)?sword)`);
  const sand = new RegExp(SAND);
  if (!sand.test(t) || !vamp.test(t)) return t;
  return t.replace(vamp, ` ${SAND_TOKEN} `).replace(sand, ' ');
}

const NUM = '\\+?\\d{1,3}%?\\+?';
const SKILL = '(?:melee|attacks?|spells?|minions?|projectiles?|proj)';
const SKILL_TH = '(?:ระยะประชิด|ประชิด|โจมตี|เวท|สเปล|มิเนียน|สมุน)';
const ELEMENT = '(?:fire|cold|lightning|light|chaos)';
const ELEMENT_TH = '(?:ไฟฟ้า|ไฟ|น้ำแข็ง|ความเย็น|เย็น|สายฟ้า|เคออส)';

interface Family { re: RegExp; make: (a: string, b: string, n1: string, n2: string) => string }

/** "A/B word N/M" → "A word N / B word M". One number covers both. */
const join = (x: string, y: string, n1: string, n2: string): string =>
  ` ${x} ${n2 ? n1 : ''} / ${y} ${n2 || n1} `;

const skillName = (s: string): string => `${s.replace(/^proj$/, 'projectile').replace(/s$/, '')} skill`;
const tail = `(?:\\s*(${NUM}))?(?:\\s?\\/\\s?(${NUM}))?`;

/** "fire/cold res 30" */
const ELEMENT_PAIR = new RegExp(`(?<![a-z])(${ELEMENT})\\s?\\/\\s?(${ELEMENT})\\s?(res(?:ist(?:ance)?s?)?|damage|dmg)(?![a-z])${tail}`, 'g');
/** "ต้านไฟ/น้ำแข็ง 30" */
const ELEMENT_PAIR_TH = new RegExp(`(ต้าน(?:ทาน)?|ดาเมจ)\\s?(${ELEMENT_TH})\\s?\\/\\s?(?:ต้าน(?:ทาน)?|ดาเมจ)?\\s?(${ELEMENT_TH})${tail}`, 'g');

const FAMILIES: readonly Family[] = [
  { // "melee/attack skill +4/+2"
    re: new RegExp(`(?<![a-z])(${SKILL})(?:\\s?skills?)?\\s?\\/\\s?(${SKILL})(?![a-z])(?!\\s?(?:speed|damage|dmg|crit))(?:\\s?skills?)?${tail}`, 'g'),
    make: (a, b, n1, n2) => join(skillName(a), skillName(b), n1, n2),
  },
  { // "สกิลประชิด/โจมตี +4/+2"
    re: new RegExp(`สกิล\\s?(${SKILL_TH})\\s?\\/\\s?(?:สกิล\\s?)?(${SKILL_TH})${tail}`, 'g'),
    make: (a, b, n1, n2) => join(`สกิล${a}`, `สกิล${b}`, n1, n2),
  },
  { // "attack/cast speed 15"
    re: new RegExp(`(?<![a-z])(attack|cast|skill)\\s?\\/\\s?(attack|cast|skill)\\s?speed${tail}`, 'g'),
    make: (a, b, n1, n2) => join(`${a} speed`, `${b} speed`, n1, n2),
  },
];

function slashes(t: string): string {
  // "+4/+2 melee/attack skill": numbers first
  let out = t.replace(new RegExp(`(\\+\\d{1,2})\\s?\\/\\s?(\\+\\d{1,2})\\s+(?:to\\s)?(${SKILL})\\s?\\/\\s?(${SKILL})(?:\\s?skills?)?`, 'g'),
    (_m, n1, n2, a, b) => ` ${n1} ${skillName(a)} / ${n2} ${skillName(b)} `);
  for (const f of FAMILIES) {
    out = out.replace(f.re, (m, a: string, b: string, n1?: string, n2?: string) =>
      // "melee/attack" with neither "skill" nor a number could mean anything: leave it
      !n1 && !/skill|สกิล|speed/.test(m) ? m : f.make(a, b, n1 ?? '', n2 ?? ''));
  }
  out = out.replace(ELEMENT_PAIR, (_m, a: string, b: string, word: string, n1?: string, n2?: string) =>
    join(`${a} ${word}`, `${b} ${word}`, n1 ?? '', n2 ?? ''));
  out = out.replace(ELEMENT_PAIR_TH, (_m, head: string, a: string, b: string, n1?: string, n2?: string) =>
    join(`${head}${a}`, `${head}${b}`, n1 ?? '', n2 ?? ''));
  // "melee +5/+4" on one stat: the lower number is enough
  return out.replace(/\+(\d{1,2})\s?\/\s?\+(\d{1,2})(?!\d)/g, (_m, a, b) => `+${Math.min(+a, +b)}`);
}

const CURRENCY = '(?:div(?:ine)?s?|ex(?:alt(?:ed|s)?)?|chaos|ดิไวน์?|ดีไวน์|ดิฟ|ดิว|ดิ|เอ็กซ์?)(?![a-z])';
const STAT_END: readonly RegExp[] = [...STAT_RULES, ...FILTER_NUM_RULES].map(([re]) => new RegExp(`(?:${re.source})\\s*(?:skills?\\s*)?$`));

function comparisons(t: string): string {
  return t
    // "ราคา > 5 div", "> 5 div": a lowest price
    .replace(new RegExp(`(?:(?:ราคา|price)\\s*(?:>=?|≥)|(?:>=|≥|>)(?=\\s?\\d+(?:\\.\\d+)?\\s?${CURRENCY}))\\s*`, 'g'), ' ราคาตั้งแต่ ')
    // "life > 100", "life >= 100": the number is the minimum anyway ("life > res" stays a priority chain)
    .replace(/(?:>=|≥|=>|>)(?=\s?\d)/g, ' ')
    .replace(/≤/g, '<=')
    // "melee < 3": at most, when a stat stands right before and no currency follows
    .replace(new RegExp(`<=?(?=\\s?\\d+(?:\\.\\d+)?%?(?!\\s?${CURRENCY}|[\\d.]))`, 'g'), (m, at: number, all: string) =>
      (STAT_END.some((re) => re.test(all.slice(0, at))) ? MAX_MARK : m));
}

export function shorthand(t: string): string {
  return comparisons(slashes(sandDisk(t))).replace(/ {2,}/g, ' ');
}
