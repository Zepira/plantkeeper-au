import type { PlantRecord, PriceUnit } from './schema';

/*
 * Value for money (D1 step 4). There is no licensed source of supermarket prices, so each record carries a curated
 * `value.band` and a rough `value.retailAud` range, dated, with how it was estimated. People can enter what they usually
 * pay for any food; their figure replaces ours in their own estimates. The app always says "roughly" and never quotes
 * a price as current.
 *
 * A person's prices live in their plan document as a map keyed by plant id (studio LEARNINGS L-F2), ready for a later
 * expense tracker (cost vs savings), which is not part of D1.
 */

export interface UserPrice {
  aud: number;
  per: PriceUnit;
  /** Grams in their bunch, punnet or each, when it isn't per kg. */
  gramsPerUnit?: number;
  /** YYYY-MM-DD, when they told us. */
  updatedOn: string;
}
export type Prices = Record<string, UserPrice>;

export interface PricePerKg { low: number; high: number; mine: boolean }

const perKg = (aud: number, per: PriceUnit, grams?: number): number | null => {
  if (per === 'kg') return aud;
  return grams ? aud / (grams / 1000) : null;
};

/** AUD per kg for a plant's food: theirs if they gave one, else our rough range. Null when it can't be worked out. */
export function pricePerKg(plant: PlantRecord, prices: Prices = {}): PricePerKg | null {
  const theirs = prices[plant.id];
  const ours = plant.value.retailAud;
  if (theirs && theirs.aud > 0) {
    const kg = perKg(theirs.aud, theirs.per, theirs.gramsPerUnit ?? (ours?.per === theirs.per ? ours.gramsPerUnit : undefined));
    if (kg != null) return { low: kg, high: kg, mine: true };
  }
  if (!ours) return null;
  const low = perKg(ours.low, ours.per, ours.gramsPerUnit), high = perKg(ours.high, ours.per, ours.gramsPerUnit);
  return low != null && high != null ? { low, high, mine: false } : null;
}

export interface Savings { low: number; high: number; mine: boolean }

/** What growing `kg` (a low–high range) would save at shop prices. */
export function savingsAud(kg: { low: number; high: number }, plant: PlantRecord, prices: Prices = {}): Savings | null {
  const p = pricePerKg(plant, prices);
  if (!p) return null;
  return { low: kg.low * p.low, high: kg.high * p.high, mine: p.mine };
}

/** "roughly $10–$25" (or "roughly $15" when the ends meet). Rounded so it never reads as a quote. */
export function roughly(r: { low: number; high: number }): string {
  const round = (n: number) => (n < 10 ? Math.max(1, Math.round(n)) : n < 100 ? Math.round(n / 5) * 5 : Math.round(n / 10) * 10);
  const a = round(r.low), b = round(r.high);
  return a === b ? `roughly $${a}` : `roughly $${a}–$${b}`;
}

/** Keeps a price someone typed: positive, sensible, dated. Null to remove theirs and go back to ours. */
export function setPrice(prices: Prices, plantId: string, price: Omit<UserPrice, 'updatedOn'> | null, today: string): Prices {
  const next = { ...prices };
  if (!price || !(price.aud > 0) || price.aud > 1000) delete next[plantId];
  else next[plantId] = { ...price, aud: Math.round(price.aud * 100) / 100, updatedOn: today };
  return next;
}

/**
 * What the harvests logged since `from` would have cost at the shop: each entry's weight at its plant's price (theirs,
 * or our rough range). Entries for plants without a price are left out and counted.
 */
export function harvestSavings(entries: { date: string; plantId: string; grams: number }[], records: Record<string, PlantRecord>, prices: Prices, from: string):
  { low: number; high: number; mine: boolean; unpriced: number } {
  let low = 0, high = 0, unpriced = 0, mine = false;
  for (const e of entries) {
    if (e.date < from) continue;
    const r = records[e.plantId];
    const p = r ? pricePerKg(r, prices) : null;
    if (!p) { unpriced += 1; continue; }
    low += (e.grams / 1000) * p.low;
    high += (e.grams / 1000) * p.high;
    mine ||= p.mine;
  }
  return { low, high, mine, unpriced };
}
