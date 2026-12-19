import { describe, expect, it } from 'vitest';

import { RECORDS } from '../../data/catalogue';
import { MODEL_DATA } from '../../data/consumption';
import { Answers, Keeping } from '../answers';
import { BLOCK_MIN, CHEAP_AUD, FILL, FLOWER_KINDS, FLOWER_SHARE, GLUT_CAP, GOAL, MINUTES_PER_M2_WEEK, chooseForSpace, roundsOf } from '../choose';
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
/** 24 beds: two quick-start rows (quickBeds stops at 12). */
const manyBeds = (): Area[] => { const a = beds(12); return [...a, ...quickBeds(12, 120, 240, a)]; };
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
  it('for "save the most money", leaves what is cheap to buy until the dearer foods have had their turn (R5)', () => {
    const cheap = (id: string) => { const p = pricePerKg(records[id]); return !!p && (p.low + p.high) / 2 < CHEAP_AUD; };
    expect(['potato', 'onion', 'carrot', 'pumpkin'].every(cheap)).toBe(true);
    // Two beds for four people: none of them gets in.
    const tight = choose(beds(2), { goal: GOAL.money });
    expect(tight.selected.filter(cheap)).toEqual([]);
    expect(tight.left.filter(l => l.why === 'no room').map(l => l.plantId)).toEqual(expect.arrayContaining(['potato', 'onion', 'carrot']));
    expect(tight.selected).toEqual(expect.arrayContaining(['tomato', 'lettuce', 'chives']));
    // With plenty of room they come in, after every dearer food.
    const roomy = choose(manyBeds(), { goal: GOAL.money });
    const firstCheap = roomy.selected.findIndex(cheap);
    expect(firstCheap).toBeGreaterThan(-1);
    expect(roomy.selected.slice(firstCheap).filter(id => (roomy.choices.find(c => c.plantId === id)?.usefulKg ?? 0) > 0).every(cheap)).toBe(true);
    expect(roomy.choices.filter(c => c.cheap).map(c => c.plantId)).toEqual(expect.arrayContaining(['potato', 'carrot']));
  });
  it('for "grow the most food", the fillers are in the small garden and it gives more kilos; a balance sits between', () => {
    const money = choose(beds(2), { goal: GOAL.money }), food = choose(beds(2), { goal: GOAL.food }), both = choose(beds(2), { goal: GOAL.both });
    expect(food.selected).toEqual(expect.arrayContaining(['potato', 'carrot']));
    expect(food.choices.every(c => !c.cheap)).toBe(true);
    expect(both.choices.every(c => !c.cheap)).toBe(true); // nothing waits in a balance: it is weighed, not held back
    const kg = (g: typeof money) => g.choices.reduce((n, c) => n + c.usefulKg, 0), worth = (g: typeof money) => g.choices.reduce((n, c) => n + (c.aud ?? 0), 0);
    expect(kg(food)).toBeGreaterThan(kg(money));
    expect(worth(money)).toBeGreaterThan(worth(food));
    expect(kg(both)).toBeGreaterThanOrEqual(kg(money));
    expect(worth(both)).toBeGreaterThanOrEqual(worth(food));
    // With no goal given, it is the balance.
    expect(choose(beds(2))).toEqual(both);
  });
  it('says why each plant earned its place (R36)', () => {
    const roomy = choose(manyBeds(), { goal: GOAL.money });
    const why = (id: string) => roomy.choices.find(c => c.plantId === id)?.why;
    expect(why('thyme')).toBe('herb');
    expect(why('lettuce')).toBe('quick'); // several crops a year
    // A keeper is a staple that keeps here: onions, pumpkin, garlic do; potatoes, on our draft figures, keep only weeks.
    expect(['onion', 'pumpkin', 'garlic', 'sweet-potato'].some(id => why(id) === 'keeper')).toBe(true);
    expect(why('potato')).not.toBe('keeper');
    expect(roomy.choices.every(c => ['herb', 'dear', 'quick', 'keeper', 'eaten a lot', 'good use'].includes(c.why))).toBe(true);
    // A dear food says what it costs.
    const dear = roomy.choices.find(c => c.why === 'dear');
    if (dear) expect(dear.audPerKg).toBeGreaterThanOrEqual(12);
  });
  it('says which are counted in patches', () => {
    const roomy = choose(beds(12), { goal: GOAL.food });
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
  it('leaves out what needs more sun than the sunniest bed gets, but never a shade-tolerant crop (R29)', () => {
    const shady = choose(beds(3), { bestSunHours: 4 });
    expect(shady.selected).not.toContain('tomato');
    expect(shady.left.filter(l => l.why === 'not enough sun').map(l => l.plantId)).toEqual(expect.arrayContaining(['tomato', 'capsicum']));
    expect(shady.selected.length).toBeGreaterThan(0);
    for (const id of shady.selected) expect(records[id].site.sun === 'shade-tolerant' || records[id].site.sunHoursMin <= 4).toBe(true);
    // In full sun, or with no sun map, nothing is held back for sun.
    expect(choose(beds(3), { bestSunHours: 9 }).left.some(l => l.why === 'not enough sun')).toBe(false);
    expect(small.left.some(l => l.why === 'not enough sun')).toBe(false);
  });
  it('stays within the ground the household has time to look after (R33)', () => {
    const quick = choose(beds(8), { minutesAWeek: 15 }), free = choose(beds(8));
    expect(quick.busiestM2).toBeLessThanOrEqual(15 / MINUTES_PER_M2_WEEK + 0.05);
    expect(quick.minutesAWeek).toBeLessThanOrEqual(16);
    expect(quick.timeLimited).toBe(true);
    expect(quick.selected.length).toBeLessThan(free.selected.length);
    // The best use of that little ground is still herbs and leaves.
    expect(quick.selected).toEqual(expect.arrayContaining(['chives', 'lettuce']));
    // With time to spare the space is the limit, and it says how long the plan takes.
    expect(free.timeLimited).toBe(false);
    expect(choose(beds(2), { minutesAWeek: 600 }).timeLimited).toBe(false);
    expect(free.minutesAWeek).toBe(Math.round(free.busiestM2 * MINUTES_PER_M2_WEEK));
    expect(free.busiestM2).toBeLessThanOrEqual(free.growM2 * FILL + 0.05);
  });
  it('gives the same answer twice, and nothing for an empty garden', () => {
    expect(choose(beds(2))).toEqual(small);
    expect(choose([]).selected).toEqual([]);
  });
  it('counts rounds as Plan my year replants: lettuce and carrots several times a year, a perennial once', () => {
    expect(roundsOf(records.lettuce, MELB, today).rounds).toBeGreaterThan(2);
    expect(roundsOf(records.carrot, MELB, today).rounds).toBeGreaterThan(1.5); // a biennial, but pulled and sown again
    expect(roundsOf(records.rosemary, MELB, today)).toEqual({ rounds: 1, held: [0, 1, 2, 3] });
    // Whole crops only: a tomato's long planting window fits two lots end to end here, never 1.8 of one.
    const tomato = roundsOf(records.tomato, MELB, today).rounds;
    expect(Number.isInteger(tomato)).toBe(true);
    expect(tomato).toBeLessThanOrEqual(2);
  });
});

