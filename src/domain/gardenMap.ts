import { z } from 'zod';

import { type GardenInput, POTS, SILLS } from './garden';

/*
 * Gardens and areas (M1): a person's gardens, each a map of areas drawn to scale in centimetres. Pure.
 *
 * Coordinates: x grows east, y grows south (the screen's down), with north at the top of the map (northDeg rotates
 * the drawing later if a garden isn't square to the compass). An area's (x, y) is its CENTRE; it rotates about it.
 * Rectangles have widthCm (along x before rotation) and lengthCm (along y); circles have diameterCm.
 * Drawn shapes (the pen): a closed outline ('poly': a house, shed or path) or an open line ('line': a fence), with
 * `points` in the area's own frame (cm from its centre, before rotation). Their widthCm and lengthCm are the size of
 * the box around the points, so everything that works with boxes (fitting the view, resizing) works on them too.
 * Areas live in the garden document as a map keyed by id (studio LEARNINGS L-F2; docs/adr/0003-gardens-and-areas.md).
 */

export const AREA_KINDS = ['bed', 'plot', 'pot', 'box', 'bag', 'vertical', 'tree'] as const;
/** Things on the map that aren't for planting: drawn for context, and the house, fences, sheds and trees cast shade (shade.ts). */
export const CONTEXT_KINDS = ['house', 'fence', 'path', 'shed', 'existing tree', 'pot garden', 'property'] as const;
export type AreaKind = (typeof AREA_KINDS)[number] | (typeof CONTEXT_KINDS)[number];

export const GRID_CM = 10;
export const SNAP_EDGE_CM = 15;
export const ROTATE_STEP_DEG = 15;
export const MIN_SIDE_CM = 10;
export const MAX_SIDE_CM = 100_00; // 100 m
export const HISTORY_LIMIT = 50;
/** A drawn fence line is this thick (for hit testing and drawing). */
export const LINE_CM = 10;
/** The kinds the pen can draw: outlines for beds, plots, buildings and paths, a line for fences. */
export const PEN_KINDS: Partial<Record<AreaKind, 'poly' | 'line'>> = { bed: 'poly', plot: 'poly', house: 'poly', shed: 'poly', path: 'poly', fence: 'line', 'pot garden': 'poly', property: 'poly' };

const cm = z.number().min(MIN_SIDE_CM).max(MAX_SIDE_CM);
export const Area = z.object({
  id: z.string().regex(/^[a-z0-9-]{1,40}$/),
  kind: z.enum([...AREA_KINDS, ...CONTEXT_KINDS]),
  name: z.string().max(40).default(''),
  shape: z.enum(['rect', 'circle', 'poly', 'line']),
  /** The outline or line drawn with the pen ('poly' and 'line' only), in cm from the centre, before rotation. */
  points: z.array(z.object({ x: z.number(), y: z.number() })).min(2).max(100).optional(),
  widthCm: cm.optional(),
  lengthCm: cm.optional(),
  diameterCm: cm.optional(),
  /** Soil or mix depth (beds, pots, boxes). */
  depthCm: z.number().min(0).max(300).optional(),
  /** What a pot, box, bag or raised bed is made of (how it's drawn); a typical one for its kind when absent. */
  material: z.enum(['terracotta', 'plastic', 'glazed', 'concrete', 'fabric', 'timber', 'steel', 'brick', 'none']).optional(),
  x: z.number(),
  y: z.number(),
  rotation: z.number().min(-360).max(360).default(0),
  /** Hours of direct sun on a typical day in the growing season, as the person sees it. */
  sunHours: z.number().min(0).max(14).optional(),
  /** Height of a house, fence, shed or tree, for the shade it casts (shade.ts); a typical height when absent. */
  heightCm: z.number().min(0).max(3000).optional(),
  /** An existing tree that drops its leaves in winter, so it lets the winter sun through (shade.ts). */
  deciduous: z.boolean().optional(),
  notes: z.string().max(500).optional(),
}).refine(a => (a.shape === 'circle' ? a.diameterCm != null : a.widthCm != null && a.lengthCm != null), 'a rectangle needs width and length; a circle needs a diameter')
  .refine(a => (a.shape === 'poly' ? (a.points?.length ?? 0) >= 3 : a.shape === 'line' ? (a.points?.length ?? 0) >= 2 : true), 'an outline needs 3 points; a line needs 2');
