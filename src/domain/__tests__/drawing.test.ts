import { describe, expect, it } from 'vitest';

import { boxFrom, canFinish, closes, penPoint, shapeFromPen, sideLengths, tooSmall } from '../drawing';
import { Area, type Garden, SNAP_NONE, areaAt, areaM2, bounds, contains, resizeArea, setSize } from '../gardenMap';
import { shaded } from '../shade';

describe('drag to draw', () => {
  it('draws a bed from corner to corner, snapped to 10 cm, either way round', () => {
    const a = boxFrom('bed', 'bed-1', { x: 3, y: 2 }, { x: 241, y: 118 });
    expect(a).toMatchObject({ shape: 'rect', x: 120, y: 60, widthCm: 240, lengthCm: 120, depthCm: 30 });
    expect(boxFrom('bed', 'bed-1', { x: 240, y: 120 }, { x: 0, y: 0 })).toMatchObject({ x: 120, y: 60, widthCm: 240, lengthCm: 120 });
    expect(Area.safeParse(a).success).toBe(true);
  });
  it('makes a square with Shift, and draws from the middle with Alt', () => {
    expect(boxFrom('bed', 'b', { x: 0, y: 0 }, { x: 200, y: 90 }, { square: true })).toMatchObject({ widthCm: 200, lengthCm: 200, x: 100, y: 100 });
    expect(boxFrom('shed', 's', { x: 100, y: 100 }, { x: 220, y: 190 }, { fromMiddle: true })).toMatchObject({ x: 100, y: 100, widthCm: 240, lengthCm: 180 });
  });
  it('gives round things a diameter', () => {
    expect(boxFrom('pot', 'p', { x: 0, y: 0 }, { x: 40, y: 30 })).toMatchObject({ shape: 'circle', diameterCm: 40, x: 20, y: 20 });
  });
  it('treats a tiny drag as a tap', () => {
    expect(tooSmall({ x: 0, y: 0 }, { x: 12, y: 8 })).toBe(true);
    expect(tooSmall({ x: 0, y: 0 }, { x: 60, y: 8 })).toBe(false);
  });
});

describe('the pen', () => {
  it('snaps the first side level, the next square to it, lengths to 10 cm', () => {
    const a = penPoint([], { x: 3, y: 4 });
    expect(a).toEqual({ x: 0, y: 0 });
    const b = penPoint([a], { x: 1004, y: 40 }); // 2.3° off level
    expect(b).toEqual({ x: 1000, y: 0 });
    const c = penPoint([a, b], { x: 1030, y: 596 }); // nearly straight down
    expect(c).toEqual({ x: 1000, y: 600 });
    // Free (Ctrl): exactly where tapped.
    expect(penPoint([a, b], { x: 1030.4, y: 596 }, SNAP_NONE)).toEqual({ x: 1030, y: 596 });
    // A real angle stays: 30° isn't near a right angle.
    const d = penPoint([a], { x: 866, y: 500 });
    expect(Math.round(Math.hypot(d.x, d.y))).toBe(1000);
    expect(d.y).toBeGreaterThan(400);
  });
  it('closes near the first corner once there are three', () => {
    const pts = [{ x: 0, y: 0 }, { x: 1000, y: 0 }, { x: 1000, y: 600 }];
    expect(closes(pts.slice(0, 2), { x: 5, y: 5 })).toBe(false);
    expect(closes(pts, { x: 10, y: 20 })).toBe(true);
    expect(closes(pts, { x: 0, y: 600 })).toBe(false);
  });
  it('makes a house outline centred on its box, with its area and sides', () => {
    const pts = [{ x: 0, y: 0 }, { x: 1000, y: 0 }, { x: 1000, y: 600 }, { x: 400, y: 600 }, { x: 400, y: 900 }, { x: 0, y: 900 }];
    const h = shapeFromPen('house', pts, [])!;
    expect(h).toMatchObject({ id: 'house-1', shape: 'poly', x: 500, y: 450, widthCm: 1000, lengthCm: 900 });
    expect(Area.safeParse(h).success).toBe(true);
    expect(areaM2(h)).toBeCloseTo(10 * 6 + 4 * 3, 6); // an L: 60 m² + 12 m²
    expect(contains(h, { x: 200, y: 800 })).toBe(true);
    expect(contains(h, { x: 800, y: 800 })).toBe(false); // the notch of the L
    expect(sideLengths(pts, true)).toEqual([1000, 600, 600, 300, 400, 900]);
  });
  it('makes a fence a line: two points are enough, and it can be found with a finger’s slack', () => {
    expect(canFinish('fence', [{ x: 0, y: 0 }])).toBe(false);
    const f = shapeFromPen('fence', [{ x: 0, y: 0 }, { x: 0, y: 1200 }, { x: 800, y: 1200 }], ['fence-1'])!;
    expect(f).toMatchObject({ id: 'fence-2', shape: 'line', widthCm: 800, lengthCm: 1200 });
    expect(contains(f, { x: 3, y: 500 })).toBe(true);
    expect(contains(f, { x: 30, y: 500 })).toBe(false);
    expect(areaAt([f], { x: 30, y: 500 }, null, 40)?.id).toBe('fence-2');
    expect(bounds(f)).toEqual({ minX: -5, minY: -5, maxX: 805, maxY: 1205 });
  });
  it('draws outlines for beds, plots, buildings and paths, lines for fences, and nothing for pots or trees', () => {
    expect(shapeFromPen('bed', [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }], [])?.shape).toBe('poly');
    expect(shapeFromPen('pot', [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }], [])).toBeNull();
    expect(shapeFromPen('tree', [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }], [])).toBeNull();
  });
  it('stretches its points when resized or given new sizes', () => {
    const h = shapeFromPen('shed', [{ x: 0, y: 0 }, { x: 200, y: 0 }, { x: 200, y: 100 }], [])!;
    const big = setSize(h, { widthCm: 400 });
    expect(big.points!.map(p => p.x)).toEqual([-200, 200, 200]);
    const dragged = resizeArea(h, 'se', 100, 0);
    expect(dragged.widthCm).toBe(300);
    expect(dragged.points![1].x).toBe(150);
  });
});

describe('shade from a fence drawn as a line', () => {
  it('a thin fence line still blocks the low sun (rays can’t step over it)', () => {
    const fence = shapeFromPen('fence', [{ x: 0, y: 0 }, { x: 1000, y: 0 }], [])!;
    const g: Garden = { id: 'g', name: 'G', postcode: '', northDeg: 0, areas: { [fence.id]: fence } };
    const obstacles = [{ area: g.areas[fence.id], heightCm: 180 }];
    // Sun from the north (up the map) at 20°: a point 2 m south of the fence is in its shadow (reach about 4.9 m).
    const sun = { elevation: 20, dir: { x: 0, y: -1 } };
    expect(shaded({ x: 500, y: 200 }, obstacles, sun)).toBe(true);
    expect(shaded({ x: 500, y: 700 }, obstacles, sun)).toBe(false);
    expect(shaded({ x: 1300, y: 200 }, obstacles, sun)).toBe(false);
  });
});
