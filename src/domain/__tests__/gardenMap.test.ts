import { describe, expect, it } from 'vitest';

import { DEFAULT_GARDEN, gardenOf } from '../garden';
import {
  type Area, Garden, MIN_SIDE_CM, areaAt, areaM2, bounds, contains, commit, corners, gardenBounds, gardenFromPlan, historyOf,
  layoutInputFor, moveArea, newArea, overlapping, overlaps, quickBeds, redo, resizeArea, rotateTowards, setSize, toLocal, toMap,
  undo,
} from '../gardenMap';

const bed = (over: Partial<Area> = {}): Area => ({ id: 'bed-1', kind: 'bed', name: '', shape: 'rect', widthCm: 240, lengthCm: 120, x: 200, y: 100, rotation: 0, ...over });
const pot = (over: Partial<Area> = {}): Area => ({ id: 'pot-1', kind: 'pot', name: '', shape: 'circle', diameterCm: 40, x: 0, y: 0, rotation: 0, ...over });
const close = (a: number, b: number) => expect(a).toBeCloseTo(b, 6);

describe('geometry', () => {
  it('turns local points into map points and back, through a rotation', () => {
    const a = bed({ rotation: 30 });
    const p = toMap(a, { x: 50, y: -20 }), back = toLocal(a, p);
    close(back.x, 50); close(back.y, -20);
  });
  it('gives corners and bounds, and a rotated rectangle gets a wider box', () => {
    expect(corners(bed())[0]).toEqual({ x: 80, y: 40 });
    expect(bounds(bed())).toEqual({ minX: 80, minY: 40, maxX: 320, maxY: 160 });
    const turned = bounds(bed({ rotation: 90 }));
    close(turned.maxX - turned.minX, 120); close(turned.maxY - turned.minY, 240);
    expect(bounds(pot({ x: 100, y: 100 }))).toEqual({ minX: 80, minY: 80, maxX: 120, maxY: 120 });
  });
  it('knows sizes in square metres and the whole garden\'s extent', () => {
    close(areaM2(bed()), 2.88);
    close(areaM2(pot({ diameterCm: 100 })), Math.PI / 4);
    expect(gardenBounds([bed(), pot({ x: 500, y: 500 })], 0)).toEqual({ minX: 80, minY: 40, maxX: 520, maxY: 520 });
    expect(gardenBounds([])).toEqual({ minX: 0, minY: 0, maxX: 500, maxY: 500 });
  });
});

describe('overlaps', () => {
  it('finds overlapping rectangles, rotated ones and circles, and not touching ones', () => {
    expect(overlaps(bed(), bed({ id: 'b2', x: 300 }))).toBe(true);
    expect(overlaps(bed(), bed({ id: 'b2', x: 440 }))).toBe(false); // edges touch
    expect(overlaps(bed(), bed({ id: 'b2', x: 400, y: 100, rotation: 45 }))).toBe(true);
    expect(overlaps(bed(), pot({ x: 200, y: 100 }))).toBe(true);
    expect(overlaps(bed(), pot({ x: 200, y: 180 }))).toBe(false);
    expect(overlaps(pot(), pot({ id: 'p2', x: 30 }))).toBe(true);
    expect(overlaps(pot(), pot({ id: 'p2', x: 40 }))).toBe(false);
  });
  it('lists only planting areas that overlap, not paths under them', () => {
    const path: Area = { ...bed({ id: 'path-1', kind: 'path' }) };
    expect(overlapping([bed(), path, pot({ x: 200, y: 100 })])).toEqual([['bed-1', 'pot-1']]);
  });
});

