import type { Climate, Cycle, Plant, Stage, ZoneId } from './types';

/*
 * When to plant, worked out from a postcode's climate instead of from one frost date.
 *
 * The original planner moves every date a fixed number of weeks from the last frost. Most of Australia barely frosts,
 * so here each week of the year is tested against the plant's own temperature rules:
 *   - a week can START a planting if the mean temperature is warm enough to sow, it isn't too hot, and (for
 *     frost-tender plants) frost is unlikely;
 *   - the planting must then be able to keep GROWING (not too hot, no frost for tender plants) until it has given
 *     at least half its picking weeks.
 * The longest run of good start weeks is the main planting. Its first week is the date we suggest.
 */

export const YEAR_W = 365 / 7;
const MID = [15, 46, 74, 105, 135, 166, 196, 227, 258, 288, 319, 349]; // mid-month day of year
const DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

/** A monthly value at any week, interpolated round the year from mid-month to mid-month. */
export function atWeek(monthly: number[], week: number): number {
  const day = ((week * 7) % 365 + 365) % 365;
  let i = MID.findIndex(d => d > day) - 1;
  if (i === -2) i = 11; // after mid-December
  const j = (i + 1) % 12;
  const from = i < 0 ? MID[11] - 365 : MID[i], to = j === 0 && i === 11 ? MID[0] + 365 : MID[j];
  const a = monthly[i < 0 ? 11 : i], b = monthly[j];
  const t = (day - from) / (to - from);
  return a + (b - a) * t;
}

export interface WeekClimate { mean: number; min: number; max: number; frostPerWeek: number; muggy: boolean }
/** weekClimate is asked for the same climate and week over and over while planning: kept per climate (by identity). */
const weekCache = new WeakMap<Climate, Map<number, WeekClimate>>();
export function weekClimate(c: Climate, week: number): WeekClimate {
  let byWeek = weekCache.get(c);
  if (!byWeek) { byWeek = new Map(); weekCache.set(c, byWeek); }
  const hit = byWeek.get(week);
  if (hit) return hit;
  const out = weekClimateUncached(c, week);
  if (byWeek.size > 20000) byWeek.clear();
  byWeek.set(week, out);
  return out;
}

function weekClimateUncached(c: Climate, week: number): WeekClimate {
  const frostPerDay = c.frostDays.map((n, m) => n / DAYS[m]);
  return {
    mean: (atWeek(c.tmin, week) + atWeek(c.tmax, week)) / 2,
    min: atWeek(c.tmin, week),
    max: atWeek(c.tmax, week),
    frostPerWeek: atWeek(frostPerDay, week) * 7,
    muggy: muggyAt(c, week),
  };
}

/*
 * Humidity. "Muggy" means a mean dew point of 20 °C or more: hot, sticky air in which tomatoes, cucurbits, lettuce and
 * the like get fungal disease or rot. The SILO build gives each postcode its dew point. The stand-in stations have no
 * humidity normals, so for them the wet season stands in: a month with 150 mm of rain or more and mean nights of 20 °C
 * or more (the tropical and northern subtropical wet).
 */
export const MUGGY_DEWPOINT = 20;
export function muggyAt(c: Climate, week: number): boolean {
  if (c.dewpoint && c.dewpoint.length === 12) return atWeek(c.dewpoint, week) >= MUGGY_DEWPOINT;
  if (c.rain.length !== 12) return false;
  return atWeek(c.rain, week) >= 150 && atWeek(c.tmin, week) >= 20;
}

/** Frost counts as "likely" for tender plants above about one frosty night a month. */
const FROST_OK = 0.25;
/** Growth carries on a few degrees below the sowing temperature. */
const GROW_SLACK = 4;

const canStart = (p: Plant, w: WeekClimate) =>
  w.mean >= p.temp.sowMin && w.max <= p.temp.growMax && (!p.temp.frostTender || w.frostPerWeek < FROST_OK) &&
  !(p.temp.humidTender && w.muggy);
const canGrow = (p: Plant, w: WeekClimate) =>
  w.mean >= p.temp.sowMin - GROW_SLACK && w.max <= p.temp.growMax + 1 && (!p.temp.frostTender || w.frostPerWeek < FROST_OK) &&
  (p.temp.nightMax == null || w.min <= p.temp.nightMax) && !(p.temp.humidTender && w.muggy);

/*
 * Day length (ADR 0010). Some crops are started only while the days are getting shorter: from the longest day until
 * SHORTENING_TAIL_DAYS after the shortest. In the south the longest day is about day 355 and the shortest about day 172;
 * the hemispheres swap. Worked out from the latitude, so plant records never name months.
 */
