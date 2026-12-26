/**
 * Item names from data/items.json (built from Exiled Exchange 2's item list):
 * unique names, base types, currency and other stackables, and gems (with Thai names).
 * The rule parser looks for them so "Kaom's Heart" or "Sapphire Ring" searches by name.
 */
import { SITE_NAME } from '../config';
import { ITEM_ALIASES } from './aliases';

export interface ItemData {
  /** [unique name, base type, category id] */
  u: Array<[string, string, string]>;
  /** [base type, category id] */
  b: Array<[string, string]>;
  /** currency, omens, runes, fragments ... */
  c: string[];
  /** [gem name, Thai name or ""] */
  g: Array<[string, string]>;
}

/** Words that say the request is about a gem. */
const GEM_CONTEXT = /(\bgems?\b|เจม|หินสกิล|หินซัพ|\blevel\b|\blvl\b|เลเวล|quality|คุณภาพ|ควอลิตี้)/;

export interface ItemHit { name?: string; type?: string; cat?: string; unique?: boolean; s: number; e: number }

interface Entry { key: string; name?: string; type?: string; cat?: string; unique?: boolean; gem?: boolean; words: number; loose: boolean }
let list: Entry[] = [];

/** Lower-case and drop apostrophes, so "kaoms heart" finds "Kaom's Heart". */
export const norm = (s: string): string => s.toLowerCase().replace(/[’'`]/g, '');

export function setItems(d: ItemData): void {
  const out: Entry[] = [];
  const add = (key: string, e: Omit<Entry, 'key' | 'words' | 'loose'>, thai = false) => {
    const k = norm(key).trim();
    if (k.length < 3) return;
    const words = thai ? 2 : k.split(/\s+/).length;
    // a one-word base, currency or gem name only counts when it is the whole request
    // gem names often read like stats ("Mana Leech"), so they need the whole request or gem words
    out.push({ key: k, ...e, words, loose: !e.gem && (e.unique || words >= 2) });
  };
  for (const [n, , cat] of d.u) {
    add(n, { name: n, cat: cat || undefined, unique: true });
    if (SITE_NAME[n]) add(SITE_NAME[n], { name: n, cat: cat || undefined, unique: true });
  }
  for (const [n, cat] of d.b) add(n, { type: n, cat });
  for (const n of d.c) add(n, { type: n });
  for (const [n, th] of d.g) { add(n, { type: n, gem: true }); if (th) add(th, { type: n, gem: true }, true); }
  // Thai and short names for keys and entry items (aliases.ts), counted like whole names
  for (const [a, type] of ITEM_ALIASES) add(a, { type }, true);
  // longest first, so "Divine Orb" wins over a shorter name inside it
  out.sort((a, b) => b.key.length - a.key.length);
  list = out;
}
export const itemsLoaded = (): boolean => list.length > 0;
export const uniqueNames = (): string[] => list.filter((e) => e.unique).map((e) => e.name!).sort();
export const typeNames = (): string[] => [...new Set(list.filter((e) => e.type).map((e) => e.type!))].sort();

/**
 * Finds an item name in lower-cased text whose apostrophes were already removed
 * (use `norm`). English names must stand as whole words.
 */
export function matchItem(t: string, looksLikeStat: (t: string) => boolean = () => false): ItemHit | null {
  const whole = t.trim();
  // with gem words around, a one-word gem name counts too ("fireball level 20")
  const gemCtx = GEM_CONTEXT.test(t);
  // a whole request like "mana leech" is the stat, not the gem of that name
  const statWords = looksLikeStat(t);
  for (const e of list) {
    if (!e.loose && !(e.gem && gemCtx) && (whole !== e.key || (e.gem && statWords))) continue;
    let i = t.indexOf(e.key);
    while (i >= 0) {
      const a = t[i - 1], b = t[i + e.key.length];
      const ascii = /^[a-z0-9]/.test(e.key);
      if (!ascii || ((!a || !/[a-z0-9]/.test(a)) && (!b || !/[a-z0-9]/.test(b)))) {
        return { name: e.name, type: e.type, cat: e.cat, unique: e.unique, s: i, e: i + e.key.length };
      }
      i = t.indexOf(e.key, i + 1);
    }
  }
  return null;
}

/**
 * Finds the base type in an item's name line: the whole line for a normal or rare item,
 * or a part of it for a magic item ("Crackling Temple Maul of the Brute").
 * A unique name returns the unique entry.
 */
export function findBase(line: string): { type?: string; name?: string; cat?: string; unique?: boolean } | null {
  const t = norm(line).replace(/^superior /, '').trim();
  let best: Entry | null = null;
  for (const e of list) {
    if (e.gem) continue;
    if (e.key === t) return { type: e.type, name: e.name, cat: e.cat, unique: e.unique };
    if (!best && !e.unique && e.cat && t.includes(e.key)) {
      const i = t.indexOf(e.key), a = t[i - 1], b = t[i + e.key.length];
      if ((!a || a === ' ') && (!b || b === ' ')) best = e;
    }
  }
  return best ? { type: best.type, cat: best.cat } : null;
}

/** Loads items.json, which the build copies next to index.html. */
export async function loadItems(url = 'items.json'): Promise<number> {
  const r = await fetch(url);
  if (!r.ok) throw new Error('items ' + r.status);
  const d = (await r.json()) as ItemData;
  setItems(d);
  return list.length;
}
