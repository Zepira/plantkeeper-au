import {
  type Area, type AreaKind, GRID_CM, MAX_SIDE_CM, MIN_SIDE_CM, PEN_KINDS, PRESETS, type Pt, SNAP_ALL, type Snaps, corners, newId, outline, snap,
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
export function boxFrom(kind: AreaKind, id: string, a: Pt, b: Pt, opts: { square?: boolean; fromMiddle?: boolean; grid?: boolean } = {}): Area {
  const preset = PRESETS[kind];
  const g = (v: number) => (opts.grid === false ? Math.round(v) : snap(v));
  let dx = g(b.x) - g(a.x), dy = g(b.y) - g(a.y);
  if (opts.square || preset.shape === 'circle') {
    const m = Math.max(Math.abs(dx), Math.abs(dy));
    dx = Math.sign(dx || 1) * m;
    dy = Math.sign(dy || 1) * m;
  }
  const w = opts.fromMiddle ? Math.abs(dx) * 2 : Math.abs(dx), l = opts.fromMiddle ? Math.abs(dy) * 2 : Math.abs(dy);
  const cx = opts.fromMiddle ? g(a.x) : g(a.x) + dx / 2, cy = opts.fromMiddle ? g(a.y) : g(a.y) + dy / 2;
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
 * ANGLE_SNAP_DEG, with the side's length rounded to 10 cm. Each can be switched off (`snaps`; Ctrl gives SNAP_NONE).
 */
export function penPoint(pts: Pt[], p: Pt, snaps: Snaps = SNAP_ALL): Pt {
  const last = pts[pts.length - 1];
  if (!last) return snaps.grid ? { x: snap(p.x), y: snap(p.y) } : { x: Math.round(p.x), y: Math.round(p.y) };
  if (!snaps.square && !snaps.grid) return { x: Math.round(p.x), y: Math.round(p.y) };
  const len = Math.hypot(p.x - last.x, p.y - last.y);
  if (len < 1) return last;
  const ang = deg(Math.atan2(p.y - last.y, p.x - last.x));
  const prev = pts[pts.length - 2];
  const base = prev ? deg(Math.atan2(last.y - prev.y, last.x - prev.x)) : 0;
  const steps = [0, 90, 180, 270].map(k => base + k);
  let best = ang;
  for (const t of snaps.square ? steps : []) {
    const d = ((((ang - t) % 360) + 540) % 360) - 180;
    if (Math.abs(d) <= ANGLE_SNAP_DEG) { best = t; break; }
  }
  const L = snaps.grid ? Math.max(GRID_CM, snap(len)) : len;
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

/** Corners of everything on the map, for snapping a drawn point onto them (rectangles' corners, outlines' points). */
export function cornersOf(areas: Area[]): Pt[] {
  return areas.flatMap(a => (a.shape === 'circle' ? [] : outline(a) ?? corners(a)));
}

/** A point pulled onto the nearest corner within `tolCm` (snapping to other shapes), or left as it is. */
export function onCorner(p: Pt, targets: Pt[], tolCm: number): Pt {
  let best: Pt | null = null, bestD = tolCm;
  for (const t of targets) { const d = Math.hypot(t.x - p.x, t.y - p.y); if (d <= bestD) { best = t; bestD = d; } }
  return best ? { x: Math.round(best.x), y: Math.round(best.y) } : p;
}

/* ---------- Editing a drawn shape's corners ---------- */

/**
 * A drawn shape rebuilt from new points in its own (turned) frame: recentred on the box around them, so its centre,
 * width and length stay true. The turn is kept.
 */
export function reshape(a: Area, local: Pt[]): Area {
  const xs = local.map(p => p.x), ys = local.map(p => p.y);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const c = Math.cos((a.rotation * Math.PI) / 180), s = Math.sin((a.rotation * Math.PI) / 180);
  return {
    ...a,
    x: Math.round(a.x + cx * c - cy * s), y: Math.round(a.y + cx * s + cy * c),
    widthCm: Math.min(MAX_SIDE_CM, Math.max(MIN_SIDE_CM, Math.round(Math.max(...xs) - Math.min(...xs)))),
    lengthCm: Math.min(MAX_SIDE_CM, Math.max(MIN_SIDE_CM, Math.round(Math.max(...ys) - Math.min(...ys)))),
    points: local.map(p => ({ x: Math.round(p.x - cx), y: Math.round(p.y - cy) })),
  };
}

const toOwn = (a: Area, p: Pt): Pt => {
  const c = Math.cos((a.rotation * Math.PI) / 180), s = Math.sin((a.rotation * Math.PI) / 180), dx = p.x - a.x, dy = p.y - a.y;
  return { x: dx * c + dy * s, y: -dx * s + dy * c };
};

/** Move corner `i` of a drawn shape to a map point. */
export function moveCorner(a: Area, i: number, to: Pt): Area {
  if (!a.points?.[i]) return a;
  return reshape(a, a.points.map((p, k) => (k === i ? toOwn(a, to) : p)));
}

/** Add a corner after corner `i` (on the side from i to the next), at a map point. */
export function addCorner(a: Area, i: number, at: Pt): Area {
  if (!a.points || a.points.length >= 100) return a;
  const pts = [...a.points];
  pts.splice(i + 1, 0, toOwn(a, at));
  return reshape(a, pts);
}

/** Take corner `i` away, keeping at least three for an outline and two for a line. */
export function removeCorner(a: Area, i: number): Area {
  if (!a.points || a.points.length <= (a.shape === 'line' ? 2 : 3)) return a;
  return reshape(a, a.points.filter((_, k) => k !== i));
}

/** The middle of each side, where a new corner can be added: [index of the side's first corner, map point]. */
export function sideMiddles(a: Area): [number, Pt][] {
  const o = outline(a);
  if (!o) return [];
  const n = a.shape === 'poly' ? o.length : o.length - 1;
  return Array.from({ length: n }, (_, i) => [i, { x: (o[i].x + o[(i + 1) % o.length].x) / 2, y: (o[i].y + o[(i + 1) % o.length].y) / 2 }] as [number, Pt]);
}