export type Area = z.infer<typeof Area>;

/**
 * A picture of the plot (a site plan, a sketch, a satellite screenshot) lying under the map to trace over. The file is
 * in Cloud Storage at `path`; this says where it lies: its centre in map cm, its width in cm (its height follows from
 * the picture's own shape), how far it's turned, how see-through it is, and whether it's locked in place (planImage.ts).
 */
export const PlanImage = z.object({
  path: z.string().min(1).max(300),
  pxW: z.number().int().min(1).max(10_000),
  pxH: z.number().int().min(1).max(10_000),
  x: z.number(),
  y: z.number(),
  widthCm: z.number().min(10).max(1_000_00), // 1 km
  rotation: z.number().min(-360).max(360).default(0),
  opacity: z.number().min(0.1).max(1).default(0.5),
  locked: z.boolean().default(false),
});
export type PlanImage = z.infer<typeof PlanImage>;

/**
 * Where the garden is on Earth, for the aerial photo under the map (ADR 0012): the latitude and longitude that sit at
 * map point (x, y) cm, and how see-through the photo is. Owner-only, like the rest of the garden; the address it was
 * found from is never stored.
 */
export const Site = z.object({
  lat: z.number().min(-90).max(90),
  lon: z.number().min(-180).max(180),
  x: z.number(),
  y: z.number(),
  opacity: z.number().min(0.1).max(1).default(1),
  /** Show the photo under the map (it can be hidden without forgetting where the garden is). */
  shown: z.boolean().default(true),
});
export type Site = z.infer<typeof Site>;

/**
 * A place in the garden that isn't drawn (ADR 0017, G4): "front bed", "pots by the door". Plants can go in a place
 * without a map. Places live in the garden document beside the areas (a planting's areaId may name either), but they
 * have no shape, so nothing that works on the drawing sees them.
 */
export const Place = z.object({
  id: z.string().regex(/^place-[a-z0-9-]{1,34}$/),
  name: z.string().min(1).max(40),
  /** The plants here are in pots. */
  pots: z.boolean().optional(),
  sunHours: z.number().min(0).max(14).optional(),
  notes: z.string().max(200).optional(),
}).strict();
export type Place = z.infer<typeof Place>;

export const Garden = z.object({
  id: z.string().regex(/^[a-z0-9-]{1,40}$/),
  name: z.string().min(1).max(60),
  postcode: z.string().regex(/^(\d{4})?$/),
  /** Degrees the map's "up" is turned from true north (0 = north up). */
  northDeg: z.number().min(-180).max(180).default(0),
  areas: z.record(z.string(), Area).default({}),
  /** Places that aren't drawn (G4): plants can be added to one without a map. */
  places: z.record(z.string(), Place).optional(),
  /** A plan or photo of the plot to trace over (optional). */
  plan: PlanImage.optional(),
  /** Where it is, for the aerial photo (optional). */
  site: Site.optional(),
  /** The day the person confirmed the plan: sowing and planting jobs show from then (ADR 0013). */
  confirmedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});
export type Garden = z.infer<typeof Garden>;

export const isPlanting = (a: Area) => (AREA_KINDS as readonly string[]).includes(a.kind);
/** Somewhere food can grow: a planting area, or a pot garden (the space the plan fills with pots). */
export const isGrowSpace = (a: Area) => isPlanting(a) || a.kind === 'pot garden';

/* ---------- Geometry ---------- */

export interface Pt { x: number; y: number }
export interface Box { minX: number; minY: number; maxX: number; maxY: number }

const rad = (deg: number) => (deg * Math.PI) / 180;
export const halfSize = (a: Area): Pt => (a.shape === 'circle' ? { x: a.diameterCm! / 2, y: a.diameterCm! / 2 } : { x: a.widthCm! / 2, y: a.lengthCm! / 2 });

