import { describe, expect, it } from 'vitest';

import { RECORDS } from '../../data/catalogue';
import { MODEL_DATA } from '../../data/consumption';
import { Answers, Keeping } from '../answers';
import { estimateConsumption } from '../consumption';
import { quickBeds } from '../gardenMap';
import { potFor, quickPotGarden } from '../pots';
import { footprints, gapBetween, inGround, overlapsInTime } from '../plantings';
import { GOAL } from '../choose';
import { MOST_KEEPING, growingSummary, verdictOf, whereOf, withMostKeeping } from '../summary';
import { climateOf } from './climates';

const MELB = climateOf('3000');
const records = Object.fromEntries(RECORDS.map(r => [r.id, r]));
const today = '2026-12-14';
const four = { a: { ageBand: 'adult' as const }, b: { ageBand: 'adult' as const }, c: { ageBand: '9-13' as const }, d: { ageBand: '4-8' as const } };
const estimate = estimateConsumption(Answers.parse({ household: four }), MODEL_DATA, 2);
const garden = (beds: number) => ({ id: 'g', name: 'G', postcode: '3000', northDeg: 0, areas: Object.fromEntries(quickBeds(beds, 120, 240, []).map(b => [b.id, b])) });
const run = (beds: number, plantings = [] as Parameters<typeof growingSummary>[0]['plantings']) => growingSummary({
  estimate, garden: garden(beds), plantings, records, climate: MELB, household: { experience: 'none', pets: [], children: false }, today, keeping: Keeping.parse({}),
});

