import type { Keeping } from './answers';
import type { PlantRecord } from './schema';
import type { Climate } from './types';
import { weekClimate } from './windows';

/*
 * The pantry (docs/PANTRY-MODEL.md): what happens to a harvest after it's picked. Pure.
 *
 * Week by week, for each food: eat what's picked fresh; leave what can wait in the ground (holdsWeeks); put the rest
 * away (a cool shelf or the fridge, then the freezer, jars or drying, as this household does them); what's left over
 * is spare, to share. Then fill the rest of the week's need from the store (oldest first), then from preserves
 * (cooking-only preserves only up to the cooked share), and buy the rest. Stores and preserves past their keeping
 * time are counted as spoiled, never dropped.
 *
 * Keeping time here comes from the postcode's own weekly temperatures: a cool spot runs about 2 °C above the outside
 * mean (between 12 and 28 °C), a fridge at 4 °C; every 5.5 °C above a crop's ideal cuts its keeping time by about a
 * quarter (a rule of thumb: PlantKeeper assumption, DATA-GAPS). Space is shared between foods, staples first.
 */

/** How much each kind of space holds (PlantKeeper assumptions, round numbers: docs/PANTRY-MODEL.md). */
export const SHELF_KG = { none: 0, 'a shelf': 40, plenty: 250 } as const;
export const FRIDGE_KG = { 'a crisper': 5, 'a spare fridge': 50 } as const;
export const FREEZER_L = { 'a drawer': 20, 'half a freezer': 60, 'a chest freezer': 150 } as const;
/** Storage life falls by about a quarter for every 5.5 °C above the ideal (rule of thumb, assumption). */
export const WARM_LOSS = 0.75;
export const WARM_STEP_C = 5.5;
const FRIDGE_C = 4;

export type Band = 'low' | 'typical' | 'high';
export interface PantryFood {
  id: string;
  record: PlantRecord;
  /** Kg picked each week (one band). */
  harvest: number[];
  /** Kg the family eats each week. */
  need: number[];
}
export interface PantryInput {
  foods: PantryFood[];
  keeping: Keeping;
  climate: Climate;
  /** Week of the year (0–51) of the first week. */
  startWeek: number;
  /** Which end of the ranges to use for keeping times. */
  band: Band;
}
export interface FoodWeeks {
  fresh: number[]; fromStore: number[]; fromPreserves: number[]; bought: number[]; surplus: number[]; spoiled: number[];
  /** Kg in the store (shelf and fridge) at the end of each week, and litres of freezer used. */
  inStore: number[]; inFreezerL: number[];
}
export interface PantryResult {
  byFood: Record<string, FoodWeeks>;
  /** Left at the end: in the ground, in the store, in preserves (fresh kg). */
  left: Record<string, { standing: number; store: number; preserved: number }>;
}

const JOB_RANK = { staple: 0, standing: 1, glut: 2, daily: 3 } as const;
const pickBand = (r: [number, number], band: Band) => (band === 'low' ? r[0] : band === 'high' ? r[1] : (r[0] + r[1]) / 2);

/** The store temperature in week `w` of the year: a cool spot follows the weather (12–28 °C), a fridge is 4 °C. */
export function storeTempC(where: 'cool-dry' | 'fridge', c: Climate, week: number): number {
  if (where === 'fridge') return FRIDGE_C;
  return Math.min(28, Math.max(12, weekClimate(c, ((week % 52) + 52) % 52).mean + 2));
}

/**
 * Weeks a store keeps in this house, from `week` (week of the year it goes in): the ideal keeping time scaled week by
 * week by how warm the store is then (never above the ideal).
 */
export function keepsWeeksHere(store: NonNullable<PlantRecord['harvest']['stores']>[number], c: Climate, week: number, band: Band): number {
  const ideal = pickBand(store.keepsWeeks, band);
  // Use up "keeping" week by week: a week at the ideal uses one week of life, a warmer one more.
  let life = ideal, weeks = 0;
  while (life > 0 && weeks < 104) {
    const factor = Math.min(1, WARM_LOSS ** ((storeTempC(store.where, c, week + weeks) - store.idealC) / WARM_STEP_C));
    life -= 1 / factor;
    weeks += 1;
  }
  return weeks - (life < 0 ? Math.min(1, -life) : 0);
}

type Batch = { kg: number; until: number };
type Preserved = Batch & { litres: number; goodFor: 'cooking' | 'any' };

