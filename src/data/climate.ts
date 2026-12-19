import type { Climate, ZoneId } from '../domain/types';
import { Platform } from 'react-native';

/*
 * Climate for a postcode.
 *
 * 1. Normals for every postcode, built by `npm run climate` from SILO + ABS Postal Areas (data/climate.json), split by
 *    scripts/split-climate.ts into small files that Firebase Hosting serves: /climate/index.json for the map and
 *    /climate/<first two digits>.json for the details. Fetched only when needed.
 * 2. Where SILO has no data (Lord Howe, Norfolk, Christmas and Cocos Islands), or the files can't be reached, a
 *    stand-in: the capital-city BOM station for the postcode's state (Bureau of Meteorology long-term averages,
 *    retrieved 8–11 Dec 2026). The app says when it uses one.
 */

type Row = [number, number, string, number[], number[], number[], number[], number | null, number | null, number[]?, (number | null)?, (number | null)?];
/** Where the climate files live. Same site on the web; the full address for the phone apps later. */
// The phone has no site of its own to be relative to: it reads the same files from the live site (G6).
export const CLIMATE_BASE = process.env.EXPO_PUBLIC_CLIMATE_BASE || (Platform.OS === 'web' ? '/climate' : 'https://plantkeeper-67879.web.app/climate');

const station = (
  id: string, place: string, state: string, lat: number, lon: number, years: string,
  tmax: number[], tmin: number[], frostDays: number[], rain: number[] = [],
): Climate => ({
  postcode: '', place, state, lat, lon, tmin, tmax, frostDays, rain, lastFrost: null, firstFrost: null,
  period: years, source: `Bureau of Meteorology, climate statistics for ${place} (station ${id})`, demo: true,
});

export const STATIONS: Record<string, Climate> = {
  melbourne: station('086338', 'Melbourne (Olympic Park)', 'VIC', -37.83, 144.98, '2013–2026',
    [26.8, 25.9, 24.3, 20.9, 17.6, 14.9, 14.5, 15.6, 18.1, 20.6, 22.1, 24.7],
    [16.5, 16.0, 14.8, 12.2, 9.8, 7.8, 7.6, 8.1, 9.6, 11.0, 12.7, 14.4],
    [0, 0, 0, 0, 0.1, 0.3, 0.6, 0.5, 0, 0, 0, 0],
    [53.3, 26.3, 36.4, 63.0, 46.5, 42.1, 41.0, 47.0, 41.0, 68.0, 67.4, 50.2]),
  scoresby: station('086104', 'Scoresby (outer east Melbourne)', 'VIC', -37.87, 145.26, '1948–2026',
    [26.6, 26.6, 24.3, 20.2, 16.5, 13.7, 13.2, 14.4, 16.7, 19.2, 21.6, 24.2],
    [13.5, 13.9, 12.6, 10.1, 8.2, 6.3, 5.9, 6.4, 7.6, 8.8, 10.4, 11.9],
    [0, 0, 0, 0.1, 0.6, 2.8, 3.4, 2.1, 1.0, 0.4, 0, 0],
    [53.5, 50.7, 52.8, 69.7, 84.6, 69.2, 72.4, 78.8, 80.1, 84.4, 82.5, 73.4]),
  sydney: station('066062', 'Sydney (Observatory Hill)', 'NSW', -33.86, 151.2, '1859–2020',
    [26.0, 25.8, 24.8, 22.5, 19.5, 17.0, 16.4, 17.9, 20.1, 22.2, 23.7, 25.3],
    [18.8, 18.9, 17.6, 14.8, 11.6, 9.4, 8.1, 9.0, 11.1, 13.6, 15.7, 17.6],
    Array(12).fill(0),
    [101.2, 119.3, 131.6, 126.5, 117.4, 133.1, 96.3, 80.2, 68.1, 76.7, 83.8, 77.1]),
  canberra: station('070351', 'Canberra Airport', 'ACT', -35.31, 149.2, '2008–2026',
    [30.0, 28.1, 25.3, 21.0, 16.6, 13.3, 12.9, 14.5, 18.1, 21.4, 24.9, 27.4],
    [14.2, 13.4, 11.3, 6.7, 2.7, 1.0, 0.1, 1.2, 3.2, 6.3, 9.8, 11.9],
    [0.1, 0, 0.1, 3.8, 14.8, 17.2, 20.4, 17.8, 11.8, 5.6, 0.6, 0.2],
    [54.4, 63.5, 63.6, 40.5, 33.8, 46.2, 32.6, 47.1, 48.4, 54.6, 73.3, 75.2]),
  brisbane: station('040913', 'Brisbane', 'QLD', -27.48, 153.03, '1999–2026',
    [30.4, 30.2, 29.1, 27.2, 24.5, 22.1, 22.0, 23.5, 25.7, 27.1, 28.4, 29.7],
    [21.7, 21.4, 20.3, 17.4, 14.0, 11.8, 10.6, 11.1, 13.9, 16.6, 18.9, 20.6],
    Array(12).fill(0),
    [140.0, 171.7, 146.9, 63.3, 74.5, 56.2, 31.1, 33.3, 27.6, 89.9, 101.1, 137.9]),
  darwin: station('014015', 'Darwin Airport', 'NT', -12.42, 130.89, '1941–2026',
    [31.8, 31.5, 32.0, 32.8, 32.1, 30.8, 30.7, 31.6, 32.7, 33.4, 33.4, 32.8],
    [24.9, 24.8, 24.6, 24.1, 22.2, 20.0, 19.3, 20.4, 23.0, 25.0, 25.4, 25.4],
    Array(12).fill(0),
    [432.1, 372.4, 313.1, 102.4, 20.0, 1.8, 1.0, 4.4, 16.7, 69.3, 146.4, 255.5]),
  hobart: station('094029', 'Hobart (Ellerslie Road)', 'TAS', -42.89, 147.33, '1882–2026',
    [21.8, 21.8, 20.3, 17.5, 14.6, 12.1, 11.9, 13.2, 15.2, 17.1, 18.8, 20.4],
    [12.1, 12.1, 11.0, 9.0, 7.0, 5.2, 4.7, 5.3, 6.5, 7.9, 9.4, 10.9],
    [0, 0, 0, 0.1, 0.8, 3.3, 4.5, 2.7, 1.1, 0.2, 0, 0],
    [46.3, 38.6, 44.1, 49.1, 47.6, 53.6, 51.9, 53.8, 52.8, 61.8, 54.2, 56.6]),
  perth: station('009021', 'Perth Airport', 'WA', -31.93, 115.98, '1944–2026',
    [31.9, 32.1, 29.9, 25.7, 21.9, 19.1, 18.0, 18.7, 20.4, 22.9, 26.2, 29.3],
    [17.1, 17.6, 16.1, 13.0, 10.4, 9.0, 8.1, 8.1, 9.0, 10.4, 12.9, 15.1],
    [0, 0, 0, 0, 0.2, 0.6, 0.9, 0.6, 0.2, 0, 0, 0],
    [10.2, 14.4, 17.1, 38.8, 95.2, 153.5, 152.8, 118.8, 71.8, 43.0, 25.3, 10.6]),
  adelaide: station('023000', 'Adelaide (West Terrace)', 'SA', -34.93, 138.58, '1887–2026',
    [28.7, 28.6, 26.1, 22.3, 18.6, 15.8, 15.0, 16.1, 18.5, 21.5, 24.4, 26.9],
    [16.6, 16.9, 15.2, 12.8, 10.4, 8.5, 7.6, 8.1, 9.3, 11.2, 13.2, 15.1],
    [0, 0, 0, 0, 0, 0.1, 0.2, 0, 0, 0, 0, 0],
    [20.1, 20.2, 23.4, 43.3, 67.3, 72.4, 65.9, 61.3, 50.0, 43.8, 31.3, 25.9]),
};

