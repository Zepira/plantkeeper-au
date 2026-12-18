import { describe, expect, it } from 'vitest';

import { RECORDS } from '../../data/catalogue';
import type { Estimate } from '../consumption';
import { insideArea } from '../plantings';
import { BED_MAX_L, autoPlan, bedsFor, cropsAYear, kgPerUnit, makeGarden, spareRoom, whatYouNeed } from '../whatYouNeed';
import { Keeping } from '../answers';
import { climateOf } from './climates';

const MELB = climateOf('3000');
const records = Object.fromEntries(RECORDS.map(r => [r.id, r]));
const today = '2026-12-14';
/** A family's year, as the consumption estimate gives it (only the fields used here). */
const estimate = (kg: Record<string, number>): Estimate => ({
  foods: Object.entries(kg).map(([id, typical]) => ({ id, category: 'salad', kgPerYear: { low: typical * 0.8, typical, high: typical * 1.3 } })),
} as unknown as Estimate);
const FAMILY = estimate({ tomato: 40, lettuce: 20, basil: 1, potato: 60, zucchini: 15 });
const ctx = { records, climate: MELB, household: { experience: 'none' as const, pets: [], children: false }, from: today, stagger: false };

describe('what you need', () => {
  it('works out plantings from the yield figure and the ambition', () => {
    const half = whatYouNeed({ estimate: FAMILY, records, climate: MELB, today, ambition: 'half', where: 'beds', spaceM2: null });
    const taste = whatYouNeed({ estimate: FAMILY, records, climate: MELB, today, ambition: 'taste', where: 'beds', spaceM2: null });
    const tom = half.lines.find(l => l.plantId === 'tomato')!;
    expect(tom.count).toBe(Math.ceil(20 / kgPerUnit(records.tomato)! / cropsAYear(records.tomato, MELB)));
    expect(taste.lines.find(l => l.plantId === 'tomato')!.count).toBeLessThan(tom.count);
    expect(tom.why).toMatch(/kg a year/);
  });
  it('keeps low-yield treats in balance: strawberries get about a square metre, however much the family eats', () => {
    const p = whatYouNeed({ estimate: estimate({ strawberry: 30, tomato: 40 }), records, climate: MELB, today, ambition: 'most', where: 'beds', spaceM2: null });
    expect(p.lines.find(l => l.plantId === 'strawberry')!.count).toBeLessThanOrEqual(11);
    expect(p.lines.find(l => l.plantId === 'tomato')!.count).toBeGreaterThan(1);
  });
  it('pots only: one pot per plant at its size, and crops that need the ground left out', () => {
    const p = whatYouNeed({ estimate: FAMILY, records, climate: MELB, today, ambition: 'taste', where: 'pots', spaceM2: null });
    expect(p.beds).toEqual([]);
    for (const l of p.lines) expect(l.where).toBe('pot');
    const total = p.lines.reduce((s, l) => s + l.pot!.pots, 0);
    expect(p.pots.reduce((s, q) => s + q.count, 0)).toBe(total);
    for (const d of p.dropped) expect(records[d.plantId].space.pot).toBeFalsy();
  });
  it('a mix: a few of a kind in pots, more in a bed', () => {
    const p = whatYouNeed({ estimate: FAMILY, records, climate: MELB, today, ambition: 'half', where: 'mix', spaceM2: null });
    expect(p.lines.find(l => l.plantId === 'basil')!.where).toBe('pot');
    expect(p.lines.find(l => l.plantId === 'potato')!.where).toBe('bed');
    expect(p.beds.length).toBeGreaterThan(0);
  });
  it('beds are 1.2 m wide and at most 2.4 m long', () => {
    expect(bedsFor(0)).toEqual([]);
    const beds = bedsFor(40);
    for (const b of beds) { expect(b.widthCm).toBe(120); expect(b.lengthCm).toBeLessThanOrEqual(BED_MAX_L); }
    expect(beds.length).toBeGreaterThan(1);
  });
  it('trims to a small space, halving then dropping the biggest, and says what it cut', () => {
    const all = whatYouNeed({ estimate: FAMILY, records, climate: MELB, today, ambition: 'most', where: 'mix', spaceM2: null });
    const small = whatYouNeed({ estimate: FAMILY, records, climate: MELB, today, ambition: 'most', where: 'mix', spaceM2: 4 });
    expect(all.footprintM2).toBeGreaterThan(4);
    expect(small.footprintM2).toBeLessThanOrEqual(4);
    expect(small.trimmed[0]).toMatch(/^(halved|dropped) the /);
    // Tomatoes give the most for their room, so they're the last of these to be cut.
    const kept = small.lines.map(l => l.plantId);
    if (!kept.includes('tomato')) expect(kept.filter(id => records[id].identity.kind !== 'herb')).toEqual([]);
  });
  it('makes a garden with the beds and pots in place and the plants in them', () => {
    const p = whatYouNeed({ estimate: FAMILY, records, climate: MELB, today, ambition: 'half', where: 'mix', spaceM2: null });
    const { garden, plantings } = makeGarden(p, { id: 'g-2', name: 'Our garden', postcode: '3000' }, ctx);
    const areas = Object.values(garden.areas);
    expect(areas.filter(a => a.kind === 'bed')).toHaveLength(p.beds.length);
    const zone = areas.find(a => a.kind === 'pot garden')!;
    const pots = areas.filter(a => a.kind === 'pot');
    expect(pots.length).toBe(p.pots.reduce((s, q) => s + q.count, 0));
    for (const pot of pots) expect(insideArea(zone, { x: pot.x - zone.x, y: pot.y - zone.y }, (pot.diameterCm ?? 0) / 2 - 1)).toBe(true); // freeSpot rounds to whole cm
    expect(plantings.some(x => x.plantId === 'basil' && garden.areas[x.areaId].kind === 'pot')).toBe(true);
    expect(plantings.some(x => x.plantId === 'potato' && garden.areas[x.areaId].kind === 'bed')).toBe(true);
  });
  it('pots only: small crops get a pot wide enough for a whole patch, and are planted in it', () => {
    const p = whatYouNeed({ estimate: FAMILY, records, climate: MELB, today, ambition: 'taste', where: 'pots', spaceM2: null });
    const lettuce = p.lines.find(l => l.plantId === 'lettuce')!;
    expect(lettuce.pot!.diameterCm).toBeGreaterThanOrEqual(45);
    const { garden, plantings } = makeGarden(p, { id: 'g-3', name: 'Balcony', postcode: '3000' }, ctx);
    const inPots = plantings.filter(x => x.plantId === 'lettuce' && garden.areas[x.areaId].kind === 'pot');
    expect(inPots.length).toBe(lettuce.count);
    const zone = Object.values(garden.areas).find(a => a.kind === 'pot garden')!;
    // The pot garden is shrunk to the pots in it.
    expect(zone.widthCm! * zone.lengthCm!).toBeLessThan(p.pots.reduce((s, q) => s + q.count * (q.diameterCm + 20) ** 2, 0) * 1.6);
  });
  it('sows quick crops in rounds through the year instead of all at once', () => {
    const crops = cropsAYear(records.lettuce, MELB);
    expect(crops).toBeGreaterThan(1);
    const p = whatYouNeed({ estimate: FAMILY, records, climate: MELB, today, ambition: 'half', where: 'beds', spaceM2: null });
    expect(p.lines.find(l => l.plantId === 'lettuce')!.why).toMatch(new RegExp(`${crops} rounds a year`));
  });
  it('in reverse: counts the room left in the pot gardens and fills it from the biggest gaps', () => {
    const p = whatYouNeed({ estimate: FAMILY, records, climate: MELB, today, ambition: 'taste', where: 'pots', spaceM2: null });
    const { garden, plantings } = makeGarden(p, { id: 'g-4', name: 'Balcony', postcode: '3000' }, ctx);
    // Make the pot garden bigger so there's room left.
    const zone = Object.values(garden.areas).find(a => a.kind === 'pot garden')!;
    const bigger = { ...garden, areas: { ...garden.areas, [zone.id]: { ...zone, lengthCm: zone.lengthCm! + 200, y: zone.y + 100 } } };
    const spare = spareRoom(bigger, plantings, records, MELB, today, [{ plantId: 'tomato', gapKg: 30 }, { plantId: 'basil', gapKg: 0.5 }, { plantId: 'potato', gapKg: 50 }]);
    expect(spare.room).toBeGreaterThan(0);
    expect(spare.picks[0].plantId).toBe('potato');
    expect(spare.picks.every(x => x.pots >= 1 && x.pots <= 4)).toBe(true);
    expect(spareRoom(garden, plantings, records, MELB, today, []).picks).toEqual([]);
  });
});

describe('auto-calculate everything', () => {
  it('sizes every food from the family, keeps non-food plants, and grows no more than the house can eat or keep', () => {
    const big = estimate({ tomato: 400, lettuce: 20 });
    const keeping = Keeping.parse({ putBy: [] });
    const out = autoPlan({ estimate: big, records, climate: MELB, today, where: 'beds', keeping }, { selected: ['marigold', 'tomato'], counts: { marigold: 3, tomato: 99 } });
    expect(out.selected).toContain('marigold');
    expect(out.counts.marigold).toBe(3);
    // 400 kg of tomatoes a year with nowhere to keep them: far fewer plants than 400 kg needs.
    const all = Math.ceil(400 / kgPerUnit(records.tomato)! / cropsAYear(records.tomato, MELB));
    expect(out.counts.tomato).toBeLessThan(all);
    expect(out.counts.tomato).not.toBe(99);
  });
});
