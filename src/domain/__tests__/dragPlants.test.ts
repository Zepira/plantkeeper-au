import { describe, expect, it } from 'vitest';

import { RECORDS } from '../../data/catalogue';
import type { Area, Garden } from '../gardenMap';
import { type PlaceInput, addToArea, moveTo, takeOut } from '../placing';
import { potFor, potInZone } from '../pots';
import { climateOf } from './climates';

const records = Object.fromEntries(RECORDS.map(r => [r.id, r]));
const beginner = { experience: 'none' as const, pets: [], children: false };
const bed = (id: string, x: number): Area => ({ id, kind: 'bed', name: id, shape: 'rect', widthCm: 240, lengthCm: 120, x, y: 0, rotation: 0 });
const zone: Area = { id: 'pot-garden-1', kind: 'pot garden', name: '', shape: 'rect', widthCm: 300, lengthCm: 100, x: 0, y: 400, rotation: 0 };
const garden = (areas: Area[]): Garden => ({ id: 'g', name: 'G', postcode: '3000', northDeg: 0, areas: Object.fromEntries(areas.map(a => [a.id, a])) });
const input = (areas: Area[], plantings = [] as PlaceInput['plantings']): PlaceInput => ({ garden: garden(areas), plantings, records, climate: climateOf('3000'), household: beginner, from: '2026-10-20', stagger: false });

describe('dragging plants on the map', () => {
  const a = bed('a', 0), b = bed('b', 400);
  const start = addToArea(input([a, b]), a, 'tomato', 3).plantings;
  const tomatoes = start.find(p => p.plantId === 'tomato')!;
  it('takes one plant out of a planting, or the whole planting when it’s the last', () => {
    const one = takeOut(start, tomatoes.id, 1)!;
    expect(one.units).toBe(1);
    expect(one.plantings.find(p => p.id === tomatoes.id)!.count).toBe(tomatoes.count - 1);
    const lone = [{ ...tomatoes, spots: [tomatoes.spots![0]], count: 1 }];
    expect(takeOut(lone, tomatoes.id, 0)!.plantings).toEqual([]);
    expect(takeOut(start, 'nope', 0)).toBeNull();
  });
  it('moves a plant into another bed', () => {
    const res = moveTo(input([a, b], start), tomatoes.id, 0, b);
    expect(res.units).toBe(1);
    const inA = res.plantings.filter(p => p.areaId === 'a' && p.plantId === 'tomato').reduce((n, p) => n + p.count, 0);
    const inB = res.plantings.filter(p => p.areaId === 'b' && p.plantId === 'tomato').reduce((n, p) => n + p.count, 0);
    expect([inA, inB]).toEqual([tomatoes.count - 1, 1]);
  });
  it('leaves everything as it was when the other bed has no room', () => {
    const tiny: Area = { id: 'pot-1', kind: 'pot', name: '', shape: 'circle', diameterCm: 15, depthCm: 10, x: 800, y: 0, rotation: 0 };
    const res = moveTo(input([a, tiny], start), tomatoes.id, 0, tiny);
    expect(res.units).toBe(0);
    expect(res.plantings).toBe(start);
  });
  it('drops a plant on a pot garden: a new pot of the right size near the drop, planted', () => {
    const res = potInZone(input([zone]), zone, 'basil', { x: 120, y: 420 });
    expect('pot' in res).toBe(true);
    if (!('pot' in res)) return;
    expect(res.pot.diameterCm).toBe(potFor(records.basil)!.diameterCm);
    expect(Math.abs(res.pot.x - 120)).toBeLessThan(40);
    expect(res.plantings.filter(p => p.areaId === res.pot.id)).toHaveLength(1);
  });
  it('says why when a plant can’t go in a pot', () => {
    const tree = RECORDS.find(r => !r.space.pot);
    if (tree) expect('why' in potInZone(input([zone]), zone, tree.id, { x: 0, y: 400 })).toBe(true);
  });
});
