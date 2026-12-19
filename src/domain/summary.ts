import { wantsFromPlan } from './arrange';
import type { Keeping } from './answers';
import type { Household } from './checks';
import type { Estimate } from './consumption';
import { toEnginePlant } from './catalogue';
import { type ISODate, addDays, weekOf } from './dates';
import { type FamilyPicture, feedMyFamily } from './family';
import type { Area, Garden } from './gardenMap';
import type { Calibration } from './harvests';
import { type KeepWay, keepingWays } from './keeping';
import { type PlaceInput, putInGarden } from './placing';
import { clearPlanned, planYear } from './planYear';
import type { Planting } from './plantings';
import type { PlantRecord } from './schema';
import { seasonsAhead } from './seasonPlan';
import type { Climate } from './types';
import { startWeeks } from './windows';
import { BALANCED, type Chosen, type Goal, type Pin, chooseForSpace } from './choose';
import type { Prices } from './value';
import type { Where } from './whatYouNeed';

/*
 * The growing summary (ADR 0016, step 3): what this garden can give this family, worked out before anything is
 * planted. It is a dry run of the planner: the plan is chosen for the garden's real space (choose.ts), fitted into the
 * garden's real beds and pots for a year (planYear), and read back through Feed my family. Nothing is saved; the
 * same result is what "Plan it" then puts in. Pure.
 */

export interface SummaryInput {
  estimate: Estimate;
  garden: Garden;
  /** What's in the garden now. Plants in the ground, ticked planted or placed by hand are kept; the rest is replanned. */
  plantings: Planting[];
  records: Record<string, PlantRecord>;
  climate: Climate;
  household: Household;
  today: ISODate;
  keeping: Keeping;
  sun?: PlaceInput['sun'];
  calibration?: Record<string, Calibration>;
  prices?: Prices;
  goal?: Goal;
  /** Minutes a week the household has for the garden (absent: as much as it takes). */
  minutesAWeek?: number;
  /** What the household asked to always grow, or never (answers.grow). */
  pins?: Record<string, Pin>;
  /** How many people it feeds, for the glut caps (R13). */
  people?: number;
  /** Start completely fresh: plants placed by hand but not yet in the ground are replaced too (never what's planted). */
  fresh?: boolean;
}

/** How much of what the family eats of a food the garden would give. */
export type Verdict = 'most' | 'some' | 'a little' | 'none';
export interface SummaryFood {
  id: string;
  /** Kg a year the family eats. */
  needKg: number;
  /** Kg a year the plan would grow (typical). */
  grownKg: number;
  /** Kg of the need met, fresh or from the store, freezer or jars (typical). */
  coveredKg: number;
  verdict: Verdict;
  /** No yield figure yet, so nothing can be forecast for it. */
  noFigure: boolean;
}
export interface GrowingSummary {
  selected: string[];
  counts: Record<string, number>;
  plantings: Planting[];
  /** Pots the plan adds to the garden's pot gardens. */
  pots: Area[];
  picture: FamilyPicture;
  /** What was chosen for the space, best first, and what was left out and why. */
  chosen: Chosen;
  /** The goal it was chosen for. */
  goal: Goal;
  /** How each chosen food keeps in this house, least work first (empty for one that's only eaten fresh). */
  keeps: Record<string, KeepWay[]>;
  foods: SummaryFood[];
  /** Share of the vegetables, and of the fruit, the family eats (bought foods included) that the plan covers. */
  veg: { low: number; typical: number; high: number };
  fruit: { low: number; typical: number; high: number };
  /** Weeks of the year with something to pick. */
  weeksPicking: number;
  /** Empty weeks at the start, waiting for the first harvest (not a gap in the year: the plan starts from nothing). */
  weeksToFirstPick: number;
  /**
   * With no cool spot (R42): the staples the family eats that keep only weeks without one, and those that keep anyway.
   * Null when they have somewhere cool.
   */
  noCoolSpot: { shortKeepers: string[]; keepAnyway: string[] } | null;
  /** Kg with nowhere to go: more than can be eaten or kept. */
  spareKg: number;
  /** Plantings the plan would add. */
  added: number;
  /** Plantings only planned (not in the ground or ticked; not placed by hand unless `fresh`) that it would replace. */
  replaced: number;
  /** Plantings placed by hand, not yet in the ground, that it keeps (or replaces too, when `fresh`). */
  byHand: number;
}

