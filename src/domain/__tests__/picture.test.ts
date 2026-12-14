import { describe, expect, it } from 'vitest';

import { RECORDS } from '../../data/catalogue';
import { addDays } from '../dates';
import type { Area, Garden } from '../gardenMap';
import { picksOf } from '../plantings';
import type { Planting } from '../plantings';
import { FLOWER_DAYS, START_SIZE, drawnOn, hull, monthLists, monthOf, shadows, stageOn } from '../picture';
import { climateOf } from './climates';

const MELB = climateOf('3000');
const records = Object.fromEntries(RECORDS.map(r => [r.id, r]));
const bed: Area = { id: 'bed-1', kind: 'bed', name: '', shape: 'rect', widthCm: 120, lengthCm: 240, x: 0, y: 0, rotation: 0 };
const fence: Area = { id: 'fence-1', kind: 'fence', name: '', shape: 'line', points: [{ x: -200, y: 0 }, { x: 200, y: 0 }], x: 0, y: -300, rotation: 0, heightCm: 180 };
const garden: Garden = { id: 'g', name: 'G', postcode: '3000', northDeg: 0, areas: { 'bed-1': bed, 'fence-1': fence } };
const tomato: Planting = { id: 'tomato-1', areaId: 'bed-1', plantId: 'tomato', method: 'seedling', plantedOn: '2026-10-15', spots: [{ x: 0, y: 0, pinned: false }], count: 1 };

describe('the picture view', () => {
  const picks = picksOf(tomato, records.tomato, MELB)!;
  it('grows a plant from a quarter of its size to full size at the first pick, then picks, then finishes', () => {
    expect(stageOn(tomato, records.tomato, MELB, '2026-10-01').stage).toBe('not yet');
    const planted = stageOn(tomato, records.tomato, MELB, '2026-10-15');
    expect(planted).toEqual({ stage: 'seedling', size: START_SIZE });
    expect(stageOn(tomato, records.tomato, MELB, addDays(picks.first, -FLOWER_DAYS + 3)).stage).toBe('flowering');
    expect(stageOn(tomato, records.tomato, MELB, picks.first)).toEqual({ stage: 'picking', size: 1 });
    expect(stageOn(tomato, records.tomato, MELB, addDays(picks.last, 30)).stage).toBe('finished');
    expect(drawnOn(tomato, records.tomato, MELB, '2026-10-15').shapes[0]).toMatchObject({ kind: 'circle' });
    expect(drawnOn(tomato, records.tomato, MELB, '2026-09-01').shapes).toEqual([]);
  });
  it('lists what to pick and what is in flower in a month', () => {
    const m = monthLists(garden, [tomato], records, MELB, picks.first, '2026-10-01');
    expect(m.toPick).toEqual(['tomato']);
    const f = monthLists(garden, [tomato], records, MELB, addDays(picks.first, -FLOWER_DAYS + 3), '2026-10-01');
    expect(f.inFlower).toContain('tomato');
    const jobs = monthLists(garden, [tomato, { ...tomato, id: 'tomato-2' }], records, MELB, '2026-11-01', '2026-10-01').toDo;
    expect(new Set(jobs.map(j => j.title)).size).toBe(jobs.length);
    expect(monthOf('2026-12-14')).toEqual({ from: '2026-12-01', to: '2026-12-31' });
  });
  it('casts a fence\'s shadow away from the sun, longer in winter, and none at night', () => {
    const noonW = shadows(garden, {}, -37.8, '2026-06-21', 12);
    const noonS = shadows(garden, {}, -37.8, '2026-12-21', 12);
    expect(noonW.up).toBe(true);
    const south = (ps: { x: number; y: number }[]) => Math.max(...ps.map(p => p.y));
    // The sun is in the north, so the shadow falls south (down the map) of the fence, further in winter.
    expect(south(noonW.polygons[0].points)).toBeGreaterThan(south(noonS.polygons[0].points));
    expect(south(noonS.polygons[0].points)).toBeGreaterThan(-300);
    expect(shadows(garden, {}, -37.8, '2026-06-21', 23).up).toBe(false);
  });
  it('hulls points', () => {
    expect(hull([{ x: 0, y: 0 }, { x: 2, y: 0 }, { x: 1, y: 1 }, { x: 1, y: 0.2 }, { x: 0, y: 2 }, { x: 2, y: 2 }])).toHaveLength(4);
  });
});
