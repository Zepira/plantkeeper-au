import fs from 'node:fs';
import path from 'node:path';

import type { Climate } from '../types';

/* Real postcode climates from data/climate.json, for tests that use real places. */
const climates = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', '..', 'data', 'climate.json'), 'utf8'));
export function climateOf(pc: string): Climate {
  const [lat, lon, state, tmin, tmax, frostDays, rain, lastFrost, firstFrost, dewpoint, chillHours] = climates.postcodes[pc];
  return { postcode: pc, place: pc, state, lat, lon, tmin, tmax, frostDays, rain, dewpoint, lastFrost, firstFrost, chillHours, period: climates.meta.period, source: climates.meta.source };
}