/** A crop picked for this many weeks or fewer comes and goes fast: worth sowing in turns even when it's a glut crop. */
export const SHORT_PICK_WEEKS = 6;
/** R42: without a cool spot, potatoes and onions keep only weeks; pumpkin and sweet potato keep in an ordinary room. */
export const NEED_COOL = ['potato', 'onion'], KEEP_ANYWAY = ['pumpkin', 'sweet-potato'];

/**
 * Sown a little and often (knowledge base rule R9), when the plan has two or more growing at a time: crops picked
 * daily or left standing, and gluts that are over in a few weeks (beans, peas, broccoli, cauliflower), so they
 * don't all come in one fortnight. Long-cropping gluts (tomatoes, zucchini) and staples go in together: one harvest
 * to store or put by. Sweet corn stays in a block, for pollination (R14). Perennials go in once.
 */
export function littleAndOften(r: PlantRecord, count: number): boolean {
  if (count < 2 || r.life.cycle === 'perennial') return false;
  if (r.kitchen.job === 'daily' || r.kitchen.job === 'standing') return true;
  return r.kitchen.job === 'glut' && r.harvest.pickWeeks <= SHORT_PICK_WEEKS && r.identity.family !== 'Poaceae';
}

/**
 * One at a time, evenly through the weeks the crop can be started: with `count` growing at once and each taking
 * `cropWeeks` from sowing to its last pick, that is one every cropWeeks ÷ count weeks. So five lettuce patches are
 * five sowings about a fortnight apart, round and round, not five on one day. Returns what went in; a crop that
 * found no room at all (a garden of pots yet to be made) is left for Plan my year's engine.
 */
export function sowLittleAndOften(place: PlaceInput, plantings: Planting[], r: PlantRecord, count: number, today: ISODate): { plantings: Planting[]; sown: number } {
  const ok = startWeeks(toEnginePlant(r), place.climate);
  const cropWeeks = Math.max(1, r.harvest.daysToFirstPick / 7 + r.harvest.pickWeeks);
  const step = Math.max(1, cropWeeks / count);
  const w0 = Math.floor(weekOf(today));
  let list = plantings, sown = 0;
  for (let t = 0; t < 52; t += step) {
    const week = Math.floor(t);
    if (!ok[(w0 + week) % 52]) continue;
    const from = addDays(today, week * 7);
    const res = putInGarden({ ...place, stagger: false }, list, r.id, 1, from);
    list = res.plantings;
    sown += res.units;
  }
  return { plantings: list, sown };
}

/** Pots, beds or both, from what the garden has. */
export function whereOf(areas: Area[]): Where {
  const pots = areas.some(a => a.kind === 'pot garden' || a.kind === 'pot' || a.kind === 'bag' || a.kind === 'box');
  const beds = areas.some(a => a.kind === 'bed' || a.kind === 'plot');
  return pots && beds ? 'mix' : pots ? 'pots' : 'beds';
}

export const verdictOf = (coveredKg: number, needKg: number): Verdict => {
  const share = needKg > 0 ? coveredKg / needKg : 0;
  return share >= 0.75 ? 'most' : share >= 0.25 ? 'some' : share > 0.02 ? 'a little' : 'none';
};

