import { toEnginePlant } from './catalogue';
import { type Keeping, Keeping as KeepingSchema } from './answers';
import type { Estimate, FeedbackLog } from './consumption';
import { type Band, type FoodWeeks, keepsWeeksHere, runPantry } from './pantry';
import { lifeOf } from './care';
import { type ISODate, addDays, dateOfWeek, daysBetween, toDay, weekOf, yearOf } from './dates';
import { type Calibration, forecastPlanting } from './harvests';
import { growingAlongside } from './placing';
import type { Planting } from './plantings';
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
  /** Foods kept for weeks after picking (pumpkin, potato…), from the consumption baselines. Only without `keeping`. */
  storage?: Set<string>;
  /**
   * How the household keeps food. Given, the pantry (pantry.ts) decides what's eaten fresh, from the store, from
   * preserves, spare or spoiled (ADR 0015); without it, the old rule spreads storage crops over their keeping days.
   */
  keeping?: Keeping;
}

/**
 * The pantry over the horizon (ADR 0015): the plan's harvest and the family's need, run for two years (the second a
 * repeat of the first, as if the same plan were grown again) and reported for the second, so stores carried over
 * from last season count. One run per band.
 */
function pantryYear(input: FamilyInput, supply: Map<string, Supply>): Map<string, Record<Band, FoodWeeks>> {
  const { estimate, records, climate, today } = input;
  const out = new Map<string, Record<Band, FoodWeeks>>();
  const foods = estimate.foods.filter(f => records[f.id]);
  const twice = (a: number[]) => [...a, ...a];
  const startWeek = Math.floor(weekOf(today)) % 52;
  for (const band of ['low', 'typical', 'high'] as const) {
    const res = runPantry({
      foods: foods.map(f => ({ id: f.id, record: records[f.id], harvest: twice((supply.get(f.id) ?? emptySupply())[band]), need: twice(needOf(f.weekly, today)) })),
      keeping: input.keeping!, climate, startWeek, band,
    });
    for (const f of foods) {
      const w = res.byFood[f.id];
      const second = Object.fromEntries(Object.entries(w).map(([k, v]) => [k, v.slice(HORIZON)])) as unknown as FoodWeeks;
      out.set(f.id, { ...(out.get(f.id) ?? {} as Record<Band, FoodWeeks>), [band]: second });
    }
  }
  return out;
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
      // Once a plant's picking is over, the forecast gives its last window again: count each window once. (Until
      // 19 Dec 2026 an annual's one harvest was added three times.)
      if (toDay(f.to) < toDay(on)) break;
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
  /** The pantry's weeks (typical), when the household's keeping is known: where each week's food comes from. */
  pantry?: FoodWeeks;
  /** Kg spoiled in store or preserves over the horizon (typical). */
  spoiledKg: number;
}

export interface Suggestion {
  foodId: string;
  /** The plant to grow for it (the food itself, as a catalogue plant). */
  plantId: string;
  gapKg: number;
  /** Kg of the gap these m², put in at plantFrom, would cover (less than gapKg when part of it is out of season). */
  coverKg: number;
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
  /** Foods still short where planting more now wouldn't help: the shortfall is outside the weeks it crops. */
  outOfSeason: string[];
  /** Ticked foods with no yield figure, so no forecast or suggestion is possible. */
  noFigures: string[];
}

/** A crop grown in patches (several plants a 30 cm square), counted by the patch. */
const isPatch = (r: PlantRecord) => (r.space.perSquare ?? 1) > 1;
/** Kg per m² per crop, typical, from a plant's yield figure; null without one. */
export function kgPerM2(r: PlantRecord): number | null {
  const y = r.yield;
  if (!y) return null;
  // A crop grown in patches has as many plants a m² as its patches hold (as the harvest forecast counts them), not
  // what its row spacing would give: the two differ (carrot 16 a square vs 66 a m² in rows), and using the rows here
  // sized the plan for 0.6 kg a carrot patch while the forecast gave 1.6 kg, nearly three times too many.
  const spacingM2 = isPatch(r) ? SQUARE_CM2 / 1e4 / (r.space.perSquare ?? 1) : (r.space.spacingCm.inRow / 100) * (r.space.spacingCm.betweenRows / 100);
  switch (y.basis) {
    case 'per m2 per crop': return y.typical;
    case 'per plant': return y.typical / spacingM2;
    case 'per plant per pick week': return (y.typical * r.harvest.pickWeeks) / spacingM2;
    case 'per tree per year': return y.typical / Math.max(1, (r.space.spacingCm.inRow / 100) ** 2);
  }
  return null;
}

