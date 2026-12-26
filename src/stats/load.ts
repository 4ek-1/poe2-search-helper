import type { StatEntry } from '../types';
import { setStats } from './stats';

/** Loads data/stats.json, which the build copies next to index.html. */
export async function loadStats(url = 'stats.json'): Promise<number> {
  const r = await fetch(url);
  if (!r.ok) throw new Error('stats ' + r.status);
  const list = (await r.json()) as StatEntry[];
  setStats(list);
  return list.length;
}
