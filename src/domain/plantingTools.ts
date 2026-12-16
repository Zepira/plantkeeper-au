import type { ISODate } from './dates';
import { type Area, type Pt, halfSize } from './gardenMap';
import {
  type Footprint, type Planting, defaultPatch, footprints, gapBetween, growsAsPatch, inGround, insideArea, newPlantingId, overlapsInTime,
  placeAt, sizeOf, spacingOf,
} from './plantings';
import type { PlantRecord } from './schema';
import type { Climate } from './types';

/*
 * Planting tools in a bed (U2, UX-PLAN §5d). Pure.
 *
 * - rowOf: points along a line dragged across a bed, a plant's spacing apart (a patch's width apart for small crops).
 * - fillPoints: a grid at the plant's spacing over the whole bed, skipping room taken by what's growing at the same time.
 * - plantAll: those points as plantings (one planting of single plants, or a patch at each point).
 * - closeness: how a plant being dragged sits against its neighbours: clear, tight (amber) or clashing (red), shown
 *   before it's let go.
 * - alignTo: a dragged point pulled into line with other plants' centres nearby, and the guide lines to draw.
 */

/** Where a small crop's patches or a crop's plants go along a line, `step` cm apart, inside the bed. */
export function rowOf(r: PlantRecord, a: Area, from: Pt, to: Pt): Pt[] {
  const step = growsAsPatch(r) ? defaultPatch(r, a).w : spacingOf(r);
  const len = Math.hypot(to.x - from.x, to.y - from.y);
  const n = Math.max(1, Math.floor(len / step) + 1);
  const ux = len ? (to.x - from.x) / len : 0, uy = len ? (to.y - from.y) / len : 0;
  const inset = growsAsPatch(r) ? step / 2 : spacingOf(r) / 2;
  return Array.from({ length: n }, (_, k) => ({ x: from.x + ux * step * k, y: from.y + uy * step * k })).filter(p => insideArea(a, p, inset * 0.9));
}

/** What's in the bed at the same time as a new planting on `on`, as footprints. */
function busy(a: Area, r: PlantRecord, plantings: Planting[], records: Record<string, PlantRecord>, climate: Climate, on: ISODate): Footprint[] {
  const probe: Planting = { id: 'probe', areaId: a.id, plantId: r.id, method: r.start.beginnerMethod, plantedOn: on, count: 1, spots: [{ x: 0, y: 0, pinned: false }] };
  const when = inGround(probe, r, climate);
  return plantings.filter(p => p.areaId === a.id && records[p.plantId] && overlapsInTime(when, inGround(p, records[p.plantId], climate)))
    .flatMap(p => footprints(p, records[p.plantId]));
}

/** A grid over the bed at the plant's spacing (or patch size), clear of what's growing then. */
export function fillPoints(r: PlantRecord, a: Area, plantings: Planting[], records: Record<string, PlantRecord>, climate: Climate, on: ISODate): Pt[] {
  const patch = growsAsPatch(r) ? defaultPatch(r, a) : null;
  const step = patch ? patch.w : spacingOf(r);
  const half = halfSize(a), inset = step / 2;
  const taken = busy(a, r, plantings, records, climate, on);
  const out: Pt[] = [];
  for (let y = -half.y + inset; y <= half.y - inset + 0.01; y += step) {
    for (let x = -half.x + inset; x <= half.x - inset + 0.01; x += step) {
      const p = { x: Math.round(x), y: Math.round(y) };
      if (!insideArea(a, p, inset * 0.9)) continue;
      const f: Footprint = patch ? { kind: 'rect', x: p.x, y: p.y, w: patch.w, h: patch.h } : { kind: 'circle', x: p.x, y: p.y, r: spacingOf(r) / 2 };
      if (taken.some(t => gapBetween(f, t) < -1)) continue;
      out.push(p);
    }
  }
  return out;
}

/** Plantings for points: single plants as one planting with a spot each, small crops as a patch at each point. */
export function plantAll(r: PlantRecord, a: Area, points: Pt[], on: ISODate, taken: string[]): Planting[] {
  if (!points.length) return [];
  if (growsAsPatch(r)) {
    const ids = [...taken];
    return points.map(p => { const pl = placeAt(r, a, p, on, ids); ids.push(pl.id); return pl; });
  }
  return [{
    id: newPlantingId(r.id, taken), areaId: a.id, plantId: r.id, method: r.start.beginnerMethod, plantedOn: on,
    spots: points.map(p => ({ x: p.x, y: p.y, pinned: false })), count: points.length,
  }];
}

export type Closeness = 'clear' | 'tight' | 'clash';

/**
 * How a footprint sits against others: clear (no overlap), tight (the spacing circles overlap by up to a quarter of
 * the plant's size: crowded but workable) or clash (more than that, or outside the bed).
 */
export function closeness(f: Footprint, others: Footprint[], a: Area): Closeness {
  if (!insideArea(a, { x: f.x, y: f.y })) return 'clash';
  const worst = Math.min(Infinity, ...others.map(o => gapBetween(f, o)));
  if (worst >= -0.5) return 'clear';
  return -worst <= sizeOf(f) / 2 ? 'tight' : 'clash';
}

/** Pull a point into line (x or y) with another plant's centre within `tol` cm; the lines to draw as guides. */
export function alignTo(p: Pt, centres: Pt[], tol: number): { at: Pt; guides: { x?: number; y?: number } } {
  let bx: number | undefined, by: number | undefined, dx = tol, dy = tol;
  for (const c of centres) {
    if (Math.abs(c.x - p.x) <= dx) { dx = Math.abs(c.x - p.x); bx = c.x; }
    if (Math.abs(c.y - p.y) <= dy) { dy = Math.abs(c.y - p.y); by = c.y; }
  }
  return { at: { x: bx ?? p.x, y: by ?? p.y }, guides: { ...(bx != null ? { x: bx } : {}), ...(by != null ? { y: by } : {}) } };
}
