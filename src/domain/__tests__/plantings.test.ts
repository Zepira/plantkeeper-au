import { describe, expect, it } from 'vitest';

import { recordById } from '../../data/catalogue';
import type { Area } from '../gardenMap';
import {
  Planting, addSpot, footprintInside, footprints, gapBetween, growsAsPatch, inGround, inGroundOn, insideArea, movePlant,
  northIn, patchHolds, picksOf, placeAt, removeSpot, resizePatch, togglePin,
} from '../plantings';
import { climateOf } from './climates';

const get = (id: string) => recordById(id)!;
const MELB = climateOf('3000');
const bed: Area = { id: 'bed-1', kind: 'bed', name: '', shape: 'rect', widthCm: 120, lengthCm: 240, x: 0, y: 0, rotation: 0 };
const pot: Area = { id: 'pot-1', kind: 'pot', name: '', shape: 'circle', diameterCm: 40, x: 0, y: 0, rotation: 0 };
const close = (a: number, b: number) => expect(a).toBeCloseTo(b, 6);

describe('the planting record', () => {
  it('accepts single plants with one spot per plant, or a patch', () => {
    expect(Planting.safeParse(placeAt(get('tomato'), bed, { x: 0, y: 0 }, '2026-10-20', [])).success).toBe(true);
    expect(Planting.safeParse(placeAt(get('radish'), bed, { x: 0, y: 0 }, '2026-10-20', [])).success).toBe(true);
    const bad = { ...placeAt(get('tomato'), bed, { x: 0, y: 0 }, '2026-10-20', []), count: 3 };
    expect(Planting.safeParse(bad).success).toBe(false);
  });
  it('gives each new planting its own id', () => {
    const a = placeAt(get('tomato'), bed, { x: 0, y: 0 }, '2026-10-20', []);
    const b = placeAt(get('tomato'), bed, { x: 0, y: 0 }, '2026-10-20', [a.id]);
    expect(a.id).toBe('tomato-1');
    expect(b.id).toBe('tomato-2');
  });
  it('starts with the beginner method and snaps to 5 cm', () => {
    const p = placeAt(get('tomato'), bed, { x: 12, y: -33 }, '2026-10-20', []);
    expect(p.method).toBe(get('tomato').start.beginnerMethod);
    expect(p.spots).toEqual([{ x: 10, y: -35, pinned: false }]);
  });
});

describe('patches', () => {
  it('sows small crops as a patch sized by their squares', () => {
    expect(growsAsPatch(get('radish'))).toBe(true);
    expect(growsAsPatch(get('tomato'))).toBe(false);
    const p = placeAt(get('radish'), bed, { x: 0, y: 0 }, '2026-10-20', []);
    expect(p.patch).toBeDefined();
    expect(p.count).toBe(patchHolds(get('radish'), p.patch!.w, p.patch!.h));
  });
  it('in a round pot, a patch is the biggest square inside it', () => {
    const p = placeAt(get('radish'), pot, { x: 0, y: 0 }, '2026-10-20', []);
    expect(p.patch!.w).toBe(Math.floor(40 / Math.SQRT2) - 1);
    expect(footprintInside(pot, footprints(p, get('radish'))[0])).toBe(true);
  });
  it('fits more plants as the patch grows, and keeps a smaller count the person chose', () => {
    const p = placeAt(get('radish'), bed, { x: 0, y: 0 }, '2026-10-20', []);
    const bigger = resizePatch(p, get('radish'), 60, 60);
    expect(bigger.count).toBe(patchHolds(get('radish'), 60, 60));
    const few = resizePatch({ ...p, count: 2 }, get('radish'), 60, 60);
    expect(few.count).toBe(2);
  });
});

describe('moving, pinning, adding and removing plants', () => {
  it('moves one plant and leaves the others', () => {
    const p = addSpot(placeAt(get('tomato'), bed, { x: 0, y: 0 }, '2026-10-20', []), { x: 0, y: 60 });
    const moved = movePlant(p, 22, 0, 1);
    expect(moved.spots).toEqual([{ x: 0, y: 0, pinned: false }, { x: 20, y: 60, pinned: false }]);
    expect(moved.count).toBe(2);
  });
  it('pins one plant', () => {
    const p = togglePin(placeAt(get('tomato'), bed, { x: 0, y: 0 }, '2026-10-20', []));
    expect(p.spots![0].pinned).toBe(true);
  });
  it('drops the planting with its last plant', () => {
    const p = placeAt(get('tomato'), bed, { x: 0, y: 0 }, '2026-10-20', []);
    expect(removeSpot(p, 0)).toBeNull();
    expect(removeSpot(addSpot(p, { x: 0, y: 60 }), 0)!.count).toBe(1);
  });
});