/** Ground one planting takes, m²: a patch of its squares for small crops, else one plant's spacing. */
export const unitM2 = (r: PlantRecord) => (isPatch(r) ? (SQUARE_CM2 * r.space.squares) / 1e4 : (r.space.spacingCm.inRow * r.space.spacingCm.betweenRows) / 1e4);
/**
 * Ground one planting takes in a bed as the planner places it, m²: a patch of its squares, or one plant on a square grid at
 * its in-row spacing (beds have no paths between rows; arrange.ts). Less than unitM2 for crops with wide field rows
 * (tomato 45 × 120 cm in a field is 45 × 45 in a bed). Yields still convert with unitM2: a field's yield per m² is per
 * field m², rows included.
 */
export const bedM2 = (r: PlantRecord) => (isPatch(r) ? unitM2(r) : (r.space.spacingCm.inRow / 100) ** 2);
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

/** The weekly harvest (typical, kg) of one more planting of `r`, put in on `on`, as the forecast would give it. */
function oneMore(input: FamilyInput, r: PlantRecord, foodId: string, on: ISODate): number[] {
  const side = Math.sqrt(SQUARE_CM2 * r.space.squares);
  const probe: Planting = isPatch(r)
    ? { id: 'probe', areaId: 'probe', plantId: r.id, method: r.start.beginnerMethod, plantedOn: on, count: 1, patch: { x: 0, y: 0, w: side, h: side, pinned: false } }
    : { id: 'probe', areaId: 'probe', plantId: r.id, method: r.start.beginnerMethod, plantedOn: on, count: 1, spots: [{ x: 0, y: 0, pinned: false }] };
  return (supplyByFood({ ...input, plantings: [probe], ...(input.keeping ? { storage: new Set<string>() } : {}) }).get(foodId) ?? emptySupply()).typical;
}

