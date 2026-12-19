import { describe, expect, it } from 'vitest';

import { RECORDS } from '../../data/catalogue';
import { MODEL_DATA } from '../../data/consumption';
import { Answers, Keeping } from '../answers';
import { CHEAP_AUD, FILL, chooseForSpace, roundsOf } from '../choose';
import { pricePerKg } from '../value';
import { estimateConsumption } from '../consumption';
import { type Area, quickBeds } from '../gardenMap';
import { potFor } from '../pots';
import { climateOf } from './climates';

/* The real catalogue and baselines, in Melbourne: the rules in docs/research/feeding-a-family-knowledge-base.md Part B. */
const MELB = climateOf('3000');
const records = Object.fromEntries(RECORDS.map(r => [r.id, r]));
const today = '2026-12-14';
const four = { a: { ageBand: 'adult' as const }, b: { ageBand: 'adult' as const }, c: { ageBand: '9-13' as const }, d: { ageBand: '4-8' as const } };
const estimate = estimateConsumption(Answers.parse({ household: four }), MODEL_DATA, 2);
const need = Object.fromEntries(estimate.foods.map(f => [f.id, f.kgPerYear.typical]));
const beds = (n: number): Area[] => quickBeds(n, 120, 240, []);
const choose = (areas: Area[], over: Partial<Parameters<typeof chooseForSpace>[0]> = {}) =>
  chooseForSpace({ estimate, records, climate: MELB, today, keeping: Keeping.parse({}), areas, ...over });
const isTree = (id: string) => records[id].identity.kind === 'fruit tree';

describe('what to grow in this space', () => {
  const small = choose(beds(2)), big = choose(beds(8));

  it('gives a small garden herbs, tomatoes and leaves, and never a tree in a raised bed (R3, R4)', () => {
    expect(small.selected.some(isTree)).toBe(false);
    expect(small.selected).toEqual(expect.arrayContaining(['tomato', 'lettuce', 'chives', 'thyme']));
    expect(small.left.filter(l => l.why === 'needs a tree spot').map(l => l.plantId)).toEqual(expect.arrayContaining(['lemon', 'apple']));
    // A herb comes before the salad.
    expect(small.selected.indexOf('chives')).toBeLessThan(small.selected.indexOf('lettuce'));
  });
  it('one or two of a herb is enough: it never fills spare ground with more (R3)', () => {
    for (const id of ['thyme', 'chives', 'oregano', 'mint']) expect(big.counts[id] ?? 0).toBeLessThanOrEqual(2);
  });
  it('never grows more of a food than the family eats, however much room there is (R1)', () => {
    for (const c of choose(beds(12)).choices) expect(c.usefulKg).toBeLessThanOrEqual((need[c.plantId] ?? Infinity) + 0.05);
  });
  it('keeps to the ground there is, and a bigger garden grows more kinds', () => {
    for (const g of [small, big]) {
      // A crop holds its ground for at most the whole year, so the total can't pass the area four seasons over.
      expect(g.choices.reduce((n, c) => n + c.m2, 0)).toBeLessThanOrEqual(g.growM2 * FILL * 4 + 1e-6);
      expect(Object.values(g.counts).every(n => n >= 1)).toBe(true);
    }
    expect(big.selected.length).toBeGreaterThan(small.selected.length);
    expect(big.growM2).toBeGreaterThan(small.growM2);
  });
  it('leaves what is cheap to buy until the dearer foods have had their turn (R5)', () => {
    const cheap = (id: string) => { const p = pricePerKg(records[id]); return !!p && (p.low + p.high) / 2 < CHEAP_AUD; };
    expect(['potato', 'onion', 'carrot', 'pumpkin'].every(cheap)).toBe(true);
    // Two beds for four people: none of them gets in.
    expect(small.selected.filter(cheap)).toEqual([]);
    expect(small.left.filter(l => l.why === 'no room').map(l => l.plantId)).toEqual(expect.arrayContaining(['potato', 'onion', 'carrot']));
    // With plenty of room they come in, after every dearer food.
    const roomy = choose(beds(12));
    const firstCheap = roomy.selected.findIndex(cheap);
    expect(firstCheap).toBeGreaterThan(-1);
    expect(roomy.selected.slice(firstCheap).filter(id => roomy.choices.find(c => c.plantId === id)!.usefulKg > 0).every(cheap)).toBe(true);
    expect(roomy.choices.filter(c => c.cheap).map(c => c.plantId)).toEqual(expect.arrayContaining(['potato', 'carrot']));
    // "Most food" doesn't make them wait: potatoes are in the small garden.
    expect(choose(beds(2), { goal: { money: 0, food: 1 } }).selected).toContain('potato');
  });
  it('says which are counted in patches', () => {
    const roomy = choose(beds(12));
    expect(roomy.choices.find(c => c.plantId === 'carrot')!.patch).toBe(true);
    expect(roomy.choices.find(c => c.plantId === 'tomato')!.patch).toBe(false);
  });
  it('gives a tree spot to a tree, the best one first', () => {
    const spot: Area = { id: 'tree-1', kind: 'tree', name: '', shape: 'circle', diameterCm: 300, x: 2000, y: 0, rotation: 0 };
    const withSpot = choose([...beds(2), spot]);
    expect(withSpot.selected.filter(isTree)).toHaveLength(1);
    expect(withSpot.counts[withSpot.selected.find(isTree)!]).toBe(1);
  });
  it('with only pots, leaves out what needs the ground (R30)', () => {
    const zone: Area = { id: 'pots-1', kind: 'pot garden', name: '', shape: 'rect', widthCm: 300, lengthCm: 200, x: 0, y: 0, rotation: 0 };
    const pots = choose([zone]);
    expect(pots.selected.length).toBeGreaterThan(0);
    expect(pots.selected.every(id => isTree(id) || potFor(records[id]))).toBe(true);
    expect(pots.growM2).toBeCloseTo(3, 5); // half the floor
  });
  it('leans to what is dear in a shop for "save money" and to bulk for "most food"', () => {
    const money = choose(beds(3), { goal: { money: 1, food: 0 } }), food = choose(beds(3), { goal: { money: 0, food: 1 } });
    expect(food.counts.potato ?? 0).toBeGreaterThanOrEqual(money.counts.potato ?? 0);
    const worth = (g: typeof money) => g.choices.reduce((n, c) => n + (c.aud ?? 0), 0), kg = (g: typeof money) => g.choices.reduce((n, c) => n + c.usefulKg, 0);
    expect(worth(money)).toBeGreaterThanOrEqual(worth(food));
    expect(kg(food)).toBeGreaterThanOrEqual(kg(money));
  });
  it('grows a little over for a first-year gardener, whose sowings fail more often', () => {
    const first = choose(beds(8), { beginner: true }), old = choose(beds(8), { beginner: false });
    expect(first.counts.tomato).toBeGreaterThanOrEqual(old.counts.tomato);
  });
  it('gives the same answer twice, and nothing for an empty garden', () => {
    expect(choose(beds(2))).toEqual(small);
    expect(choose([]).selected).toEqual([]);
  });
  it('counts rounds as Plan my year replants: lettuce and carrots several times a year, a perennial once', () => {
    expect(roundsOf(records.lettuce, MELB, today).rounds).toBeGreaterThan(2);
    expect(roundsOf(records.carrot, MELB, today).rounds).toBeGreaterThan(1.5); // a biennial, but pulled and sown again
    expect(roundsOf(records.rosemary, MELB, today)).toEqual({ rounds: 1, held: [0, 1, 2, 3] });
  });
});
