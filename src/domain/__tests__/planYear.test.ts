import { describe, expect, it } from 'vitest';

import { RECORDS } from '../../data/catalogue';
import { toDay } from '../dates';
import type { Area } from '../gardenMap';
import { type PlaceInput, addToArea } from '../placing';
import { planYear } from '../planYear';
import { footprints, gapBetween, inGround, overlapsInTime } from '../plantings';
import { seasonsAhead } from '../seasonPlan';
import { shiftWithFollowers } from '../yearPlan';
import { climateOf } from './climates';

const MELB = climateOf('3000');
const records = Object.fromEntries(RECORDS.map(r => [r.id, r]));
const beginner = { experience: 'none' as const, pets: [], children: false };
const bed: Area = { id: 'bed-1', kind: 'bed', name: '', shape: 'rect', widthCm: 240, lengthCm: 120, x: 0, y: 0, rotation: 0 };
const today = '2026-12-14';
const input = (plantings = [] as PlaceInput['plantings']): PlaceInput => ({
  garden: { id: 'g', name: 'G', postcode: '3000', northDeg: 0, areas: { [bed.id]: bed } }, plantings, records, climate: MELB, household: beginner, from: today, stagger: false,
});

describe('plan my year', () => {
  const wants = [{ plantId: 'zucchini', count: 1 }, { plantId: 'onion', count: 6 }, { plantId: 'lettuce', count: 2 }];
  const seasons = seasonsAhead(MELB, today);
  const res = planYear(input(), wants, seasons, today);

  it('fills each season with what it needs, so crops follow each other through the bed', () => {
    expect(res.seasons).toHaveLength(4);
    const ids = new Set(res.plantings.map(p => p.plantId));
    expect(ids.has('zucchini')).toBe(true);
    expect(ids.has('onion')).toBe(true);
    // Zucchini goes in during summer; onions later, once the days are shortening.
    const zucchini = res.plantings.find(p => p.plantId === 'zucchini')!, onion = res.plantings.find(p => p.plantId === 'onion')!;
    expect(toDay(onion.plantedOn)).toBeGreaterThan(toDay(zucchini.plantedOn));
    expect(res.seasons[0].placed.zucchini).toBe(1);
  });
  it('never puts two crops in the same ground at the same time', () => {
    const ps = res.plantings;
    for (let i = 0; i < ps.length; i += 1) {
      for (let j = i + 1; j < ps.length; j += 1) {
        const a = ps[i], b = ps[j], ra = records[a.plantId], rb = records[b.plantId];
        if (!overlapsInTime(inGround(a, ra, MELB), inGround(b, rb, MELB))) continue;
        for (const fa of footprints(a, ra)) for (const fb of footprints(b, rb)) expect(gapBetween(fa, fb)).toBeGreaterThan(-15);
      }
    }
  });
  it('moves the crops after a planting when it moves later into their ground', () => {
    // A zucchini, then lettuce on the same ground straight after it.
    const z = addToArea(input(), bed, 'zucchini', 1).plantings;
    const zEnd = inGround(z[0], records.zucchini, MELB).to;
    const both = addToArea({ ...input(z), from: zEnd }, bed, 'lettuce', 8).plantings;
    const lettuce = both.filter(p => p.plantId === 'lettuce');
    const shifted = shiftWithFollowers(both, [z[0].id], records, MELB, 1);
    if (shifted) {
      const zMoved = shifted.find(p => p.id === z[0].id)!;
      expect(toDay(zMoved.plantedOn) - toDay(z[0].plantedOn)).toBe(7);
      // Any lettuce whose ground the zucchini now holds longer moved a week too; the rest stayed.
      for (const l of lettuce) {
        const after = shifted.find(p => p.id === l.id)!;
        expect([0, 7]).toContain(toDay(after.plantedOn) - toDay(l.plantedOn));
      }
    }
    // Moving earlier never moves the followers.
    const earlier = shiftWithFollowers(both, [z[0].id], records, MELB, -1);
    if (earlier) for (const l of lettuce) expect(earlier.find(p => p.id === l.id)!.plantedOn).toBe(l.plantedOn);
  });
  it('carries a crop planted in the same spot the day the one before comes out', () => {
    const z = addToArea(input(), bed, 'zucchini', 1).plantings[0];
    const spot = z.spots![0];
    const zEnd = inGround(z, records.zucchini, MELB).to;
    // Silverbeet in the zucchini's spot, from the day it comes out (a week later still inside its window).
    const follower = { id: 'silverbeet-1', areaId: bed.id, plantId: 'silverbeet', method: records.silverbeet.start.beginnerMethod, plantedOn: zEnd, spots: [{ x: spot.x, y: spot.y, pinned: false }], count: 1 };
    const moved = shiftWithFollowers([z, follower], [z.id], records, MELB, 1);
    expect(moved).not.toBeNull();
    expect(toDay(moved!.find(p => p.id === 'silverbeet-1')!.plantedOn) - toDay(zEnd)).toBe(7);
  });
});
