import { z } from 'zod';

import { lifeOf } from './care';
import { type ISODate, addDays, isDate, toDay } from './dates';
import { type Area, type Garden, type Pt, halfSize, insidePolygon, isPlanting, toSegment } from './gardenMap';
import { type PlantRecord, StartMethodId } from './schema';
import type { Climate } from './types';

/*
 * Plants in areas (M2, PLAN §4): users/{uid}/gardens/{gardenId}/plantings/{plantingId}. Pure.
 *
 * A planting is one crop in one area with one planting date: either single plants, each at its own spot, or a
 * patch (a rectangle sown thickly, for small crops such as carrots and radishes). Positions are in centimetres in the
 * area's own frame (centre at 0, unrotated, y along the area's length), so moving or turning a bed moves its plants.
 *
 * Each plant takes a spacing circle as wide as its in-row spacing: two plants at that spacing just touch.
 */

const ID = /^[a-z0-9-]{1,60}$/;
export const Spot = z.object({ x: z.number(), y: z.number(), pinned: z.boolean().default(false) });
export type Spot = z.infer<typeof Spot>;
export const Patch = z.object({
  x: z.number(), y: z.number(),
  w: z.number().min(5).max(10_000), h: z.number().min(5).max(10_000),
  pinned: z.boolean().default(false),
});
export type Patch = z.infer<typeof Patch>;

export const Planting = z.object({
  id: z.string().regex(ID),
  areaId: z.string().regex(/^[a-z0-9-]{1,40}$/),
  plantId: z.string().min(1).max(80),
  method: StartMethodId,
  /** When it goes into the ground or its pot (for direct seed, the sowing day). */
  plantedOn: z.string().refine(isDate, 'a date'),
  /** When seed goes into punnets (punnet seed); defaults to the record's weeks before plantedOn. */
  sownOn: z.string().refine(isDate, 'a date').optional(),
  /** Single plants, each at its own spot. */
  spots: z.array(Spot).max(200).optional(),
  /** Or a patch with this many plants in it. */
  patch: Patch.optional(),
  count: z.number().int().min(1).max(2000),
  /** Pulled out early (or finished) on this day; otherwise its life runs as the plant data says. */
  removedOn: z.string().refine(isDate, 'a date').optional(),
  /** Batches of one crop planted a few weeks apart share a succession id. */
  succession: z.string().max(60).optional(),
  /** Ticked by the person once it's actually in the ground or its pot (ADR 0013); until then it's planned. */
  planted: z.boolean().optional(),
  /** How tall it is now, cm, when the person has said (care jobs with a size gate wait for it; ADR 0017). */
  heightCm: z.number().min(1).max(5000).optional(),
  /** plantedOn is a rough guess from its age ("about 3 years old"), not a day they remember (G4). */
  about: z.boolean().optional(),
  /** The day they added a plant they already had (G5): no jobs from before it, as they weren't here to do them. */
  addedOn: z.string().refine(isDate, 'a date').optional(),
}).refine(p => (p.spots ? !p.patch && p.spots.length === p.count : !!p.patch), 'single plants (spots, one per plant) or a patch');
export type Planting = z.infer<typeof Planting>;

/* ---------- Footprints ---------- */

export type Footprint =
  | { kind: 'circle'; x: number; y: number; r: number }
  | { kind: 'rect'; x: number; y: number; w: number; h: number };

/** A plant's spacing circle diameter, cm. */
export const spacingOf = (r: PlantRecord) => r.space.spacingCm.inRow;
/** Trees: what a fruit tree spot on the map is for (fruit trees, other trees, and tree bush foods such as lemon myrtle). */
export const isTreeCrop = (r: PlantRecord) => r.identity.kind === 'fruit tree' || (r.identity.kind as string) === 'tree' || (r.identity.kind === 'bush food' && r.space.heightCm[1] >= 300);