export function runPantry(input: PantryInput): PantryResult {
  const { foods, keeping, climate, startWeek, band } = input;
  const weeks = Math.max(0, ...foods.map(f => f.harvest.length));
  const z = () => Array.from({ length: weeks }, () => 0);
  const byFood: Record<string, FoodWeeks> = {};
  const ground: Record<string, Batch[]> = {}, store: Record<string, (Batch & { where: 'cool-dry' | 'fridge' })[]> = {}, jars: Record<string, Preserved[]> = {};
  for (const f of foods) {
    byFood[f.id] = { fresh: z(), fromStore: z(), fromPreserves: z(), bought: z(), surplus: z(), spoiled: z(), inStore: z(), inFreezerL: z() };
    ground[f.id] = []; store[f.id] = []; jars[f.id] = [];
  }
  const room = { 'cool-dry': SHELF_KG[keeping.coolSpot], fridge: FRIDGE_KG[keeping.fridge], freezer: FREEZER_L[keeping.freezer] };
  const used = { 'cool-dry': 0, fridge: 0, freezer: 0 };
  const can = (how: 'freeze' | 'bottle' | 'dry' | 'pickle') => keeping.putBy.includes(how === 'pickle' ? 'bottle' : how);
  // Staples first (they need the space most), then standing crops, gluts, daily picks.
  const order = [...foods].sort((a, b) => JOB_RANK[a.record.kitchen.job ?? 'daily'] - JOB_RANK[b.record.kitchen.job ?? 'daily']);

  for (let w = 0; w < weeks; w += 1) {
    for (const f of order) {
      const out = byFood[f.id], r = f.record, need = f.need[w] ?? 0;
      const holds = r.harvest.holdsWeeks ?? 0;
      // 1. Eat fresh: what's waiting in the ground (oldest first), then this week's pick.
      const ready: Batch[] = [...ground[f.id], { kg: f.harvest[w] ?? 0, until: w + holds }];
      let want = need;
      for (const b of ready) { const e = Math.min(want, b.kg); b.kg -= e; want -= e; out.fresh[w] += e; }
      // 2. Leave standing what can still wait; 3. put the rest away.
      ground[f.id] = ready.filter(b => b.kg > 1e-9 && b.until > w);
      let spare = ready.filter(b => b.kg > 1e-9 && b.until <= w).reduce((t, b) => t + b.kg, 0);
      for (const s of r.harvest.stores ?? []) {
        if (spare <= 0) break;
        const free = room[s.where] - used[s.where];
        const put = Math.min(spare, Math.max(0, free));
        if (put <= 0) continue;
        store[f.id].push({ kg: put, until: w + keepsWeeksHere(s, climate, startWeek + w, band), where: s.where });
        used[s.where] += put; spare -= put;
      }
      for (const p of r.harvest.preserves ?? []) {
        if (spare <= 0) break;
        if (!can(p.how)) continue;
        const litresEach = p.unit === 'L freezer' ? 1 / p.kgFreshPerUnit : 0;
        const fit = litresEach ? Math.max(0, room.freezer - used.freezer) / litresEach : spare;
        const put = Math.min(spare, fit);
        if (put <= 0) continue;
        jars[f.id].push({ kg: put, until: w + pickBand(p.keepsMonths, band) * 4.35, litres: put * litresEach, goodFor: p.goodFor });
        used.freezer += put * litresEach; spare -= put;
      }
      out.surplus[w] += spare;
      // 4. Fill the gap: from the store (oldest first), then preserves (cooking-only ones up to the cooked share).
      for (const b of store[f.id]) { const e = Math.min(want, b.kg); b.kg -= e; want -= e; used[b.where] -= e; out.fromStore[w] += e; }
      let cooking = need * (r.kitchen.cookedShare ?? 1);
      for (const b of jars[f.id]) {
        const cap = b.goodFor === 'cooking' ? Math.min(want, Math.max(0, cooking)) : want;
        const e = Math.min(cap, b.kg);
        const l = b.kg > 0 ? (b.litres * e) / b.kg : 0;
        b.kg -= e; b.litres -= l; used.freezer -= l; want -= e; out.fromPreserves[w] += e;
        if (b.goodFor === 'cooking') cooking -= e;
      }
      out.bought[w] = want;
      // 5. Age: past their time, stores and preserves are spoiled (and free their space).
      for (const b of store[f.id]) if (b.kg > 1e-9 && b.until <= w) { out.spoiled[w] += b.kg; used[b.where] -= b.kg; b.kg = 0; }
      for (const b of jars[f.id]) if (b.kg > 1e-9 && b.until <= w) { out.spoiled[w] += b.kg; used.freezer -= b.litres; b.kg = 0; b.litres = 0; }
      store[f.id] = store[f.id].filter(b => b.kg > 1e-9);
      jars[f.id] = jars[f.id].filter(b => b.kg > 1e-9);
      out.inStore[w] = store[f.id].reduce((t, b) => t + b.kg, 0);
      out.inFreezerL[w] = jars[f.id].reduce((t, b) => t + b.litres, 0);
    }
  }
  const left: PantryResult['left'] = {};
  for (const f of foods) {
    left[f.id] = {
      standing: ground[f.id].reduce((t, b) => t + b.kg, 0),
      store: store[f.id].reduce((t, b) => t + b.kg, 0),
      preserved: jars[f.id].reduce((t, b) => t + b.kg, 0),
    };
  }
  return { byFood, left };
}
