import type { PlanImage, Pt } from './gardenMap';

/*
 * A plan image under the garden map (ADR 0011): a site plan, a sketch or a satellite screenshot to trace beds over.
 * Pure geometry, in map cm like the rest of the map (x east, y south). The picture keeps its own shape: only its width
 * is stored, and its height follows from its pixels. Turning is about its centre.
 *
 * Setting the scale: the person marks both ends of a length they know on the picture ("this wall is 12 m"), and the
 * picture is stretched about the first point so that line is that long. Beds already drawn stay where they are.
 */

export const PLAN_MIN_CM = 100; // 1 m: smaller than that is a slip of the finger
export const PLAN_MAX_CM = 1_000_00; // 1 km
export const OPACITIES = [0.25, 0.5, 0.75, 1] as const;
export const NORTH_STEP_DEG = 5;

const rad = (deg: number) => (deg * Math.PI) / 180;
const clampW = (w: number) => Math.min(PLAN_MAX_CM, Math.max(PLAN_MIN_CM, w));
const wrap = (deg: number) => ((((deg + 180) % 360) + 360) % 360) - 180;

export const planHeight = (p: PlanImage) => (p.widthCm * p.pxH) / p.pxW;

/** A point in the picture's own frame (centre 0, unturned) to map cm. */
export function planToMap(p: PlanImage, q: Pt): Pt {
  const c = Math.cos(rad(p.rotation)), s = Math.sin(rad(p.rotation));
  return { x: p.x + q.x * c - q.y * s, y: p.y + q.x * s + q.y * c };
}
/** A map point into the picture's own frame. */
export function mapToPlan(p: PlanImage, q: Pt): Pt {
  const c = Math.cos(rad(p.rotation)), s = Math.sin(rad(p.rotation)), dx = q.x - p.x, dy = q.y - p.y;
  return { x: dx * c + dy * s, y: -dx * s + dy * c };
}

export type PlanCorner = 'nw' | 'ne' | 'se' | 'sw';
const SIGN: Record<PlanCorner, Pt> = { nw: { x: -1, y: -1 }, ne: { x: 1, y: -1 }, se: { x: 1, y: 1 }, sw: { x: -1, y: 1 } };

/** The picture's corners in map cm. */
export function planCorners(p: PlanImage): Record<PlanCorner, Pt> {
  const hw = p.widthCm / 2, hh = planHeight(p) / 2;
  const at = (k: PlanCorner) => planToMap(p, { x: SIGN[k].x * hw, y: SIGN[k].y * hh });
  return { nw: at('nw'), ne: at('ne'), se: at('se'), sw: at('sw') };
}

export const insidePlan = (p: PlanImage, q: Pt) => {
  const l = mapToPlan(p, q);
  return Math.abs(l.x) <= p.widthCm / 2 && Math.abs(l.y) <= planHeight(p) / 2;
};

/** A new picture, centred on what the map shows and about 80% as wide (its true size isn't known until the scale is set). */
export function placePlan(file: { path: string; pxW: number; pxH: number }, centre: Pt, viewWidthCm: number, viewHeightCm: number): PlanImage {
  const aspect = file.pxH / file.pxW;
  const widthCm = clampW(Math.round(Math.min(viewWidthCm * 0.8, (viewHeightCm * 0.8) / aspect)));
  return { ...file, x: Math.round(centre.x), y: Math.round(centre.y), widthCm, rotation: 0, opacity: 0.5, locked: false };
}

export const movePlan = (p: PlanImage, dx: number, dy: number): PlanImage => ({ ...p, x: p.x + dx, y: p.y + dy });

/**
 * Drag a corner: the picture grows or shrinks about the opposite corner, keeping its shape. The drag is projected on
 * the diagonal, so the corner follows the finger as closely as the shape allows.
 */
export function resizePlan(p: PlanImage, corner: PlanCorner, dx: number, dy: number): PlanImage {
  const cs = planCorners(p);
  const opp = cs[({ nw: 'se', ne: 'sw', se: 'nw', sw: 'ne' } as const)[corner]];
  const diag = { x: cs[corner].x - opp.x, y: cs[corner].y - opp.y };
  const moved = { x: diag.x + dx, y: diag.y + dy };
  const k = (moved.x * diag.x + moved.y * diag.y) / (diag.x ** 2 + diag.y ** 2);
  const widthCm = clampW(p.widthCm * k);
  const f = widthCm / p.widthCm;
  return { ...p, widthCm, x: opp.x + (diag.x * f) / 2, y: opp.y + (diag.y * f) / 2 };
}

/** Turn the picture to face a map point (the handle above it), in whole degrees; 0° when the handle is straight up. */
export function turnPlan(p: PlanImage, towards: Pt): PlanImage {
  const deg = (Math.atan2(towards.y - p.y, towards.x - p.x) * 180) / Math.PI + 90;
  return { ...p, rotation: wrap(Math.round(deg)) };
}

/**
 * Set the scale from a known length: `a` and `b` are the two ends as marked on the picture (map cm), `realCm` how long
 * that really is. The picture stretches about `a`. Null when the two marks are on top of each other or the length
 * would make the picture absurdly small or large.
 */
export function scalePlan(p: PlanImage, a: Pt, b: Pt, realCm: number): PlanImage | null {
  const marked = Math.hypot(b.x - a.x, b.y - a.y);
  if (marked < 1 || !(realCm > 0)) return null;
  const k = realCm / marked;
  const widthCm = p.widthCm * k;
  if (widthCm < PLAN_MIN_CM || widthCm > PLAN_MAX_CM) return null;
  return { ...p, widthCm, x: a.x + (p.x - a.x) * k, y: a.y + (p.y - a.y) * k };
}

/** Turn the map's north by a step (degrees, clockwise), kept within ±180. */
export const turnNorth = (northDeg: number, by: number) => wrap(northDeg + by);

/** How a length reads: "12.5 m" or "80 cm". */
export const lengthWords = (cm: number) => (cm >= 100 ? `${Math.round(cm / 10) / 10} m` : `${Math.round(cm)} cm`);
