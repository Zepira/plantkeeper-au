import type { Keeping, Priority } from './answers';
import type { Estimate } from './consumption';
import { toEnginePlant } from './catalogue';
import { keepingWays } from './keeping';
import { type ISODate, weekOf } from './dates';
import { startWeeks } from './windows';
import { MOST_PLANTINGS, bedM2 as plantBedM2, groundCapM2, kgPerUnit, nextStart, usefulKg } from './family';
import { type Area, areaM2 } from './gardenMap';
import { potFor } from './pots';
import type { PlantRecord } from './schema';
import type { Climate } from './types';
import { type Prices, pricePerKg } from './value';

/*
 * What to grow in this space (docs/PLANNER-MODEL.md, first cut): the plan's plants and counts chosen for the garden's
 * real growing area, not for the family's whole need. Each next plant is the one that adds the most for the ground and
 * the seasons it holds it: food the family will actually eat or keep, weighted by what it costs in a shop.
 * So a small garden gets herbs, leaves and tomatoes before potatoes, and nothing is grown past what's useful.
 * Counts only: Plan my year still decides where and when. Pure.
 */

/** How much each goal counts (they sum to 1). Money: the shop price of what's grown. Food: kg, whatever it costs. */
export interface Goal { money: number; food: number }
export const BALANCED: Goal = { money: 0.5, food: 0.5 };
/** The goal for each answer to "what matters most?" (assumed weights). */
export const GOAL: Record<Priority, Goal> = { money: { money: 0.8, food: 0.2 }, food: { money: 0.2, food: 0.8 }, both: BALANCED };
/** Share of the growing area the plan may fill in any season: plants don't pack perfectly (assumed). */
export const FILL = 0.8;
/** Share of a pot garden's floor that pots cover (assumed). */
export const POT_FILL = 0.5;
/** Sowings that fail: the plan grows this much over (assumed; a first-year gardener loses more). */
export const LOSS = { beginner: 0.2, other: 0.1 } as const;
/** The first part of a food's need counts for more, so the plan has some of everything before a lot of one thing. */
export const FIRST_SHARE = 0.25;
export const FIRST_BONUS = 1.5;
/**
 * Minutes a week a m² of vegetable bed takes, on average over the year: 14 minutes a m² each 30 days in the South
 * Australian home gardens study (Csortan, Ward and Roetman 2020). Small, busy gardens ran at about twice that.
 */
export const MINUTES_PER_M2_WEEK = 3.5;
/** A$ a kg used where a food has no price, and to weigh kg against dollars. */
const FALLBACK_AUD = 6;
/**
 * Cheap to buy, A$ a kg: when the goal is money (not a balance), foods under this (potatoes, onions, carrots, pumpkin) wait
 * until everything dearer has had its turn, so a small garden isn't spent on what costs little in a shop (rule R5).
 */
export const CHEAP_AUD = 5;
/**
 * Flowers among the vegetables (R32): in gardens with more than this much bed, m², this share of it goes to flowers
 * that bring bees (for zucchini, pumpkin and beans) and the insects that eat pests, as this many kinds.
 */
export const FLOWERS_FROM_M2 = 10, FLOWER_SHARE = 0.075, FLOWER_KINDS = 2;
/** Grown in a block for pollination, or not at all (rule R14: sweet corn, 8 to 9 plants at the least). */
export const BLOCK_MIN: Record<string, number> = { 'sweet-corn': 8 };
/**
 * Gluts one household can't keep up with, however much they eat (rule R13), unless they asked for more: zucchini
 * 1 plant for one or two people and 2 for more, cherry tomato 1 per two people, cucumber 1 per person.
 */
export const GLUT_CAP: Record<string, (people: number) => number> = {
  zucchini: n => (n <= 2 ? 1 : 2),
  'cherry-tomato': n => Math.max(1, Math.ceil(n / 2)),
  cucumber: n => Math.max(1, n),
};

