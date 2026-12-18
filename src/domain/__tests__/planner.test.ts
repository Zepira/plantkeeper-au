import { describe, expect, it } from 'vitest';

import { RECORDS } from '../../data/catalogue';
import { checkPlan } from '../checkPlan';
import { toDay } from '../dates';
import { type Area, type Garden, GRID_CM, halfSize } from '../gardenMap';
import type { PlaceInput } from '../placing';
import { cellOf, dropInBed, dropInPots, fitsOnGrid, planRows, setPlanted, snapCell, startDay, stateOf, stillSuggested } from '../planner';
import { type Planting, footprints, gapBetween } from '../plantings';
import { climateOf } from './climates';

const MELB = climateOf('3000');
const DARWIN = climateOf('0800');
const records = Object.fromEntries(RECORDS.map(r => [r.id, r]));
const beginner = { experience: 'none' as const, pets: [], children: false };
const bed = (w = 120, l = 240): Area => ({ id: 'bed-1', kind: 'bed', name: 'Veg', shape: 'rect', widthCm: w, lengthCm: l, x: 0, y: 0, rotation: 0 });
const zone: Area = { id: 'pot-garden-1', kind: 'pot garden', name: 'Balcony', shape: 'rect', widthCm: 300, lengthCm: 120, x: 0, y: 500, rotation: 0 };
const garden = (areas: Area[]): Garden => ({ id: 'g', name: 'G', postcode: '3000', northDeg: 0, areas: Object.fromEntries(areas.map(a => [a.id, a])) });
const input = (areas: Area[], plantings: Planting[] = [], from = '2026-10-20'): PlaceInput =>
  ({ garden: garden(areas), plantings, records, climate: MELB, household: beginner, from, stagger: false });
const onGrid = (v: number, half: number, size: number) => Math.abs(((v - (-half + size / 2)) % GRID_CM + GRID_CM) % GRID_CM) < 1e-6;

describe('startDay', () => {
  it('is the day asked when the crop can go in then', () => {
    expect(startDay(records.tomato, MELB, '2026-10-20')).toBe('2026-10-20');
  });
  it('is the next planting time when it can’t go in yet', () => {
    const d = startDay(records.tomato, MELB, '2026-05-01')!;
    expect(toDay(d)).toBeGreaterThan(toDay('2026-05-01'));
  });
  it('is null for a crop that won’t grow here', () => {
    const cold = RECORDS.find(r => !startDay(r, DARWIN, '2026-06-01'));
    if (cold) expect(startDay(cold, DARWIN, '2026-06-01')).toBeNull();
  });
});

describe('the grid', () => {
  it('rounds a plant’s spacing up to 10 cm, and a patch to its size', () => {
    expect(cellOf(records.tomato, bed())).toEqual({ w: 50, h: 50 });
    const c = cellOf(records.carrot, bed());
    expect(c.w % GRID_CM).toBe(0);
    expect(c.w).toBeGreaterThanOrEqual(30);
  });
  it('snaps a cell to the bed’s grid from its corner', () => {
    const a = bed(125, 240);
    const p = snapCell(a, { w: 50, h: 50 }, { x: 13, y: -7 });
    expect(onGrid(p.x, halfSize(a).x, 50)).toBe(true);
    expect(onGrid(p.y, halfSize(a).y, 50)).toBe(true);
  });
});

