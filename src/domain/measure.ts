import { type Area, type Pt, bounds } from './gardenMap';

/*
 * Measuring on the map (step 3 of the overlay plan). Pure, in map cm.
 *
 * Distance lines: while an area is dragged or sized, the clear gap from each side of its box to the nearest thing on
 * that side (left, right, up, down), where the two boxes face each other. That's the path between two beds, or how far
 * a bed sits from the fence. Boxes are the areas' bounding boxes, so a turned area measures from its outer corners.
 */
export interface Gap { from: Pt; to: Pt; cm: number }

/** Gaps no wider than this (cm) are shown: beyond 10 m a distance line isn't helping place anything. */
export const GAP_MAX_CM = 1000;

export function gaps(a: Area, others: Area[], maxCm = GAP_MAX_CM): Gap[] {
  const b = bounds(a);
  const out: Gap[] = [];
  const near = { left: null as Gap | null, right: null as Gap | null, up: null as Gap | null, down: null as Gap | null };
  const keep = (k: keyof typeof near, g: Gap) => { if (g.cm > 0 && g.cm <= maxCm && (!near[k] || g.cm < near[k]!.cm)) near[k] = g; };
  for (const o of others) {
    if (o.id === a.id) continue;
    const c = bounds(o);
    const y0 = Math.max(b.minY, c.minY), y1 = Math.min(b.maxY, c.maxY);
    if (y0 < y1) {
      const y = (y0 + y1) / 2;
      if (c.minX >= b.maxX) keep('right', { from: { x: b.maxX, y }, to: { x: c.minX, y }, cm: c.minX - b.maxX });
      if (c.maxX <= b.minX) keep('left', { from: { x: b.minX, y }, to: { x: c.maxX, y }, cm: b.minX - c.maxX });
    }
    const x0 = Math.max(b.minX, c.minX), x1 = Math.min(b.maxX, c.maxX);
    if (x0 < x1) {
      const x = (x0 + x1) / 2;
      if (c.minY >= b.maxY) keep('down', { from: { x, y: b.maxY }, to: { x, y: c.minY }, cm: c.minY - b.maxY });
      if (c.maxY <= b.minY) keep('up', { from: { x, y: b.minY }, to: { x, y: c.maxY }, cm: b.minY - c.maxY });
    }
  }
  for (const g of Object.values(near)) if (g) out.push({ ...g, cm: Math.round(g.cm) });
  return out;
}

/** A ruler measurement: from one point to another. */
export const distance = (a: Pt, b: Pt) => Math.hypot(b.x - a.x, b.y - a.y);