/** A point in the area's own frame (centre at 0, unrotated) to map coordinates. */
export function toMap(a: Area, p: Pt): Pt {
  const c = Math.cos(rad(a.rotation)), s = Math.sin(rad(a.rotation));
  return { x: a.x + p.x * c - p.y * s, y: a.y + p.x * s + p.y * c };
}
/** A map point into the area's own frame. */
export function toLocal(a: Area, p: Pt): Pt {
  const c = Math.cos(rad(a.rotation)), s = Math.sin(rad(a.rotation)), dx = p.x - a.x, dy = p.y - a.y;
  return { x: dx * c + dy * s, y: -dx * s + dy * c };
}

/** Corners of a rectangle (top-left, top-right, bottom-right, bottom-left) in map coordinates. */
export function corners(a: Area): Pt[] {
  const h = halfSize(a);
  return [{ x: -h.x, y: -h.y }, { x: h.x, y: -h.y }, { x: h.x, y: h.y }, { x: -h.x, y: h.y }].map(p => toMap(a, p));
}

/** A drawn shape's points ('poly' or 'line') in map coordinates; null for rectangles and circles. */
export const outline = (a: Area): Pt[] | null => (a.points && (a.shape === 'poly' || a.shape === 'line') ? a.points.map(p => toMap(a, p)) : null);
export const isDrawn = (a: Area) => a.shape === 'poly' || a.shape === 'line';

export function bounds(a: Area): Box {
  if (a.shape === 'circle') { const r = a.diameterCm! / 2; return { minX: a.x - r, minY: a.y - r, maxX: a.x + r, maxY: a.y + r }; }
  const o = outline(a), pad = a.shape === 'line' ? LINE_CM / 2 : 0;
  const cs = o ?? corners(a);
  if (o) return { minX: Math.min(...cs.map(p => p.x)) - pad, minY: Math.min(...cs.map(p => p.y)) - pad, maxX: Math.max(...cs.map(p => p.x)) + pad, maxY: Math.max(...cs.map(p => p.y)) + pad };
  return { minX: Math.min(...cs.map(p => p.x)), minY: Math.min(...cs.map(p => p.y)), maxX: Math.max(...cs.map(p => p.x)), maxY: Math.max(...cs.map(p => p.y)) };
}

/** Everything on the map, with a margin; a 5 × 5 m default when empty. */
export function gardenBounds(areas: Area[], marginCm = 100): Box {
  if (!areas.length) return { minX: 0, minY: 0, maxX: 500, maxY: 500 };
  const bs = areas.map(bounds);
  return {
    minX: Math.min(...bs.map(b => b.minX)) - marginCm, minY: Math.min(...bs.map(b => b.minY)) - marginCm,
    maxX: Math.max(...bs.map(b => b.maxX)) + marginCm, maxY: Math.max(...bs.map(b => b.maxY)) + marginCm,
  };
}

/** Area in square metres (a line: its length times its thickness). */
export const areaM2 = (a: Area) => {
  if (a.shape === 'circle') return Math.PI * (a.diameterCm! / 200) ** 2;
  if (a.shape === 'poly' && a.points) return Math.abs(a.points.reduce((s, p, i) => { const q = a.points![(i + 1) % a.points!.length]; return s + p.x * q.y - q.x * p.y; }, 0)) / 2 / 10_000;
  if (a.shape === 'line' && a.points) return (lineLength(a.points) / 100) * (LINE_CM / 100);
  return (a.widthCm! / 100) * (a.lengthCm! / 100);
};
/** The length of an open line through points (cm). */
export const lineLength = (pts: Pt[]) => pts.slice(1).reduce((s, p, i) => s + Math.hypot(p.x - pts[i].x, p.y - pts[i].y), 0);

/** Is a point inside a closed outline (even-odd rule)? */
export function insidePolygon(pts: Pt[], p: Pt): boolean {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i, i += 1) {
    const a = pts[i], b = pts[j];
    if ((a.y > p.y) !== (b.y > p.y) && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}
/** The distance from a point to the segment a–b. */
export function toSegment(p: Pt, a: Pt, b: Pt): number {
  const dx = b.x - a.x, dy = b.y - a.y, len2 = dx * dx + dy * dy;
  const t = len2 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2)) : 0;
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}
/** Do segments p1–p2 and q1–q2 cross (or touch)? */
export function segmentsCross(p1: Pt, p2: Pt, q1: Pt, q2: Pt): boolean {
  const o = (a: Pt, b: Pt, c: Pt) => Math.sign((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x));
  const d1 = o(q1, q2, p1), d2 = o(q1, q2, p2), d3 = o(p1, p2, q1), d4 = o(p1, p2, q2);
  if (d1 !== d2 && d3 !== d4) return true;
  return toSegment(p1, q1, q2) < 0.01 || toSegment(p2, q1, q2) < 0.01 || toSegment(q1, p1, p2) < 0.01 || toSegment(q2, p1, p2) < 0.01;
}