describe('dropping a plant on a bed', () => {
  it('places what’s asked, a cell apart, nearest the drop, with no clashes', () => {
    const res = dropInBed(input([bed()]), bed(), 'tomato', 4, { x: 0, y: -80 });
    expect(res.units).toBe(4);
    expect(res.added).toHaveLength(1);
    const spots = res.added[0].spots!;
    expect(spots.every(s => s.pinned)).toBe(true);
    // Each spot sits a whole cell from the drop's cell, on the bed's grid.
    for (const s of spots) expect(onGrid(s.x, 60, 50) && onGrid(s.y, 120, 50)).toBe(true);
    const fs = footprints(res.added[0], records.tomato);
    for (let i = 0; i < fs.length; i += 1) for (let j = i + 1; j < fs.length; j += 1) expect(gapBetween(fs[i], fs[j])).toBeGreaterThanOrEqual(-0.5);
    // Nearest the drop: all in the bed's north half.
    expect(spots.every(s => s.y < 0)).toBe(true);
    expect(checkPlan({ garden: garden([bed()]), plantings: res.plantings, records, climate: MELB, household: beginner, today: '2026-10-20' })
      .filter(i => i.severity === 'error' && i.code === 'crowded')).toHaveLength(0);
  });
  it('places as many as fit and says why when it runs out', () => {
    const small = bed(60, 60);
    const res = dropInBed(input([small]), small, 'tomato', 9, { x: 0, y: 0 });
    expect(res.units).toBeGreaterThan(0);
    expect(res.units).toBeLessThan(9);
    const full = dropInBed(input([small], res.plantings), small, 'tomato', 1, { x: 0, y: 0 });
    expect(full.units).toBe(0);
    expect(full.why).toBe('no room');
  });
  it('sows small crops as patches on the grid', () => {
    const res = dropInBed(input([bed()]), bed(), 'carrot', 2, { x: 0, y: 0 });
    expect(res.units).toBe(2);
    expect(res.added).toHaveLength(2);
    expect(res.added.every(p => p.patch?.pinned)).toBe(true);
  });
  it('uses the next planting time when the month shown is too early', () => {
    const res = dropInBed(input([bed()], [], '2026-05-01'), bed(), 'tomato', 1, { x: 0, y: 0 });
    expect(toDay(res.plantedOn!)).toBeGreaterThan(toDay('2026-05-01'));
    expect(res.added[0].plantedOn).toBe(res.plantedOn);
  });
  it('puts one plant in the middle of a pot that’s big enough, and refuses one that isn’t', () => {
    const pot: Area = { id: 'pot-1', kind: 'pot', name: '', shape: 'circle', diameterCm: 50, depthCm: 45, x: 0, y: 0, rotation: 0 };
    const res = dropInBed(input([pot]), pot, 'tomato', 3, { x: 20, y: 20 });
    expect(res.units).toBe(1);
    expect(res.added[0].spots![0]).toMatchObject({ x: 0, y: 0 });
    const tiny: Area = { ...pot, id: 'pot-2', diameterCm: 25, depthCm: 20 };
    expect(dropInBed(input([tiny]), tiny, 'tomato', 1, { x: 0, y: 0 }).why).toBe('container');
  });
  it('refuses unknown plants, non-planting areas and crops that won’t grow', () => {
    expect(dropInBed(input([bed()]), bed(), 'nope', 1, { x: 0, y: 0 }).why).toBe('unknown plant');
    expect(dropInBed(input([zone]), zone, 'tomato', 1, { x: 0, y: 0 }).why).toBe('container');
    const cold = RECORDS.find(r => !startDay(r, DARWIN, '2026-06-01'));
    if (cold) {
      const res = dropInBed({ ...input([bed()]), climate: DARWIN }, bed(), cold.id, 1, { x: 0, y: 0 });
      expect(res.why).toBe('climate');
    }
  });
  it('fits as many wherever it’s dropped, and the bed’s label says that number beforehand', () => {
    // A bed already half full: the room left mustn't depend on the drop point, and the label (fitsOnGrid) must match.
    const first = dropInBed(input([bed()]), bed(), 'capsicum', 3, { x: 0, y: 80 });
    const state = input([bed()], first.plantings);
    const label = fitsOnGrid(state, 'broccoli', 20)['bed-1'];
    expect(label.room).toBeGreaterThan(0);
    for (const at of [{ x: 0, y: -110 }, { x: -55, y: -40 }, { x: 37, y: 13 }, { x: 0, y: 0 }]) {
      const res = dropInBed(state, bed(), 'broccoli', 20, at);
      expect(res.units).toBe(label.room);
      for (const s of res.added[0].spots!) expect(onGrid(s.x, 60, cellOf(records.broccoli, bed()).w) && onGrid(s.y, 120, cellOf(records.broccoli, bed()).h)).toBe(true);
    }
  });
  it('leaves room taken by what’s growing at the same time', () => {
    const first = dropInBed(input([bed()]), bed(), 'tomato', 2, { x: 0, y: 0 });
    const second = dropInBed(input([bed()], first.plantings), bed(), 'tomato', 2, { x: 0, y: 0 });
    const all = [...footprints(first.added[0], records.tomato), ...footprints(second.added[0], records.tomato)];
    for (let i = 0; i < all.length; i += 1) for (let j = i + 1; j < all.length; j += 1) expect(gapBetween(all[i], all[j])).toBeGreaterThanOrEqual(-0.5);
  });
});