describe('editing', () => {
  it('moves to the 10 cm grid', () => {
    const m = moveArea(bed(), 23, -7, []);
    expect([m.x, m.y]).toEqual([220, 90]);
  });
  it('snaps edges to a neighbour so beds line up', () => {
    const other = bed({ id: 'b2', x: 200, y: 300 }); // its left edge is at 80
    const m = moveArea(bed({ x: 500 }), -293, 0, [other]); // left edge would land at 87
    expect(bounds(m).minX).toBe(80);
  });
  it('resizes from a corner keeping the opposite corner fixed, in 10 cm steps, never below the minimum', () => {
    const before = bed();
    const r = resizeArea(before, 'se', 34, 18);
    expect([r.widthCm, r.lengthCm]).toEqual([270, 140]);
    expect(corners(r)[0]).toEqual(corners(before)[0]); // north-west corner stayed
    const tiny = resizeArea(before, 'nw', 1000, 1000);
    expect([tiny.widthCm, tiny.lengthCm]).toEqual([MIN_SIDE_CM, MIN_SIDE_CM]);
  });
  it('resizes a rotated rectangle along its own sides', () => {
    const a = bed({ rotation: 90 });
    const r = resizeArea(a, 'se', 0, 30); // dragging "down" the map is along its width when turned 90°
    expect(r.widthCm).toBe(270);
    const fixed = corners(a)[0], now = corners(r)[0];
    close(now.x, fixed.x); close(now.y, fixed.y);
  });
  it('resizes a circle by its diameter', () => {
    expect(resizeArea(pot(), 'se', 20, 20).diameterCm).toBe(100); // ~28 cm further from the centre on the diagonal
  });
  it('rotates towards the pointer in 15° steps, or freely', () => {
    expect(rotateTowards(bed(), { x: 300, y: 100 }).rotation).toBe(90); // pointer to the east
    expect(rotateTowards(bed(), { x: 200, y: 0 }).rotation).toBe(0); // straight up
    expect(rotateTowards(bed(), { x: 300, y: 90 }).rotation).toBe(90);
    expect(rotateTowards(bed(), { x: 300, y: 90 }, true).rotation).not.toBe(90);
  });
  it('takes exact typed sizes, rounded and in range', () => {
    expect(setSize(bed(), { widthCm: 183.4, lengthCm: 2 })).toMatchObject({ widthCm: 183, lengthCm: MIN_SIDE_CM });
    expect(setSize(pot(), { diameterCm: Number.NaN }).diameterCm).toBe(40);
  });
});

describe('new areas', () => {
  it('starts from a sensible size and finds a free spot', () => {
    const first = newArea('bed', { x: 200, y: 100 }, []);
    expect(first).toMatchObject({ kind: 'bed', widthCm: 240, lengthCm: 120 });
    const second = newArea('bed', { x: 200, y: 100 }, [first]);
    expect(overlaps(first, second)).toBe(false);
    expect(second.id).not.toBe(first.id);
    expect(newArea('pot', { x: 0, y: 0 }, [])).toMatchObject({ shape: 'circle', diameterCm: 40 });
  });
});

describe('the plan\'s bed layout from an area', () => {
  it('lays out a real bed in exact 30 cm squares', () => {
    const g = gardenOf(layoutInputFor(bed({ widthCm: 240, lengthCm: 120 })));
    expect([g.rows, g.cols, g.capacity]).toEqual([4, 8, 32]);
    expect(gardenOf(layoutInputFor(bed({ widthCm: 300, lengthCm: 90 }))).capacity).toBe(30);
  });
  it('treats a pot as one pot of the nearest size, and a window box as a sill', () => {
    expect(layoutInputFor(pot({ diameterCm: 38 }))).toMatchObject({ kind: 'pots', pot: 40, pots: 1 });
    expect(layoutInputFor({ ...bed({ kind: 'box', widthCm: 100, lengthCm: 20 }) })).toMatchObject({ kind: 'sill', sill: 90 });
  });
});

describe('moving a D1 plan into a garden', () => {
  it('turns the old bed choice into a real bed of the same size', () => {
    const g = gardenFromPlan({ name: 'My garden', postcode: '3175', garden: DEFAULT_GARDEN });
    expect(Garden.parse(g)).toEqual(g);
    const areas = Object.values(g.areas);
    expect(areas).toHaveLength(1);
    expect(areas[0]).toMatchObject({ kind: 'bed', widthCm: 240, lengthCm: 120 }); // the default preset, 4 × 8 squares
    expect(g.postcode).toBe('3175');
  });
  it('turns pots into that many pots, and a windowsill into a window box', () => {
    const pots = gardenFromPlan({ postcode: '', garden: { kind: 'pots', size: 0, sill: 90, pot: 35, pots: 3 } });
    const list = Object.values(pots.areas);
    expect(list).toHaveLength(3);
    expect(list.every(a => a.kind === 'pot' && a.diameterCm === 35)).toBe(true);
    expect(overlapping(list)).toEqual([]);
    const sill = gardenFromPlan({ postcode: '', garden: { kind: 'sill', size: 0, sill: 120, pot: 30, pots: 1 } });
    expect(Object.values(sill.areas)[0]).toMatchObject({ kind: 'box', widthCm: 120 });
  });
  it('gives an empty garden when there was no garden yet', () => {
    expect(gardenFromPlan({ postcode: '2000' }).areas).toEqual({});
  });
});

