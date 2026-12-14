import { describe, expect, it } from 'vitest';

import { RECORDS } from '../../data/catalogue';
import { autoArrange } from '../arrange';
import { addCorner, moveCorner, removeCorner, shapeFromPen, sideMiddles } from '../drawing';
import { type Area, outline, overlaps } from '../gardenMap';
import { footprintInside, footprints, insideArea } from '../plantings';
import { samplePoints } from '../shade';
import { climateOf } from './climates';

const records = Object.fromEntries(RECORDS.map(r => [r.id, r]));
// An L-shaped bed: 3 m along the top, 1.2 m deep, with a 1.2 m-wide leg 2.4 m down the left side.
const L = shapeFromPen('bed', [{ x: 0, y: 0 }, { x: 300, y: 0 }, { x: 300, y: 120 }, { x: 120, y: 120 }, { x: 120, y: 240 }, { x: 0, y: 240 }], [])!;
const toLocal = (p: { x: number; y: number }) => ({ x: p.x - L.x, y: p.y - L.y });

describe('odd-shaped beds', () => {
  it('knows what is inside the L, and keeps an inset from every side', () => {
    expect(insideArea(L, toLocal({ x: 60, y: 200 }))).toBe(true);
    expect(insideArea(L, toLocal({ x: 250, y: 200 }))).toBe(false); // the notch
    expect(insideArea(L, toLocal({ x: 60, y: 200 }), 30)).toBe(true);
    expect(insideArea(L, toLocal({ x: 110, y: 200 }), 30)).toBe(false); // 10 cm from the inner side
  });
  it('won’t lay a patch across the notch', () => {
    expect(footprintInside(L, { kind: 'rect', ...toLocal({ x: 60, y: 60 }), w: 60, h: 60 })).toBe(true);
    // A patch straddling the inner corner (120, 120): its corners are in the bed but the notch cuts into it.
    expect(footprintInside(L, { kind: 'rect', ...toLocal({ x: 125, y: 125 }), w: 60, h: 60 })).toBe(false);
  });
  it('fills the L and nothing outside it', () => {
    const { plantings } = autoArrange({
      area: L, northDeg: 0, plantings: [], records, climate: climateOf('3000'), from: '2026-10-20', stagger: false,
      wants: [{ plantId: 'tomato', count: 3 }, { plantId: 'lettuce', count: 4 }],
    });
    expect(plantings.length).toBeGreaterThan(0);
    for (const p of plantings) for (const f of footprints(p, records[p.plantId])) expect(footprintInside(L, f)).toBe(true);
  });
  it('overlaps by its real outline: a pot in the notch is fine, one on the bed is not', () => {
    const pot = (x: number, y: number): Area => ({ id: 'pot-1', kind: 'pot', name: '', shape: 'circle', diameterCm: 40, x, y, rotation: 0 });
    expect(overlaps(L, pot(220, 190))).toBe(false);
    expect(overlaps(L, pot(60, 190))).toBe(true);
    // Touching along a side isn't overlapping.
    const next: Area = { id: 'bed-2', kind: 'bed', name: '', shape: 'rect', widthCm: 100, lengthCm: 120, x: 350, y: 60, rotation: 0 };
    expect(overlaps(L, next)).toBe(false);
  });
  it('samples sun only inside the outline', () => {
    const inNotch = samplePoints(L).filter(p => p.x > 130 && p.y > 130);
    expect(inNotch).toEqual([]);
    expect(samplePoints(L).length).toBeGreaterThan(5);
  });
});

describe('editing corners', () => {
  it('moves a corner and keeps the box true', () => {
    const m = moveCorner(L, 1, { x: 400, y: 0 }); // stretch the top arm to 4 m
    expect(m.widthCm).toBe(400);
    expect(outline(m)![1]).toEqual({ x: 400, y: 0 });
    expect(outline(m)![0]).toEqual({ x: 0, y: 0 }); // the others stay put on the map
  });
  it('adds a corner in the middle of a side and takes one away', () => {
    const [, mid] = sideMiddles(L)[0];
    expect(mid).toEqual({ x: 150, y: 0 });
    const more = addCorner(L, 0, { x: 150, y: -40 });
    expect(more.points).toHaveLength(7);
    expect(outline(more)![1]).toEqual({ x: 150, y: -40 });
    const fewer = removeCorner(more, 1);
    expect(outline(fewer)).toEqual(outline(L));
    // Never fewer than three for an outline.
    const tri = shapeFromPen('shed', [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }], [])!;
    expect(removeCorner(tri, 0)).toBe(tri);
  });
  it('works on a turned shape', () => {
    const turned = { ...L, rotation: 90 };
    const before = outline(turned)!;
    const moved = moveCorner(turned, 2, { x: before[2].x + 50, y: before[2].y });
    const after = outline(moved)!;
    expect(after[2].x).toBeCloseTo(before[2].x + 50, 0);
    expect(after[0].x).toBeCloseTo(before[0].x, 0);
    expect(after[0].y).toBeCloseTo(before[0].y, 0);
  });
});