export function stateOf(pc: string): string {
  const n = Number(pc);
  if ((n >= 200 && n <= 299) || (n >= 2600 && n <= 2618) || (n >= 2900 && n <= 2920)) return 'ACT';
  return ({ '0': 'NT', '1': 'NSW', '2': 'NSW', '3': 'VIC', '4': 'QLD', '5': 'SA', '6': 'WA', '7': 'TAS', '8': 'VIC', '9': 'QLD' } as Record<string, string>)[pc[0]] ?? '';
}
const CAPITAL: Record<string, string> = { VIC: 'melbourne', NSW: 'sydney', ACT: 'canberra', QLD: 'brisbane', NT: 'darwin', TAS: 'hobart', WA: 'perth', SA: 'adelaide' };

export interface MapPoint { postcode: string; lat: number; lon: number; zone: ZoneId }
interface Index { meta: { period: string; source: string }; zones: ZoneId[]; points: Record<string, [number, number, number]> }

let index: Promise<Index | null> | null = null;
const buckets: Record<string, Promise<Record<string, Row> | null>> = {};
const getJson = async <T,>(url: string): Promise<T | null> => {
  try { const r = await fetch(url); return r.ok ? ((await r.json()) as T) : null; } catch { return null; }
};
const loadIndex = () => (index ||= getJson<Index>(`${CLIMATE_BASE}/index.json`));

/** Every postcode we have climate for, for the map. Empty if the files can't be reached. */
export async function mapPoints(): Promise<MapPoint[]> {
  const ix = await loadIndex();
  if (!ix) return [];
  return Object.entries(ix.points).map(([postcode, [lat, lon, z]]) => ({ postcode, lat, lon, zone: ix.zones[z] }));
}

/** Climate for a 4-digit postcode: its own normals, or the state's stand-in station. Null if it isn't a postcode. */
export async function climateFor(pc: string): Promise<Climate | null> {
  if (!/^\d{4}$/.test(pc)) return null;
  const b = pc.slice(0, 2);
  const [ix, rows] = await Promise.all([loadIndex(), (buckets[b] ||= getJson<Record<string, Row>>(`${CLIMATE_BASE}/${b}.json`))]);
  const row = rows?.[pc];
  // A row with no temperatures (a point that falls on a SILO water cell) counts as missing.
  if (row && ix && row[3].every(v => typeof v === 'number')) {
    const [lat, lon, state, tmin, tmax, frostDays, rain, lastFrost, firstFrost, dewpoint, chillHours, chillPortions] = row;
    return { postcode: pc, place: `Postcode ${pc}`, state, lat, lon, tmin, tmax, frostDays, rain, dewpoint, lastFrost, firstFrost, chillHours: chillHours ?? null, chillPortions: chillPortions ?? null, period: ix.meta.period, source: ix.meta.source };
  }
  const key = CAPITAL[stateOf(pc)];
  return key ? { ...STATIONS[key], postcode: pc } : null;
}
