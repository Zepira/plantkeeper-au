import { describe, expect, it } from 'vitest';

import { RECORDS } from '../../data/catalogue';
import { MODEL_DATA } from '../../data/consumption';
import { Answers, Keeping } from '../answers';
import { estimateConsumption } from '../consumption';
import { quickBeds } from '../gardenMap';
import { potFor, quickPotGarden } from '../pots';
import { footprints, gapBetween, inGround, overlapsInTime } from '../plantings';
import { GOAL } from '../choose';
import { toDay } from '../dates';
import { MOST_KEEPING, growingSummary, littleAndOften, sowLittleAndOften, verdictOf, whereOf, withMostKeeping } from '../summary';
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
  it('keeps plants placed by hand unless asked to start completely fresh', () => {
    const later = small.plantings.find(p => toDay(p.plantedOn) > toDay(today))!;
    const pin = (p: typeof later) => (p.patch ? { ...p, patch: { ...p.patch, pinned: true } } : { ...p, spots: (p.spots ?? []).map(s => ({ ...s, pinned: true })) });
    const byHand = { ...pin(later), id: 'hand-1' };
    const kept = run(2, [byHand]);
    expect(kept.byHand).toBe(1);
    expect(kept.replaced).toBe(0);
    expect(kept.plantings.some(p => p.id === 'hand-1')).toBe(true);
    const fresh = growingSummary({
      estimate, garden: garden(2), plantings: [byHand], records, climate: MELB, household: { experience: 'none', pets: [], children: false }, today, keeping: Keeping.parse({}), fresh: true,
    });
    expect(fresh.byHand).toBe(1);
    expect(fresh.replaced).toBe(1);
    expect(fresh.plantings.some(p => p.id === 'hand-1')).toBe(false);
    expect(small.byHand).toBe(0);
  });
  it('plants the flowers it keeps ground for in a bigger garden (R32)', () => {
    expect(big.chosen.flowers.length).toBeGreaterThan(0);
    for (const f of big.chosen.flowers) expect(big.plantings.some(p => p.plantId === f.plantId)).toBe(true);
    expect(small.chosen.flowers).toEqual([]);
  });
  it('says how long the wait is for the first harvest, and counts no gap after it', () => {
    // Starting from nothing in December: the first weeks wait for the first crops, then something every week.
    expect(small.weeksToFirstPick).toBeGreaterThan(0);
    expect(small.weeksToFirstPick).toBeLessThan(10);
    expect(small.weeksPicking + small.weeksToFirstPick).toBe(small.picture.weeks.length);
  });
  it('with no cool spot, says potatoes and onions keep only weeks and names what keeps anyway (R42)', () => {
    expect(small.noCoolSpot).toBeNull();
    const none = growingSummary({
      estimate, garden: garden(2), plantings: [], records, climate: MELB, household: { experience: 'none', pets: [], children: false }, today, keeping: Keeping.parse({ coolSpot: 'none' }),
    });
    expect(none.noCoolSpot!.shortKeepers).toEqual(expect.arrayContaining(['potato', 'onion']));
    expect(none.noCoolSpot!.keepAnyway).toContain('pumpkin');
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
    // Never worse beyond placing noise (a different plan lands in the beds a little differently; the card treats under
    // 1.5 points as the same); for a garden that is short of space, not storage, it is about the same.
    expect(more.veg.typical).toBeGreaterThanOrEqual(now.veg.typical - 0.01);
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
  it('sows quick crops a little and often, so they come steadily (R9)', () => {
    const lettuce = big.plantings.filter(p => p.plantId === 'lettuce');
    const days = [...new Set(lettuce.map(p => toDay(p.plantedOn)))].sort((a, b) => a - b);
    // Many sowings on different days, never the whole count on one.
    expect(days.length).toBeGreaterThan(8);
    expect(days.length).toBe(lettuce.length);
    const gaps = days.slice(1).map((d, k) => d - days[k]);
    expect(Math.min(...gaps)).toBeGreaterThanOrEqual(7);
    // Lettuce to pick in most weeks of the year, not in two bursts.
    const weeks = big.picture.foods.find(f => f.id === 'lettuce')!.supply.typical;
    expect(weeks.filter(kg => kg > 0).length).toBeGreaterThanOrEqual(36);
    // Carrots stand in the ground and are sown the same way; tomatoes and potatoes go in together.
    expect(new Set(big.plantings.filter(p => p.plantId === 'carrot').map(p => p.plantedOn)).size).toBeGreaterThan(8);
    const tomatoDays = big.plantings.filter(p => p.plantId === 'tomato').map(p => p.plantedOn);
    expect(new Set(tomatoDays).size).toBeLessThanOrEqual(6); // by season, not one a fortnight
  });
  it('knows which crops to sow that way', () => {
    expect(littleAndOften(records.lettuce, 4)).toBe(true);
    expect(littleAndOften(records.carrot, 6)).toBe(true);
    expect(littleAndOften(records.lettuce, 1)).toBe(false); // one at a time is already little
    expect(littleAndOften(records.potato, 9)).toBe(false); // a staple: one harvest to store
    expect(littleAndOften(records.tomato, 3)).toBe(false); // a glut to put by
    expect(littleAndOften(records.rosemary, 2)).toBe(false); // a perennial goes in once
    expect(littleAndOften(records.beans, 6)).toBe(true); // over in six weeks: in turns
    expect(littleAndOften(records.peas, 8)).toBe(true);
    expect(littleAndOften(records.zucchini, 2)).toBe(false); // crops for ten weeks: together
    expect(littleAndOften(records['sweet-corn'], 9)).toBe(false); // a block, for pollination
  });
  it('spaces the sowings by the crop\'s length over how many grow at once, and reports when nothing fits', () => {
    const place = { garden: garden(2), plantings: [], records, climate: MELB, household: { experience: 'some' as const, pets: [], children: false }, from: today, stagger: false };
    const res = sowLittleAndOften(place, [], records.lettuce, 4, today);
    expect(res.sown).toBe(res.plantings.length);
    const days = res.plantings.map(p => toDay(p.plantedOn)).sort((a, b) => a - b);
    const cropWeeks = records.lettuce.harvest.daysToFirstPick / 7 + records.lettuce.harvest.pickWeeks;
    const step = (cropWeeks / 4) * 7;
    for (let k = 1; k < days.length; k += 1) expect(days[k] - days[k - 1]).toBeGreaterThanOrEqual(Math.floor(step) - 7);
    // A garden with no bed or pot yet (an empty pot garden): nothing goes in, and it says so.
    const empty = sowLittleAndOften({ ...place, garden: { ...garden(0), areas: {} } }, [], records.lettuce, 4, today);
    expect(empty).toEqual({ plantings: [], sown: 0 });
  });
});

describe('what the beds can really hold', () => {
  it('books a plant at its bed spacing, as the planner places it, not its field rows', async () => {
    const { bedM2, unitM2 } = await import('../family');
    // Tomato: 45 cm apart in a bed, 45 × 120 cm in a field; patches are the same either way.
    expect(bedM2(records.tomato)).toBeCloseTo(0.45 * 0.45, 3);
    expect(unitM2(records.tomato)).toBeGreaterThan(bedM2(records.tomato));
    expect(bedM2(records.carrot)).toBe(unitM2(records.carrot));
  });
  it('lists nothing as chosen that the beds could not take', () => {
    for (const n of [1, 2, 6]) {
      const s = run(n);
      for (const id of s.selected) expect(s.plantings.some(p => p.plantId === id)).toBe(true);
    }
  });
});
