import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { type ItemData, setItems } from '../src/items/items';
import { blankState } from '../src/state';
import { setStats } from '../src/stats/stats';
import type { AppState, StatEntry } from '../src/types';

export function loadData(): void {
  setStats(JSON.parse(readFileSync(join(process.cwd(), 'data/stats.json'), 'utf8')) as StatEntry[]);
  setItems(JSON.parse(readFileSync(join(process.cwd(), 'data/items.json'), 'utf8')) as ItemData);
}

export const blank = (): AppState => blankState();