export interface ChooseInput {
  estimate: Estimate;
  records: Record<string, PlantRecord>;
  climate: Climate;
  today: ISODate;
  keeping: Keeping;
  /** The garden's areas: beds and plots are growing ground, pot gardens and pots take what grows in a pot, tree spots take trees. */
  areas: Area[];
  prices?: Prices;
  goal?: Goal;
  beginner?: boolean;
  /**
   * Hours of direct sun a day, in summer, in the sunniest place to plant (from the sun map). Given, a crop that needs
   * more than that isn't chosen (rule R29); shade-tolerant crops are never held back.
   */
  bestSunHours?: number;
  /** Minutes a week the household has for the garden. Given, the plan stays within the ground that much time can tend (R33). */
  minutesAWeek?: number;
  /**
   * The household's say (answers.grow): "always" goes in first, at least one, wherever it fits (even where the sun
   * map says it's too shady: they know their garden); "never" is left out. Neither changes what the family eats.
   */
  pins?: Record<string, Pin>;
  /** How many people the plan feeds, for the glut caps (R13). Absent: no caps. */
  people?: number;
}
export type Pin = 'always' | 'never';
export interface Choice {
  plantId: string;
  count: number;
  /** Kg a year of the family's need this many should give, allowing for losses (typical). */
  usefulKg: number;
  /** What that would cost in a shop, A$ a year; null without a price. */
  aud: number | null;
  /** The same in a poor and a good year (the yield's low and high, R35). */
  audLow: number | null;
  audHigh: number | null;
  /** Ground it takes while it grows, m². */
  m2: number;
  /** Counted in patches (several plants to a 30 cm square), not single plants. */
  patch: boolean;
  /** Cheap to buy, so it waited for the dearer foods (when the goal leans to money). */
  cheap: boolean;
  /** The main thing that earned it its place (rule R36). */
  why: Why;
  /** A$ a kg in a shop, when known. */
  audPerKg: number | null;
  /** The household asked for it ("always grow"). */
  pinned: boolean;
}

/**
 * Why a plant is in the plan, the first that applies: a herb (a little goes far and it's dear), dear to buy,
 * quick (several crops a year from the same ground), a keeper (stores for months), something the family eats a
 * lot of, or simply good use of the ground.
 */
export type Why = 'herb' | 'dear' | 'quick' | 'keeper' | 'eaten a lot' | 'good use';
/** A$ a kg from which a food counts as dear to buy, crops a year from which it counts as quick, kg a year as a lot (assumed). */
export const DEAR_AUD = 12, QUICK_ROUNDS = 3, A_LOT_KG = 20;
/** Weeks a staple must keep here, as it is, to be called a keeper (assumed). */
export const KEEPER_WEEKS = 4;
export interface Chosen {
  /** In the order they earned their place: the plan's order, so the best go into the beds first. */
  selected: string[];
  counts: Record<string, number>;
  choices: Choice[];
  /** Foods the family eats that aren't in the plan, and why. */
  left: { plantId: string; why: LeftWhy }[];
  /** Growing area counted, m². */
  growM2: number;
  /** Ground in use in the busiest season, m², and about how many minutes a week that takes. */
  busiestM2: number;
  minutesAWeek: number;
  /** The plan stopped at the time the household has, with ground to spare. */
  timeLimited: boolean;
  /** Flowers for bees and the insects that eat pests (R32), in gardens with enough bed; also in selected and counts. */
  flowers: { plantId: string; count: number; m2: number }[];
  /** Flowers they turned down, to offer back. */
  flowersOff: string[];
}

export type LeftWhy = 'you said not this' | 'no room' | 'not this climate' | 'needs a tree spot' | 'needs the ground' | 'not enough sun';

const isTree = (r: PlantRecord) => r.identity.kind === 'fruit tree' || r.permaculture.layer === 'canopy' || r.permaculture.layer === 'sub-canopy';
const QUARTERS = 4, QUARTER_WEEKS = 13;

/**
 * How Plan my year grows one of a plan's plants over the coming year: it keeps the plan's count growing for as long
 * as the crop can be started, replanting as each lot finishes. So: how many rounds are picked within a year, and
 * which quarters from today (0 = the next 13 weeks) the crop holds its ground in. A perennial goes
 * in once and holds it all year. No rounds: it can't be started here.
 */
export function roundsOf(r: PlantRecord, climate: Climate, today: ISODate): { rounds: number; held: number[] } {
  // Only a true perennial stays: a biennial grown for its root or leaves (carrot, parsley) is pulled and sown again.
  if (r.life.cycle === 'perennial') return { rounds: 1, held: [0, 1, 2, 3] };
  const ok = startWeeks(toEnginePlant(r), climate);
  const cropWeeks = Math.max(1, Math.ceil(r.harvest.daysToFirstPick / 7 + r.harvest.pickWeeks));
  const w0 = Math.floor(weekOf(today));
  // In the ground in a week when it could have been started within the last crop's length of weeks.
  let startable = 0;
  const held = new Set<number>();
  for (let k = 0; k < 52; k += 1) {
    if (ok[(w0 + k) % 52]) startable += 1;
    let growing = false;
    for (let back = 0; back < cropWeeks && back <= k && !growing; back += 1) growing = ok[(w0 + k - back) % 52];
    if (growing) held.add(Math.floor(k / QUARTER_WEEKS) % QUARTERS);
  }
  // Crops that finish within a year, one after another: each starts when the last is done and must still be startable.
  // A crop with one season (a tomato) is one, however long its planting window: a second lot would crop next year.
  const rounds = startable ? Math.min(52 / cropWeeks, Math.floor((startable - 1) / cropWeeks) + 1) : 0;
  return { rounds, held: [...held] };
}

