import { toEnginePlant } from './catalogue';
import type { Estimate, FeedbackLog } from './consumption';
import { lifeOf } from './care';
import { type ISODate, addDays, dateOfWeek, daysBetween, toDay, weekOf, yearOf } from './dates';
import { type Calibration, forecastPlanting } from './harvests';
import { type Planting, inGround } from './plantings';
import type { FoodGroup, PlantRecord } from './schema';
import type { Climate } from './types';
import { startWeeks } from './windows';

/*
 * Feed my family (M6, PLAN §6): what the family eats each week against what the garden should give, over the next
 * 52 weeks. Pure.
 *
 *   need     each ticked food's weekly kg from the consumption model (estimateConsumption's `weekly`, by week of year)
 *   supply   each planting's forecast (harvests.ts), spread evenly over its picking days; storage crops also over
 *            the days they keep, so a pumpkin crop feeds the weeks after it's picked
 *   covered  per week, the smaller of need and supply: a glut doesn't cover next month's gap
 *
 * Honesty (PLAN §6): everything is a range, the headline for beginners is the low end, and the garden is never said
 * to make the family self-sufficient. Suggestions use only crops with a yield figure, and say so.
 */

export const HORIZON = 52;
/** A week counts as a surplus when the garden gives this much more than the family eats. */
export const SURPLUS_RATIO = 1.5;
/** …and at least this much over, kg, so a few spare radishes don't count. */
export const SURPLUS_MIN_KG = 0.5;
/** Most a single suggestion asks for, m². */
export const MAX_SUGGEST_M2 = 10;
/**
 * Balance (a PlantKeeper rule, not a plant fact): a crop that gives less than LOW_YIELD_KG_M2 kg a m² in a year (all its
 * rounds) is kept to about LOW_YIELD_M2 of ground, so a low-yield treat like strawberries doesn't take more room than
 * the vegetables that feed the family. Everything else may take up to MAX_SUGGEST_M2.
 */
export const LOW_YIELD_KG_M2 = 1.5;
export const LOW_YIELD_M2 = 1;
/** Most crops of one plant proposed in a year (rounds sown one after another). */
export const MAX_CROPS = 4;
/** Most plantings of one plant a plan holds (as the plan's own counts allow). */
export const MOST_PLANTINGS = 60;
const SQUARE_CM2 = 900;
/** A single week counts toward a surplus only when it is at least this much over, kg. */
export const SURPLUS_WEEK_KG = 0.1;

const VEG: FoodGroup[] = ['salad', 'cooking veg', 'roots and storage', 'herbs'];

export interface Supply { low: number[]; typical: number[]; high: number[] }
const zeros = () => Array.from({ length: HORIZON }, () => 0);
const emptySupply = (): Supply => ({ low: zeros(), typical: zeros(), high: zeros() });

/** The food a plant feeds: itself, or for one of their own varieties, its parent. */
export const foodOf = (r: PlantRecord, foods: Set<string>) => (foods.has(r.id) ? r.id : r.identity.variantOf && foods.has(r.identity.variantOf) ? r.identity.variantOf : null);

/** Kg a day spread over [from, to] (inclusive), added into the weeks of the horizon starting `start`. */
function spread(into: number[], kg: number, from: ISODate, to: ISODate, start: ISODate) {
  const days = daysBetween(from, to) + 1;
  if (days <= 0 || kg <= 0) return;
  const perDay = kg / days;
  for (let d = Math.max(0, daysBetween(start, from)); d <= Math.min(HORIZON * 7 - 1, daysBetween(start, to)); d += 1) into[Math.floor(d / 7)] += perDay;
}

export interface FamilyInput {
  estimate: Estimate;
  plantings: Planting[];
  records: Record<string, PlantRecord>;
  climate: Climate;
  today: ISODate;
  calibration?: Record<string, Calibration>;
  /** Foods kept for weeks after picking (pumpkin, potato…), from the consumption baselines. */
  storage?: Set<string>;
}

