import { describe, expect, it } from 'vitest';

import { RECORDS } from '../../data/catalogue';
import { addDays, toDay } from '../dates';
import type { Area } from '../gardenMap';
import { addToArea } from '../placing';
import { inGround } from '../plantings';
import { MIN_GAP_DAYS, bedYear, familyBefore, gapCrops, shiftPlanting } from '../yearPlan';
import { climateOf } from './climates';

const MELB = climateOf('3000');
const records = Object.fromEntries(RECORDS.map(r => [r.id, r]));
const beginner = { experience: 'none' as const, pets: [], children: false };
const bed: Area = { id: 'bed-1', kind: 'bed', name: '', shape: 'rect', widthCm: 240, lengthCm: 120, x: 0, y: 0, rotation: 0 };
const put = (plantId: string, from: string, plantings = [] as ReturnType<typeof addToArea>['plantings']) =>
  addToArea({ garden: { id: 'g', name: 'G', postcode: '3000', northDeg: 0, areas: { [bed.id]: bed } }, plantings, records, climate: MELB, household: beginner, from, stagger: false }, bed, plantId, 2).plantings;

describe('the garden’s year', () => {
  const from = '2026-12-14', to = '2027-12-14';
  it('shows a crop as a bar and the empty rest of the year as gaps', () => {
    const plantings = put('zucchini', from);
    const { bars, gaps } = bedYear(bed, plantings, records, MELB, from, to);
    expect(bars).toHaveLength(1);
    expect(bars[0].lane).toBe(0);
    const end = inGround(plantings[0], records.zucchini, MELB).to;
    expect(bars[0].end).toBe(end);
    expect(bars[0].count).toBe(2);
    // After the zucchini comes out, the bed is free to the end of the window.
    expect(gaps).toHaveLength(1);
    expect(gaps[0].start).toBe(end);
    expect(gaps[0].days).toBeGreaterThanOrEqual(MIN_GAP_DAYS);
  });
  it('stacks crops that overlap in time, and an empty bed is one long gap', () => {
    const two = put('lettuce', from, put('zucchini', from));
    const { bars } = bedYear(bed, two, records, MELB, from, to);
    expect(new Set(bars.map(b => b.lane)).size).toBeGreaterThanOrEqual(2);
    for (const lane of new Set(bars.map(b => b.lane))) {
      const inLane = bars.filter(b => b.lane === lane).sort((a, b) => toDay(a.start) - toDay(b.start));
      for (let i = 1; i < inLane.length; i += 1) expect(toDay(inLane[i].start)).toBeGreaterThanOrEqual(toDay(inLane[i - 1].end));
    }
    const empty = bedYear(bed, [], records, MELB, from, to);
    expect(empty.bars).toEqual([]);
    expect(empty.gaps).toEqual([{ start: from, end: to, days: toDay(to) - toDay(from) }]);
  });
  it('suggests crops for a gap that give a first pick before it ends, rotating the family', () => {
    const plantings = put('zucchini', from);
    const { gaps } = bedYear(bed, plantings, records, MELB, from, to);
    const fam = familyBefore(bed, plantings, records, MELB, gaps[0].start);
    expect(fam).toBe(records.zucchini.identity.family);
    const crops = gapCrops(RECORDS, bed, MELB, gaps[0], { afterFamily: fam, planned: ['silverbeet'] });
    expect(crops.length).toBeGreaterThan(0);
    for (const c of crops) {
      expect(c.record.identity.family).not.toBe(fam);
      expect(toDay(addDays(c.plantOn, c.record.harvest.daysToFirstPick))).toBeLessThanOrEqual(toDay(gaps[0].end));
    }
    if (crops.some(c => c.record.id === 'silverbeet')) expect(crops[0].record.id).toBe('silverbeet');
  });
  it('shows a bed full of patches going in on one day as one bar', () => {
    const lots = addToArea({ garden: { id: 'g', name: 'G', postcode: '3000', northDeg: 0, areas: { [bed.id]: bed } }, plantings: [], records, climate: MELB, household: beginner, from: '2027-04-26', stagger: false }, bed, 'garlic', 20).plantings;
    expect(lots.length).toBeGreaterThan(1);
    const { bars } = bedYear(bed, lots, records, MELB, from, to);
    const sameDay = new Set(lots.map(p => p.plantedOn)).size;
    expect(bars).toHaveLength(sameDay);
    expect(bars.reduce((n, b) => n + b.count, 0)).toBe(lots.length);
  });
  it('moves a planting by weeks only within its planting window', () => {
    const p = put('zucchini', from)[0];
    const later = shiftPlanting(p, records.zucchini, MELB, 1);
    expect(later?.plantedOn).toBe(addDays(p.plantedOn, 7));
    // Zucchini can't start in the middle of winter.
    expect(shiftPlanting(p, records.zucchini, MELB, 26)).toBeNull();
  });
});