export const SHORTENING_TAIL_DAYS = 56;
const LONGEST_SOUTH = 355, SHORTEST_SOUTH = 172;
export function daysShortening(lat: number, week: number): boolean {
  const day = (((week * 7) % 365) + 365) % 365;
  const [longest, shortest] = lat <= 0 ? [LONGEST_SOUTH, SHORTEST_SOUTH] : [SHORTEST_SOUTH, LONGEST_SOUTH];
  const end = (shortest + SHORTENING_TAIL_DAYS) % 365;
  return longest <= end ? day >= longest && day <= end : day >= longest || day <= end;
}
/*
 * Cooling (ADR 0010, updated 14 Dec 2026): some crops are started only once the weather is on its way down, from the
 * start of the postcode's own autumn (seasons.ts: the week after its 13 warmest weeks) until SHORTENING_TAIL_DAYS after
 * the shortest day. Garlic needs a cool season before it bulbs; a summer start in a mild place passes every temperature
 * test but makes small bulbs.
 */
const autumnStart = new WeakMap<Climate, number>();
export function cooling(c: Climate, week: number): boolean {
  let warm = autumnStart.get(c);
  if (warm == null) {
    const mean = Array.from({ length: 52 }, (_, w) => weekClimate(c, w + 0.5).mean);
    // The warmest 13 weeks are summer (seasons.ts); autumn starts the week after.
    warm = (mean.indexOf(Math.max(...mean)) + 7) % 52;
    autumnStart.set(c, warm);
  }
  const shortest = c.lat <= 0 ? SHORTEST_SOUTH : LONGEST_SOUTH;
  const end = Math.floor(((shortest + SHORTENING_TAIL_DAYS) % 365) / 7);
  const w = ((Math.floor(week) % 52) + 52) % 52;
  return warm <= end ? w >= warm && w <= end : w >= warm || w <= end;
}
const dayOk = (p: Plant, c: Climate, week: number) =>
  p.temp.sowWhile === 'days-shortening' ? daysShortening(c.lat, week) : p.temp.sowWhile === 'cooling' ? cooling(c, week) : true;

/** Can a planting keep growing in this week of the year (not too hot, cold, frosty or muggy)? */
export const growsAt = (p: Plant, c: Climate, week: number) => canGrow(p, weekClimate(c, week));
/** Can a planting start in this week of the year? */
export const startsAt = (p: Plant, c: Climate, week: number) => dayOk(p, c, week) && canStart(p, weekClimate(c, week));

const WEEKS = Array.from({ length: 52 }, (_, i) => i);

/*
 * Perennials, trees and vines live through every season, so the "whole crop must fit" test doesn't suit them: they
 * can start in any week followed by ESTABLISH_WEEKS of growing weather, where they survive the frosts (FROST_LIMIT
 * frosty nights a year for their hardiness) and get at least half the winter chill their fruit needs.
 */
export const ESTABLISH_WEEKS = 8;
export const FROST_LIMIT = { tender: 10, 'half-hardy': 40, hardy: Infinity } as const;
export function perennialSuits(p: Plant, c: Climate): boolean {
  if (!p.perennial) return true;
  if (c.frostDays.reduce((a, b) => a + b, 0) > FROST_LIMIT[p.perennial.frost]) return false;
  if (p.perennial.chillLow && c.chillHours != null && c.chillHours < p.perennial.chillLow * 0.5) return false;
  return true;
}

/** Weeks (0–51) in which a planting can start and run long enough to pay off (perennials: to establish). */
export function startWeeks(p: Plant, c: Climate): boolean[] {
  if (!perennialSuits(p, c)) return WEEKS.map(() => false);
  const need = p.perennial ? ESTABLISH_WEEKS : Math.ceil(p.days / 7 + p.pickWeeks / 2);
  return WEEKS.map(start => {
    if (!dayOk(p, c, start) || !canStart(p, weekClimate(c, start))) return false;
    for (let k = 1; k <= need; k += 1) if (!canGrow(p, weekClimate(c, start + k))) return false;
    return true;
  });
}

/** Runs of good start weeks, as [first, last] week pairs, joined across New Year. Longest first. */
export function windows(p: Plant, c: Climate): [number, number][] {
  const ok = startWeeks(p, c);
  if (ok.every(Boolean)) return [[0, 51]];
  const runs: [number, number][] = [];
  const first = ok.findIndex(v => !v); // start scanning just after a bad week so a run is never cut at week 0
  for (let n = 1; n <= 52; n += 1) {
    const w = (first + n) % 52;
    if (!ok[w]) continue;
    const prev = (w + 51) % 52;
    if (!ok[prev] || runs.length === 0) runs.push([w, w]);
    else runs[runs.length - 1][1] = w;
  }
  const len = ([a, b]: [number, number]) => (b - a + 52) % 52;
  return runs.sort((x, y) => len(y) - len(x));
}

/**
 * The suggested planting: the next week, from `from` onwards, in which a planting can start. Null when the climate
 * doesn't suit the plant at any time of year.
 */
export function cycleOf(p: Plant, c: Climate, from = 0): Cycle | null {
  const ok = startWeeks(p, c);
  if (!ok.some(Boolean)) return null;
  const f = Math.floor(((from % 52) + 52) % 52);
  let out = f;
  for (let k = 0; k < 52; k += 1) if (ok[(f + k) % 52]) { out = (f + k) % 52; break; }
  const pickStart = out + p.days / 7;
  let pickEnd = pickStart + p.pickWeeks;
  // Picking stops early if the season turns (too hot, or frost for tender plants).
  for (let w = Math.ceil(pickStart); w < pickStart + p.pickWeeks; w += 1) {
    if (!canGrow(p, weekClimate(c, w))) { pickEnd = Math.max(pickStart + 1, w); break; }
  }
  const punnets = p.start !== 'sow' && p.weeksInPunnets ? out - p.weeksInPunnets : null;
  return { punnets, out, pickStart, pickEnd };
}

