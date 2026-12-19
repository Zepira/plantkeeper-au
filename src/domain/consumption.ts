import { type AgeBand, type Amount, type Answers, type Person, type PreserveType, type STARCHES, householdFor } from './answers';
import type { FoodGroup } from './schema';

/*
 * How much the family eats: docs/CONSUMPTION-MODEL.md steps 1–8 (step 9, learning from feedback, is a small pure
 * function and a stub interface). Pure. All amounts are kg of fresh produce, carried as low / typical / high.
 * A guide, not dietary advice.
 */

export interface Range { low: number; typical: number; high: number }
export interface FoodBaseline {
  id: string;
  category: FoodGroup;
  gPerPersonDay: Range;
  storage?: boolean;
  season?: 'summer' | 'winter' | 'flat';
  confidence?: 'low' | 'medium' | 'high';
}
export interface Baselines {
  categories: Record<FoodGroup, { gPerPersonDay: Range }>;
  foods: FoodBaseline[];
}
export interface Serves {
  /** Grams in one serve. */
  serveG: { veg: number; fruit: number };
  /** Daily serves by age band and sex ('unknown' = the average). */
  veg: Record<AgeBand, Record<'male' | 'female' | 'unknown', number>>;
  fruit: Record<AgeBand, Record<'male' | 'female' | 'unknown', number>>;
}
/** Fresh kg per unit of a preserve (per 500 ml jar, per litre, per 100 g dried, per 1 kg bag). */
export type Preserves = Partial<Record<PreserveType, Range>>;

export interface ModelData { baselines: Baselines; serves: Serves; preserves: Preserves }

/* The model's constants (docs/CONSUMPTION-MODEL.md). */
export const TRANSFER = 0.6;
export const AMOUNT_FACTOR = { 'a little': 0.5, some: 1, loads: 1.75 } as const;
export const AMOUNT_CAP = 0.25; // a category's ticked total moves at most ±25% for amounts
export const APPETITE_FACTOR = { small: 0.8, average: 1, big: 1.25 } as const;
export const AWAY_FACTOR = { 'mostly home': 1, 'about half': 0.75, 'often out': 0.5 } as const;
export const SEASON_SWING = 0.2;
/** Step 3a: vegetables by diet style (assumed, low confidence, to check against ABS and dietary survey figures). */
export const DIET_FACTOR = { 'meat most days': 1, 'meat sometimes': 1.1, vegetarian: 1.25, vegan: 1.35 } as const;
/** Step 3b: growable starches by where they rank on the plate (assumed, to verify). */
export const STARCH_FACTOR = { first: 1.5, ticked: 1, not: 0.25 } as const;
/** The growable starches, by the plant that gives them. */
export const STARCH_FOOD: Partial<Record<(typeof STARCHES)[number], string>> = { potatoes: 'potato', 'sweet potato': 'sweet-potato', pumpkin: 'pumpkin' };
/** Step 8a: "does this look right?" (assumed): every food. */
export const LOOKS_FACTOR = { less: 0.75, 'about right': 1, more: 1.3 } as const;

/** Step 3b's factor for one food: 1 unless it's a growable starch and they've said what's on their plate. */
export function starchFactor(foodId: string, starches: readonly (typeof STARCHES)[number][]): number {
  const which = (Object.entries(STARCH_FOOD) as [(typeof STARCHES)[number], string][]).find(([, id]) => id === foodId)?.[0];
  if (!which || !starches.length) return 1;
  return starches[0] === which ? STARCH_FACTOR.first : starches.includes(which) ? STARCH_FACTOR.ticked : STARCH_FACTOR.not;
}

const VEG_GROUPS: FoodGroup[] = ['salad', 'cooking veg', 'roots and storage', 'herbs'];
const R0: Range = { low: 0, typical: 0, high: 0 };
const map = (r: Range, f: (x: number) => number): Range => ({ low: f(r.low), typical: f(r.typical), high: f(r.high) });
const add = (a: Range, b: Range): Range => ({ low: a.low + b.low, typical: a.typical + b.typical, high: a.high + b.high });
const sum = (rs: Range[]) => rs.reduce(add, R0);
const scale = (r: Range, k: number) => map(r, x => x * k);
const kgYear = (gDay: Range) => scale(gDay, 365 / 1000);

