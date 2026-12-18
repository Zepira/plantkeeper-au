import type { Want } from './arrange';
import { type ISODate, addDays, toDay, weekOf } from './dates';
import { startWithin } from './nextCrop';
import { type Planting, inGround } from './plantings';
import type { PlantRecord } from './schema';
import { type SeasonId, seasonsOf } from './seasons';
import type { Climate } from './types';
import { unitsOf } from './placing';

/*
 * Planning by season (Y3). A plan says how many of each plant to grow; by season, that's how many to have growing
 * during that season. So a zucchini that finished in autumn doesn't count towards summer next year, and a summer crop
 * isn't asked for in winter. Seasons come from the postcode's own climate (seasons.ts), never the calendar.
 */

export interface SeasonWindow { id: SeasonId; start: ISODate; end: ISODate }

const ORDER: SeasonId[] = ['spring', 'summer', 'autumn', 'winter'];

/** Which season a day is in (by its week of the year). */
function idAt(c: Climate, day: ISODate, seasons = seasonsOf(c)): SeasonId {
  const w = Math.floor(weekOf(day)) % 52;
  return ORDER.find(id => { const sp = seasons[id]!; return sp.start <= sp.end ? w >= sp.start && w <= sp.end : w >= sp.start || w <= sp.end; }) ?? 'spring';
}

/** The season that holds a day, as dates [start, end): found by stepping out from the day until the season changes. */
function windowAt(c: Climate, day: ISODate): SeasonWindow {
  const seasons = seasonsOf(c), id = idAt(c, day, seasons);
  let start = day, end = day;
  for (let i = 0; i < 200 && idAt(c, addDays(start, -1), seasons) === id; i += 1) start = addDays(start, -1);
  for (let i = 0; i < 200 && idAt(c, end, seasons) === id; i += 1) end = addDays(end, 1);
  return { id, start, end };
}

/** The season holding `day` and the three after it. */
export function seasonsAhead(c: Climate, day: ISODate): SeasonWindow[] {
  const out: SeasonWindow[] = [windowAt(c, day)];
  while (out.length < 4) out.push(windowAt(c, out[out.length - 1].end));
  return out;
}

/** The season a day falls in. */
export const seasonOf = (c: Climate, day: ISODate) => windowAt(c, day);

export interface SeasonRow {
  plantId: string;
  /** How many to have growing this season: the plan's count when it can start this season or is growing then; else 0. */
  wanted: number;
  /** Growing at some point in the season. */
  placed: number;
  left: number;
  /** Its first planting day in the season (from `from`), or null when it can't start this season. */
  startsOn: ISODate | null;
}

/** The plan's plants for one season, from a day within it. */
export function seasonRows(wants: Want[], plantings: Planting[], records: Record<string, PlantRecord>, c: Climate, season: SeasonWindow, from: ISODate): SeasonRow[] {
  const s = toDay(season.start), e = toDay(season.end);
  const start = toDay(from) > s ? from : season.start;
  const weeksLeft = Math.max(0, Math.floor((e - toDay(start)) / 7));
  return wants.filter(w => records[w.plantId]).map(w => {
    const r = records[w.plantId];
    const placed = plantings.filter(p => p.plantId === w.plantId).reduce((n, p) => {
      const g = inGround(p, r, c);
      return toDay(g.to) > s && toDay(g.from) < e ? n + unitsOf(p) : n;
    }, 0);
    const startsOn = startWithin(r, c, start, weeksLeft);
    const ok = startsOn && toDay(startsOn) < e ? startsOn : null;
    const wanted = ok || placed > 0 ? w.count : 0;
    return { plantId: w.plantId, wanted, placed, left: Math.max(0, wanted - placed), startsOn: ok };
  });
}

/**
 * Wants to hand to Fill my garden for a season: the placing engine subtracts what's in the ground from `from` on,
 * so ask for that plus what the season still needs (and nothing for crops out of season).
 */
export function seasonWants(rows: SeasonRow[], inGroundFrom: Record<string, number>): Want[] {
  return rows.filter(r => r.left > 0 && r.startsOn).map(r => ({ plantId: r.plantId, count: (inGroundFrom[r.plantId] ?? 0) + r.left }));
}

/**
 * Month by month (the month bar): how many plantings each month still needs, as seasonRows counts them for that
 * month's window (crops that can start that month, or are growing then, short of the plan's count). `starts` are the
 * months' first days (the first may be today); each window runs to the next start (the last, a month on).
 */
export function monthsShort(wants: Want[], plantings: Planting[], records: Record<string, PlantRecord>, c: Climate, starts: ISODate[]): number[] {
  return starts.map((start, i) => monthRows(wants, plantings, records, c, start, starts[i + 1] ?? addDays(start, 30)).reduce((n, r) => n + r.left, 0));
}

/** One month's rows for the planner's panel, counted as the month bar counts them, with how many are ticked planted. */
export interface MonthRow extends SeasonRow { planted: number }
export function monthRows(wants: Want[], plantings: Planting[], records: Record<string, PlantRecord>, c: Climate, start: ISODate, end: ISODate): MonthRow[] {
  const window: SeasonWindow = { id: seasonOf(c, start).id, start, end };
  const s = toDay(start), e = toDay(end);
  return seasonRows(wants, plantings, records, c, window, start).map(row => {
    const r = records[row.plantId];
    const planted = plantings.filter(p => p.plantId === row.plantId && p.planted).reduce((n, p) => {
      const g = inGround(p, r, c);
      return toDay(g.to) > s && toDay(g.from) < e ? n + unitsOf(p) : n;
    }, 0);
    return { ...row, planted };
  });
}

/** The next twelve months as windows (the month bar's): from `today`, then the first of each month after. */
export function monthsAhead(c: Climate, today: ISODate): SeasonWindow[] {
  const starts: ISODate[] = [today];
  let y = Number(today.slice(0, 4)), m = Number(today.slice(5, 7));
  for (let i = 0; i < 12; i += 1) {
    m += 1; if (m > 12) { m = 1; y += 1; }
    starts.push(`${y}-${String(m).padStart(2, '0')}-01`);
  }
  return starts.slice(0, 12).map((start, i) => ({ id: seasonOf(c, start).id, start, end: starts[i + 1] }));
}

/** Months still short of the plan (the month bar's dots), as windows to top up. */
export function shortMonths(wants: Want[], plantings: Planting[], records: Record<string, PlantRecord>, c: Climate, today: ISODate): SeasonWindow[] {
  return monthsAhead(c, today).filter(w => monthRows(wants, plantings, records, c, w.start, w.end).some(r => r.left > 0 && r.startsOn));
}