export function stageAt(cycle: Cycle | null, week: number): Stage {
  if (!cycle) return 'before';
  const start = cycle.punnets ?? cycle.out;
  // A planting that runs past New Year is also in the ground early next year.
  const w = week < start && week + YEAR_W <= cycle.pickEnd ? week + YEAR_W : week;
  if (w < start) return 'before';
  if (cycle.punnets != null && w < cycle.out) return 'punnets';
  if (w < cycle.pickStart) return 'growing';
  return w <= cycle.pickEnd ? 'pick' : 'done';
}

/** 0 when planted out, 1 when ready to pick. */
export function grownAt(cycle: Cycle | null, week: number): number {
  if (!cycle) return 0;
  const w = week < (cycle.punnets ?? cycle.out) && week + YEAR_W <= cycle.pickEnd ? week + YEAR_W : week;
  return Math.max(0, Math.min(1, (w - cycle.out) / Math.max(1, cycle.pickStart - cycle.out)));
}

export const STAGE_WORD: Record<Stage, string> = {
  before: 'Not started', punnets: 'In punnets', growing: 'Growing', pick: 'Ready to pick', done: 'Finished',
};

const MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const monthOfWeek = (w: number) => new Date(2025, 0, 1 + Math.round(((w % 52) + 52) % 52 * 7)).getMonth();
/** "Sep–Dec", "Mar–May and Aug–Sep", "All year". */
export function windowWords(runs: [number, number][]): string {
  if (!runs.length) return 'Not suited';
  if (runs.length === 1 && runs[0][0] === 0 && runs[0][1] === 51) return 'All year';
  const len = ([a, b]: [number, number]) => (b - a + 52) % 52 + 1;
  if (runs.length === 1 && len(runs[0]) >= 46) return 'Most of the year';
  return runs
    .slice(0, 2)
    .sort((a, b) => a[0] - b[0])
    .map(([a, b]) => { const m1 = MONTH[monthOfWeek(a)], m2 = MONTH[monthOfWeek(b)]; return m1 === m2 ? m1 : `${m1}–${m2}`; })
    .join(' and ');
}

/* ---------- Zones: a familiar label only. The dates come from the numbers above, not from the label. ---------- */
export const ZONES: Record<ZoneId, { name: string; blurb: string; colour: string }> = {
  tropical: { name: 'Tropical', blurb: 'Hot all year, with a wet and a dry season', colour: '#C25F40' },
  subtropical: { name: 'Subtropical', blurb: 'Warm, humid summers and mild winters', colour: '#DBB458' },
  arid: { name: 'Arid', blurb: 'Hot, dry summers; cold nights in winter', colour: '#D78F4A' },
  temperate: { name: 'Temperate', blurb: 'Four seasons; frost is rare near the coast', colour: '#84AB7C' },
  cool: { name: 'Cool', blurb: 'Cold winters with regular frost', colour: '#8FB0C4' },
};

export function zoneOf(c: Climate): ZoneId {
  const means = c.tmin.map((v, i) => (v + c.tmax[i]) / 2);
  const coldest = Math.min(...means);
  const rain = c.rain.reduce((a, b) => a + b, 0);
  const frost = c.frostDays.reduce((a, b) => a + b, 0);
  if (coldest >= 18) return 'tropical';
  if (c.rain.length === 12 && rain < 350) return 'arid';
  if (coldest >= 14) return 'subtropical';
  if (coldest >= 10.5 && frost < 20) return 'temperate';
  return 'cool';
}

/** The jobs for a set of plants, sorted from 1 January. */
export interface Job { week: number; plant: string; text: string; kind: 'punnets' | 'out' | 'pick' | 'last' }
export function jobsFor(plants: Plant[], cycles: Record<string, Cycle | null>): Job[] {
  const jobs: Job[] = [];
  plants.forEach(p => {
    const c = cycles[p.id];
    if (!c) return;
    const name = p.name.toLowerCase();
    if (c.punnets != null) jobs.push({ week: c.punnets, plant: p.id, text: `Sow ${name} in punnets`, kind: 'punnets' });
    const goesIn = c.punnets != null ? `Plant ${name} seedlings out` : p.start === 'sow' ? `Sow ${name} direct` : `Plant ${name}`;
    jobs.push({ week: c.out, plant: p.id, text: goesIn, kind: 'out' });
    jobs.push({ week: c.pickStart, plant: p.id, text: `First ${name} ready to pick`, kind: 'pick' });
    jobs.push({ week: c.pickEnd, plant: p.id, text: `Last week to pick ${name}`, kind: 'last' });
  });
  return jobs
    .map(j => ({ ...j, week: ((j.week % YEAR_W) + YEAR_W) % YEAR_W }))
    .sort((a, b) => a.week - b.week);
}