/** One person's share of an adult's intake, for vegetables or fruit (step 2). */
export function personFactor(p: Person, kind: 'veg' | 'fruit', serves: Serves, away: Answers['away']): number {
  const table = serves[kind];
  const adult = table.adult.unknown;
  const own = table[p.ageBand][p.sex ?? 'unknown'];
  return (own / adult) * APPETITE_FACTOR[p.appetite] * AWAY_FACTOR[away];
}

/** How we eat (step 3): 1 for "usual"; up to the guideline serves for "guidelines"; halfway for "a bit more veg". */
export function eatingFactor(kind: 'veg' | 'fruit', eating: Answers['eating'], data: ModelData): number {
  if (eating === 'usual') return 1;
  const national = kind === 'veg'
    ? VEG_GROUPS.reduce((s, g) => s + data.baselines.categories[g].gPerPersonDay.typical, 0)
    : data.baselines.categories.fruit.gPerPersonDay.typical;
  const guideline = data.serves[kind].adult.unknown * data.serves.serveG[kind];
  const full = Math.max(1, guideline / national);
  return eating === 'guidelines' ? full : 1 + (full - 1) / 2;
}

export interface FoodEstimate {
  id: string;
  category: FoodGroup;
  kgPerYear: Range;
  kgPerWeek: Range;
  /** Typical kg in each week of the year (0–51), with the seasonal lean. */
  weekly: number[];
  /** From preserving, included in kgPerYear. */
  preserveKg: Range;
  storage: boolean;
  confidence: 'low' | 'medium' | 'high';
}
export interface CategoryEstimate {
  /** Everything the family eats in this category, ticked foods plus what they'd buy (foods we don't grow). */
  kgPerYear: Range;
  /** The part from ticked catalogue foods. */
  tickedKgPerYear: Range;
}
export interface Estimate {
  foods: FoodEstimate[];
  categories: Record<FoodGroup, CategoryEstimate>;
  /** Share of what the family eats (all categories) that their ticked foods could cover: 0–1, typical. */
  growableShare: number;
  /** True when we assumed two average adults. */
  assumedHousehold: boolean;
}

/**
 * The family's year. `warmestWeek` (0–51) sets the seasonal lean; by default mid-January (southern summer).
 * Every food in the baselines is estimated unless the household said 0 for it (step 4, ADR 0016). A plan still
 * answered with ticks counts only its ticked foods, with unticked foods' share partly moved to them, as it did.
 */
