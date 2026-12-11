/*
 * Calendar dates as 'YYYY-MM-DD' strings, worked in UTC days so results don't depend on the device's time zone.
 * Weeks are counted from 1 January (week 0), as in windows.ts.
 */

export type ISODate = string;
const DAY = 86400000;

export const toDay = (d: ISODate): number => {
  const [y, m, dd] = d.split('-').map(Number);
  return Math.floor(Date.UTC(y, m - 1, dd) / DAY);
};
export const fromDay = (n: number): ISODate => new Date(n * DAY).toISOString().slice(0, 10);
export const addDays = (d: ISODate, n: number): ISODate => fromDay(toDay(d) + Math.round(n));
export const yearOf = (d: ISODate): number => Number(d.slice(0, 4));
/** Week of the year (0–52, fractional) of a date. */
export const weekOf = (d: ISODate): number => (toDay(d) - toDay(`${yearOf(d)}-01-01`)) / 7;
/** The date of a week of the year in a given year. */
export const dateOfWeek = (year: number, week: number): ISODate => fromDay(toDay(`${year}-01-01`) + Math.round(week * 7));
export const daysBetween = (a: ISODate, b: ISODate): number => toDay(b) - toDay(a);
export const isDate = (d: string): boolean => /^\d{4}-\d{2}-\d{2}$/.test(d) && fromDay(toDay(d)) === d;
