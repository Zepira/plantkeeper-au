import { z } from 'zod';

import { type ISODate, addDays, isDate, toDay } from './dates';
import { areaM2, forecastPlanting } from './harvests';
import type { Planting } from './plantings';
import type { PlantRecord } from './schema';
import type { Climate } from './types';
import { type Prices, pricePerKg } from './value';

/*
 * Savings and costs (U7, UX-PLAN §6), shown in the Shed. Pure.
 *
 * - What you spent: costs you enter, on a Shed item you ticked (its key) or on their own ("Hose fittings").
 * - What it's worth: harvests logged so far at the shop price (value.ts harvestSavings), plus what this year's
 *   plantings should still give (the yield forecasts, typical, at the middle of the price range).
 * - Break-even: the first day the value so far and to come reaches what you spent (value to come spread evenly over
 *   each picking window). Null when it doesn't within a year.
 * - Best value: each crop's value a year for the ground it takes, highest first.
 */

export const CostEntrySchema = z.object({
  id: z.string().regex(/^c-[a-z0-9-]{1,40}$/),
  label: z.string().trim().min(1).max(60),
  aud: z.number().min(0).max(100_000),
  date: z.string().refine(isDate, 'a date'),
  /** The Shed item it was for (src/domain/shed.ts key), if any. */
  key: z.string().max(120).optional(),
});
export type CostEntry = z.infer<typeof CostEntrySchema>;

export const spent = (costs: CostEntry[]) => costs.reduce((s, c) => s + c.aud, 0);

/** A new cost id, unique among `taken`. */
export function newCostId(taken: string[]): string {
  let n = taken.length + 1;
  while (taken.includes(`c-${n}`)) n += 1;
  return `c-${n}`;
}

/** Set (or clear, with null) the cost of a Shed item. */
export function setItemCost(costs: CostEntry[], key: string, label: string, aud: number | null, today: ISODate): CostEntry[] {
  const rest = costs.filter(c => c.key !== key);
  if (aud == null || !(aud > 0)) return rest;
  const had = costs.find(c => c.key === key);
  return [...rest, { id: had?.id ?? newCostId(costs.map(c => c.id)), label: label.slice(0, 60), aud: Math.round(aud * 100) / 100, date: had?.date ?? today, key }];
}

const mid = (p: { low: number; high: number }) => (p.low + p.high) / 2;

export interface ToCome { plantingId: string; plantId: string; aud: number; from: ISODate; to: ISODate; m2: number }

/** What each planting should still give from `today` (its current or next picking window), in AUD, typical. */
export function valueToCome(plantings: Planting[], records: Record<string, PlantRecord>, climate: Climate, prices: Prices, today: ISODate): ToCome[] {
  const out: ToCome[] = [];
  for (const p of plantings) {
    const r = records[p.plantId];
    const price = r ? pricePerKg(r, prices) : null;
    if (!r || !price) continue;
    const f = forecastPlanting(p, r, climate, today);
    if (!f || toDay(f.to) < toDay(today)) continue;
    // Only the part of the window still to come.
    const span = Math.max(1, toDay(f.to) - toDay(f.from) + 1);
    const left = Math.min(span, toDay(f.to) - Math.max(toDay(f.from), toDay(today)) + 1);
    const aud = (f.typical / 1000) * mid(price) * (left / span);
    if (aud > 0) out.push({ plantingId: p.id, plantId: p.plantId, aud, from: toDay(f.from) < toDay(today) ? today : f.from, to: f.to, m2: areaM2(p, r) });
  }
  return out;
}

/** The first day the value so far and to come reaches what was spent; today when it already has; null past a year. */
export function breakEven(spentAud: number, savedAud: number, toCome: ToCome[], today: ISODate): ISODate | null {
  if (savedAud >= spentAud) return today;
  const t0 = toDay(today);
  let sum = savedAud;
  for (let d = 0; d <= 365; d += 1) {
    const day = t0 + d;
    for (const c of toCome) {
      const a = toDay(c.from), b = toDay(c.to);
      if (day >= a && day <= b) sum += c.aud / (b - a + 1);
    }
    if (sum >= spentAud) return addDays(today, d);
  }
  return null;
}

/** Each crop's value to come for the ground it takes (AUD a m²), highest first. */
export function bestValue(toCome: ToCome[]): { plantId: string; aud: number; perM2: number }[] {
  const by = new Map<string, { aud: number; m2: number }>();
  for (const c of toCome) {
    const g = by.get(c.plantId) ?? { aud: 0, m2: 0 };
    g.aud += c.aud; g.m2 += c.m2;
    by.set(c.plantId, g);
  }
  return [...by.entries()].map(([plantId, g]) => ({ plantId, aud: g.aud, perM2: g.m2 > 0 ? g.aud / g.m2 : 0 }))
    .sort((a, b) => b.perM2 - a.perM2);
}
