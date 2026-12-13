import type { PlantRecord } from './schema';

/*
 * Which onion varieties to grow by latitude (bulbing is set off by day length, not temperature). Pure.
 *
 * Bands follow Queensland DAF's onion crop summary (qld-daf, cited on onion.json's climate.dayLength): short-day
 * varieties (bulb at 10–12 h of daylight) north of about 35° S, intermediate varieties (13–14 h) south of it, and
 * later southern varieties needing 15 h or more for late crops in the far south. Southern varieties don't bulb in
 * the north; northern ones bulb too early in the south and stay small.
 *
 * The planting window still comes from temperatures (windows.ts); this only says which kind of seed to buy.
 */

export type DayLengthType = 'short-day' | 'intermediate';
export const SHORT_DAY_NORTH_OF = 35;
/** South of this, late crops can also use the later southern varieties (Tasmania, southern Victoria). */
export const LATE_SOUTHERN_FROM = 38;

/** Crops whose variety choice depends on day length: bulb onions (not spring onions, which are pulled before they bulb). */
export const bulbsByDayLength = (r: PlantRecord) => r.climate.dayLength != null && /^Allium cepa\b/.test(r.identity.latin) && r.id !== 'spring-onion';

/** The variety type for a latitude (negative in the south). */
export const dayLengthFor = (lat: number): DayLengthType => (Math.abs(lat) < SHORT_DAY_NORTH_OF ? 'short-day' : 'intermediate');

/** Advice in words for the plant's page, or null when day length doesn't matter for this crop. */
export function dayLengthAdvice(r: PlantRecord, lat: number): string | null {
  if (!bulbsByDayLength(r)) return null;
  const type = dayLengthFor(lat);
  const late = Math.abs(lat) >= LATE_SOUTHERN_FROM ? ' For a late crop this far south, later southern varieties also work.' : '';
  return type === 'short-day'
    ? `Grow short-day varieties where you live. Southern varieties won't form bulbs this far north.${late}`
    : `Grow intermediate varieties where you live. Short-day (northern) varieties bulb too early here and stay small.${late}`;
}
