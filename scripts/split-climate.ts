/*
 * Splits data/climate.json into small static files served by Firebase Hosting, so the app loads one postcode's climate
 * when it needs it instead of shipping 740 KB with the page:
 *   public/climate/index.json   every postcode's position and zone, for the map (~70 KB)
 *   public/climate/<NN>.json    the full normals for postcodes starting with NN (about 100 small files)
 * Runs as part of `npm run build:web`.
 */
import fs from 'node:fs';
import path from 'node:path';
import { zoneOf } from '../src/domain/windows';
import type { Climate, ZoneId } from '../src/domain/types';

type Row = [number, number, string, number[], number[], number[], number[], number | null, number | null, number[]?, (number | null)?, (number | null)?];
const root = path.join(__dirname, '..');
const src = JSON.parse(fs.readFileSync(path.join(root, 'data', 'climate.json'), 'utf8')) as { meta: { period: string; source: string }; postcodes: Record<string, Row> };
const out = path.join(root, 'public', 'climate');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

const ZONE_CODE: Record<ZoneId, number> = { tropical: 0, subtropical: 1, arid: 2, temperate: 3, cool: 4 };
const index: Record<string, [number, number, number]> = {};
const buckets: Record<string, Record<string, Row>> = {};
for (const [pc, row] of Object.entries(src.postcodes)) {
  const [lat, lon, state, tmin, tmax, frostDays, rain, lastFrost, firstFrost, dewpoint] = row;
  const c: Climate = { postcode: pc, place: '', state, lat, lon, tmin, tmax, frostDays, rain, dewpoint, lastFrost, firstFrost, period: '', source: '' };
  index[pc] = [lat, lon, ZONE_CODE[zoneOf(c)]];
  (buckets[pc.slice(0, 2)] ||= {})[pc] = row;
}
fs.writeFileSync(path.join(out, 'index.json'), JSON.stringify({ meta: src.meta, zones: Object.keys(ZONE_CODE), points: index }));
for (const [b, rows] of Object.entries(buckets)) fs.writeFileSync(path.join(out, `${b}.json`), JSON.stringify(rows));
console.log(`climate: ${Object.keys(index).length} postcodes in ${Object.keys(buckets).length} files`);
