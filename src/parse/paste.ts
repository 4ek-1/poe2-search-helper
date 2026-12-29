/**
 * Pasted item text plus the words typed around it ("ราคาไม่เกิน 5 div", "คุ้มค่าที่สุด",
 * "เน้นชีวิต", "ชีวิตอย่างน้อย 120"). The item gives the stats; the words can set the
 * price, change a minimum, add a stat, or turn the main stats into a best-value sum.
 */
import { t } from '../i18n';
import { findRef } from '../stats/stats';
import type { ParsedRequest, ParsedStat } from '../types';
import { sameStat, weightedGroup, type WStat } from './bestValue';
import { itemToRequest, parseItemText } from './itemText';
import { ruleParse } from './ruleParser';

const keyOf = (s: ParsedStat): number =>
  typeof s.key === 'number' ? s.key : s.ref ? findRef(s.ref, s.want) : -1;

export function pastedRequest(itemText: string, extra: string): { req: ParsedRequest; note: string } {
  const pick = itemToRequest(parseItemText(itemText));
  const req = pick.req;
  const notes = [pick.note];
  if (!extra.trim()) return { req, note: notes.join(' · ') };
  const w = ruleParse(extra);

  // settings the words name win over the item's
  if (w.price_max != null) req.price_max = w.price_max;
  if (w.price_min != null) req.price_min = w.price_min;
  if (w.currency) req.currency = w.currency;
  if (w.ilvl_min != null) req.ilvl_min = w.ilvl_min;
  if (w.status) req.status = w.status;
  if (w.filters) req.filters = { ...(req.filters || {}), ...w.filters };

  // stats the words name: change the item's row, or add one
  const value = new Map<number, number>();
  for (const o of pick.on) if (typeof o.stat.key === 'number') value.set(o.stat.key, o.value);
  // a one-stat "best" keeps its minimum on the group (1 = none)
  const sums = (w.groups || []).filter((g) => g.type === 'weight2').flatMap((g) =>
    g.stats.length === 1 && g.min != null && g.min > 1 ? [{ ...g.stats[0], min: g.min }] : g.stats);
  const named: ParsedStat[] = [...w.stats, ...sums];
  const userTarget = new Map<number, number>();
  for (const n of [...named, ...(w.ranks || [])]) {
    const row = req.stats.find((s) => typeof s.key === 'number' && sameStat(n, s.key));
    const min = n.min ?? null;
    if (row) {
      row.off = undefined;
      if (min != null) { row.min = min; userTarget.set(row.key!, min); }
    } else {
      const k = keyOf(n);
      if (k < 0 || req.stats.some((s) => s.key === k)) continue;
      req.stats.push({ key: k, type: n.type, min });
      if (min != null) userTarget.set(k, min);
    }
  }
  for (const g of w.groups || []) if (g.type !== 'weight2') (req.groups ||= []).push(g);

  // best value / priorities: the switched-on stats become one weighted sum
  if (w.best || w.ranks?.length) {
    const on = req.stats.filter((s) => !s.off);
    if (on.length >= 2) {
      const ws: WStat[] = on.map((s) => {
        const r = (w.ranks || []).find((x) => sameStat(x, s.key!));
        const t = userTarget.get(s.key!) ?? value.get(s.key!);
        return { key: s.key, type: s.type, min: s.min, rank: r?.rank, target: t, from: t != null ? 'item' : undefined };
      });
      req.stats = req.stats.filter((s) => s.off);
      (req.groups ||= []).unshift(weightedGroup(ws));
      notes.push(w.ranks?.length ? t('ผลรวมถ่วงน้ำหนักตามอันดับที่ให้', 'weighted sum by your ranks') : t('ผลรวมถ่วงน้ำหนัก (คุ้มค่าที่สุด)', 'weighted sum (best value)'));
    }
  }
  return { req, note: notes.join(' · ') };
}