/* ---------- Overlap (separating axis theorem; circles against rectangles by nearest point) ---------- */

const project = (pts: Pt[], axis: Pt) => { const d = pts.map(p => p.x * axis.x + p.y * axis.y); return [Math.min(...d), Math.max(...d)]; };
/** Any area's edge as map points: a rectangle's corners, a circle as 24 points, a drawn shape's own points. */
export function edgeOf(a: Area): Pt[] {
  if (a.shape === 'circle') return Array.from({ length: 24 }, (_, i) => ({ x: a.x + Math.cos((i * Math.PI) / 12) * a.diameterCm! / 2, y: a.y + Math.sin((i * Math.PI) / 12) * a.diameterCm! / 2 }));
  return outline(a) ?? corners(a);
}
/** Two outlines overlap when their sides cross or one holds a corner of the other (works for L-shapes too). */
function outlinesOverlap(p: Pt[], q: Pt[]): boolean {
  const sides = (r: Pt[]) => r.map((x, i) => [x, r[(i + 1) % r.length]] as const);
  // Strict crossings only, so beds that just touch along an edge don't count.
  const crosses = (a1: Pt, a2: Pt, b1: Pt, b2: Pt) => {
    const o = (a: Pt, b: Pt, c: Pt) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
    const d1 = o(b1, b2, a1), d2 = o(b1, b2, a2), d3 = o(a1, a2, b1), d4 = o(a1, a2, b2);
    return d1 * d2 < -0.01 && d3 * d4 < -0.01;
  };
  if (sides(p).some(([a1, a2]) => sides(q).some(([b1, b2]) => crosses(a1, a2, b1, b2)))) return true;
  const mid = (r: Pt[]) => ({ x: r.reduce((s, x) => s + x.x, 0) / r.length, y: r.reduce((s, x) => s + x.y, 0) / r.length });
  const deepIn = (r: Pt[], hull: Pt[]) => r.some(x => insidePolygon(hull, x) && hull.every((h, i) => toSegment(x, h, hull[(i + 1) % hull.length]) > 0.01));
  return deepIn(p, q) || deepIn(q, p) || (insidePolygon(q, mid(p)) && insidePolygon(p, mid(q)));
}

export function overlaps(a: Area, b: Area): boolean {
  if (a.shape === 'poly' || b.shape === 'poly') return outlinesOverlap(edgeOf(a), edgeOf(b));
  if (a.shape === 'circle' && b.shape === 'circle') return Math.hypot(a.x - b.x, a.y - b.y) < (a.diameterCm! + b.diameterCm!) / 2 - 0.01;
  if (a.shape === 'circle' || b.shape === 'circle') {
    const [c, r] = a.shape === 'circle' ? [a, b] : [b, a];
    const local = toLocal(r, c), h = halfSize(r);
    const nx = Math.max(-h.x, Math.min(h.x, local.x)), ny = Math.max(-h.y, Math.min(h.y, local.y));
    return Math.hypot(local.x - nx, local.y - ny) < c.diameterCm! / 2 - 0.01;
  }
  const pa = corners(a), pb = corners(b);
  for (const poly of [pa, pb]) {
    for (let i = 0; i < 4; i += 1) {
      const e = { x: poly[(i + 1) % 4].x - poly[i].x, y: poly[(i + 1) % 4].y - poly[i].y };
      const axis = { x: -e.y, y: e.x }, len = Math.hypot(axis.x, axis.y) || 1;
      const n = { x: axis.x / len, y: axis.y / len };
      const [a0, a1] = project(pa, n), [b0, b1] = project(pb, n);
      if (a1 <= b0 + 0.01 || b1 <= a0 + 0.01) return false;
    }
  }
  return true;
}