/** Deepest pot we ask for, cm: deeper roots than this still grow in a pot this deep (it's watered), just less well. */
export const POT_DEPTH_MAX = 45;
/**
 * The smallest pot a plant should go in, one plant to a pot: its own minimum (plant data), at least as deep as its
 * roots go (up to POT_DEPTH_MAX) and, for vegetables and herbs, at least as wide as the plant grows (the smaller of
 * its row spacing and its spread). Trees and shrubs keep their pot minimum: a pot keeps them smaller than in the ground.
 */
export function potNeeds(r: PlantRecord): { diameterCm: number; depthCm: number } | null {
  const p = r.space.pot;
  if (!p) return null;
  const crop = r.identity.kind === 'vegetable' || r.identity.kind === 'herb';
  const wide = crop ? Math.min(r.space.spacingCm.inRow, r.space.spreadCm[0]) : 0;
  return { diameterCm: Math.max(p.minDiameterCm, wide), depthCm: Math.max(p.minDepthCm, Math.min(POT_DEPTH_MAX, r.space.rootDepthCm)) };
}

/** A plant's mature height, cm (the middle of its range). */
export const heightOf = (r: PlantRecord) => (r.space.heightCm[0] + r.space.heightCm[1]) / 2;
/** Small crops are sown as a patch rather than placed one by one. */
export const growsAsPatch = (r: PlantRecord) => (r.space.perSquare ?? 1) >= 4;
/** Plants a 30 cm square holds, as a patch. */
export const perSquareOf = (r: PlantRecord) => r.space.perSquare ?? Math.max(1, Math.floor((30 / spacingOf(r)) ** 2));
/** How many plants a patch of this size holds. */
export const patchHolds = (r: PlantRecord, w: number, h: number) => Math.max(1, Math.floor(perSquareOf(r) * (w * h) / 900));

export function footprints(p: Planting, r: PlantRecord): Footprint[] {
  if (p.patch) return [{ kind: 'rect', x: p.patch.x, y: p.patch.y, w: p.patch.w, h: p.patch.h }];
  const radius = spacingOf(r) / 2;
  return (p.spots ?? []).map(s => ({ kind: 'circle', x: s.x, y: s.y, r: radius }));
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** The clear distance between two footprints, cm: negative when they overlap (by about that much). */
export function gapBetween(a: Footprint, b: Footprint): number {
  if (a.kind === 'circle' && b.kind === 'circle') return Math.hypot(a.x - b.x, a.y - b.y) - a.r - b.r;
  if (a.kind === 'rect' && b.kind === 'rect') {
    const gx = Math.abs(a.x - b.x) - (a.w + b.w) / 2, gy = Math.abs(a.y - b.y) - (a.h + b.h) / 2;
    return gx > 0 && gy > 0 ? Math.hypot(gx, gy) : Math.max(gx, gy);
  }
  const c = (a.kind === 'circle' ? a : b) as Extract<Footprint, { kind: 'circle' }>;
  const rc = (a.kind === 'rect' ? a : b) as Extract<Footprint, { kind: 'rect' }>;
  const nx = clamp(c.x, rc.x - rc.w / 2, rc.x + rc.w / 2), ny = clamp(c.y, rc.y - rc.h / 2, rc.y + rc.h / 2);
  const d = Math.hypot(c.x - nx, c.y - ny);
  if (d > 0) return d - c.r;
  // The centre is inside the rectangle: overlap by the radius plus how deep it sits.
  const depth = Math.min(c.x - (rc.x - rc.w / 2), rc.x + rc.w / 2 - c.x, c.y - (rc.y - rc.h / 2), rc.y + rc.h / 2 - c.y);
  return -(c.r + depth);
}

/** The footprint's own size, for judging how bad an overlap is: its radius, or half its shorter side. */
export const sizeOf = (f: Footprint) => (f.kind === 'circle' ? f.r : Math.min(f.w, f.h) / 2);

/** Is a point (area frame) inside the area, kept `inset` cm from its edge? */
export function insideArea(a: Area, p: Pt, inset = 0): boolean {
  const h = halfSize(a);
  if (a.shape === 'poly' && a.points) {
    // An odd-shaped bed: inside its outline, and at least `inset` from every side.
    const pts = a.points;
    return insidePolygon(pts, p) && (inset <= 0 || pts.every((q, i) => toSegment(p, q, pts[(i + 1) % pts.length]) >= inset));
  }
  if (a.shape === 'circle') return Math.hypot(p.x, p.y) <= Math.max(0, h.x - inset);
  return Math.abs(p.x) <= Math.max(0, h.x - inset) && Math.abs(p.y) <= Math.max(0, h.y - inset);
}

/** Is the whole footprint inside the area (for patches: all four corners)? */
export function footprintInside(a: Area, f: Footprint): boolean {
  if (f.kind === 'circle') return insideArea(a, f, a.shape === 'poly' ? f.r : 0);
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => ({ x: f.x + (sx * f.w) / 2, y: f.y + (sy * f.h) / 2 }));
  if (!corners.every(c => insideArea(a, c, -0.01))) return false;
  // An odd-shaped bed's inner corner mustn't poke into the patch (the notch of an L).
  if (a.shape === 'poly' && a.points) {
    return !a.points.some(q => Math.abs(q.x - f.x) < f.w / 2 - 0.01 && Math.abs(q.y - f.y) < f.h / 2 - 0.01);
  }
  return true;
}