/** Each food's supply over the horizon, kg a week. Removed plantings stop at their removal; perennials give each year. */
export function supplyByFood(input: FamilyInput): Map<string, Supply> {
  const { plantings, records, climate, today, calibration = {}, storage = new Set() } = input;
  const foods = new Set(input.estimate.foods.map(f => f.id));
  const out = new Map<string, Supply>();
  const end = addDays(today, HORIZON * 7 - 1);
  for (const p of plantings) {
    const r = records[p.plantId];
    const food = r && foodOf(r, foods);
    if (!r || !food) continue;
    let on = today;
    // Up to three picking windows inside the horizon (perennials and biennials pick again next year).
    for (let i = 0; i < 3 && toDay(on) <= toDay(end); i += 1) {
      const f = forecastPlanting(p, r, climate, on, calibration[p.plantId]?.multiplier ?? 1);
      if (!f || toDay(f.to) < toDay(today)) break;
      const keep = storage.has(food) ? r.harvest.keepsDays[0] : 0;
      const s = out.get(food) ?? emptySupply();
      spread(s.low, f.low / 1000, f.from, addDays(f.to, keep), today);
      spread(s.typical, f.typical / 1000, f.from, addDays(f.to, keep), today);
      spread(s.high, f.high / 1000, f.from, addDays(f.to, keep), today);
      out.set(food, s);
      on = addDays(f.to, 1);
    }
  }
  return out;
}

/** A food's need over the horizon, kg a week, from its week-of-year profile. */
export function needOf(weekly: number[], today: ISODate): number[] {
  const w0 = Math.floor(weekOf(today));
  return Array.from({ length: HORIZON }, (_, k) => weekly[(w0 + k) % 52] ?? 0);
}

export interface FoodPicture {
  id: string;
  category: FoodGroup;
  need: number[];
  supply: Supply;
  /** Kg over the horizon. */
  needKg: number;
  covered: { low: number; typical: number; high: number };
  surplusKg: number;
  /** Weeks (0-based from this week) where the garden gives well over the need. */
  surplusWeeks: number[];
  /** Whether any planting of it has a forecast (no yield figure = no supply, but not "nothing planted"). */
  planted: boolean;
  forecastable: boolean;
}

export interface Suggestion {
  foodId: string;
  /** The plant to grow for it (the food itself, as a catalogue plant). */
  plantId: string;
  gapKg: number;
  m2: number;
  /** Kg a m² over a crop, typical, from the yield figure. */
  kgPerM2: number;
  /** The next week it can be started here, as a date; null when it can't be grown here (a friend might). */
  plantFrom: ISODate | null;
}

export interface Coverage { low: number; typical: number; high: number }

export interface FamilyPicture {
  start: ISODate;
  foods: FoodPicture[];
  /** Share of everything the family eats in each group (bought foods included) that the garden covers. */
  coverage: { veg: Coverage; fruit: Coverage };
  /** Per week: the family's need of the foods they ticked, and the garden's typical supply by food. */
  weeks: { start: ISODate; need: number; byFood: Record<string, number> }[];
  suggestions: Suggestion[];
  /** Ticked foods with no yield figure, so no forecast or suggestion is possible. */
  noFigures: string[];
}

/** Kg per m² per crop, typical, from a plant's yield figure; null without one. */
export function kgPerM2(r: PlantRecord): number | null {
  const y = r.yield;
  if (!y) return null;
  const spacingM2 = (r.space.spacingCm.inRow / 100) * (r.space.spacingCm.betweenRows / 100);
  switch (y.basis) {
    case 'per m2 per crop': return y.typical;
    case 'per plant': return y.typical / spacingM2;
    case 'per plant per pick week': return (y.typical * r.harvest.pickWeeks) / spacingM2;
    case 'per tree per year': return y.typical / Math.max(1, (r.space.spacingCm.inRow / 100) ** 2);
  }
  return null;
}

const isPatch = (r: PlantRecord) => (r.space.perSquare ?? 1) > 1;
/** Ground one planting takes, m²: a patch of its squares for small crops, else one plant's spacing. */
export const unitM2 = (r: PlantRecord) => (isPatch(r) ? (SQUARE_CM2 * r.space.squares) / 1e4 : (r.space.spacingCm.inRow * r.space.spacingCm.betweenRows) / 1e4);
/** Kg a year from one planting (a plant, or a patch), typical; null without a yield figure. */
export function kgPerUnit(r: PlantRecord): number | null {
  const per = kgPerM2(r);
  return per == null ? null : per * unitM2(r);
}

