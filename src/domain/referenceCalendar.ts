import type { Climate, Plant } from './types';
import { startWeeks, windowWords, windows } from './windows';

/*
 * Comparing the engine with a published sowing calendar (src/domain/__tests__/reference-calendar.test.ts and
 * docs/REFERENCE-CALENDAR.md). Pure.
 */
export const TOLERANCE_WEEKS = 2;
const MONTH_START = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334, 365];
const MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** The weeks of the year (0–51) that the given months (1–12) cover. */
export function weeksOfMonths(months: number[]): Set<number> {
  const s = new Set<number>();
  for (const m of months) for (let day = MONTH_START[m - 1]; day < MONTH_START[m]; day += 1) s.add(Math.floor(day / 7) % 52);
  return s;
}

const near = (w: number, set: Set<number>, k: number) => {
  for (let i = -k; i <= k; i += 1) if (set.has((((w + i) % 52) + 52) % 52)) return true;
  return false;
};

export interface Comparison { agrees: boolean; extraWeeks: number; missingWeeks: number; sourceWords: string; engineWords: string }

export function compareWithReference(p: Plant, c: Climate, months: number[], tolerance = TOLERANCE_WEEKS): Comparison {
  const ok = startWeeks(p, c);
  const engine = new Set(ok.flatMap((v, w) => (v ? [w] : [])));
  const source = weeksOfMonths(months);
  const extraWeeks = [...engine].filter(w => !near(w, source, tolerance)).length;
  const missingWeeks = [...source].filter(w => !near(w, engine, tolerance)).length;
  const sorted = [...months].sort((a, b) => a - b);
  return {
    agrees: extraWeeks === 0 && missingWeeks === 0,
    extraWeeks, missingWeeks,
    sourceWords: sorted.length === 12 ? 'all year' : sorted.map(m => MONTH[m - 1]).join(' '),
    engineWords: windowWords(windows(p, c)),
  };
}
