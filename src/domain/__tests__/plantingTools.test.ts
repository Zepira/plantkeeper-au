import { describe, expect, it } from 'vitest';

import { recordById } from '../../data/catalogue';
import type { Area } from '../gardenMap';
import { addDays } from '../dates';
import { footprints, gapBetween, inGround, placeAt, spacingOf } from '../plantings';
import { alignTo, closeness, fillPoints, growingAlongside, laterClash, plantAll, rowOf } from '../plantingTools';
import { climateOf } from './climates';

const get = (id: string) => recordById(id)!;
const MELB = climateOf('3000');
const records = { tomato: get('tomato'), radish: get('radish'), lettuce: get('lettuce') };
const bed: Area = { id: 'bed-1', kind: 'bed', name: '', shape: 'rect', widthCm: 120, lengthCm: 240, x: 0, y: 0, rotation: 0 };
const on = '2026-10-20';

describe('planting tools', () => {
  it('puts a row of plants along a line at their spacing, inside the bed', () => {
    const s = spacingOf(records.tomato);
    const pts = rowOf(records.tomato, bed, { x: 0, y: -80 }, { x: 0, y: 80 });
    expect(pts.length).toBe(Math.floor(160 / s) + 1);
    expect(Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y)).toBeCloseTo(s);
    // A line running off the bed keeps only the points inside.
    expect(rowOf(records.tomato, bed, { x: 0, y: 0 }, { x: 0, y: 600 }).every(p => p.y <= 120)).toBe(true);
  });
  it('fills the bed with a grid that never overlaps, and leaves room for what is growing', () => {
    const pts = fillPoints(records.tomato, bed, [], records, MELB, on);
    const made = plantAll(records.tomato, bed, pts, on, []);
    expect(made).toHaveLength(1);
    expect(made[0].count).toBe(pts.length);
    const fs = footprints(made[0], records.tomato);
    for (const a of fs) for (const b of fs) if (a !== b) expect(gapBetween(a, b)).toBeGreaterThanOrEqual(-0.5);
    const fewer = fillPoints(records.tomato, bed, made, records, MELB, on);
    expect(fewer).toEqual([]);
  });
  it('makes a patch at each point for small crops', () => {
    const pts = fillPoints(records.radish, bed, [], records, MELB, on);
    const made = plantAll(records.radish, bed, pts, on, []);
    expect(made.length).toBe(pts.length);
    expect(made.every(p => p.patch)).toBe(true);
    expect(new Set(made.map(p => p.id)).size).toBe(made.length);
  });
  it('says how close a dragged plant sits: clear, tight or clashing', () => {
    const r = spacingOf(records.tomato) / 2;
    const other = { kind: 'circle' as const, x: 0, y: 0, r };
    expect(closeness({ kind: 'circle', x: 2 * r + 5, y: 0, r }, [other], bed)).toBe('clear');
    expect(closeness({ kind: 'circle', x: 2 * r - r / 4, y: 0, r }, [other], bed)).toBe('tight');
    expect(closeness({ kind: 'circle', x: r / 2, y: 0, r }, [other], bed)).toBe('clash');
    expect(closeness({ kind: 'circle', x: 0, y: 500, r }, [], bed)).toBe('clash');
  });
  it('lines a point up with a neighbour within the tolerance, and gives the guides', () => {
    expect(alignTo({ x: 32, y: 61 }, [{ x: 30, y: 0 }, { x: 100, y: 60 }], 4)).toEqual({ at: { x: 30, y: 60 }, guides: { x: 30, y: 60 } });
    expect(alignTo({ x: 50, y: 50 }, [{ x: 0, y: 0 }], 4)).toEqual({ at: { x: 50, y: 50 }, guides: {} });
  });
});

describe('later plantings in the same spot', () => {
  it('won’t put a long crop where something is planned before it finishes, and names it', () => {
    const lettuceLater = placeAt(get('lettuce'), bed, { x: 0, y: 0 }, addDays(on, 30), []);
    const tomato = placeAt(get('tomato'), bed, { x: 0, y: 0 }, on, [lettuceLater.id]);
    const hit = laterClash(tomato, null, [lettuceLater], records, MELB);
    expect(hit?.planting.id).toBe(lettuceLater.id);
    expect(hit?.from).toBe(inGround(lettuceLater, records.lettuce, MELB).from);
    expect(growingAlongside(tomato, null, [lettuceLater], records, MELB).length).toBeGreaterThan(0);
  });
  it('lets it go there when the later crop goes in after it finishes, or somewhere else in the bed', () => {
    const tomato = placeAt(get('tomato'), bed, { x: 0, y: 0 }, on, []);
    const after = placeAt(get('lettuce'), bed, { x: 0, y: 0 }, addDays(inGround(tomato, records.tomato, MELB).to, 7), [tomato.id]);
    expect(laterClash(tomato, null, [after], records, MELB)).toBeNull();
    const elsewhere = placeAt(get('lettuce'), bed, { x: 0, y: 90 }, addDays(on, 30), [tomato.id]);
    expect(laterClash(tomato, null, [elsewhere], records, MELB)).toBeNull();
  });
});
