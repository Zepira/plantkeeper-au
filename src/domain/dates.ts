/*
 * Calendar dates as 'YYYY-MM-DD' strings, worked in UTC days so results don't depend on the device's time zone.
 * Weeks are counted from 1 January (week 0), as in windows.ts.
 */

export type ISODate = string;
const DAY = 86400000;

// The planners convert the same few thousand dates millions of times: both directions are cached (a date string and
// its day number never change). Bounded, in case something walks a very long range.
const DAYS = new Map<string, number>();
const DATES = new Map<number, string>();
const CACHE_MAX = 50000;
export const toDay = (d: ISODate): number => {
  const hit = DAYS.get(d);
  if (hit !== undefined) return hit;
  const n = Math.floor(Date.UTC(Number(d.slice(0, 4)), Number(d.slice(5, 7)) - 1, Number(d.slice(8, 10))) / DAY);
  if (DAYS.size >= CACHE_MAX) DAYS.clear();
  DAYS.set(d, n);
  return n;
};
export const fromDay = (n: number): ISODate => {
  const hit = DATES.get(n);
  if (hit !== undefined) return hit;
  const d = new Date(n * DAY).toISOString().slice(0, 10);
  if (DATES.size >= CACHE_MAX) DATES.clear();
  DATES.set(n, d);
  return d;
};
export const addDays = (d: ISODate, n: number): ISODate => fromDay(toDay(d) + Math.round(n));
export const yearOf = (d: ISODate): number => Number(d.slice(0, 4));
/** Week of the year (0–52, fractional) of a date. */
export const weekOf = (d: ISODate): number => (toDay(d) - toDay(`${yearOf(d)}-01-01`)) / 7;
/** The date of a week of the year in a given year. */
export const dateOfWeek = (year: number, week: number): ISODate => fromDay(toDay(`${year}-01-01`) + Math.round(week * 7));
export const daysBetween = (a: ISODate, b: ISODate): number => toDay(b) - toDay(a);
export const isDate = (d: string): boolean => /^\d{4}-\d{2}-\d{2}$/.test(d) && fromDay(toDay(d)) === d;