describe('footprints and gaps', () => {
  it('two plants at their spacing just touch', () => {
    const r = get('tomato'), s = r.space.spacingCm.inRow;
    const a = footprints(placeAt(r, bed, { x: 0, y: 0 }, '2026-10-20', []), r)[0];
    const b = footprints(placeAt(r, bed, { x: s, y: 0 }, '2026-10-20', []), r)[0];
    close(gapBetween(a, b), 0);
  });
  it('measures circle to patch and patch to patch', () => {
    expect(gapBetween({ kind: 'circle', x: 0, y: 0, r: 10 }, { kind: 'rect', x: 30, y: 0, w: 20, h: 20 })).toBeCloseTo(10);
    expect(gapBetween({ kind: 'circle', x: 0, y: 0, r: 10 }, { kind: 'rect', x: 0, y: 0, w: 20, h: 20 })).toBeLessThan(-10);
    expect(gapBetween({ kind: 'rect', x: 0, y: 0, w: 20, h: 20 }, { kind: 'rect', x: 25, y: 0, w: 20, h: 20 })).toBeCloseTo(5);
    expect(gapBetween({ kind: 'rect', x: 0, y: 0, w: 20, h: 20 }, { kind: 'rect', x: 15, y: 0, w: 20, h: 20 })).toBeCloseTo(-5);
  });
  it('knows what is inside a bed and a pot', () => {
    expect(insideArea(bed, { x: 59, y: 119 })).toBe(true);
    expect(insideArea(bed, { x: 61, y: 0 })).toBe(false);
    expect(insideArea(pot, { x: 14, y: 14 })).toBe(true);
    expect(insideArea(pot, { x: 15, y: 15 })).toBe(false);
    expect(footprintInside(bed, { kind: 'rect', x: 0, y: 0, w: 120, h: 30 })).toBe(true);
    expect(footprintInside(bed, { kind: 'rect', x: 10, y: 0, w: 120, h: 30 })).toBe(false);
  });
});

describe('north in an area', () => {
  it('is up for a map with north up and an unturned bed', () => {
    const n = northIn(bed, 0);
    close(n.x, 0); close(n.y, -1);
  });
  it('turns with the bed', () => {
    // The bed turned 90° clockwise: its own "up" now points east, so north is to its left (-x).
    const n = northIn({ ...bed, rotation: 90 }, 0);
    close(n.x, -1); close(n.y, 0);
  });
  it('turns with the map', () => {
    // The map's up points east (northDeg 90): north is to the left on screen.
    const n = northIn(bed, 90);
    close(n.x, -1); close(n.y, 0);
  });
});

describe('time in the ground', () => {
  it('runs from planting until the last pick (annuals)', () => {
    const p = placeAt(get('lettuce'), bed, { x: 0, y: 0 }, '2026-09-01', []);
    const g = inGround(p, get('lettuce'), MELB);
    expect(g.from).toBe('2026-09-01');
    expect(g.to > picksOf(p, get('lettuce'), MELB)!.first).toBe(true);
  });
  it('ends early when pulled out', () => {
    const p = { ...placeAt(get('lettuce'), bed, { x: 0, y: 0 }, '2026-09-01', []), removedOn: '2026-09-20' };
    expect(inGround(p, get('lettuce'), MELB).to).toBe('2026-09-20');
  });
  it('shows what is in the ground on a day', () => {
    const records = { lettuce: get('lettuce'), tomato: get('tomato') };
    const lettuce = placeAt(get('lettuce'), bed, { x: 0, y: 0 }, '2026-09-01', []);
    const tomato = placeAt(get('tomato'), bed, { x: 0, y: 60 }, '2026-11-01', [lettuce.id]);
    expect(inGroundOn([lettuce, tomato], records, MELB, '2026-09-15').map(p => p.plantId)).toEqual(['lettuce']);
    expect(inGroundOn([lettuce, tomato], records, MELB, '2026-11-10').map(p => p.plantId).sort()).toContain('tomato');
    expect(inGroundOn([lettuce, tomato], records, MELB, '2026-08-01')).toEqual([]);
  });
});