describe('their say over the plan (answers.grow)', () => {
  const small = choose(beds(2));
  it('leaves out what they said not to grow, and says so', () => {
    const without = choose(beds(2), { pins: { tomato: 'never' } });
    expect(small.selected).toContain('tomato');
    expect(without.selected).not.toContain('tomato');
    expect(without.left).toContainEqual({ plantId: 'tomato', why: 'you said not this' });
  });
  it('puts what they asked for in first, even when it would have had no room', () => {
    const out = small.left.find(l => l.why === 'no room')!.plantId;
    const asked = choose(beds(2), { pins: { [out]: 'always' } });
    expect(asked.selected[0]).toBe(out);
    expect(asked.counts[out]).toBeGreaterThanOrEqual(1);
    expect(asked.choices.find(c => c.plantId === out)!.pinned).toBe(true);
    expect(asked.choices.filter(c => c.plantId !== out).every(c => !c.pinned)).toBe(true);
  });
  it('lets them grow a sun lover where the sun map says it is too shady', () => {
    const shady = choose(beds(2), { bestSunHours: 3 });
    expect(shady.left).toContainEqual({ plantId: 'tomato', why: 'not enough sun' });
    expect(choose(beds(2), { bestSunHours: 3, pins: { tomato: 'always' } }).selected).toContain('tomato');
  });
});