export function estimateConsumption(answers: Answers, data: ModelData, warmestWeek = 2): Estimate {
  const { people, assumed } = householdFor(answers);
  const factor = {
    veg: people.reduce((s, p) => s + personFactor(p, 'veg', data.serves, answers.away), 0) * eatingFactor('veg', answers.eating, data) * DIET_FACTOR[answers.diet],
    fruit: people.reduce((s, p) => s + personFactor(p, 'fruit', data.serves, answers.away), 0) * eatingFactor('fruit', answers.eating, data),
  };
  const groupFactor = (g: FoodGroup) => (g === 'fruit' ? factor.fruit : factor.veg);
  const hasTicks = Object.keys(answers.foods).length > 0;
  const ticked = new Set((hasTicks ? Object.keys(answers.foods) : data.baselines.foods.map(f => f.id)).filter(id => !answers.dislikes[id]));

  const foods: FoodEstimate[] = [];
  const categories = {} as Record<FoodGroup, CategoryEstimate>;
  for (const g of Object.keys(data.baselines.categories) as FoodGroup[]) {
    const inGroup = data.baselines.foods.filter(f => f.category === g);
    const total = data.baselines.categories[g].gPerPersonDay;
    const catalogue = sum(inGroup.map(f => f.gPerPersonDay));
    // What the family buys in this category: foods not in the catalogue.
    const othersG = { low: Math.max(0, total.low - catalogue.low), typical: Math.max(0, total.typical - catalogue.typical), high: Math.max(0, total.high - catalogue.high) };
    const T = inGroup.filter(f => ticked.has(f.id)), U = inGroup.filter(f => !ticked.has(f.id));
    const tSum = sum(T.map(f => f.gPerPersonDay)), uSum = sum(U.map(f => f.gPerPersonDay));

    // Step 4: unticked foods' share moves to ticked ones, in proportion to their baseline, with the transfer factor.
    const moved = T.map(f => {
      const share = (k: keyof Range) => (tSum[k] > 0 ? f.gPerPersonDay[k] / tSum[k] : 0);
      return { f, g: { low: f.gPerPersonDay.low + TRANSFER * uSum.low * share('low'), typical: f.gPerPersonDay.typical + TRANSFER * uSum.typical * share('typical'), high: f.gPerPersonDay.high + TRANSFER * uSum.high * share('high') } };
    });
    // Step 5: amounts, then keep the category's ticked total within ±25% of what it was.
    const before = sum(moved.map(m => m.g));
    let after = moved.map(m => ({ ...m, g: scale(m.g, AMOUNT_FACTOR[answers.foods[m.f.id] ?? 'some']) }));
    const afterSum = sum(after.map(m => m.g));
    if (before.typical > 0) {
      const ratio = afterSum.typical / before.typical;
      const capped = Math.min(1 + AMOUNT_CAP, Math.max(1 - AMOUNT_CAP, ratio));
      after = after.map(m => ({ ...m, g: scale(m.g, capped / ratio) }));
    }

    const k = groupFactor(g) * LOOKS_FACTOR[answers.looks ?? 'about right'];
    for (const { f, g: gDay0 } of after) {
      // Step 3b: potatoes, sweet potato and pumpkin by how much of the plate they are (rice, pasta and bread compete).
      const gDay = scale(gDay0, starchFactor(f.id, answers.starches));
      // Step 6: preserving adds fresh kg.
      const made = answers.preserves[f.id] ?? {};
      const preserveKg = sum(Object.entries(made).map(([type, units]) => scale(data.preserves[type as PreserveType] ?? R0, units ?? 0)));
      // Their own figure, when they gave one, replaces the estimate (0 = leave it out of the plan).
      const own = answers.amounts[f.id];
      if (own === 0) continue;
      const kgPerYear = own != null ? { low: own, typical: own, high: own } : add(scale(kgYear(gDay), k), preserveKg);
      foods.push({
        id: f.id, category: g, kgPerYear, kgPerWeek: scale(kgPerYear, 1 / 52), preserveKg,
        weekly: weeklyProfile(kgPerYear.typical, f.season ?? 'flat', warmestWeek),
        storage: !!f.storage, confidence: f.confidence ?? 'low',
      });
    }
    const tickedKg = sum(foods.filter(x => x.category === g).map(x => x.kgPerYear));
    categories[g] = { tickedKgPerYear: tickedKg, kgPerYear: add(tickedKg, scale(kgYear(othersG), k)) };
  }

  const all = Object.values(categories).reduce((s, c) => s + c.kgPerYear.typical, 0);
  const grow = Object.values(categories).reduce((s, c) => s + c.tickedKgPerYear.typical, 0);
  return { foods, categories, growableShare: all > 0 ? grow / all : 0, assumedHousehold: assumed };
}

/** Step 7: a mild ±20% seasonal curve (salads peak in summer, soups and roasts in winter), summing to the year. */
export function weeklyProfile(kgYear: number, season: 'summer' | 'winter' | 'flat', warmestWeek: number): number[] {
  const peak = season === 'winter' ? warmestWeek + 26 : warmestWeek;
  const swing = season === 'flat' ? 0 : SEASON_SWING;
  const raw = Array.from({ length: 52 }, (_, w) => 1 + swing * Math.cos((2 * Math.PI * (w - peak)) / 52));
  const total = raw.reduce((a, b) => a + b, 0);
  return raw.map(x => (kgYear * x) / total);
}

/**
 * A person's own varieties share their parent's baseline: the parent and its varieties split it evenly, so ticking
 * tomato and Black Krim tomato doesn't double what the family eats.
 */
