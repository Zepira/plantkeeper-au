import { type ISODate, dateOfWeek, toDay, weekOf, yearOf } from './dates';
import { type Area, halfSize } from './gardenMap';
import { nextPlantingWeek, suitsClimate } from './planting';
import { isTreeCrop, potNeeds } from './plantings';
import type { PlantRecord } from './schema';
import type { Climate } from './types';

/*
 * Succession in one spot (PLAN §6a.2 "gaps"): when a one-off crop comes out, what could go in next. Pure.
 * Quick food crops that can start within a few weeks, fit the area and its sun, and aren't from the same family as
 * the crop before (rotation).
 */

export interface NextCrop { record: PlantRecord; plantOn: ISODate }

const POT_KINDS = ['pot', 'bag', 'box'];
/** The pot an area makes, when it's a container: across, and deep. */
export function potOf(a: Area): { diameterCm: number; depthCm: number } | null {
  if (!POT_KINDS.includes(a.kind)) return null;
  const h = halfSize(a);
  return { diameterCm: Math.round(Math.min(h.x, h.y) * 2), depthCm: a.depthCm ?? 999 };
}

export function fitsArea(r: PlantRecord, a: Area): boolean {
  // A fruit tree spot takes a tree, and only a tree (no basil under the apple).
  if (a.kind === 'tree') return isTreeCrop(r);
  const pot = potOf(a);
  const need = potNeeds(r);
  if (pot && (!need || pot.diameterCm < need.diameterCm || pot.depthCm < need.depthCm)) return false;
  if (a.sunHours != null && r.site.sun !== 'shade-tolerant' && a.sunHours < r.site.sunHoursMin) return false;
  // A container is judged by the plant's own minimum pot (one plant to a pot): its row spacing is about neighbours.
  if (pot) return true;
  const h = halfSize(a);
  return r.space.spacingCm.inRow <= Math.max(h.x, h.y) * 2 + 1;
}

/** The first day from `from` it can go in, if that's within `withinWeeks`. */
export function startWithin(r: PlantRecord, c: Climate, from: ISODate, withinWeeks: number): ISODate | null {
  const w = weekOf(from);
  const next = nextPlantingWeek(r, c, w);
  if (next == null) return null;
  const wait = (next - Math.floor(w) + 52) % 52;
  if (wait > withinWeeks) return null;
  const year = yearOf(from) + (next < Math.floor(w) ? 1 : 0);
  const d = dateOfWeek(year, next);
  return toDay(d) < toDay(from) ? from : d;
}

/** Up to `max` crops for the spot, quickest first. */
export function nextCrops(catalogue: PlantRecord[], a: Area, c: Climate, from: ISODate, opts: { afterFamily?: string; withinWeeks?: number; max?: number } = {}): NextCrop[] {
  const within = opts.withinWeeks ?? 6;
  const out: NextCrop[] = [];
  for (const r of catalogue) {
    if (r.life.cycle === 'perennial' || r.kitchen.foodGroup == null) continue;
    if (opts.afterFamily && r.identity.family === opts.afterFamily) continue;
    if (!fitsArea(r, a) || !suitsClimate(r, c)) continue;
    const plantOn = startWithin(r, c, from, within);
    if (plantOn) out.push({ record: r, plantOn });
  }
  const easy = (r: PlantRecord) => (r.start.methods.find(m => m.method === r.start.beginnerMethod)?.beginnerFriendly ? 0 : 1);
  return out
    .sort((x, y) => toDay(x.plantOn) - toDay(y.plantOn) || easy(x.record) - easy(y.record) || x.record.harvest.daysToFirstPick - y.record.harvest.daysToFirstPick || x.record.id.localeCompare(y.record.id))
    .slice(0, opts.max ?? 3);
}
