import type { Want } from './arrange';
import { type ISODate, toDay } from './dates';
import type { Area } from './gardenMap';
import { type PlaceInput, putInGarden, toPlace } from './placing';
import { type Planting, isPinned } from './plantings';
import { fillGarden } from './pots';
import { type SeasonWindow, monthRows, seasonRows, seasonWants, shortMonths } from './seasonPlan';

/*
 * Plan my year (Y4): fill the garden season by season for the next four seasons, each with what that season still
 * needs (seasonPlan.ts), so crops chain through each bed as the ones before come out. Each season's fill uses the
 * usual rules: beds first (tall plants to the south, keeping families apart in time), then pots in the pot gardens.
 */
export interface SeasonResult { season: SeasonWindow; placed: Record<string, number>; left: Record<string, number> }
export interface YearResult { plantings: Planting[]; pots: Area[]; seasons: SeasonResult[] }

/** One season of Plan my year: fill it with what it still needs, from its start (or today). */
export function planSeason(state: PlaceInput, wants: Want[], season: SeasonWindow, today: ISODate): { state: PlaceInput; pots: Area[]; result: SeasonResult } {
  const from = toDay(season.start) > toDay(today) ? season.start : today;
  const at = { ...state, from };
  const rows = seasonRows(wants, at.plantings, at.records, at.climate, season, from);
  const inGroundFrom = Object.fromEntries(toPlace(wants, at.plantings, at.records, at.climate, from).map(r => [r.plantId, r.placed]));
  const res = fillGarden(at, seasonWants(rows, inGroundFrom));
  const areas = { ...at.garden.areas, ...Object.fromEntries(res.pots.map(p => [p.id, p])) };
  return { state: { ...at, plantings: res.plantings, garden: { ...at.garden, areas } }, pots: res.pots, result: { season, placed: res.placed, left: res.left } };
}

export function planYear(input: PlaceInput, wants: Want[], seasons: SeasonWindow[], today: ISODate): YearResult {
  let state = input;
  const pots: Area[] = [];
  const out: SeasonResult[] = [];
  for (const season of seasons) {
    const step = planSeason(state, wants, season, today);
    state = step.state;
    pots.push(...step.pots);
    out.push(step.result);
  }
  // A season counts a crop growing at any point in it, so a crop sown late last season can leave this season's later
  // months empty: top up each month the month bar still shows short, in order.
  for (const month of shortMonths(wants, state.plantings, state.records, state.climate, today)) state = topUpMonth(state, wants, month, today);
  return { plantings: state.plantings, pots, seasons: out };
}

/**
 * One month the month bar shows short: exactly what it's short of, each crop going in on its first planting day in the
 * month (not staggered), bed by bed as room allows. Only the plan's own counts: never Feed my family's extras.
 */
export function topUpMonth(state: PlaceInput, wants: Want[], month: SeasonWindow, today: ISODate): PlaceInput {
  let plantings = state.plantings;
  for (const row of monthRows(wants, plantings, state.records, state.climate, month.start, month.end)) {
    if (row.left <= 0 || !row.startsOn) continue;
    const from = toDay(row.startsOn) < toDay(today) ? today : row.startsOn;
    plantings = putInGarden({ ...state, stagger: false }, plantings, row.plantId, row.left, from).plantings;
  }
  return { ...state, plantings };
}

/**
 * Plan my year starts afresh: it takes out what's only planned (going in after `today`), so each press plans the whole
 * year again rather than adding to last time's. It keeps what's in the ground already (planted on or before today, or
 * marked planted) and anything pinned.
 */
export function clearPlanned(plantings: Planting[], today: ISODate, alsoPinned = false): { kept: Planting[]; cleared: number } {
  // alsoPinned: start completely fresh, taking out plants placed by hand too (still never what's planted).
  const kept = plantings.filter(p => toDay(p.plantedOn) <= toDay(today) || p.planted || (!alsoPinned && isPinned(p)));
  return { kept, cleared: plantings.length - kept.length };
}