export function chooseForSpace(input: ChooseInput): Chosen {
  const { estimate, records, climate, today, keeping, areas } = input;
  const goal = input.goal ?? BALANCED;
  const loss = input.beginner ? LOSS.beginner : LOSS.other;
  const beds = areas.filter(a => a.kind === 'bed' || a.kind === 'plot');
  const potGround = areas.filter(a => a.kind === 'pot garden').reduce((n, a) => n + areaM2(a) * POT_FILL, 0);
  const bedM2 = beds.reduce((n, a) => n + areaM2(a), 0);
  const growM2 = bedM2 + potGround;
  const potsOnly = bedM2 === 0;
  let treeSpots = areas.filter(a => a.kind === 'tree').length;

  const mid = (r: PlantRecord) => { const p = pricePerKg(r, input.prices); return p ? (p.low + p.high) / 2 : null; };
  interface Cand { r: PlantRecord; need: number; cap: number; each: number; price: number | null; m2: number; quarters: number[]; max: number; k: number; cheap?: boolean; rounds?: number; lo?: number; hi?: number }
  const whyOf = (c: Cand): Why => (c.r.identity.kind === 'herb' ? 'herb' : (c.price ?? 0) >= DEAR_AUD ? 'dear' : (c.rounds ?? 1) >= QUICK_ROUNDS ? 'quick'
    : c.r.kitchen.job === 'staple' && keepsHere(c.r) >= KEEPER_WEEKS ? 'keeper' : c.need >= A_LOT_KG ? 'eaten a lot' : 'good use');
  // A staple only counts as a keeper where it keeps: potatoes in a warm house without a cool spot keep a week or two.
  function keepsHere(r: PlantRecord): number {
    return Math.max(0, ...keepingWays(r, keeping, climate, today).filter(w => w.has && (w.how === 'shelf' || w.how === 'fridge' || w.how === 'ground')).map(w => w.weeks[1]));
  }
  const moneyFirst = goal.money > goal.food;
  const pins = input.pins ?? {};
  const pinned = (c: Cand) => pins[c.r.id] === 'always';
  const left: Chosen['left'] = [];
  const cands: Cand[] = [];
  const trees: Cand[] = [];
  const unknown: PlantRecord[] = [];
  for (const f of estimate.foods) {
    const r = records[f.id];
    if (!r) continue;
    if (pins[r.id] === 'never') { left.push({ plantId: r.id, why: 'you said not this' }); continue; }
    const start = nextStart(r, climate, today);
    if (!start) { left.push({ plantId: r.id, why: 'not this climate' }); continue; }
    if (input.bestSunHours != null && r.site.sun !== 'shade-tolerant' && r.site.sunHoursMin > input.bestSunHours && pins[r.id] !== 'always') { left.push({ plantId: r.id, why: 'not enough sun' }); continue; }
    const need = f.kgPerYear.typical;
    const herb = r.identity.kind === 'herb';
    const perUnit = kgPerUnit(r);
    if (perUnit == null && !herb) { unknown.push(r); continue; }
    // A herb with no yield figure: one plant is taken to cover what a household uses.
    const plan = roundsOf(r, climate, today);
    if (!plan.rounds) { left.push({ plantId: r.id, why: 'not this climate' }); continue; }
    // A first-year gardener is planned on the low yield, not the typical one (PLANNER-MODEL §4).
    const band = input.beginner && r.yield && r.yield.typical > 0 ? r.yield.low / r.yield.typical : 1;
    const each = perUnit == null ? need : perUnit * band * plan.rounds * (1 - loss);
    // A poor and a good year (R35): the yield's low and high against what was planned on.
    const ratio = (v: number) => (perUnit != null && r.yield && r.yield.typical > 0 ? v / r.yield.typical / band : 1);
    const price = mid(r);
    const c: Cand = {
      r, need, each, price, m2: plantBedM2(r), quarters: plan.held, k: 0, cheap: moneyFirst && price != null && price < CHEAP_AUD, rounds: plan.rounds,
      lo: ratio(r.yield?.low ?? 0) || 1, hi: ratio(r.yield?.high ?? 0) || 1,
      cap: usefulKg(r, need, keeping, climate, today),
      max: perUnit == null ? 1 : Math.max(1, Math.min(MOST_PLANTINGS, Math.floor(groundCapM2(r, climate) / plantBedM2(r)))),
    };
    // A glut one household can't keep up with (R13), unless they asked for it.
    if (GLUT_CAP[r.id] && input.people && pins[r.id] !== 'always') c.max = Math.min(c.max, GLUT_CAP[r.id](input.people));
    // A block for pollination (R14): room for the block, or none.
    if (BLOCK_MIN[r.id]) c.max = Math.max(c.max, BLOCK_MIN[r.id]);
    if (isTree(r)) trees.push({ ...c, max: 1 }); else if (potsOnly && !potFor(r)) left.push({ plantId: r.id, why: 'needs the ground' }); else cands.push(c);
  }

  /** What the next plant of a crop adds: kg of need met, weighted by price and by the goal, the first part counting more. */
  const gain = (c: Cand): number => {
    const before = Math.min(c.cap, c.k * c.each), after = Math.min(c.cap, (c.k + 1) * c.each);
    if (after <= before) return 0;
    const firstEnd = c.need * FIRST_SHARE;
    const first = Math.max(0, Math.min(after, firstEnd) - Math.min(before, firstEnd));
    const kg = (after - before) + first * (FIRST_BONUS - 1);
    return kg * (goal.money * (c.price ?? FALLBACK_AUD) + goal.food * FALLBACK_AUD);
  };

  // Trees go in tree spots only, best first; a raised bed is never given to a tree.
  const order: string[] = [];
  for (const t of trees.sort((a, b) => Number(pinned(b)) - Number(pinned(a)) || gain(b) - gain(a))) {
    if (treeSpots > 0) { t.k = 1; treeSpots -= 1; order.push(t.r.id); } else left.push({ plantId: t.r.id, why: 'needs a tree spot' });
  }

  // The ground the plan may use in any season: what there is, or what the household's time can tend, if less.
  const tendM2 = input.minutesAWeek != null ? input.minutesAWeek / MINUTES_PER_M2_WEEK : Infinity;
  const most = Math.min(growM2 * FILL, tendM2);
  const room = Array.from({ length: QUARTERS }, () => most);
  // The next step for a crop: one more, or its whole block the first time (R14).
  const step = (c: Cand) => (c.k === 0 ? BLOCK_MIN[c.r.id] ?? 1 : 1);
  const fits = (c: Cand, n = step(c)) => c.quarters.every(q => room[q] >= n * c.m2 - 1e-9);
  const take = (c: Cand, n = step(c)) => { c.k += n; c.quarters.forEach(q => { room[q] -= n * c.m2; }); };
  // What a step adds, plant by plant.
  const gainOf = (c: Cand, n = step(c)) => { let g = 0; const k0 = c.k; for (let i = 0; i < n; i += 1) { g += gain(c); c.k += 1; } c.k = k0; return g; };
  // Flowers first, in a garden with the bed for them (R32): the kinds that bring the most help and grow here, sharing
  // the set-aside ground.
  const flowers: Chosen['flowers'] = [];
  if (bedM2 > FLOWERS_FROM_M2) {
    const share = (bedM2 * FLOWER_SHARE) / FLOWER_KINDS;
    const sunOk = (r: PlantRecord) => input.bestSunHours == null || r.site.sun === 'shade-tolerant' || r.site.sunHoursMin <= input.bestSunHours;
    const kinds = Object.values(records)
      // Not one the family eats (nasturtium): that's weighed as food.
      .filter(r => r.identity.kind === 'flower' && r.permaculture.functions.includes('pollinator attractor') && pins[r.id] !== 'never'
        && !estimate.foods.some(f => f.id === r.id) && sunOk(r) && nextStart(r, climate, today))
      .sort((a, b) => b.permaculture.functions.length - a.permaculture.functions.length || a.id.localeCompare(b.id));
    for (const r of kinds) {
      if (flowers.length >= FLOWER_KINDS) break;
      const held = roundsOf(r, climate, today).held;
      const count = Math.max(1, Math.round(share / plantBedM2(r)));
      if (!held.length || !held.every(q => room[q] >= count * plantBedM2(r))) continue;
      held.forEach(q => { room[q] -= count * plantBedM2(r); });
      flowers.push({ plantId: r.id, count, m2: Math.round(count * plantBedM2(r) * 100) / 100 });
    }
  }
  // What they asked for goes in first, one each (a block where it needs one) where it fits; the choosing below may add more.
  const unknownCand = (r: PlantRecord): Cand => ({ r, need: 0, each: 0, price: null, m2: plantBedM2(r), quarters: roundsOf(r, climate, today).held, k: 0, cap: 0, max: r.life.cycle === 'perennial' ? 1 : 2 });
  const asked = [...cands.filter(pinned), ...unknown.filter(r => pins[r.id] === 'always' && !isTree(r) && !(potsOnly && !potFor(r))).map(unknownCand)];
  for (const c of asked) {
    if (!c.quarters.length || !fits(c)) continue;
    take(c);
    order.push(c.r.id);
    if (!cands.includes(c)) cands.push(c);
  }
  // Dearer foods first; then, with what room is left, the ones that are cheap to buy.
  for (const turn of [false, true]) {
  const open = new Set(cands.filter(c => !!c.cheap === turn));
  while (open.size) {
    let best: Cand | null = null, bestWorth = 0;
    for (const c of open) {
      if (c.k + step(c) > c.max || !fits(c)) { open.delete(c); continue; }
      // For the ground and the seasons it holds it.
      const n = step(c);
      const worth = gainOf(c, n) / (n * c.m2 * (c.quarters.length / QUARTERS));
      if (worth <= 0) { open.delete(c); continue; }
      if (worth > bestWorth) { best = c; bestWorth = worth; }
    }
    if (!best) break;
    const first = best.k === 0;
    take(best);
    if (first) order.push(best.r.id);
  }
  }
  // Foods with no yield figure can't be weighed: one (two of an annual) each while there's room, after everything else.
  for (const r of unknown) {
    const had = cands.find(x => x.r.id === r.id);
    // Asked for and already in: up to its share like the rest.
    if (had) { while (had.k + step(had) <= had.max && fits(had)) take(had); continue; }
    const c = unknownCand(r);
    if (BLOCK_MIN[r.id]) c.max = Math.max(c.max, BLOCK_MIN[r.id]);
    if (!c.quarters.length) { left.push({ plantId: r.id, why: 'not this climate' }); continue; }
    if (isTree(r)) { if (treeSpots > 0) { treeSpots -= 1; c.k = 1; trees.push(c); order.push(r.id); } else left.push({ plantId: r.id, why: 'needs a tree spot' }); continue; }
    if (potsOnly && !potFor(r)) { left.push({ plantId: r.id, why: 'needs the ground' }); continue; }
    while (c.k + step(c) <= c.max && fits(c)) take(c);
    if (c.k) { cands.push(c); order.push(r.id); } else left.push({ plantId: r.id, why: 'no room' });
  }

  const all = [...trees, ...cands];
  for (const c of all) if (!c.k && !left.some(l => l.plantId === c.r.id)) left.push({ plantId: c.r.id, why: 'no room' });
  const byId = new Map(all.map(c => [c.r.id, c]));
  const choices: Choice[] = order.map(id => {
    const c = byId.get(id)!;
    const useful = Math.min(c.cap, c.k * c.each);
    return { plantId: id, count: c.k, usefulKg: Math.round(useful * 10) / 10, aud: c.price == null ? null : Math.round(useful * c.price),
      audLow: c.price == null ? null : Math.round(Math.min(c.cap, c.k * c.each * (c.lo ?? 1)) * c.price),
      audHigh: c.price == null ? null : Math.round(Math.min(c.cap, c.k * c.each * (c.hi ?? 1)) * c.price), m2: Math.round(c.k * c.m2 * 100) / 100, patch: (c.r.space.perSquare ?? 1) > 1, cheap: !!c.cheap, why: whyOf(c), audPerKg: c.price == null ? null : Math.round(c.price * 10) / 10, pinned: pinned(c) };
  });
  const busiestM2 = most === 0 ? 0 : most - Math.min(...room);
  return {
    // Flowers go in last, in the ground kept for them.
    selected: [...order, ...flowers.map(f => f.plantId)],
    counts: Object.fromEntries([...choices.map(c => [c.plantId, c.count] as const), ...flowers.map(f => [f.plantId, f.count] as const)]),
    choices, left, growM2: Math.round(growM2 * 10) / 10,
    busiestM2: Math.round(busiestM2 * 10) / 10, minutesAWeek: Math.round(busiestM2 * MINUTES_PER_M2_WEEK),
    timeLimited: tendM2 < growM2 * FILL && left.some(l => l.why === 'no room'), flowers,
    flowersOff: Object.keys(pins).filter(id => pins[id] === 'never' && records[id]?.identity.kind === 'flower' && !estimate.foods.some(f => f.id === id)),
  };
}