/** Pairs of planting areas that overlap (context shapes like paths may sit under things). */
export function overlapping(areas: Area[]): [string, string][] {
  const out: [string, string][] = [];
  const ps = areas.filter(isPlanting);
  ps.forEach((a, i) => ps.slice(i + 1).forEach(b => { if (overlaps(a, b)) out.push([a.id, b.id]); }));
  return out;
}

/* ---------- Editing: move, resize, rotate, with snapping ---------- */

export const snap = (v: number, step = GRID_CM) => Math.round(v / step) * step;

/**
 * What snaps (step 3 of the overlay plan): the 10 cm grid, other areas' edges and corners, and the pen's right angles.
 * All on by default; the person can switch each off, or hold Ctrl for one free move.
 */
export interface Snaps { grid: boolean; edges: boolean; square: boolean }
export const SNAP_ALL: Snaps = { grid: true, edges: true, square: true };
export const SNAP_NONE: Snaps = { grid: false, edges: false, square: false };
const gridOr = (v: number, on: boolean) => (on ? snap(v) : Math.round(v));

/**
 * Move an area by (dx, dy) cm. Its box edges snap to other areas' edges within SNAP_EDGE_CM (so beds line up), and
 * otherwise its centre snaps to the 10 cm grid.
 */
export function moveArea(a: Area, dx: number, dy: number, others: Area[], snaps: Snaps = SNAP_ALL): Area {
  const moved = { ...a, x: a.x + dx, y: a.y + dy };
  const b = bounds(moved);
  const best = (mine: number[], theirs: number[]) => {
    let d: number | null = null;
    for (const m of mine) for (const t of theirs) { const diff = t - m; if (Math.abs(diff) <= SNAP_EDGE_CM && (d == null || Math.abs(diff) < Math.abs(d))) d = diff; }
    return d;
  };
  const ob = snaps.edges ? others.filter(o => o.id !== a.id).map(bounds) : [];
  const sx = best([b.minX, b.maxX], ob.flatMap(o => [o.minX, o.maxX]));
  const sy = best([b.minY, b.maxY], ob.flatMap(o => [o.minY, o.maxY]));
  return { ...moved, x: sx != null ? moved.x + sx : gridOr(moved.x, snaps.grid), y: sy != null ? moved.y + sy : gridOr(moved.y, snaps.grid) };
}

export type Handle = 'nw' | 'ne' | 'se' | 'sw';
const SIGN: Record<Handle, Pt> = { nw: { x: -1, y: -1 }, ne: { x: 1, y: -1 }, se: { x: 1, y: 1 }, sw: { x: -1, y: 1 } };

/**
 * Drag a corner handle by (dx, dy) cm on the map: the opposite corner stays where it is, sizes snap to 10 cm and never
 * go below MIN_SIDE_CM. Circles keep their centre and change diameter.
 */
export function resizeArea(a: Area, handle: Handle, dx: number, dy: number, grid = true): Area {
  const c = Math.cos(rad(a.rotation)), s = Math.sin(rad(a.rotation));
  const lx = dx * c + dy * s, ly = -dx * s + dy * c; // the drag in the area's own frame
  const sg = SIGN[handle];
  if (a.shape === 'circle') {
    const grow = (sg.x * lx + sg.y * ly) / Math.SQRT2;
    return { ...a, diameterCm: clamp(gridOr(a.diameterCm! + grow * 2, grid)) };
  }
  const w = clamp(gridOr(a.widthCm! + sg.x * lx, grid)), l = clamp(gridOr(a.lengthCm! + sg.y * ly, grid));
  // Keep the opposite corner fixed: move the centre by half the growth, along the area's own axes.
  const gx = ((w - a.widthCm!) / 2) * sg.x, gy = ((l - a.lengthCm!) / 2) * sg.y;
  return scalePoints(a, { ...a, widthCm: w, lengthCm: l, x: a.x + gx * c - gy * s, y: a.y + gx * s + gy * c });
}
/** A drawn shape stretched to its new box: its points scale with the width and length. */
function scalePoints(before: Area, after: Area): Area {
  if (!before.points) return after;
  const kx = after.widthCm! / before.widthCm!, ky = after.lengthCm! / before.lengthCm!;
  return { ...after, points: before.points.map(p => ({ x: Math.round(p.x * kx), y: Math.round(p.y * ky) })) };
}
const clamp = (v: number) => Math.min(MAX_SIDE_CM, Math.max(MIN_SIDE_CM, v));

