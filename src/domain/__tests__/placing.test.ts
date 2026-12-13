import { describe, expect, it } from 'vitest';

import { RECORDS } from '../../data/catalogue';
import type { Area, Garden } from '../gardenMap';
import { type PlaceInput, addToArea, bedFits, fillBeds, toPlace } from '../placing';
import { climateOf } from './climates';

const MELB = climateOf('3000');
const records = Object.fromEntries(RECORDS.map(r => [r.id, r]));
const beginner = { experience: 'none' as const, pets: [], children: false };
const bed = (id: string, x: number, w = 240, l = 120): Area => ({ id, kind: 'bed', name: id, shape: 'rect', widthCm: w, lengthCm: l, x, y: 0, rotation: 0 });
const pot: Area = { id: 'pot-1', kind: 'pot', name: '', shape: 'circle', diameterCm: 20, depthCm: 20, x: 0, y: 400, rotation: 0 };
const garden = (areas: Area[]): Garden => ({ id: 'g', name: 'G', postcode: '3000', northDeg: 0, areas: Object.fromEntries(areas.map(a => [a.id, a])) });
const input = (areas: Area[], over: Partial<PlaceInput> = {}): PlaceInput => ({
  garden: garden(areas), plantings: [], records, climate: MELB, household: beginner, from: '2026-10-20', stagger: false, ...over,
});

describe('plant your beds', () => {
  it('puts a crop into a bed without moving what is there', () => {
    const first = addToArea(input([bed('a', 0)]), bed('a', 0), 'tomato', 2);
    expect(first.units).toBe(2);
    const before = first.plantings.map(p => JSON.stringify(p));
    const second = addToArea(input([bed('a', 0)], { plantings: first.plantings }), bed('a', 0), 'basil', 2);
    expect(second.units).toBe(2);
    // The tomatoes are untouched (same objects, same spots, not pinned).
    expect(second.plantings.slice(0, first.plantings.length).map(p => JSON.stringify(p))).toEqual(before);
    expect(second.added.every(p => p.plantId === 'basil')).toBe(true);
  });
  it('counts what is placed and what is left across the garden', () => {
    const done = addToArea(input([bed('a', 0), bed('b', 400)]), bed('a', 0), 'tomato', 2);
    const rows = toPlace([{ plantId: 'tomato', count: 3 }, { plantId: 'basil', count: 2 }], done.plantings, records, MELB, '2026-10-20');
    expect(rows).toEqual([
      { plantId: 'tomato', wanted: 3, placed: 2, left: 1 },
      { plantId: 'basil', wanted: 2, placed: 0, left: 2 },
    ]);
  });
  it('grades each bed for the crop picked up', () => {
    const fits = bedFits(input([bed('a', 0), pot]), 'tomato', 2);
    expect(fits.a.level).toBe('good');
    expect(fits.a.reason).toMatch(/room for 2/i);
    expect(fits['pot-1'].level).toBe('no');
    expect(fits['pot-1'].reason).toMatch(/Pot too small|Full/);
  });
  it('says when a crop would only go in weeks later', () => {
    const winter = bedFits(input([bed('a', 0)], { from: '2026-06-01' }), 'tomato', 1);
    expect(winter.a.startsOn).toBeDefined();
    expect(winter.a.startsOn! > '2026-06-22').toBe(true);
    expect(bedFits(input([bed('a', 0)]), 'tomato', 1).a.startsOn).toBeUndefined();
  });
  it('says when a bed is too shady for the season the crop grows in', () => {
    const fits = bedFits(input([bed('a', 0)], { sun: { a: { summer: 3, spring: 3, winter: 1 } } }), 'tomato', 1);
    expect(fits.a.level).toBe('ok');
    expect(fits.a.reason).toMatch(/Too shady/);
  });
  it('fills the beds with everything left, best bed first', () => {
    const wants = [{ plantId: 'tomato', count: 3 }, { plantId: 'lettuce', count: 1 }];
    const res = fillBeds(input([bed('a', 0, 120, 60), bed('b', 400, 120, 60)]), wants);
    expect(res.placed.tomato).toBe(3);
    expect(res.placed.lettuce).toBe(1);
    expect(Object.keys(res.left)).toEqual([]);
    expect(new Set(res.plantings.filter(p => p.plantId === 'tomato').map(p => p.areaId)).size).toBe(2);
  });
});
