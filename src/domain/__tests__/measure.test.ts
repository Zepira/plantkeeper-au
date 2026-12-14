import { describe, expect, it } from 'vitest';

import { boxFrom, cornersOf, onCorner, penPoint } from '../drawing';
import { type Area, SNAP_ALL, moveArea, resizeArea } from '../gardenMap';
import { distance, gaps } from '../measure';

const bed = (id: string, x: number, y: number, w = 200, l = 100): Area => ({ id, kind: 'bed', name: '', shape: 'rect', x, y, widthCm: w, lengthCm: l, rotation: 0 });

describe('distance lines', () => {
  it('measures the clear gap to the nearest thing on each side, where they face each other', () => {
    const a = bed('a', 0, 0); // box -100..100 × -50..50
    const right = bed('r', 260, 20); // starts at x 160: a 60 cm path
    const farRight = bed('fr', 600, 0);
    const below = bed('b', 0, 200); // starts at y 150: 100 cm
    const offToTheSide = bed('o', 400, 400); // faces nothing
    const g = gaps(a, [a, right, farRight, below, offToTheSide]);
    expect(g.map(x => x.cm).sort((p, q) => p - q)).toEqual([60, 100]);
    const path = g.find(x => x.cm === 60)!;
    expect(path.from.x).toBe(100);
    expect(path.to.x).toBe(160);
    expect(path.from.y).toBe(path.to.y);
  });
  it('ignores touching or overlapping neighbours and gaps over 10 m', () => {
    expect(gaps(bed('a', 0, 0), [bed('t', 200, 0), bed('far', 1400, 0)])).toEqual([]);
  });
  it('the ruler measures straight lines', () => {
    expect(distance({ x: 0, y: 0 }, { x: 300, y: 400 })).toBe(500);
  });
});

describe('snapping switches', () => {
  it('moves freely with snapping off, to the grid with it on, and to a neighbour’s edge first', () => {
    const a = bed('a', 0, 0), n = bed('n', 300, 0);
    expect(moveArea(a, 13, 7, [n], { grid: false, edges: false, square: false })).toMatchObject({ x: 13, y: 7 });
    expect(moveArea(a, 13, 7, [n], { ...SNAP_ALL, edges: false })).toMatchObject({ x: 10, y: 10 });
    // 3 cm from lining up with the neighbour's left edge (x 200): it snaps there.
    expect(moveArea(a, 97, 0, [n])).toMatchObject({ x: 100 });
  });
  it('resizes in whole centimetres without the grid', () => {
    expect(resizeArea(bed('a', 0, 0), 'se', 13, 0, false).widthCm).toBe(213);
    expect(resizeArea(bed('a', 0, 0), 'se', 13, 0).widthCm).toBe(210);
  });
  it('draws a box off the grid when the grid is off', () => {
    expect(boxFrom('bed', 'b', { x: 3, y: 2 }, { x: 247, y: 121 }, { grid: false })).toMatchObject({ widthCm: 244, lengthCm: 119 });
  });
  it('lets the pen keep right angles without the grid, or the grid without right angles', () => {
    const a = { x: 0, y: 0 }, b = { x: 1000, y: 0 };
    expect(penPoint([a, b], { x: 1033, y: 596 }, { grid: false, edges: true, square: true })).toEqual({ x: 1000, y: Math.round(Math.hypot(33, 596)) });
    const free = penPoint([a, b], { x: 1033, y: 596 }, { grid: true, edges: true, square: false });
    expect(Math.round(Math.hypot(free.x - 1000, free.y) / 10) * 10).toBe(Math.round(Math.hypot(free.x - 1000, free.y)));
    expect(free.x).toBeGreaterThan(1010);
  });
  it('pulls a drawn point onto a nearby corner of another shape', () => {
    const corners = cornersOf([bed('a', 0, 0)]);
    expect(onCorner({ x: 104, y: -47 }, corners, 15)).toEqual({ x: 100, y: -50 });
    expect(onCorner({ x: 130, y: -47 }, corners, 15)).toEqual({ x: 130, y: -47 });
  });
});
