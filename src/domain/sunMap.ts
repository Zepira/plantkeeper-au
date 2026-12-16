import { type Area, type Garden, type Pt, contains, gardenBounds, isPlanting } from './gardenMap';
import { type Casters, SEASON_DAYS, obstaclesOf, sunHoursAt } from './shade';

/*
 * Where beds would do best (UX-PLAN §5f, step 5): hours of direct sun over the whole plot, for a season, from the
 * shade engine (the house, fences, sheds, trees and tall crops on the map). Pure.
 *
 * - sunGrid: a grid of cells over the garden (at most `maxCells`, at least 25 cm), each with its sun hours and whether
 *   it's open ground (not under a building, bed, pot or path). Cells inside a house or shed are left out.
 * - bestSpots: the sunniest open cells, spread at least `apartCm` apart, as places to suggest a new bed or pot garden.
 */

export type SunSeason = keyof typeof SEASON_DAYS;
export interface SunCell { x: number; y: number; hours: number; open: boolean }

const BUILDING: Area['kind'][] = ['house', 'shed'];

export function sunGrid(g: Garden, lat: number, casters: Casters, season: SunSeason, maxCells = 400): { cells: SunCell[]; step: number } {
  const areas = Object.values(g.areas);
  const b = gardenBounds(areas, 150);
  const w = b.maxX - b.minX, h = b.maxY - b.minY;
  const step = Math.max(25, Math.ceil(Math.sqrt((w * h) / maxCells) / 25) * 25);
  const obstacles = obstaclesOf(g, casters);
  const doy = SEASON_DAYS[season];
  const cells: SunCell[] = [];
  for (let y = b.minY + step / 2; y < b.maxY; y += step) {
    for (let x = b.minX + step / 2; x < b.maxX; x += step) {
      const p: Pt = { x, y };
      const inside = areas.filter(a => a.shape !== 'line' && contains(a, p));
      if (inside.some(a => BUILDING.includes(a.kind))) continue;
      const open = !inside.some(a => isPlanting(a) || a.kind === 'path' || a.kind === 'existing tree' || a.kind === 'pot garden');
      cells.push({ x, y, hours: sunHoursAt(p, obstacles, lat, g.northDeg, doy), open });
    }
  }
  return { cells, step };
}

/** The sunniest open cells, at least `apartCm` apart (so the suggestions aren't all in one corner). */
export function bestSpots(cells: SunCell[], n = 3, apartCm = 200): SunCell[] {
  const out: SunCell[] = [];
  for (const c of [...cells].filter(x => x.open).sort((a, b) => b.hours - a.hours)) {
    if (out.length >= n) break;
    if (out.every(o => Math.hypot(o.x - c.x, o.y - c.y) >= apartCm)) out.push(c);
  }
  return out;
}

/** Sun-hour bands for the map's key: full sun (6 h or more) to shade (under 3 h). */
export const SUN_BANDS = [
  { min: 8, label: '8 h or more' },
  { min: 6, label: '6–8 h' },
  { min: 4, label: '4–6 h' },
  { min: 2, label: '2–4 h' },
  { min: 0, label: 'Under 2 h' },
] as const;
export const bandOf = (hours: number) => SUN_BANDS.findIndex(b => hours >= b.min);