/** Turn an area to face a map point (from its centre), snapping to 15° steps; 0° when the handle is straight up. */
export function rotateTowards(a: Area, p: Pt, free = false): Area {
  const deg = (Math.atan2(p.y - a.y, p.x - a.x) * 180) / Math.PI + 90;
  const r = free ? deg : Math.round(deg / ROTATE_STEP_DEG) * ROTATE_STEP_DEG;
  return { ...a, rotation: ((((r + 180) % 360) + 360) % 360) - 180 };
}

/** Exact sizes typed into the size sheet (cm), rounded to whole centimetres and kept in range. */
export function setSize(a: Area, size: { widthCm?: number; lengthCm?: number; diameterCm?: number }): Area {
  const fix = (v: number | undefined, keep: number | undefined) => (v != null && Number.isFinite(v) ? Math.min(MAX_SIDE_CM, Math.max(MIN_SIDE_CM, Math.round(v))) : keep);
  return scalePoints(a, { ...a, widthCm: fix(size.widthCm, a.widthCm), lengthCm: fix(size.lengthCm, a.lengthCm), diameterCm: fix(size.diameterCm, a.diameterCm) });
}

/* ---------- New areas ---------- */

/** Sensible starting sizes, so "Add a pot" gives something real to adjust. */
export const PRESETS: Record<AreaKind, Pick<Area, 'shape' | 'widthCm' | 'lengthCm' | 'diameterCm' | 'depthCm'>> = {
  bed: { shape: 'rect', widthCm: 240, lengthCm: 120, depthCm: 30 },
  plot: { shape: 'rect', widthCm: 400, lengthCm: 300 },
  pot: { shape: 'circle', diameterCm: 40, depthCm: 35 },
  box: { shape: 'rect', widthCm: 90, lengthCm: 20, depthCm: 18 },
  bag: { shape: 'circle', diameterCm: 45, depthCm: 35 },
  vertical: { shape: 'rect', widthCm: 120, lengthCm: 20 },
  tree: { shape: 'circle', diameterCm: 300 },
  house: { shape: 'rect', widthCm: 1000, lengthCm: 300 },
  fence: { shape: 'rect', widthCm: 600, lengthCm: 10 },
  path: { shape: 'rect', widthCm: 300, lengthCm: 90 },
  shed: { shape: 'rect', widthCm: 240, lengthCm: 180 },
  'existing tree': { shape: 'circle', diameterCm: 400 },
  // A zone for pots (a balcony, a back step, paving): Fill my garden packs pots into it (pots.ts).
  'pot garden': { shape: 'rect', widthCm: 300, lengthCm: 120 },
  // Your block of land: drawn as lawn, under everything else (the pen draws its real outline).
  property: { shape: 'rect', widthCm: 1500, lengthCm: 3000 },
};
export const KIND_WORD: Record<AreaKind, string> = {
  bed: 'Raised bed', plot: 'Garden plot', pot: 'Pot', box: 'Window box', bag: 'Grow bag', vertical: 'Trellis or wall',
  tree: 'Fruit tree', house: 'House', fence: 'Fence', path: 'Path', shed: 'Shed', 'existing tree': 'Existing tree', 'pot garden': 'Pot garden', property: 'Your property',
};

/** A new id that isn't taken. */
export function newId(prefix: string, taken: string[]): string {
  let n = taken.length + 1;
  while (taken.includes(`${prefix}-${n}`)) n += 1;
  return `${prefix}-${n}`;
}

/** A new area of a kind, placed at a free spot near `at` (moved east until it doesn't overlap a planting area). */
export function newArea(kind: AreaKind, at: Pt, existing: Area[]): Area {
  const id = newId(kind.replace(/\s+/g, '-'), existing.map(a => a.id));
  let a: Area = { id, kind, name: '', rotation: 0, x: snap(at.x), y: snap(at.y), ...PRESETS[kind] };
  const blockers = existing.filter(isPlanting);
  for (let i = 0; i < 40 && isPlanting(a) && blockers.some(b => overlaps(a, b)); i += 1) {
    a = { ...a, x: a.x + bounds(a).maxX - bounds(a).minX + GRID_CM * 2 };
  }
  return a;
}

