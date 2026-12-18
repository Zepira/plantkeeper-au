import type { Want } from './arrange';
import { type ISODate, toDay } from './dates';
import type { Area } from './gardenMap';
import { type PlaceInput, toPlace } from './placing';
import { type Planting, isPinned } from './plantings';
import { fillGarden } from './pots';
import { type SeasonWindow, seasonRows, seasonWants } from './seasonPlan';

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
  return { plantings: state.plantings, pots, seasons: out };
}

/**
 * Plan my year starts afresh: it takes out what's only planned (going in after `today`), so each press plans the whole
 * year again rather than adding to last time's. It keeps what's in the ground already (planted on or before today, or
 * marked planted) and anything pinned.
 */
export function clearPlanned(plantings: Planting[], today: ISODate): { kept: Planting[]; cleared: number } {
  const kept = plantings.filter(p => toDay(p.plantedOn) <= toDay(today) || p.planted || isPinned(p));
  return { kept, cleared: plantings.length - kept.length };
}