describe('hit testing', () => {
  it('knows whether a point is inside a rotated rectangle or a circle', () => {
    expect(contains(bed(), { x: 310, y: 150 })).toBe(true);
    expect(contains(bed({ rotation: 90 }), { x: 310, y: 150 })).toBe(false);
    expect(contains(pot({ x: 0, y: 0 }), { x: 19, y: 0 })).toBe(true);
    expect(contains(pot({ x: 0, y: 0 }), { x: 15, y: 15 })).toBe(false);
  });
  it('picks the selected area first, then planting over context, then the smaller one', () => {
    const path: Area = bed({ id: 'path-1', kind: 'path', widthCm: 600, lengthCm: 400 });
    const b = bed(), p = pot({ x: 200, y: 100 });
    expect(areaAt([path, b, p], { x: 200, y: 100 })!.id).toBe('pot-1');
    expect(areaAt([path, b, p], { x: 200, y: 100 }, 'bed-1')!.id).toBe('bed-1');
    expect(areaAt([path, b], { x: 450, y: 250 })!.id).toBe('path-1');
    expect(areaAt([b], { x: 1000, y: 1000 })).toBeNull();
  });
});

describe('undo and redo', () => {
  it('steps back and forward, and a new change clears the redo list', () => {
    let h = historyOf(1);
    h = commit(h, 2); h = commit(h, 3);
    h = undo(h); expect(h.present).toBe(2);
    h = undo(h); expect(h.present).toBe(1);
    h = undo(h); expect(h.present).toBe(1);
    h = redo(h); expect(h.present).toBe(2);
    h = commit(h, 9); expect(h.future).toEqual([]);
    expect(redo(h)).toBe(h);
    expect(commit(h, h.present)).toBe(h);
  });
});

describe('quick-start beds (ADR 0016)', () => {
  it('makes a row of equal beds with a path between, long sides north to south', () => {
    const beds = quickBeds(3, 240, 120, []);
    expect(beds.map(b => b.name)).toEqual(['Bed 1', 'Bed 2', 'Bed 3']);
    expect(beds.every(b => b.kind === 'bed' && b.widthCm === 120 && b.lengthCm === 240)).toBe(true);
    expect(beds.map(b => b.x)).toEqual([60, 240, 420]); // 120 wide, 60 between
    expect(new Set(beds.map(b => b.id)).size).toBe(3);
    expect(beds.some((a, i) => beds.some((b, j) => i < j && overlaps(a, b)))).toBe(false);
  });
  it('goes east of what is already there and carries on the names', () => {
    const old = bed({ name: 'Bed 1' }); // 80–320 across
    const more = quickBeds(2, 120, 120, [old, pot({ id: 'pot-1', x: 1000, y: 0 })]);
    expect(more.map(b => b.name)).toEqual(['Bed 2', 'Bed 3']);
    expect(more.every(b => !overlaps(b, old) && !more.some(o => o !== b && o.id === b.id))).toBe(true);
    expect(bounds(more[0]).minX).toBeGreaterThanOrEqual(1020 + 60);
    expect(more.map(b => b.id)).not.toContain('bed-1');
  });
  it('keeps to at most twelve beds and to sizes on the grid', () => {
    expect(quickBeds(40, 120, 240, [])).toHaveLength(12);
    expect(quickBeds(0, 120, 240, [])).toEqual([]);
    const odd = quickBeds(1, 123, 4, [])[0];
    expect([odd.widthCm, odd.lengthCm]).toEqual([10, 120]);
  });
});
