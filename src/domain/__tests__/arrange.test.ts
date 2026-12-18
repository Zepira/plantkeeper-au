import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import { RECORDS, recordById } from '../../data/catalogue';
import { autoArrange, followOn, mergeWants } from '../arrange';
import { type PlanIssueCode, checkPlan } from '../checkPlan';
import { addDays } from '../dates';
import type { Area, Garden } from '../gardenMap';
import { footprints, placeAt, togglePin } from '../plantings';
import { climateOf } from './climates';

const get = (id: string) => recordById(id)!;
const records = Object.fromEntries(RECORDS.map(r => [r.id, r]));
const MELB = climateOf('3000');
const beginner = { experience: 'none' as const, pets: [], children: false };
const bed: Area = { id: 'bed-1', kind: 'bed', name: '', shape: 'rect', widthCm: 120, lengthCm: 240, x: 0, y: 0, rotation: 0 };
const gardenOf = (a: Area, northDeg = 0): Garden => ({ id: 'g', name: 'G', postcode: '3000', northDeg, areas: { [a.id]: a } });

describe('auto-arrange', () => {
  it('fills a bed with what was asked for, tall plants on the south side', () => {
    const { plantings, unplaced } = autoArrange({
      area: bed, northDeg: 0, plantings: [], records, climate: MELB, from: '2026-10-20', stagger: false,
      wants: [{ plantId: 'tomato', count: 2 }, { plantId: 'basil', count: 2 }, { plantId: 'lettuce', count: 2 }],
    });
    expect(unplaced).toEqual([]);
    const tomatoes = plantings.find(p => p.plantId === 'tomato')!, basil = plantings.find(p => p.plantId === 'basil')!;
    expect(tomatoes.count).toBe(2);
    // North is up (-y): the tomatoes sit further south (+y) than the basil.
    const meanY = (xs: { y: number }[]) => xs.reduce((s, p) => s + p.y, 0) / xs.length;
    expect(meanY(tomatoes.spots!)).toBeGreaterThan(meanY(basil.spots!));
    expect(plantings.filter(p => p.plantId === 'lettuce').every(p => !!p.patch)).toBe(true);
  });
  it('puts the tall plants on the true south side when the map is turned', () => {
    const { plantings } = autoArrange({
      area: bed, northDeg: 180, plantings: [], records, climate: MELB, from: '2026-10-20', stagger: false,
      wants: [{ plantId: 'tomato', count: 2 }, { plantId: 'basil', count: 2 }],
    });
    const meanY = (id: string) => { const s = plantings.find(p => p.plantId === id)!.spots!; return s.reduce((t, p) => t + p.y, 0) / s.length; };
    expect(meanY('tomato')).toBeLessThan(meanY('basil'));
  });
  it('leaves pinned plants where they are and counts them', () => {
    const pinned = togglePin({ ...placeAt(get('tomato'), bed, { x: 30, y: -100 }, '2026-10-25', []) });
    const { plantings } = autoArrange({
      area: bed, northDeg: 0, plantings: [pinned], records, climate: MELB, from: '2026-10-20', stagger: false,
      wants: [{ plantId: 'tomato', count: 2 }],
    });
    const tomatoes = plantings.filter(p => p.plantId === 'tomato');
    expect(tomatoes.reduce((s, p) => s + p.count, 0)).toBe(2);
    expect(tomatoes.some(p => p.id === pinned.id && p.spots![0].x === 30 && p.spots![0].y === -100)).toBe(true);
  });
  it('replaces unpinned plants and keeps past ones', () => {
    const old = placeAt(get('lettuce'), bed, { x: 0, y: 0 }, '2025-09-01', []);
    const loose = placeAt(get('basil'), bed, { x: 0, y: 0 }, '2026-10-25', [old.id]);
    const { plantings } = autoArrange({ area: bed, northDeg: 0, plantings: [old, loose], records, climate: MELB, from: '2026-10-20', stagger: false, wants: [] });
    expect(plantings.map(p => p.id)).toEqual([old.id]);
  });
  it('says what did not fit, and why', () => {
    const pot: Area = { id: 'pot-1', kind: 'pot', name: '', shape: 'circle', diameterCm: 30, depthCm: 25, x: 0, y: 0, rotation: 0 };
    const r = autoArrange({ area: pot, northDeg: 0, plantings: [], records, climate: MELB, from: '2026-10-20', stagger: false, wants: [{ plantId: 'pumpkin', count: 1 }, { plantId: 'radish', count: 9 }] });
    expect(r.unplaced).toContainEqual({ plantId: 'pumpkin', count: 1, why: 'container' });
    expect(r.unplaced.find(u => u.plantId === 'radish')?.why).toBe('no room');
  });
  it('staggers a crop into batches a few weeks apart', () => {
    const { plantings } = autoArrange({ area: bed, northDeg: 0, plantings: [], records, climate: MELB, from: '2026-09-01', stagger: true, wants: [{ plantId: 'lettuce', count: 4 }] });
    const dates = [...new Set(plantings.map(p => p.plantedOn))];
    expect(dates.length).toBeGreaterThan(1);
  });
});