/** Quick start (ADR 0016): the most beds made in one go, and the path left between them. */
export const QUICK_BEDS_MAX = 12;
export const QUICK_PATH_CM = 60;

/**
 * A row of equal beds in one go, for someone who'd rather say "four beds, 1.2 by 2.4 m" than draw them. They run
 * west to east with a path between, long sides north to south (so the row gets even sun), east of anything already
 * in the garden. Sizes are snapped to the grid; names carry on from the beds already there.
 */
export function quickBeds(count: number, widthCm: number, lengthCm: number, existing: Area[]): Area[] {
  const n = Math.max(0, Math.min(QUICK_BEDS_MAX, Math.floor(count)));
  const side = (v: number) => Math.max(MIN_SIDE_CM, Math.min(1000, snap(v)));
  const w = side(Math.min(widthCm, lengthCm)), l = side(Math.max(widthCm, lengthCm));
  const there = existing.filter(isPlanting).map(bounds);
  const left = there.length ? snap(Math.max(...there.map(b => b.maxX)) + QUICK_PATH_CM) : 0;
  const top = there.length ? snap(Math.min(...there.map(b => b.minY))) : 0;
  const beds = existing.filter(a => a.kind === 'bed').length;
  const out: Area[] = [];
  for (let k = 0; k < n; k += 1) {
    const id = newId('bed', [...existing, ...out].map(a => a.id));
    out.push({ id, kind: 'bed', name: `Bed ${beds + k + 1}`, shape: 'rect', widthCm: w, lengthCm: l, depthCm: PRESETS.bed.depthCm, x: left + k * (w + QUICK_PATH_CM) + w / 2, y: top + l / 2, rotation: 0 });
  }
  return out;
}

/* ---------- Using an area for the plan's bed layout (until M2 puts plants straight into areas) ---------- */

/** The bed-layout input for an area: beds and plots in exact 30 cm squares, pots and boxes by size. */
export function layoutInputFor(a: Area): GardenInput {
  const SQ = 30;
  if (a.kind === 'box') {
    const sill = SILLS.reduce((best, s) => (Math.abs(s - (a.widthCm ?? 90)) < Math.abs(best - (a.widthCm ?? 90)) ? s : best), SILLS[0]);
    return { kind: 'sill', size: 0, sill, pot: 30, pots: 1 };
  }
  if (a.shape === 'circle' && a.kind !== 'tree') {
    const pot = POTS.reduce((best, p) => (Math.abs(p - a.diameterCm!) < Math.abs(best - a.diameterCm!) ? p : best), POTS[0]);
    return { kind: 'pots', size: 0, sill: 90, pot, pots: 1 };
  }
  const w = a.shape === 'circle' ? a.diameterCm! : a.widthCm!, l = a.shape === 'circle' ? a.diameterCm! : a.lengthCm!;
  return { kind: a.kind === 'plot' ? 'plot' : 'bed', size: 0, sill: 90, pot: 30, pots: 1, rows: Math.max(1, Math.round(l / SQ)), cols: Math.max(1, Math.round(w / SQ)) };
}

/* ---------- Moving a D1 plan into a garden ---------- */

/** The first garden, built from an old plans/main: its postcode, and its one bed, pots or window box as real areas. */
export function gardenFromPlan(plan: { name?: string; postcode?: string; garden?: GardenInput }): Garden {
  const g = plan.garden;
  const areas: Area[] = [];
  const place = (kind: AreaKind, size: Partial<Area>) => {
    const a = newArea(kind, { x: 150, y: 150 }, areas);
    areas.push({ ...a, ...size } as Area);
  };
  if (g?.kind === 'pots') {
    for (let i = 0; i < Math.max(1, g.pots); i += 1) place('pot', { diameterCm: g.pot, depthCm: Math.round(g.pot * 0.85) });
  } else if (g?.kind === 'sill') {
    place('box', { widthCm: g.sill, lengthCm: 20 });
  } else if (g) {
    const SIZES = { bed: [[2, 4], [4, 4], [3, 6], [4, 8], [4, 12], [4, 16]], plot: [[8, 8], [8, 12], [10, 12], [10, 16], [12, 16], [12, 20], [15, 20], [16, 25], [20, 25]] } as const;
    const list = SIZES[g.kind === 'plot' ? 'plot' : 'bed'];
    const [rows, cols] = list[Math.max(0, Math.min(list.length - 1, g.size))];
    place(g.kind === 'plot' ? 'plot' : 'bed', { widthCm: cols * 30, lengthCm: rows * 30 });
  }
  return Garden.parse({
    id: 'garden-1', name: plan.name && plan.name !== 'My garden' ? plan.name : 'My garden', postcode: plan.postcode ?? '', northDeg: 0,
    areas: Object.fromEntries(areas.map(a => [a.id, a])),
  });
}