/**
 * How many crops of an annual fit in a year here, one after another: each round starts when the last one finishes
 * (sowing to the last pick) and must still start within the weeks it can be started here. Perennials: one.
 */
export function cropsAYear(r: PlantRecord, climate: Climate): number {
  if (r.life.cycle !== 'annual') return 1;
  const startable = startWeeks(toEnginePlant(r), climate).filter(Boolean).length;
  const crop = r.harvest.daysToFirstPick / 7 + r.harvest.pickWeeks;
  return startable ? Math.max(1, Math.min(MAX_CROPS, Math.floor((startable - 1) / crop) + 1)) : 1;
}

/** Most ground worth giving one crop, m² (the balance rule above). Crops without a yield figure aren't capped here. */
export function groundCapM2(r: PlantRecord, climate: Climate): number {
  const per = kgPerM2(r);
  return per != null && per * cropsAYear(r, climate) < LOW_YIELD_KG_M2 ? LOW_YIELD_M2 : MAX_SUGGEST_M2;
}

/** Plantings (plants, or patches) of each plant in the ground on `day` or later. */
export function inGroundFrom(plantings: Planting[], records: Record<string, PlantRecord>, climate: Climate, day: ISODate): Record<string, number> {
  const out: Record<string, number> = {};
  for (const p of plantings) {
    const r = records[p.plantId];
    if (!r || toDay(inGround(p, r, climate).to) <= toDay(day)) continue;
    out[p.plantId] = (out[p.plantId] ?? 0) + (p.patch ? 1 : p.count);
  }
  return out;
}

/** The next week from `today` it can be started here; null when it can't be grown here. */
export function nextStart(r: PlantRecord, climate: Climate, today: ISODate): ISODate | null {
  const ok = startWeeks(toEnginePlant(r), climate);
  const w0 = Math.floor(weekOf(today));
  for (let k = 0; k < 52; k += 1) {
    const w = (w0 + k) % 52;
    if (ok[w]) {
      const y = yearOf(today) + (w0 + k >= 52 ? 1 : 0);
      const d = dateOfWeek(y, w);
      return toDay(d) < toDay(today) ? today : d;
    }
  }
  return null;
}

export function feedMyFamily(input: FamilyInput): FamilyPicture {
  const { estimate, records, climate, today } = input;
  const supply = supplyByFood(input);
  const plantedFoods = new Set(input.plantings.map(p => records[p.plantId]).filter(Boolean).map(r => foodOf(r, new Set(estimate.foods.map(f => f.id)))));
  const foods: FoodPicture[] = estimate.foods.map(f => {
    const need = needOf(f.weekly, today);
    const s = supply.get(f.id) ?? emptySupply();
    const cov = (arr: number[]) => arr.reduce((n, x, k) => n + Math.min(x, need[k]), 0);
    const surplusWeeks = s.typical.map((x, k) => (x > need[k] * SURPLUS_RATIO && x - need[k] >= SURPLUS_WEEK_KG ? k : -1)).filter(k => k >= 0);
    const surplusKg = s.typical.reduce((n, x, k) => n + Math.max(0, x - need[k]), 0);
    return {
      id: f.id, category: f.category, need, supply: s, needKg: need.reduce((a, b) => a + b, 0),
      covered: { low: cov(s.low), typical: cov(s.typical), high: cov(s.high) },
      surplusKg: surplusKg >= SURPLUS_MIN_KG ? surplusKg : 0, surplusWeeks: surplusKg >= SURPLUS_MIN_KG ? surplusWeeks : [],
      planted: plantedFoods.has(f.id), forecastable: !!records[f.id]?.yield,
    };
  });

  // Coverage of everything eaten in each group, bought foods included (the consumption model's category totals).
  const groupTotal = (gs: FoodGroup[]) => gs.reduce((n, g) => n + (estimate.categories[g]?.kgPerYear.typical ?? 0), 0) * (HORIZON * 7 / 365);
  const coverOf = (gs: FoodGroup[]): Coverage => {
    const total = groupTotal(gs);
    const fs = foods.filter(f => gs.includes(f.category));
    const pct = (k: keyof Coverage) => (total > 0 ? Math.min(1, fs.reduce((n, f) => n + f.covered[k], 0) / total) : 0);
    return { low: pct('low'), typical: pct('typical'), high: pct('high') };
  };

  const weeks = Array.from({ length: HORIZON }, (_, k) => ({
    start: addDays(today, k * 7),
    need: foods.reduce((n, f) => n + f.need[k], 0),
    byFood: Object.fromEntries(foods.filter(f => f.supply.typical[k] > 0).map(f => [f.id, f.supply.typical[k]])),
  }));

  // Suggestions: the biggest gaps first, for crops we can forecast, sized in m² and timed by the climate engine.
  // A crop held to its share of the ground (groundCapM2) isn't suggested again once the garden has that much of it.
  const growing = inGroundFrom(input.plantings, records, climate, today);
  const suggestions: Suggestion[] = foods
    .map(f => ({ f, gap: f.needKg - f.covered.typical, r: records[f.id] }))
    .filter(x => x.r && x.gap > 0.5 && kgPerM2(x.r))
    .map(({ f, gap, r }) => {
      const per = kgPerM2(r)!;
      const room = groundCapM2(r, climate) - (growing[r.id] ?? 0) * unitM2(r);
      return {
        foodId: f.id, plantId: r.id, gapKg: gap, kgPerM2: per,
        m2: Math.min(room, Math.max(0.5, Math.round((gap / per) * 2) / 2)),
        plantFrom: nextStart(r, climate, today),
      };
    })
    .filter(s => s.m2 >= 0.25)
    .map(s => ({ ...s, m2: Math.round(s.m2 * 2) / 2 || 0.5 }))
    .sort((a, b) => b.gapKg * Math.min(1, b.kgPerM2) - a.gapKg * Math.min(1, a.kgPerM2) || a.foodId.localeCompare(b.foodId))
    .slice(0, 6);

  return {
    start: today, foods, weeks, suggestions,
    coverage: { veg: coverOf(VEG), fruit: coverOf(['fruit']) },
    noFigures: foods.filter(f => !f.forecastable).map(f => f.id),
  };
}