/* ---------- North, in an area's frame ---------- */

/**
 * The direction of true north in an area's own frame, as a unit vector. The garden map has north up when
 * northDeg is 0 (the north arrow is drawn turned by -northDeg); areas are turned by their rotation.
 */
export function northIn(a: Area, northDeg: number): Pt {
  const n = (northDeg * Math.PI) / 180;
  const map = { x: -Math.sin(n), y: -Math.cos(n) };
  const r = (a.rotation * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r);
  return { x: map.x * c + map.y * s, y: -map.x * s + map.y * c };
}

/* ---------- Time ---------- */

/** When the planting holds its ground: from going in until it's pulled out (perennials: their usual lifespan). */
export function inGround(p: Planting, r: PlantRecord, climate: Climate): { from: ISODate; to: ISODate } {
  const life = lifeOf({ id: p.id, plantId: p.plantId, method: p.method, plantedOn: p.plantedOn, sownOn: p.sownOn }, r, climate, addDays(p.plantedOn, 3 * 365));
  const end = life.end ?? addDays(p.plantedOn, 365);
  return { from: p.plantedOn, to: p.removedOn && toDay(p.removedOn) < toDay(end) ? p.removedOn : end };
}

/** The first pick, and the last of its first picking year. */
export function picksOf(p: Planting, r: PlantRecord, climate: Climate): { first: ISODate; last: ISODate } | null {
  const life = lifeOf({ id: p.id, plantId: p.plantId, method: p.method, plantedOn: p.plantedOn, sownOn: p.sownOn }, r, climate, addDays(p.plantedOn, 3 * 365));
  const pick = life.picks[0];
  return pick ? { first: pick.first, last: pick.last } : null;
}

export const overlapsInTime = (a: { from: ISODate; to: ISODate }, b: { from: ISODate; to: ISODate }) =>
  toDay(a.from) < toDay(b.to) && toDay(b.from) < toDay(a.to);

/** The plantings in the ground on a day (for the date scrubber). */
export function inGroundOn(plantings: Planting[], records: Record<string, PlantRecord>, climate: Climate, day: ISODate): Planting[] {
  const d = toDay(day);
  return plantings.filter(p => {
    const r = records[p.plantId];
    if (!r) return false;
    const g = inGround(p, r, climate);
    return toDay(g.from) <= d && d < toDay(g.to);
  });
}

/* ---------- Making and moving ---------- */

export const STEP_CM = 5;
const snap = (v: number) => Math.round(v / STEP_CM) * STEP_CM;