export function withVarieties(data: ModelData, own: { id: string; identity: { variantOf?: string } }[]): ModelData {
  const kids = new Map<string, string[]>();
  own.forEach(r => { const p = r.identity.variantOf; if (p && data.baselines.foods.some(f => f.id === p)) kids.set(p, [...(kids.get(p) ?? []), r.id]); });
  if (!kids.size) return data;
  const foods = data.baselines.foods.flatMap(f => {
    const ids = kids.get(f.id);
    if (!ids) return [f];
    const share = scale(f.gPerPersonDay, 1 / (ids.length + 1));
    return [{ ...f, gPerPersonDay: share }, ...ids.map(id => ({ ...f, id, gPerPersonDay: share }))];
  });
  return { ...data, baselines: { ...data.baselines, foods } };
}

/* ---------- Amounts in place of ticks (ADR 0016) ---------- */

/** The unit a person thinks in for a food (a lettuce, a bunch of parsley) and what one weighs. Absent = kg. */
export type FoodUnits = Record<string, { unit: EatUnit; grams: number }>;
export type EatUnit = 'kg' | 'bunch' | 'punnet' | 'each';
export type EatPer = 'week' | 'month';
export const PER_YEAR: Record<EatPer, number> = { week: 52, month: 12 };

/** Each food's own unit from its plant record: a bunch, punnet or each with a known weight. Others are asked in kg. */
export function foodUnits(records: { id: string; value: { retailAud: { per: EatUnit; gramsPerUnit?: number } | null } }[]): FoodUnits {
  const units: FoodUnits = {};
  for (const r of records) {
    const v = r.value.retailAud;
    if (v && v.per !== 'kg' && v.gramsPerUnit) units[r.id] = { unit: v.per, grams: v.gramsPerUnit };
  }
  return units;
}
export const unitFor = (foodId: string, units: FoodUnits): { unit: EatUnit; grams: number } => units[foodId] ?? { unit: 'kg', grams: 1000 };

/** Kg a year as an amount in the food's own unit, a week or a month. */
export function amountFromKg(kgPerYear: number, foodId: string, per: EatPer, units: FoodUnits): number {
  return (kgPerYear * 1000) / unitFor(foodId, units).grams / PER_YEAR[per];
}
/** An amount typed in the food's own unit, as kg a year (what `answers.amounts` keeps), to 10 g and at most 2,000 kg. */
export function kgFromAmount(amount: number, foodId: string, per: EatPer, units: FoodUnits): number {
  const kg = (amount * unitFor(foodId, units).grams * PER_YEAR[per]) / 1000;
  return Math.max(0, Math.min(2000, Math.round(kg * 100) / 100));
}
/** Rounds an amount for showing: 12, 2.5, 0.4, 0.05. */
export function niceAmount(x: number): number {
  if (x >= 10) return Math.round(x);
  if (x >= 0.095) return Math.round(x * 10) / 10;
  return Math.round(x * 100) / 100;
}

/**
 * Our estimate of what this household eats of every food in the baselines, typical kg a year, before anything they
 * told us about single foods: the grey figure beside each food, and what a food they left alone counts as.
 */
export function foodDefaults(answers: Answers, data: ModelData): Record<string, number> {
  const e = estimateConsumption({ ...answers, foods: {}, dislikes: {}, amounts: {} }, data);
  return Object.fromEntries(e.foods.map(f => [f.id, f.kgPerYear.typical]));
}

/**
 * A plan answered with ticks, rewritten as amounts, for the first time its foods are changed: ticked "some" foods
 * are left to our estimate, "loads" and "a little" are written out (1.75 and 0.5 times it), and unticked or
 * disliked foods become 0. Amounts they already gave are kept. A plan with no ticks only turns its dislikes to 0.
 */
export function amountsFromTicks(answers: Answers, data: ModelData): Pick<Answers, 'amounts' | 'foods' | 'dislikes'> {
  const amounts = { ...answers.amounts };
  const hasTicks = Object.keys(answers.foods).length > 0;
  const defaults = hasTicks ? foodDefaults(answers, data) : {};
  for (const f of data.baselines.foods) {
    const tick = answers.foods[f.id];
    if (answers.dislikes[f.id] || (hasTicks && !tick)) amounts[f.id] = 0;
    else if (amounts[f.id] == null && tick && tick !== 'some' && defaults[f.id] != null) amounts[f.id] = Math.round(defaults[f.id] * AMOUNT_FACTOR[tick] * 100) / 100;
  }
  for (const d of Object.keys(answers.dislikes)) amounts[d] = 0;
  return { amounts, foods: {}, dislikes: {} };
}

