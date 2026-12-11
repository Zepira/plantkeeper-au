import { toEnginePlant } from './catalogue';
import type { PlantRecord } from './schema';
import type { Climate } from './types';
import { perennialSuits, startWeeks } from './windows';

/*
 * When a plant can go in, for any life cycle, from its v2 record. The rules live in windows.ts (startWeeks), which
 * gives perennials, trees and vines their own test: establish over 8 weeks, survive the frosts, enough chill.
 */
export { ESTABLISH_WEEKS, FROST_LIMIT } from './windows';

/** Does the climate suit the plant at all (perennials: survives the frosts; fruit: enough chill)? */
export const suitsClimate = (r: PlantRecord, c: Climate): boolean => perennialSuits(toEnginePlant(r), c);

/** Weeks of the year (0–51) in which a planting can start. */
export const plantingWeeks = (r: PlantRecord, c: Climate): boolean[] => startWeeks(toEnginePlant(r), c);

/** The next week (0–51) from `from` in which it can go in, or null when never. */
export function nextPlantingWeek(r: PlantRecord, c: Climate, from: number): number | null {
  const ok = plantingWeeks(r, c);
  const f = ((Math.floor(from) % 52) + 52) % 52;
  for (let k = 0; k < 52; k += 1) if (ok[(f + k) % 52]) return (f + k) % 52;
  return null;
}