/**
 * "To cover more", as plantings for Fill my garden: for each suggestion that can be planted here, what's in the ground
 * from `day` plus the plantings its m² holds (at least one). Totals, like the plan's counts.
 */
export function gapWants(picture: FamilyPicture, plantings: Planting[], records: Record<string, PlantRecord>, climate: Climate, day: ISODate): { plantId: string; count: number }[] {
  const growing = inGroundFrom(plantings, records, climate, day);
  return picture.suggestions.filter(s => s.plantFrom && records[s.plantId]).map(s => ({
    plantId: s.plantId,
    count: Math.min(MOST_PLANTINGS, (growing[s.plantId] ?? 0) + Math.max(1, Math.round(s.m2 / unitM2(records[s.plantId])))),
  }));
}

/** Ground needed to grow all of a food the family eats in a year, m²; null without a yield figure. */
export function m2ForAll(needKgYear: number, r: PlantRecord): number | null {
  const per = kgPerM2(r);
  return per ? needKgYear / per : null;
}

/** How long after a planting's picking ends we still ask how its amount suited the family (step 9). */
export const ASK_WITHIN_DAYS = 120;

/** Finished plantings of foods the family eats that haven't been asked about yet, most recent first. */
export function feedbackDue(plantings: Planting[], records: Record<string, PlantRecord>, climate: Climate, today: ISODate, foods: Set<string>, log: FeedbackLog):
  { plantingId: string; foodId: string; ended: ISODate }[] {
  const out: { plantingId: string; foodId: string; ended: ISODate }[] = [];
  for (const p of plantings) {
    const r = records[p.plantId];
    const food = r && foodOf(r, foods);
    if (!r || !food || log[food]?.[p.id]) continue;
    const life = lifeOf({ id: p.id, plantId: p.plantId, method: p.method, plantedOn: p.plantedOn, sownOn: p.sownOn }, r, climate, today);
    const done = life.picks.filter(k => toDay(k.last) < toDay(today)).pop();
    const ended = done && p.removedOn && toDay(p.removedOn) < toDay(done.last) ? p.removedOn : done?.last;
    if (ended && daysBetween(ended, today) <= ASK_WITHIN_DAYS) out.push({ plantingId: p.id, foodId: food, ended });
  }
  return out.sort((a, b) => toDay(b.ended) - toDay(a.ended));
}