export function newPlantingId(plantId: string, taken: string[]): string {
  const base = plantId.toLowerCase().replace(/[^a-z0-9-]+/g, '-').slice(0, 48);
  for (let n = 1; ; n += 1) {
    const id = `${base}-${n}`;
    if (!taken.includes(id)) return id;
  }
}

/** The default patch for a small crop: about as much ground as the record's squares, as square as the area allows. */
export function defaultPatch(r: PlantRecord, a: Area): { w: number; h: number } {
  const side = snap(Math.max(30, Math.sqrt(r.space.squares * 900)));
  // A round pot: the biggest square that fits inside it (a 30 cm patch doesn't fit a 40 cm pot).
  if (a.shape === 'circle') {
    const most = Math.max(5, Math.floor((a.diameterCm ?? 0) / Math.SQRT2) - 1);
    return { w: Math.min(side, most), h: Math.min(side, most) };
  }
  const h = halfSize(a);
  return { w: Math.min(side, snap(h.x * 2) || side), h: Math.min(side, snap(h.y * 2) || side) };
}

/** A new planting of one plant (or one patch) at a point in the area. */
export function placeAt(r: PlantRecord, a: Area, at: Pt, plantedOn: ISODate, taken: string[]): Planting {
  const base = { id: newPlantingId(r.id, taken), areaId: a.id, plantId: r.id, method: r.start.beginnerMethod, plantedOn };
  const x = snap(at.x), y = snap(at.y);
  if (growsAsPatch(r)) {
    const { w, h } = defaultPatch(r, a);
    return { ...base, patch: { x, y, w, h, pinned: false }, count: patchHolds(r, w, h) };
  }
  return { ...base, spots: [{ x, y, pinned: false }], count: 1 };
}

/** Move one plant (spot index) or the whole patch by dx, dy (area frame), snapped to 5 cm. */
export function movePlant(p: Planting, dx: number, dy: number, spot = 0): Planting {
  if (p.patch) return { ...p, patch: { ...p.patch, x: snap(p.patch.x + dx), y: snap(p.patch.y + dy) } };
  return { ...p, spots: p.spots!.map((s, i) => (i === spot ? { ...s, x: snap(s.x + dx), y: snap(s.y + dy) } : s)) };
}

/** Resize a patch (keeps its centre); the plant count follows unless the person set fewer. */
export function resizePatch(p: Planting, r: PlantRecord, w: number, h: number): Planting {
  if (!p.patch) return p;
  const W = Math.max(10, snap(w)), H = Math.max(10, snap(h));
  const was = patchHolds(r, p.patch.w, p.patch.h), holds = patchHolds(r, W, H);
  return { ...p, patch: { ...p.patch, w: W, h: H }, count: p.count >= was ? holds : Math.min(p.count, holds) };
}

export function togglePin(p: Planting, spot = 0): Planting {
  if (p.patch) return { ...p, patch: { ...p.patch, pinned: !p.patch.pinned } };
  return { ...p, spots: p.spots!.map((s, i) => (i === spot ? { ...s, pinned: !s.pinned } : s)) };
}

/** Add another plant of the same planting at a point. */
export function addSpot(p: Planting, at: Pt): Planting {
  if (!p.spots) return p;
  const spots = [...p.spots, { x: snap(at.x), y: snap(at.y), pinned: false }];
  return { ...p, spots, count: spots.length };
}

/** Remove one plant; the planting goes when its last plant does (null). */
export function removeSpot(p: Planting, spot: number): Planting | null {
  if (!p.spots || p.spots.length <= 1) return null;
  const spots = p.spots.filter((_, i) => i !== spot);
  return { ...p, spots, count: spots.length };
}

export const isPinned = (p: Planting) => (p.patch ? p.patch.pinned : (p.spots ?? []).some(s => s.pinned));

/** The area a planting belongs to, if it can hold plants. */
export function areaOf(g: Garden, p: Planting): Area | null {
  const a = g.areas[p.areaId];
  return a && isPlanting(a) ? a : null;
}