describe('blocks and caps (R13, R14)', () => {
  it('plants sweet corn in a block of at least eight, or not at all', () => {
    for (const g of [choose(beds(2), { goal: GOAL.food }), choose(beds(12), { goal: GOAL.food }), choose(manyBeds(), { goal: GOAL.food })]) {
      const corn = g.counts['sweet-corn'] ?? 0;
      expect(corn === 0 || corn >= BLOCK_MIN['sweet-corn']).toBe(true);
    }
    expect(choose(manyBeds(), { goal: GOAL.food }).counts['sweet-corn']).toBeGreaterThanOrEqual(8);
  });
  it('caps zucchini, cherry tomato and cucumber by the household, unless they asked for more', () => {
    const two = choose(manyBeds(), { goal: GOAL.food, people: 2 });
    expect(two.counts.zucchini ?? 0).toBeLessThanOrEqual(1);
    expect(two.counts['cherry-tomato'] ?? 0).toBeLessThanOrEqual(1);
    expect(two.counts.cucumber ?? 0).toBeLessThanOrEqual(2);
    const four = choose(manyBeds(), { goal: GOAL.food, people: 4 });
    expect(four.counts.zucchini ?? 0).toBeLessThanOrEqual(2);
    expect(GLUT_CAP.zucchini(1)).toBe(1);
    expect(GLUT_CAP['cherry-tomato'](3)).toBe(2);
    // Asked for: the cap goes.
    const asked = choose(manyBeds(), { goal: GOAL.food, people: 2, pins: { zucchini: 'always' } });
    expect(asked.counts.zucchini ?? 0).toBeGreaterThanOrEqual(two.counts.zucchini ?? 0);
  });
});

describe('flowers among the vegetables (R32)', () => {
  it('keeps a little of a bigger garden for flowers that bring bees, and none in a small one', () => {
    const small = choose(beds(2)), big = choose(beds(12));
    expect(small.flowers).toEqual([]);
    expect(big.flowers.length).toBeGreaterThan(0);
    expect(big.flowers.length).toBeLessThanOrEqual(FLOWER_KINDS);
    for (const f of big.flowers) {
      expect(records[f.plantId].identity.kind).toBe('flower');
      expect(records[f.plantId].permaculture.functions).toContain('pollinator attractor');
      expect(big.selected).toContain(f.plantId);
      expect(big.counts[f.plantId]).toBe(f.count);
    }
    // About the share set aside, never a flower the family eats as food (nasturtium is weighed as food).
    const m2 = big.flowers.reduce((n, f) => n + f.m2, 0);
    expect(m2).toBeGreaterThan(big.growM2 * FLOWER_SHARE * 0.5);
    expect(m2).toBeLessThan(big.growM2 * FLOWER_SHARE * 1.6);
    expect(big.flowers.some(f => estimate.foods.some(x => x.id === f.plantId))).toBe(false);
  });
  it('leaves out a flower they said no to', () => {
    const big = choose(beds(12));
    const first = big.flowers[0].plantId;
    expect(choose(beds(12), { pins: { [first]: 'never' } }).flowers.map(f => f.plantId)).not.toContain(first);
  });
});

describe('a range, not a promise (R35)', () => {
  it('gives each plant what it saves in a poor and a good year around the typical', () => {
    for (const beginner of [false, true]) {
      const g = choose(beds(6), { beginner });
      for (const c of g.choices) {
        if (c.aud == null) { expect(c.audLow).toBeNull(); expect(c.audHigh).toBeNull(); continue; }
        expect(c.audLow!).toBeLessThanOrEqual(c.aud + 1);
        expect(c.audHigh!).toBeGreaterThanOrEqual(c.aud - 1);
      }
      const sum = (k: 'aud' | 'audLow' | 'audHigh') => g.choices.reduce((n, c) => n + (c[k] ?? 0), 0);
      expect(sum('audHigh')).toBeGreaterThan(sum('audLow'));
    }
  });
});
