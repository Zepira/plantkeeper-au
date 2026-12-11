import { toEnginePlant } from './catalogue';
import type { PlantRecord } from './schema';
import type { Climate } from './types';
import { growsAt, startWeeks, startsAt } from './windows';

/*
 * When a plant can go in, for any life cycle. Annuals and biennials use the window engine (windows.ts): a start week
 * must be followed by enough growing weeks to pay off. Perennials, trees and vines live through every season, so
 * that test doesn't fit them: they can go in any week that suits starting and is followed by ESTABLISH_WEEKS of
 * growing weather, provided the climate suits them at all (frost hardiness and, for fruit, winter chill).
 */

export const ESTABLISH_WEEKS = 8;
/** Frosty nights a year above which a plant of this hardiness doesn't suit the climate in the ground. */
export const FROST_LIMIT = { tender: 10, 'half-hardy': 40, hardy: Infinity } as const;

const frostNights = (c: Climate) => c.frostDays.reduce((a, b) => a + b, 0);

/** Does the climate suit the plant at all (perennials: survives the frosts; fruit: enough chill)? */
export function suitsClimate(r: PlantRecord, c: Climate): boolean {
  if (r.life.cycle === 'perennial' && frostNights(c) > FROST_LIMIT[r.site.frost]) return false;
  if (r.climate.chillHours && c.chillHours != null && c.chillHours < r.climate.chillHours[0] * 0.5) return false;
  return true;
}

/** Weeks of the year (0–51) in which a planting can start. */
export function plantingWeeks(r: PlantRecord, c: Climate): boolean[] {
  const engine = toEnginePlant(r);
  if (r.life.cycle !== 'perennial') return startWeeks(engine, c);
  if (!suitsClimate(r, c)) return Array(52).fill(false);
  return Array.from({ length: 52 }, (_, w) => {
    if (!startsAt(engine, c, w)) return false;
    for (let k = 1; k <= ESTABLISH_WEEKS; k += 1) if (!growsAt(engine, c, w + k)) return false;
    return true;
  });
}

/** The next week (0–51) from `from` in which it can go in, or null when never. */
export function nextPlantingWeek(r: PlantRecord, c: Climate, from: number): number | null {
  const ok = plantingWeeks(r, c);
  const f = ((Math.floor(from) % 52) + 52) % 52;
  for (let k = 0; k < 52; k += 1) if (ok[(f + k) % 52]) return (f + k) % 52;
  return null;
}