describe('the growing summary (ADR 0016)', () => {
  const small = run(2), big = run(6);

  it('chooses for the space: no tree in a raised bed, herbs and tomatoes in two beds', () => {
    expect(small.selected.some(id => records[id].identity.kind === 'fruit tree')).toBe(false);
    expect(small.selected).toEqual(expect.arrayContaining(['tomato', 'chives']));
    expect(small.chosen.left.some(l => l.why === 'needs a tree spot')).toBe(true);
  });
  it('plans a year into the beds from what the family eats, without anything planted yet', () => {
    expect(small.plantings.length).toBeGreaterThan(0);
    expect(small.added).toBe(small.plantings.length);
    expect(small.selected.length).toBeGreaterThan(0);
    expect(small.plantings.every(p => small.selected.includes(p.plantId) && garden(2).areas[p.areaId])).toBe(true);
    expect(small.weeksPicking).toBeGreaterThan(0);
    expect(small.weeksPicking).toBeLessThanOrEqual(small.picture.weeks.length);
  });
  it('more beds cover more of what the family eats', () => {
    expect(big.veg.typical).toBeGreaterThan(small.veg.typical);
    expect(small.veg.typical).toBeGreaterThan(0);
    expect(big.veg.typical).toBeLessThanOrEqual(1);
  });
  it('never covers more of a food than the family eats, and says how much of each it gives', () => {
    for (const f of big.foods) {
      expect(f.coveredKg).toBeLessThanOrEqual(f.needKg + 1e-6);
      expect(f.verdict).toBe(verdictOf(f.coveredKg, f.needKg));
    }
    expect(big.foods.some(f => f.verdict === 'most' || f.verdict === 'some')).toBe(true);
    // Best covered first.
    expect(big.foods[0].coveredKg).toBeGreaterThanOrEqual(big.foods[big.foods.length - 1].coveredKg);
  });
  it('never puts two crops in the same ground at the same time', () => {
    const ps = small.plantings;
    for (let i = 0; i < ps.length; i += 1) {
      for (let j = i + 1; j < ps.length; j += 1) {
        const a = ps[i], b = ps[j], ra = records[a.plantId], rb = records[b.plantId];
        if (a.areaId !== b.areaId || !overlapsInTime(inGround(a, ra, MELB), inGround(b, rb, MELB))) continue;
        for (const fa of footprints(a, ra)) for (const fb of footprints(b, rb)) expect(gapBetween(fa, fb)).toBeGreaterThan(-15);
      }
    }
  });
  it('keeps what is already planted and plans around it', () => {
    const inNow = { ...small.plantings[0], id: 'kept-1', plantedOn: '2026-12-01', planted: true };
    const again = run(2, [inNow]);
    expect(again.plantings.some(p => p.id === 'kept-1')).toBe(true);
    expect(again.added).toBe(again.plantings.length - 1);
  });
  it('gives the same plan twice', () => {
    expect(run(2).plantings).toEqual(small.plantings);
  });
  it('words a food\'s share, and knows pots from beds', () => {
    expect([verdictOf(8, 10), verdictOf(3, 10), verdictOf(0.5, 10), verdictOf(0, 10), verdictOf(1, 0)]).toEqual(['most', 'some', 'a little', 'none', 'none']);
    const beds = Object.values(garden(1).areas);
    expect(whereOf(beds)).toBe('beds');
    expect(whereOf([...beds, { id: 'z', kind: 'pot garden', name: '', shape: 'rect', widthCm: 200, lengthCm: 100, x: 900, y: 0, rotation: 0 }])).toBe('mix');
  });
  it('plans for the goal it is given: money is worth more, food grows more', () => {
    const goal = (g: Parameters<typeof growingSummary>[0]['goal']) => growingSummary({
      estimate, garden: garden(3), plantings: [], records, climate: MELB, household: { experience: 'some', pets: [], children: false }, today, keeping: Keeping.parse({}), goal: g,
    });
    const money = goal(GOAL.money), food = goal(GOAL.food);
    expect(money.goal).toEqual(GOAL.money);
    expect(food.selected).toContain('potato');
    expect(money.selected).not.toContain('potato');
    const worth = (s: typeof money) => s.chosen.choices.reduce((n, c) => n + (c.aud ?? 0), 0);
    expect(worth(money)).toBeGreaterThan(worth(food));
    expect(food.veg.typical).toBeGreaterThan(money.veg.typical);
  });
  it('uses the sun map: a garden of shaded beds is not planned with tomatoes', () => {
    const g = garden(3);
    const sun = Object.fromEntries(Object.keys(g.areas).map(id => [id, { summer: 4, spring: 3, winter: 2 }]));
    const shady = growingSummary({ estimate, garden: g, plantings: [], records, climate: MELB, household: { experience: 'some', pets: [], children: false }, today, keeping: Keeping.parse({}), sun });
    expect(shady.selected).not.toContain('tomato');
    expect(shady.chosen.left.some(l => l.why === 'not enough sun')).toBe(true);
    expect(shady.plantings.some(p => p.plantId === 'tomato')).toBe(false);
  });
  it('says what keeping more food would give, and nothing when they already keep it every way', () => {
    const input = { estimate, garden: garden(12), plantings: [], records, climate: MELB, household: { experience: 'some' as const, pets: [], children: false }, today, keeping: Keeping.parse({}) };
    const now = growingSummary(input), more = withMostKeeping(input)!;
    // Never worse; for a garden that is short of space, not storage, it is the same.
    expect(more.veg.typical).toBeGreaterThanOrEqual(now.veg.typical);
    expect(more.worthAud).toBeGreaterThan(0);
    expect(withMostKeeping({ ...input, keeping: MOST_KEEPING })).toBeNull();
  });
  it('plans a garden of pots only: it adds the pots, each for its plant, inside the space', () => {
    const zone = quickPotGarden(8, 40, []);
    const pots = growingSummary({
      estimate, garden: { id: 'g', name: 'G', postcode: '3000', northDeg: 0, areas: { [zone.id]: zone } }, plantings: [], records, climate: MELB,
      household: { experience: 'some', pets: [], children: false }, today, keeping: Keeping.parse({}),
    });
    expect(pots.chosen.growM2).toBeGreaterThan(0);
    expect(pots.selected.length).toBeGreaterThan(0);
    expect(pots.selected.every(id => potFor(records[id]))).toBe(true);
    expect(pots.pots.length).toBeGreaterThan(0);
    expect(pots.pots.every(p => p.kind === 'pot')).toBe(true);
    expect(pots.plantings.length).toBeGreaterThan(0);
    expect(pots.plantings.every(p => pots.pots.some(a => a.id === p.areaId))).toBe(true);
    // A pot garden has no sun estimate of its own: an empty sun map holds nothing back.
    const noSun = growingSummary({
      estimate, garden: { id: 'g', name: 'G', postcode: '3000', northDeg: 0, areas: { [zone.id]: zone } }, plantings: [], records, climate: MELB,
      household: { experience: 'some', pets: [], children: false }, today, keeping: Keeping.parse({}), sun: {},
    });
    expect(noSun.chosen.left.some(l => l.why === 'not enough sun')).toBe(false);
    expect(noSun.selected).toEqual(pots.selected);
  });
});
