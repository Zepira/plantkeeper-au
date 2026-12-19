import { describe, expect, it } from 'vitest';

import { RECORDS } from '../../data/catalogue';
import { type Area, type Garden, bounds, overlaps, quickBeds } from '../gardenMap';
import type { PlaceInput } from '../placing';
import { POT_SIZES, QUICK_POTS_MAX, quickPotGarden, shareOut, addPots, bedForLeftovers, emptyPot, fillGarden, freeSpot, potFor, potsIn, resizePot, roomFor, zoneSummary } from '../pots';
import { addToArea } from '../placing';
import { climateOf } from './climates';

const MELB = climateOf('3000');
const records = Object.fromEntries(RECORDS.map(r => [r.id, r]));
const beginner = { experience: 'none' as const, pets: [], children: false };
const zone = (w = 300, l = 120): Area => ({ id: 'pot-garden-1', kind: 'pot garden', name: 'Balcony', shape: 'rect', widthCm: w, lengthCm: l, x: 0, y: 500, rotation: 0 });
const smallBed: Area = { id: 'bed-1', kind: 'bed', name: '', shape: 'rect', widthCm: 60, lengthCm: 60, x: 0, y: 0, rotation: 0 };
const garden = (areas: Area[]): Garden => ({ id: 'g', name: 'G', postcode: '3000', northDeg: 0, areas: Object.fromEntries(areas.map(a => [a.id, a])) });
const input = (areas: Area[]): PlaceInput => ({ garden: garden(areas), plantings: [], records, climate: MELB, household: beginner, from: '2026-10-20', stagger: false });

describe('pot gardens', () => {
  it('sizes a pot from the plant’s minimum, to the next standard size', () => {
    const tomato = records.tomato;
    const p = potFor(tomato)!;
    expect(POT_SIZES).toContain(p.diameterCm as (typeof POT_SIZES)[number]);
    expect(p.diameterCm).toBeGreaterThanOrEqual(tomato.space.pot!.minDiameterCm);
    expect(p.depthCm).toBeGreaterThanOrEqual(tomato.space.pot!.minDepthCm);
  });
  it('finds room for pots in rows, clear of each other, until the zone is full', () => {
    const z = zone(130, 60); // room for two 40 cm pots with a 10 cm gap (each needs 60 cm with its gaps)
    const placed: Area[] = [];
    for (let i = 0; i < 5; i += 1) {
      const at = freeSpot(z, 40, placed);
      if (!at) break;
      placed.push({ id: `pot-${i}`, kind: 'pot', name: '', shape: 'circle', diameterCm: 40, x: at.x, y: at.y, rotation: 0 });
    }
    expect(placed.length).toBe(2);
    expect(overlaps({ ...placed[0], diameterCm: 60 }, placed[1])).toBe(false);
  });
  it('fills the beds first, then adds pots to the pot garden for what’s left', () => {
    const wants = [{ plantId: 'tomato', count: 4 }, { plantId: 'basil', count: 2 }];
    const res = fillGarden(input([smallBed, zone()]), wants);
    expect(res.pots.length).toBeGreaterThan(0);
    expect(res.pots.every(p => p.kind === 'pot' && p.shape === 'circle')).toBe(true);
    const inPots = res.plantings.filter(p => res.pots.some(pot => pot.id === p.areaId));
    expect(inPots.length).toBe(res.pots.length);
    expect((res.placed.tomato ?? 0) + (res.left.tomato ?? 0)).toBe(4);
    // Each new pot sits inside the zone.
    for (const p of res.pots) expect(Math.abs(p.y - 500)).toBeLessThanOrEqual(60);
  });
  it('puts a plant whose row spacing is wider than its minimum pot in its own pot (one plant to a pot)', () => {
    const res = fillGarden(input([zone(330, 90)]), [{ plantId: 'mint', count: 2 }]);
    expect(res.pots).toHaveLength(2);
    expect(res.left).toEqual({});
    expect(res.pots[0].diameterCm).toBe(potFor(records.mint)!.diameterCm);
  });
  it('shares a bed that is too small between the crops, rather than giving it all to the first', () => {
    const bed: Area = { ...smallBed, widthCm: 120, lengthCm: 120 };
    const res = fillGarden(input([bed]), [{ plantId: 'lettuce', count: 40 }, { plantId: 'beetroot', count: 40 }]);
    expect(res.placed.lettuce ?? 0).toBeGreaterThan(0);
    expect(res.placed.beetroot ?? 0).toBeGreaterThan(0);
    // Single plants of one crop on one day are one planting, whatever the rounds.
    const keys = res.plantings.filter(p => !p.patch).map(p => `${p.areaId}|${p.plantId}|${p.plantedOn}`);
    expect(new Set(keys).size).toBe(keys.length);
  });
  it('leaves what doesn’t fit, and sizes a bed for it', () => {
    const res = fillGarden(input([smallBed]), [{ plantId: 'tomato', count: 6 }]);
    expect(res.pots).toEqual([]);
    expect(res.left.tomato).toBeGreaterThan(0);
    const bed = bedForLeftovers(res.left, records)!;
    expect(bed.widthCm).toBe(120);
    expect(bed.lengthCm).toBeGreaterThanOrEqual(120);
    expect(bed.lengthCm % 30).toBe(0);
    expect(bedForLeftovers({}, records)).toBeNull();
  });
});

