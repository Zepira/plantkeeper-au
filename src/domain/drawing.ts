import {
  type Area, type AreaKind, GRID_CM, MAX_SIDE_CM, MIN_SIDE_CM, PEN_KINDS, PRESETS, type Pt, newId, snap,
} from './gardenMap';

/*
 * Drawing areas on the map (step 2 of the overlay plan; ADR 0003). Pure, in map cm.
 *
 * Drag to draw: a box from corner to corner (Shift for a square, Alt from the middle), snapped to the 10 cm grid. Pots,
 * grow bags and trees are round: the drag gives the diameter.
 *
 * The pen (house, shed and path outlines; fence lines): each tap adds a corner. A new side snaps to a right angle with
 * the last side (or level and plumb for the first) when it's within a few degrees, and its length rounds to 10 cm, so
 * walls come out square and measured. Tapping near the first corner closes an outline.
 */

export const ANGLE_SNAP_DEG = 7;
/** How close (cm) a tap must be to the first corner to close the outline. */
export const CLOSE_CM = 30;

const clampSide = (v: number) => Math.min(MAX_SIDE_CM, Math.max(MIN_SIDE_CM, v));

/** The area drawn by dragging from `a` to `b`. */
export function boxFrom(kind: AreaKind, id: string, a: Pt, b: Pt, opts: { square?: boolean; fromMiddle?: boolean } = {}): Area {
  const preset = PRESETS[kind];
  let dx = snap(b.x) - snap(a.x), dy = snap(b.y) - snap(a.y);
  if (opts.square || preset.shape === 'circle') {
    const m = Math.max(Math.abs(dx), Math.abs(dy));
    dx = Math.sign(dx || 1) * m;
    dy = Math.sign(dy || 1) * m;
  }
  const w = opts.fromMiddle ? Math.abs(dx) * 2 : Math.abs(dx), l = opts.fromMiddle ? Math.abs(dy) * 2 : Math.abs(dy);
  const cx = opts.fromMiddle ? snap(a.x) : snap(a.x) + dx / 2, cy = opts.fromMiddle ? snap(a.y) : snap(a.y) + dy / 2;
  const base = { id, kind, name: '', rotation: 0, x: cx, y: cy, depthCm: preset.depthCm };
  if (preset.shape === 'circle') return { ...base, shape: 'circle', diameterCm: clampSide(w) };
  return { ...base, shape: 'rect', widthCm: clampSide(w), lengthCm: clampSide(l) };
}

/** Too small to be what the person meant (a tap rather than a drag)? */
export const tooSmall = (a: Pt, b: Pt) => Math.abs(b.x - a.x) < GRID_CM * 2 && Math.abs(b.y - a.y) < GRID_CM * 2;

const deg = (r: number) => (r * 180) / Math.PI;
const rad = (d: number) => (d * Math.PI) / 180;

/**
 * Where a tap puts the next corner: square to the last side (or level or plumb for the first side) when within
 * ANGLE_SNAP_DEG, with the side's length rounded to 10 cm. `free` skips snapping (the person holds Ctrl).
 */
export function penPoint(pts: Pt[], p: Pt, free = false): Pt {
  if (free) return { x: Math.round(p.x), y: Math.round(p.y) };
  const last = pts[pts.length - 1];
  if (!last) return { x: snap(p.x), y: snap(p.y) };
  const len = Math.hypot(p.x - last.x, p.y - last.y);
  if (len < 1) return last;
  const ang = deg(Math.atan2(p.y - last.y, p.x - last.x));
  const prev = pts[pts.length - 2];
  const base = prev ? deg(Math.atan2(last.y - prev.y, last.x - prev.x)) : 0;
  const steps = [0, 90, 180, 270].map(k => base + k);
  let best = ang;
  for (const t of steps) {
    const d = ((((ang - t) % 360) + 540) % 360) - 180;
    if (Math.abs(d) <= ANGLE_SNAP_DEG) { best = t; break; }
  }
  const L = Math.max(GRID_CM, snap(len));
  return { x: Math.round(last.x + Math.cos(rad(best)) * L), y: Math.round(last.y + Math.sin(rad(best)) * L) };
}

/** Does this tap close the outline (back near its first corner, with at least three corners down)? */
export const closes = (pts: Pt[], p: Pt, slackCm = CLOSE_CM) => pts.length >= 3 && Math.hypot(p.x - pts[0].x, p.y - pts[0].y) <= slackCm;

/** Is there enough to finish: three corners for an outline, two for a line? */
export const canFinish = (kind: AreaKind, pts: Pt[]) => pts.length >= (PEN_KINDS[kind] === 'line' ? 2 : 3);

/** The area drawn with the pen: centred on the box around its points, which are kept relative to that centre. */
export function shapeFromPen(kind: AreaKind, pts: Pt[], taken: string[]): Area | null {
  const shape = PEN_KINDS[kind];
  if (!shape || !canFinish(kind, pts)) return null;
  const xs = pts.map(p => p.x), ys = pts.map(p => p.y);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const cx = Math.round((minX + maxX) / 2), cy = Math.round((minY + maxY) / 2);
  return {
    id: newId(kind.replace(/\s+/g, '-'), taken), kind, name: '', shape, rotation: 0, x: cx, y: cy,
    widthCm: clampSide(maxX - minX), lengthCm: clampSide(maxY - minY),
    points: pts.map(p => ({ x: Math.round(p.x - cx), y: Math.round(p.y - cy) })),
  };
}

/** The lengths of each side drawn so far (cm), with the closing side for an outline. */
export function sideLengths(pts: Pt[], closed: boolean): number[] {
  const out = pts.slice(1).map((p, i) => Math.hypot(p.x - pts[i].x, p.y - pts[i].y));
  if (closed && pts.length >= 3) out.push(Math.hypot(pts[0].x - pts[pts.length - 1].x, pts[0].y - pts[pts.length - 1].y));
  return out;
}