/** Plantings (plants, or patches) of each plant in the ground on `day` or later. */
export function inGroundFrom(plantings: Planting[], records: Record<string, PlantRecord>, climate: Climate, day: ISODate): Record<string, number> {
  // Growing at the same time as one more would be (placing.ts growingAlongside), not everything due this year.
  return growingAlongside(plantings, records, climate, day);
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
  // With the pantry, supply is the harvest as picked (the pantry carries it on); without, the old keeping-days spread.
  const supply = supplyByFood(input.keeping ? { ...input, storage: new Set() } : input);
  const pantry = input.keeping ? pantryYear(input, supply) : null;
  const plantedFoods = new Set(input.plantings.map(p => records[p.plantId]).filter(Boolean).map(r => foodOf(r, new Set(estimate.foods.map(f => f.id)))));
  const foods: FoodPicture[] = estimate.foods.map(f => {
    const need = needOf(f.weekly, today);
    const s = supply.get(f.id) ?? emptySupply();
    const cov = (arr: number[]) => arr.reduce((n, x, k) => n + Math.min(x, need[k]), 0);
    const p = pantry?.get(f.id);
    if (p) {
      // Covered = eaten fresh + from the store + from preserves; spare = what had nowhere to go.
      const eaten = (w: FoodWeeks) => w.fresh.reduce((t, x, k) => t + x + w.fromStore[k] + w.fromPreserves[k], 0);
      const spareKg = p.typical.surplus.reduce((a, b) => a + b, 0);
      const spareWeeks = p.typical.surplus.map((x, k) => (x >= SURPLUS_WEEK_KG && x > need[k] * (SURPLUS_RATIO - 1) ? k : -1)).filter(k => k >= 0);
      return {
        id: f.id, category: f.category, need, supply: s, needKg: need.reduce((a, b) => a + b, 0),
        covered: { low: eaten(p.low), typical: eaten(p.typical), high: eaten(p.high) },
        surplusKg: spareKg >= SURPLUS_MIN_KG ? spareKg : 0, surplusWeeks: spareKg >= SURPLUS_MIN_KG ? spareWeeks : [],
        planted: plantedFoods.has(f.id), forecastable: !!records[f.id]?.yield,
        pantry: p.typical, spoiledKg: p.typical.spoiled.reduce((a, b) => a + b, 0),
      };
    }
    const surplusWeeks = s.typical.map((x, k) => (x > need[k] * SURPLUS_RATIO && x - need[k] >= SURPLUS_WEEK_KG ? k : -1)).filter(k => k >= 0);
    const surplusKg = s.typical.reduce((n, x, k) => n + Math.max(0, x - need[k]), 0);
    return {
      id: f.id, category: f.category, need, supply: s, needKg: need.reduce((a, b) => a + b, 0),
      covered: { low: cov(s.low), typical: cov(s.typical), high: cov(s.high) },
      surplusKg: surplusKg >= SURPLUS_MIN_KG ? surplusKg : 0, surplusWeeks: surplusKg >= SURPLUS_MIN_KG ? surplusWeeks : [],
      planted: plantedFoods.has(f.id), forecastable: !!records[f.id]?.yield, spoiledKg: 0,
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

  // Suggestions: the biggest gaps that planting more would close, for crops we can forecast, sized in m² and timed by
  // the climate engine. More of a crop only helps in the weeks it crops: a capsicum short all winter isn't fixed by
  // more summer capsicums, so each suggestion counts only what one more planting, put in at its next start, would
  // cover (coverKg). Gaps that no planting now would close are named in `outOfSeason` instead.
  // A crop held to its share of the ground (groundCapM2) isn't suggested again once the garden has that much of it.
  const growing = inGroundFrom(input.plantings, records, climate, today);
  const outOfSeason: string[] = [];
  const suggestions: Suggestion[] = [];
  for (const f of foods) {
    const r = records[f.id];
    const gap = f.needKg - f.covered.typical;
    if (!r || gap <= 0.5 || !kgPerM2(r)) continue;
    const per = kgPerM2(r)!;
    const plantFrom = nextStart(r, climate, today);
    const room = groundCapM2(r, climate) - (growing[r.id] ?? 0) * unitM2(r);
    if (!plantFrom) {
      // It can't be grown here: say so (a friend or neighbour might).
      suggestions.push({ foodId: f.id, plantId: r.id, gapKg: gap, coverKg: 0, kgPerM2: per, m2: Math.max(0.5, Math.min(MAX_SUGGEST_M2, Math.round((gap / per) * 2) / 2)), plantFrom: null });
      continue;
    }
    if (room < 0.25) continue;
    const extra = oneMore(input, r, f.id, plantFrom);
    // What's still bought each week (with the pantry), or the shortfall against the harvest (without).
    const short = f.pantry ? f.pantry.bought : f.need.map((n, k) => Math.max(0, n - f.supply.typical[k]));
    const most = Math.max(1, Math.floor(room / unitM2(r)));
    const cover = (n: number) => short.reduce((t, d, k) => t + Math.min(d, n * extra[k]), 0);
    const best = cover(most);
    if (best < 0.5) { outOfSeason.push(f.id); continue; }
    // The fewest plantings that cover nearly all the planting can (90% of it).
    let units = 1;
    while (units < most && cover(units) < best * 0.9) units += 1;
    suggestions.push({
      foodId: f.id, plantId: r.id, gapKg: gap, coverKg: Math.round(cover(units) * 10) / 10, kgPerM2: per,
      m2: Math.max(0.5, Math.round(units * unitM2(r) * 2) / 2), plantFrom,
    });
  }
  suggestions.sort((a, b) => b.coverKg * Math.min(1, b.kgPerM2) - a.coverKg * Math.min(1, a.kgPerM2) || b.gapKg - a.gapKg || a.foodId.localeCompare(b.foodId));
  suggestions.splice(6);

  return {
    start: today, foods, weeks, suggestions, outOfSeason,
    coverage: { veg: coverOf(VEG), fruit: coverOf(['fruit']) },
    noFigures: foods.filter(f => !f.forecastable).map(f => f.id),
  };
}

/** "To cover more" as extra plantings (on top of what's in the ground), for Fill my garden and Plan my year. */
export function gapExtras(picture: FamilyPicture, records: Record<string, PlantRecord>): { plantId: string; count: number }[] {
  return picture.suggestions.filter(s => s.plantFrom && records[s.plantId])
    .map(s => ({ plantId: s.plantId, count: Math.max(1, Math.round(s.m2 / unitM2(records[s.plantId]))) }));
}

/**
 * The extras as totals, like the plan's counts: what's in the ground from `day` (the day the fill counts from) plus the
 * extra, at most MOST_PLANTINGS.
 */
export function gapWants(extras: { plantId: string; count: number }[], plantings: Planting[], records: Record<string, PlantRecord>, climate: Climate, day: ISODate): { plantId: string; count: number }[] {
  const growing = inGroundFrom(plantings, records, climate, day);
  return extras.map(e => ({ plantId: e.plantId, count: Math.min(MOST_PLANTINGS, (growing[e.plantId] ?? 0) + e.count) }));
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

/* ---------- The year in three sentences (PANTRY-MODEL step 5) ---------- */

/** A week counts as covered when the garden (fresh, stored or preserved) gives at least this share of the need. */
export const COVERED_SHARE = 0.9;
/** A week is in the hungry gap when less than this share of the need comes from the garden. */
export const GAP_SHARE = 0.5;

export interface YearSummary {
  /** Weeks of the horizon the garden covers (COVERED_SHARE of the need). */
  coveredWeeks: number;
  /** The longest run of weeks under GAP_SHARE, as week indexes (inclusive), or null. */
  hungryGap: { from: number; to: number } | null;
  /** Spare kg over the horizon, and the weeks most of it falls in (first and last week with spare). */
  spareKg: number;
  spareWeeks: { from: number; to: number } | null;
  spoiledKg: number;
}

/** The ticked foods' year, summed: covered weeks, the hungry gap, and spare with nowhere to go. */
export function yearSummary(p: FamilyPicture): YearSummary {
  const weeks = p.weeks.length;
  const fromGarden = (k: number) => p.foods.reduce((t, f) => t + (f.pantry ? f.pantry.fresh[k] + f.pantry.fromStore[k] + f.pantry.fromPreserves[k] : Math.min(f.supply.typical[k], f.need[k])), 0);
  const spare = (k: number) => p.foods.reduce((t, f) => t + (f.pantry ? f.pantry.surplus[k] : Math.max(0, f.supply.typical[k] - f.need[k])), 0);
  let coveredWeeks = 0, runFrom = -1;
  let best: { from: number; to: number } | null = null;
  for (let k = 0; k < weeks; k += 1) {
    const need = p.weeks[k].need, got = fromGarden(k);
    if (need > 0 && got >= need * COVERED_SHARE) coveredWeeks += 1;
    if (need > 0 && got < need * GAP_SHARE) {
      if (runFrom < 0) runFrom = k;
      if (!best || k - runFrom > best.to - best.from) best = { from: runFrom, to: k };
    } else runFrom = -1;
  }
  const spares = Array.from({ length: weeks }, (_, k) => spare(k));
  const spareKg = spares.reduce((a, b) => a + b, 0);
  // Where most of the spare falls: from where a tenth of it has come to where nine tenths has.
  let acc = 0, from = -1, to = -1;
  spares.forEach((x, k) => { acc += x; if (from < 0 && acc >= spareKg * 0.1) from = k; if (to < 0 && acc >= spareKg * 0.9) to = k; });
  return {
    coveredWeeks, hungryGap: best, spareKg,
    spareWeeks: spareKg >= SURPLUS_WEEK_KG && from >= 0 ? { from, to: Math.max(from, to) } : null,
    spoiledKg: p.foods.reduce((t, f) => t + f.spoiledKg, 0),
  };
}

/**
 * How long one food's harvest lasts (the "runway"): the first week it's picked and the last week it's still eaten
 * from the store or preserves; null when nothing is kept.
 */
export function runway(f: FoodPicture): { picked: number; lasts: number } | null {
  if (!f.pantry) return null;
  const picked = f.supply.typical.findIndex(x => x > 0);
  let lasts = -1;
  f.pantry.fromStore.forEach((x, k) => { if (x + f.pantry!.fromPreserves[k] > 0.01) lasts = k; });
  return picked >= 0 && lasts > picked ? { picked, lasts } : null;
}

/* ---------- Sizing by job, and a cap with a reason (PANTRY-MODEL step 6) ---------- */

/** Weeks of cooked use a household that preserves a crop can expect from its jars or freezer (assumed: half a year). */
export const PRESERVED_WEEKS = 26;

/**
 * The most of a food worth growing in a year, kg, by its job: what's eaten while it's picked (its crops' picking
 * weeks, plus any weeks it can wait in the ground), plus what keeps (its best store this house has, at this postcode),
 * plus, if this house puts it by, about half a year of the cooked share. Never more than the family eats in a year.
 */
export function usefulKg(r: PlantRecord, kgPerYear: number, keeping: Keeping, climate: Climate, today: ISODate): number {
  const weekly = kgPerYear / 52;
  const fresh = r.harvest.pickWeeks * cropsAYear(r, climate) + (r.harvest.holdsWeeks ?? 0);
  const start = nextStart(r, climate, today);
  const pickWeek = start ? Math.floor(weekOf(start) + r.harvest.daysToFirstPick / 7) % 52 : 0;
  const stores = (r.harvest.stores ?? []).filter(s => s.where === 'fridge' || keeping.coolSpot !== 'none');
  const kept = Math.max(0, ...stores.map(s => keepsWeeksHere(s, climate, pickWeek, 'typical')));
  const putBy = (r.harvest.preserves ?? []).some(p => keeping.putBy.includes(p.how === 'pickle' ? 'bottle' : p.how));
  const useful = weekly * (fresh + kept) + (putBy ? weekly * (r.kitchen.cookedShare ?? 1) * PRESERVED_WEEKS : 0);
  return Math.min(kgPerYear, useful);
}

export interface TooMuch {
  plantId: string;
  /** Kg spare over the year (nowhere to go: not eaten, kept or preserved). */
  spareKg: number;
  /** Plantings now (in the ground from today), and about how many would do. */
  have: number;
  enough: number;
}

/** Plantings past what the family eats or keeps: spare of at least TOO_MUCH_KG and half again the need. */
export const TOO_MUCH_KG = 5;
export function tooMuch(p: FamilyPicture, plantings: Planting[], records: Record<string, PlantRecord>, climate: Climate, today: ISODate, keeping: Keeping = KeepingSchema.parse({})): TooMuch[] {
  const growing = inGroundFrom(plantings, records, climate, today);
  return p.foods.flatMap(f => {
    const spare = f.pantry ? f.pantry.surplus.reduce((a, b) => a + b, 0) : f.surplusKg;
    const have = growing[f.id] ?? 0;
    if (!have || spare < Math.max(TOO_MUCH_KG, f.needKg * 0.5)) return [];
    // Enough: the share of what's grown that the family could eat or keep in a year (usefulKg, by its job).
    const grown = f.supply.typical.reduce((a, b) => a + b, 0);
    const r = records[f.id];
    const worth = r ? usefulKg(r, f.needKg, keeping, climate, today) : grown - spare;
    const enough = grown > 0 ? Math.max(1, Math.ceil(have * Math.min(1, worth / grown))) : have;
    return enough < have ? [{ plantId: f.id, spareKg: spare, have, enough }] : [];
  }).sort((a, b) => b.spareKg - a.spareKg);
}