describe('managing a pot garden', () => {
  const z = zone(300, 120);
  it('adds pots by count and size until it fills, and counts the room left', () => {
    const before = roomFor(z, [z], 40);
    const added = addPots(z, [z], 3, 40);
    expect(added).toHaveLength(3);
    expect(potsIn(z, [z, ...added])).toHaveLength(3);
    expect(roomFor(z, [z, ...added], 40)).toBe(before - 3);
    const many = addPots(z, [z], 100, 40);
    expect(many.length).toBe(before);
    for (const a of many) for (const b of many) if (a !== b) expect(overlaps(a, b)).toBe(false);
  });
  it('sums up pots, planted ones and room for more', () => {
    const pots = addPots(z, [z], 2, 40);
    const res = addToArea(input([z, ...pots]), pots[0], 'basil', 1);
    const s = zoneSummary(z, [z, ...pots], res.plantings, records, MELB, '2026-10-20');
    expect(s).toMatchObject({ pots: 2, planted: 1, roomSize: 30 });
    expect(s.room).toBeGreaterThan(0);
  });
  it('resizes a pot one standard size at a time, and stops at the ends', () => {
    const pot: Area = { id: 'pot-1', kind: 'pot', name: '', shape: 'circle', diameterCm: 40, depthCm: 32, x: 0, y: 0, rotation: 0 };
    expect(resizePot(pot, 1)).toMatchObject({ diameterCm: 45, depthCm: 36 });
    expect(resizePot(pot, -1)).toMatchObject({ diameterCm: 35 });
    expect(resizePot({ ...pot, diameterCm: 70 }, 1)).toBeNull();
    expect(resizePot({ ...pot, diameterCm: 25 }, -1)).toBeNull();
  });
  it('empties a pot: plants still to go in are dropped, growing ones pulled out that day', () => {
    const list = [
      { id: 'a', areaId: 'pot-1', plantId: 'basil', method: 'seedling' as const, plantedOn: '2026-10-01', count: 1, spots: [{ x: 0, y: 0, pinned: false }] },
      { id: 'b', areaId: 'pot-1', plantId: 'basil', method: 'seedling' as const, plantedOn: '2027-01-01', count: 1, spots: [{ x: 0, y: 0, pinned: false }] },
      { id: 'c', areaId: 'pot-2', plantId: 'basil', method: 'seedling' as const, plantedOn: '2026-10-01', count: 1, spots: [{ x: 0, y: 0, pinned: false }] },
    ];
    const out = emptyPot('pot-1', list, '2026-12-16');
    expect(out.map(p => p.id)).toEqual(['a', 'c']);
    expect(out[0].removedOn).toBe('2026-12-16');
    expect(out[1].removedOn).toBeUndefined();
  });
});

describe('fair shares of the ground', () => {
  it('gives small asks all they want and splits the rest evenly', () => {
    expect(shareOut([{ id: 'a', demand: 1 }, { id: 'b', demand: 10 }, { id: 'c', demand: 10 }], 7)).toEqual({ a: 1, b: 3, c: 3 });
    expect(shareOut([{ id: 'a', demand: 1 }, { id: 'b', demand: 2 }], 10)).toEqual({ a: 1, b: 2 });
    expect(shareOut([{ id: 'a', demand: 1 }], -3)).toEqual({ a: 0 });
  });
});

describe('quick-start pot garden (ADR 0016)', () => {
  it('makes a space that holds about that many pots of the size', () => {
    const zone = quickPotGarden(6, 40, []);
    expect(zone.kind).toBe('pot garden');
    expect(addPots(zone, [zone], 6, 40)).toHaveLength(6);
    // Not a great deal bigger than it needs to be.
    expect(addPots(zone, [zone], 20, 40).length).toBeLessThanOrEqual(12);
    for (const n of [1, 3, 10, 24]) expect(addPots(quickPotGarden(n, 30, []), [], n, 30)).toHaveLength(n);
  });
  it('goes south of the beds already there, clear of them', () => {
    const beds = quickBeds(3, 120, 240, []);
    const zone = quickPotGarden(4, 30, beds);
    expect(beds.some(b => overlaps(b, zone))).toBe(false);
    expect(bounds(zone).minY).toBeGreaterThanOrEqual(Math.max(...beds.map(b => bounds(b).maxY)) + 60);
    const second = quickPotGarden(4, 30, [...beds, zone]);
    expect(second.id).not.toBe(zone.id);
    expect(overlaps(second, zone)).toBe(false);
  });
  it('keeps to at most 24 pots and at least one', () => {
    const big = quickPotGarden(500, 40, []), most = quickPotGarden(QUICK_POTS_MAX, 40, []);
    expect([big.widthCm, big.lengthCm]).toEqual([most.widthCm, most.lengthCm]);
    expect(addPots(quickPotGarden(0, 40, []), [], 1, 40)).toHaveLength(1);
  });
});