/**
 * How keen the family is on each food they've said something about, for the Start here picks: an amount more than
 * half as much again as our estimate is "loads", under two-thirds is "a little", 0 is "none". On a plan still
 * answered with ticks, the ticks themselves. Foods left alone aren't listed.
 */
export function tastes(answers: Answers, data: ModelData): Record<string, Amount | 'none'> {
  const none = Object.fromEntries(Object.keys(answers.dislikes).map(k => [k, 'none' as const]));
  if (Object.keys(answers.foods).length) return { ...answers.foods, ...none };
  const defaults = foodDefaults(answers, data);
  return {
    ...Object.fromEntries(Object.entries(answers.amounts).map(([foodId, kg]) => {
      const ratio = defaults[foodId] ? kg / defaults[foodId] : 1;
      return [foodId, kg === 0 ? 'none' as const : ratio >= 1.5 ? 'loads' as const : ratio <= 0.66 ? 'a little' as const : 'some' as const];
    })),
    ...none,
  };
}

/* ---------- Step 9: learning from feedback (stub) ---------- */

export type Feedback = 'too much' | 'about right' | 'not enough';
/** A food's personal multiplier from season-end answers: shrinks toward 1 with little data, capped at ×0.25–×4. */
export function feedbackMultiplier(answers: Feedback[]): number {
  let m = 1;
  for (const a of answers) m *= a === 'too much' ? 0.8 : a === 'not enough' ? 1.25 : 1;
  const weight = answers.length / (answers.length + 2); // shrinkage: two seasons of evidence count for half
  const shrunk = 1 + (m - 1) * weight;
  return Math.min(4, Math.max(0.25, shrunk));
}
/**
 * The family's season-end answers (M6), kept on the plan document: food id → planting id → answer, so each finished
 * planting is asked about once.
 */
export type FeedbackLog = Record<string, Record<string, Feedback>>;
export const FEEDBACK = ['too much', 'about right', 'not enough'] as const satisfies readonly Feedback[];

/** Reads a stored log, dropping anything malformed. */
export function readFeedback(raw: unknown): FeedbackLog {
  const out: FeedbackLog = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [food, byPlanting] of Object.entries(raw as Record<string, unknown>)) {
    if (!/^[a-z0-9-]{1,80}$/.test(food) || !byPlanting || typeof byPlanting !== 'object') continue;
    for (const [pid, a] of Object.entries(byPlanting as Record<string, unknown>)) {
      if (/^[a-z0-9-]{1,60}$/.test(pid) && (FEEDBACK as readonly string[]).includes(a as string)) (out[food] ??= {})[pid] = a as Feedback;
    }
  }
  return out;
}

/** Step 9: each food's estimate scaled by its feedback multiplier; category totals move by the same amounts. */
export function applyFeedback(e: Estimate, log: FeedbackLog): Estimate {
  const categories = Object.fromEntries(Object.entries(e.categories).map(([g, c]) => [g, { kgPerYear: { ...c.kgPerYear }, tickedKgPerYear: { ...c.tickedKgPerYear } }])) as Estimate['categories'];
  const foods = e.foods.map(f => {
    const answers = Object.values(log[f.id] ?? {});
    if (!answers.length) return f;
    const m = feedbackMultiplier(answers);
    const kgPerYear = scale(f.kgPerYear, m);
    const delta = { low: kgPerYear.low - f.kgPerYear.low, typical: kgPerYear.typical - f.kgPerYear.typical, high: kgPerYear.high - f.kgPerYear.high };
    const c = categories[f.category];
    c.kgPerYear = add(c.kgPerYear, delta);
    c.tickedKgPerYear = add(c.tickedKgPerYear, delta);
    return { ...f, kgPerYear, kgPerWeek: scale(f.kgPerWeek, m), weekly: f.weekly.map(x => x * m), preserveKg: scale(f.preserveKg, m) };
  });
  const all = Object.values(categories).reduce((s, c) => s + c.kgPerYear.typical, 0);
  const grow = Object.values(categories).reduce((s, c) => s + c.tickedKgPerYear.typical, 0);
  return { ...e, foods, categories, growableShare: all > 0 ? grow / all : 0 };
}