/* ---------- Undo and redo ---------- */

export interface History<T> { past: T[]; present: T; future: T[] }
export const historyOf = <T,>(present: T): History<T> => ({ past: [], present, future: [] });
export function commit<T>(h: History<T>, next: T): History<T> {
  if (next === h.present) return h;
  return { past: [...h.past, h.present].slice(-HISTORY_LIMIT), present: next, future: [] };
}
export const undo = <T,>(h: History<T>): History<T> => (h.past.length ? { past: h.past.slice(0, -1), present: h.past[h.past.length - 1], future: [h.present, ...h.future] } : h);
export const redo = <T,>(h: History<T>): History<T> => (h.future.length ? { past: [...h.past, h.present], present: h.future[0], future: h.future.slice(1) } : h);

/* ---------- Hit testing ---------- */

/** Is a map point inside the area (rotated rectangles, circles, drawn outlines, and within reach of a drawn line)? */
export function contains(a: Area, p: Pt, lineSlackCm = 0): boolean {
  const l = toLocal(a, p), h = halfSize(a);
  if (a.shape === 'poly' && a.points) return insidePolygon(a.points, l);
  if (a.shape === 'line' && a.points) return a.points.slice(1).some((q, i) => toSegment(l, a.points![i], q) <= Math.max(LINE_CM / 2, lineSlackCm));
  return a.shape === 'circle' ? Math.hypot(l.x, l.y) <= h.x : Math.abs(l.x) <= h.x && Math.abs(l.y) <= h.y;
}

/**
 * The area under a map point, as the person sees it (a thin fence line counts from `lineSlackCm` away, so a finger
 * can find it): the selected one first, then planting areas over context shapes
 * (a bed on a path), then smaller over larger (a pot on a bed). Null for bare ground.
 */
export function areaAt(areas: Area[], p: Pt, selectedId?: string | null, lineSlackCm = 0): Area | null {
  const hits = areas.filter(a => contains(a, p, lineSlackCm));
  if (!hits.length) return null;
  return hits.sort((a, b) =>
    // The property is the ground everything sits on: anything on top of it is picked first, even while it's selected.
    Number(a.kind === 'property') - Number(b.kind === 'property') ||
    Number(b.id === selectedId) - Number(a.id === selectedId) ||
    Number(isPlanting(b)) - Number(isPlanting(a)) ||
    areaM2(a) - areaM2(b))[0];
}

/* ---------- What containers and beds are made of (drawing only) ---------- */
export type Material = NonNullable<Area['material']>;
/** The materials offered for each kind, the typical one first. 'none' is a bed dug into the ground (no edge). */
export const MATERIALS: Partial<Record<AreaKind, Material[]>> = {
  pot: ['terracotta', 'plastic', 'glazed', 'concrete', 'fabric'],
  bag: ['fabric', 'plastic'],
  box: ['timber', 'plastic', 'terracotta', 'steel'],
  bed: ['timber', 'steel', 'brick', 'none'],
};
export const MATERIAL_WORD: Record<Material, string> = {
  terracotta: 'Terracotta', plastic: 'Plastic', glazed: 'Glazed', concrete: 'Concrete', fabric: 'Fabric',
  timber: 'Timber', steel: 'Steel', brick: 'Brick or stone', none: 'In the ground',
};
/** What an area is made of: its own choice, else the typical one for its kind; null for areas without one. */
export function materialOf(a: Area): Material | null {
  const options = MATERIALS[a.kind];
  if (!options) return null;
  return a.material && options.includes(a.material) ? a.material : options[0];
}