export function growingSummary(input: SummaryInput): GrowingSummary {
  const { estimate, garden, records, climate, household, today, keeping } = input;
  const areas = Object.values(garden.areas);
  // The sunniest place to plant, in summer, when the sun map has been worked out.
  // Pot gardens get an estimate too (shade.ts getsSun). With no estimate anywhere, nothing is held back.
  const lit = areas.filter(a => input.sun?.[a.id]);
  const sunny = lit.length ? Math.max(...lit.map(a => input.sun![a.id].summer)) : undefined;
  const sized = chooseForSpace({ estimate, records, climate, today, keeping, areas, prices: input.prices, goal: input.goal, beginner: household.experience === 'none', bestSunHours: sunny, minutesAWeek: input.minutesAWeek, pins: input.pins, people: input.people });
  const planned = clearPlanned(input.plantings, today).cleared;
  const byHand = clearPlanned(input.plantings, today, true).cleared - planned;
  const { kept, cleared: replaced } = clearPlanned(input.plantings, today, input.fresh);
  const place: PlaceInput = { garden, plantings: kept, records, climate, household, from: today, stagger: true, sun: input.sun };
  // Quick crops first, a little and often, best first; then the rest season by season around them.
  let sownFirst = kept;
  const spread = new Set<string>();
  for (const id of sized.selected) {
    if (!littleAndOften(records[id], sized.counts[id])) continue;
    const res = sowLittleAndOften(place, sownFirst, records[id], sized.counts[id], today);
    if (res.sown) { sownFirst = res.plantings; spread.add(id); }
  }
  const year = planYear(
    { ...place, plantings: sownFirst },
    wantsFromPlan(sized.selected.filter(id => !spread.has(id)), sized.counts), seasonsAhead(climate, today), today,
  );
  // What the year's beds couldn't take after all (a big plant in a narrow bed): out of the plan, and said so, rather than
  // listed as chosen and never planted.
  const placedIds = new Set(year.plantings.map(p => p.plantId));
  const unplaced = sized.selected.filter(id => !placedIds.has(id));
  if (unplaced.length) {
    const out = new Set(unplaced);
    sized.selected = sized.selected.filter(id => !out.has(id));
    sized.counts = Object.fromEntries(Object.entries(sized.counts).filter(([id]) => !out.has(id)));
    sized.choices = sized.choices.filter(c => !out.has(c.plantId));
    sized.flowers = sized.flowers.filter(f => !out.has(f.plantId));
    sized.left.push(...unplaced.filter(id => estimate.foods.some(f => f.id === id)).map(plantId => ({ plantId, why: 'no room' as const })));
  }
  const picture = feedMyFamily({ estimate, plantings: year.plantings, records, climate, today, calibration: input.calibration, keeping });
  const picking = (w: (typeof picture.weeks)[number]) => Object.values(w.byFood).some(kg => kg > 0.01);
  const foods: SummaryFood[] = picture.foods.map(f => {
    const grownKg = f.supply.typical.reduce((a, b) => a + b, 0);
    return { id: f.id, needKg: f.needKg, grownKg, coveredKg: f.covered.typical, verdict: verdictOf(f.covered.typical, f.needKg), noFigure: !records[f.id]?.yield };
  }).sort((a, b) => b.coveredKg - a.coveredKg || b.needKg - a.needKg);
  return {
    selected: sized.selected, counts: sized.counts, plantings: year.plantings, pots: year.pots, picture, chosen: sized, goal: input.goal ?? BALANCED, foods,
    keeps: Object.fromEntries(sized.selected.map(id => [id, keepingWays(records[id], keeping, climate, today)])),
    veg: picture.coverage.veg, fruit: picture.coverage.fruit,
    weeksPicking: picture.weeks.filter(picking).length,
    weeksToFirstPick: Math.max(0, picture.weeks.findIndex(picking)),
    noCoolSpot: keeping.coolSpot === 'none' ? {
      shortKeepers: NEED_COOL.filter(id => estimate.foods.some(f => f.id === id)),
      keepAnyway: KEEP_ANYWAY.filter(id => estimate.foods.some(f => f.id === id)),
    } : null,
    spareKg: picture.foods.reduce((n, f) => n + f.surplusKg, 0),
    added: year.plantings.length - kept.length, replaced, byHand,
  };
}

/** Every way of keeping food the app knows: a cool store, a spare fridge, a chest freezer, and freezing, bottling and drying. */
export const MOST_KEEPING: Keeping = { coolSpot: 'plenty', fridge: 'a spare fridge', freezer: 'a chest freezer', putBy: ['freeze', 'bottle', 'dry'], share: true };

/**
 * What the same garden could give if the household kept food every way it can: the plan is chosen and laid out
 * again for that, since more can then be grown usefully. Null when they already do. For "what if we kept more?".
 */
export function withMostKeeping(input: SummaryInput): Pick<GrowingSummary, 'veg' | 'fruit' | 'spareKg'> & { worthAud: number } | null {
  const k = input.keeping;
  const already = k.coolSpot === MOST_KEEPING.coolSpot && k.fridge === MOST_KEEPING.fridge && k.freezer === MOST_KEEPING.freezer && MOST_KEEPING.putBy.every(x => k.putBy.includes(x));
  if (already) return null;
  const s = growingSummary({ ...input, keeping: { ...MOST_KEEPING, share: k.share } });
  return { veg: s.veg, fruit: s.fruit, spareKg: s.spareKg, worthAud: s.chosen.choices.reduce((n, c) => n + (c.aud ?? 0), 0) };
}