describe('succession in one spot', () => {
  it('follows a crop with another over the same ground', () => {
    const radish = placeAt(get('radish'), bed, { x: 0, y: 0 }, '2026-09-01', []);
    const lettuce = followOn(radish, get('radish'), get('lettuce'), bed, '2026-10-20', [radish.id]);
    expect(lettuce.patch).toMatchObject({ x: radish.patch!.x, y: radish.patch!.y });
    const beans = followOn(radish, get('radish'), get('capsicum'), bed, '2026-10-20', [radish.id]);
    expect(beans.spots!.length).toBeGreaterThanOrEqual(1);
    expect(footprints(beans, get('capsicum')).length).toBe(beans.count);
  });
});

/*
 * The property PLAN §6a.3 asks for: whatever the garden, auto-arrange's plan has no errors from checkPlan about where
 * plants are, and none of the warnings it avoids (crowding, shade, neighbours). Errors about the plant itself (not
 * suited, pot too small, timing chosen by the person) aren't about placement.
 */
const PLACEMENT: PlanIssueCode[] = ['crowded', 'close', 'outside-area', 'over-the-edge', 'patch-crowded', 'patch-full', 'not-in-an-area', 'shaded', 'keep-apart'];
const PLACES = ['3000', '2000', '4000', '0800', '7000', '6000', '5000', '0870', '2480'].map(climateOf);
const IDS = RECORDS.map(r => r.id);

const areaArb = fc.oneof(
  fc.record({ kind: fc.constantFrom('bed', 'plot', 'box', 'bag'), w: fc.integer({ min: 30, max: 400 }), l: fc.integer({ min: 30, max: 400 }), rot: fc.integer({ min: -24, max: 24 }) })
    .map(({ kind, w, l, rot }): Area => ({ id: 'a-1', kind: kind as Area['kind'], name: '', shape: 'rect', widthCm: w, lengthCm: l, depthCm: 40, x: 0, y: 0, rotation: rot * 15 })),
  fc.record({ d: fc.integer({ min: 20, max: 150 }), depth: fc.integer({ min: 15, max: 80 }) })
    .map(({ d, depth }): Area => ({ id: 'a-1', kind: 'pot', name: '', shape: 'circle', diameterCm: d, depthCm: depth, x: 0, y: 0, rotation: 0 })),
);

describe('auto-arrange, on random gardens', () => {
  it('never makes a placement error', () => {
    fc.assert(fc.property(
      areaArb,
      fc.integer({ min: -180, max: 180 }),
      fc.uniqueArray(fc.constantFrom(...IDS), { minLength: 1, maxLength: 6 }),
      fc.array(fc.integer({ min: 1, max: 6 }), { minLength: 6, maxLength: 6 }),
      fc.integer({ min: 0, max: PLACES.length - 1 }),
      fc.integer({ min: 0, max: 364 }),
      fc.boolean(),
      (area, northDeg, ids, counts, place, day, stagger) => {
        const climate = PLACES[place], from = addDays('2027-01-01', day);
        const { plantings } = autoArrange({ area, northDeg, plantings: [], records, climate, from, stagger, wants: ids.map((plantId, i) => ({ plantId, count: counts[i] })) });
        const issues = checkPlan({ garden: gardenOf(area, northDeg), plantings, records, climate, household: beginner, today: from });
        const bad = issues.filter(i => PLACEMENT.includes(i.code));
        expect(bad).toEqual([]);
      },
    ), { numRuns: 1000 });
  }, 600_000);
});

describe('merging wants', () => {
  it('keeps the larger count of each plant, the first list\'s order, then new plants', () => {
    expect(mergeWants([{ plantId: 'tomato', count: 4 }, { plantId: 'basil', count: 2 }], [{ plantId: 'basil', count: 5 }, { plantId: 'tomato', count: 1 }, { plantId: 'carrot', count: 3 }]))
      .toEqual([{ plantId: 'tomato', count: 4 }, { plantId: 'basil', count: 5 }, { plantId: 'carrot', count: 3 }]);
  });
});

describe('neat rows', () => {
  it('puts a crop in east–west rows at its own spacing, from the south edge, in as few rows as it needs', () => {
    const { plantings } = autoArrange({ area: bed, northDeg: 0, plantings: [], records, climate: MELB, from: '2026-10-20', stagger: false, wants: [{ plantId: 'capsicum', count: 6 }] });
    const spots = plantings.flatMap(p => p.spots ?? []);
    expect(spots).toHaveLength(6);
    const step = get('capsicum').space.spacingCm.inRow;
    const rows = [...new Set(spots.map(s => s.y))];
    const perRow = Math.floor(bed.widthCm! / step);
    expect(rows.length).toBe(Math.ceil(6 / perRow));
    // The first row sits against the south edge (north is up, so south is +y), and plants in a row are a step apart.
    expect(Math.max(...rows)).toBeCloseTo(bed.lengthCm! / 2 - step / 2, 0);
    for (const y of rows) {
      const xs = spots.filter(s => s.y === y).map(s => s.x).sort((a, b) => a - b);
      xs.slice(1).forEach((x, i) => expect(x - xs[i]).toBeCloseTo(step, 0));
    }
  });
  it('keeps each crop in its own rows rather than mixing them', () => {
    const { plantings } = autoArrange({ area: bed, northDeg: 0, plantings: [], records, climate: MELB, from: '2026-10-20', stagger: false,
      wants: [{ plantId: 'capsicum', count: 4 }, { plantId: 'basil', count: 4 }] });
    const rowsOf = (id: string) => new Set(plantings.filter(p => p.plantId === id).flatMap(p => p.spots ?? []).map(s => s.y));
    const shared = [...rowsOf('capsicum')].filter(y => rowsOf('basil').has(y));
    expect(shared).toEqual([]);
  });
});