describe('dropping a plant on a pot garden', () => {
  it('makes one pot per plant at its pot size', () => {
    const res = dropInPots(input([zone]), zone, 'basil', 3, { x: 0, y: 500 });
    expect(res.units).toBe(3);
    expect(res.pots).toHaveLength(3);
    expect(new Set(res.pots.map(p => p.id)).size).toBe(3);
    expect(res.plantings.filter(p => res.pots.some(q => q.id === p.areaId))).toHaveLength(3);
  });
  it('says why when no pot can be made', () => {
    const res = dropInPots(input([zone]), zone, 'sweet-corn', 2, { x: 0, y: 500 });
    expect(res.units).toBe(0);
    expect(res.why).toBeTruthy();
  });
  it('stops when the zone is full, keeping the pots made', () => {
    const small: Area = { ...zone, widthCm: 130, lengthCm: 70 };
    const res = dropInPots(input([small]), small, 'basil', 20, { x: 0, y: 500 });
    expect(res.units).toBeGreaterThan(0);
    expect(res.units).toBeLessThan(20);
    expect(res.why).toBeUndefined();
  });
});

describe('planned and planted', () => {
  const p: Planting = { id: 'tomato-1', areaId: 'bed-1', plantId: 'tomato', method: 'seedling', plantedOn: '2026-10-20', count: 1, spots: [{ x: 0, y: 0, pinned: false }] };
  it('is planned until ticked, and overdue once its day has passed', () => {
    expect(stateOf(p, '2026-10-01')).toBe('planned');
    expect(stateOf(p, '2026-11-01')).toBe('overdue');
    expect(stateOf({ ...p, planted: true }, '2026-11-01')).toBe('planted');
  });
  it('ticks and unticks one planting', () => {
    const ticked = setPlanted([p, { ...p, id: 'tomato-2' }], 'tomato-1', true);
    expect(ticked[0].planted).toBe(true);
    expect(ticked[1].planted).toBeUndefined();
    const back = setPlanted(ticked, 'tomato-1', false);
    expect('planted' in back[0]).toBe(false);
  });
  it('counts wanted, planned, planted and left, with plants the plan doesn’t list', () => {
    const list: Planting[] = [
      { ...p, count: 2, spots: [{ x: 0, y: 0, pinned: false }, { x: 50, y: 0, pinned: false }], planted: true },
      { ...p, id: 'tomato-2' },
      { id: 'basil-1', areaId: 'bed-1', plantId: 'basil', method: 'seedling', plantedOn: '2026-10-20', count: 1, spots: [{ x: 0, y: 60, pinned: false }] },
      { ...p, id: 'ghost-1', plantId: 'not-a-plant' },
    ];
    const rows = planRows([{ plantId: 'tomato', count: 6 }, { plantId: 'nope', count: 1 }], list, records, MELB, '2026-10-20');
    expect(rows.find(r => r.plantId === 'tomato')).toEqual({ plantId: 'tomato', wanted: 6, planned: 3, planted: 2, left: 3 });
    expect(rows.find(r => r.plantId === 'basil')).toEqual({ plantId: 'basil', wanted: 1, planned: 1, planted: 0, left: 0 });
    expect(rows.some(r => r.plantId === 'nope' || r.plantId === 'not-a-plant')).toBe(false);
    // Long gone from the ground: not counted.
    expect(planRows([{ plantId: 'tomato', count: 1 }], list, records, MELB, '2029-01-01')[0].planned).toBe(0);
  });
});

describe('suggestions beyond the plan', () => {
  const suggested = [{ plantId: 'tomato', count: 6 }, { plantId: 'lettuce', count: 9 }, { plantId: 'basil', count: 2 }];
  it('suggests a plant not in the plan in full', () => {
    expect(stillSuggested(suggested, [])).toEqual([
      { plantId: 'tomato', total: 6, have: 0, more: 6 },
      { plantId: 'lettuce', total: 9, have: 0, more: 9 },
      { plantId: 'basil', total: 2, have: 0, more: 2 },
    ]);
  });
  it('suggests the difference when the amount goes up, and nothing for plants wanted as much or more', () => {
    const wants = [{ plantId: 'tomato', count: 4 }, { plantId: 'lettuce', count: 9 }, { plantId: 'basil', count: 5 }];
    expect(stillSuggested(suggested, wants)).toEqual([{ plantId: 'tomato', total: 6, have: 4, more: 2 }]);
  });
});

describe('ticking a planting job on Home', () => {
  it('ticks the plantings planted when they go into the ground, not when seed goes into punnets', async () => {
    const { plantedByJob } = await import('../planner');
    const base = { areaId: 'bed-1', plantId: 'tomato', plantedOn: '2026-10-25', count: 1, patch: { x: 0, y: 0, w: 30, h: 30, pinned: false } };
    const punnet = { ...base, id: 'tomato-1', method: 'punnet seed' as const };
    const direct = { ...base, id: 'bean-1', plantId: 'beans', method: 'direct seed' as const };
    expect(plantedByJob([punnet], { kind: 'sow', plantingIds: ['tomato-1'] }, true)).toBeNull();
    expect(plantedByJob([punnet], { kind: 'plant out', plantingIds: ['tomato-1'] }, true)?.[0].planted).toBe(true);
    expect(plantedByJob([direct], { kind: 'sow', plantingIds: ['bean-1'] }, true)?.[0].planted).toBe(true);
    expect(plantedByJob([{ ...direct, planted: true }], { kind: 'sow', plantingIds: ['bean-1'] }, false)?.[0].planted).toBeFalsy();
  });
});

describe('growing less of a crop', () => {
  it('keeps its share of each sowing, never planted ones', async () => {
    const { trimTo } = await import('../planner');
    const patch = (id: string, day: string, extra = {}) => ({ id, areaId: 'bed-1', plantId: 'carrot', method: 'direct seed' as const, plantedOn: day, count: 16, patch: { x: 0, y: 0, w: 30, h: 30, pinned: false }, ...extra });
    const list = [
      ...Array.from({ length: 6 }, (_, i) => patch(`carrot-a${i}`, '2026-10-01')),
      ...Array.from({ length: 6 }, (_, i) => patch(`carrot-b${i}`, '2027-01-01')),
      patch('carrot-planted', '2026-10-01', { planted: true }),
    ];
    const out = trimTo(list, ['carrot'], 12, 4);
    expect(out.filter(p => p.plantedOn === '2026-10-01' && !p.planted)).toHaveLength(2);
    expect(out.filter(p => p.plantedOn === '2027-01-01')).toHaveLength(2);
    expect(out.some(p => p.id === 'carrot-planted')).toBe(true);
  });
  it('takes plants off a row of single plants rather than the whole row', async () => {
    const { trimTo } = await import('../planner');
    const row = { id: 'zucchini-1', areaId: 'bed-1', plantId: 'zucchini', method: 'seedling' as const, plantedOn: '2026-10-01', count: 6, spots: Array.from({ length: 6 }, (_, i) => ({ x: i * 60, y: 0, pinned: false })) };
    const [z] = trimTo([row], ['zucchini'], 6, 3);
    expect(z.count).toBe(3);
    expect(z.spots).toHaveLength(3);
  });
});

describe('growing less of a crop sown little and often', () => {
  it('keeps about the share asked across the year, not one on every sowing day', async () => {
    const { trimTo } = await import('../planner');
    const days = Array.from({ length: 20 }, (_, i) => `2026-${String(10 + Math.floor(i / 10)).padStart(2, '0')}-${String(1 + (i % 10) * 2).padStart(2, '0')}`);
    const list = days.map((d, i) => ({ id: `carrot-${i}`, areaId: 'bed-1', plantId: 'carrot', method: 'direct seed' as const, plantedOn: d, count: 16, patch: { x: 0, y: 0, w: 30, h: 30, pinned: false } }));
    const out = trimTo(list, ['carrot'], 20, 5);
    expect(out).toHaveLength(5);
    expect(new Set(out.map(p => p.plantedOn)).size).toBe(5);
  });
});
