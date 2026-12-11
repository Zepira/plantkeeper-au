import { describe, expect, it } from 'vitest';

import { Answers, type AnswersInput } from '../answers';
import { type ModelData, estimateConsumption, feedbackMultiplier, weeklyProfile } from '../consumption';

/* SYNTHETIC model data shaped like data/consumption/*.json. The real figures are tested in catalogue.test.ts. */
const r = (t: number) => ({ low: t * 0.8, typical: t, high: t * 1.3 });
const band = (m: number, f: number) => ({ male: m, female: f, unknown: (m + f) / 2 });
const DATA: ModelData = {
  baselines: {
    categories: { salad: { gPerPersonDay: r(60) }, 'cooking veg': { gPerPersonDay: r(60) }, 'roots and storage': { gPerPersonDay: r(60) }, fruit: { gPerPersonDay: r(150) }, herbs: { gPerPersonDay: r(3) } },
    foods: [
      { id: 'tomato', category: 'salad', gPerPersonDay: r(20), season: 'summer' },
      { id: 'lettuce', category: 'salad', gPerPersonDay: r(15), season: 'summer' },
      { id: 'cucumber', category: 'salad', gPerPersonDay: r(10), season: 'summer' },
      { id: 'capsicum', category: 'salad', gPerPersonDay: r(10), season: 'summer' },
      { id: 'pumpkin', category: 'roots and storage', gPerPersonDay: r(15), storage: true, season: 'winter' },
      { id: 'potato', category: 'roots and storage', gPerPersonDay: r(40), storage: true, season: 'winter' },
      { id: 'lemon', category: 'fruit', gPerPersonDay: r(10) },
      { id: 'basil', category: 'herbs', gPerPersonDay: r(1) },
    ],
  },
  serves: {
    serveG: { veg: 75, fruit: 150 },
    veg: { '0-3': band(2.5, 2.5), '4-8': band(4.5, 4.5), '9-13': band(5.5, 5), '14-18': band(5.5, 5), adult: band(6, 5), '70+': band(5, 5) },
    fruit: { '0-3': band(1, 1), '4-8': band(1.5, 1.5), '9-13': band(2, 2), '14-18': band(2, 2), adult: band(2, 2), '70+': band(2, 2) },
  },
  preserves: { passata: { low: 1.5, typical: 1.75, high: 2 }, jam: { low: 0.4, typical: 0.5, high: 0.6 } },
};
const ALL = Object.fromEntries(DATA.baselines.foods.map(f => [f.id, 'some' as const]));
const ask = (a: AnswersInput) => Answers.parse({ eating: 'usual', ...a });
const adult = { a: { ageBand: 'adult' as const } };
const food = (e: ReturnType<typeof estimateConsumption>, id: string) => e.foods.find(f => f.id === id)!;

describe('the consumption model\'s tests (CONSUMPTION-MODEL.md)', () => {
  it('a single adult who ticks everything on "our usual" eats about the national baseline', () => {
    const e = estimateConsumption(ask({ foods: ALL, household: adult }), DATA);
    // An adult of unknown sex scales by 1, so tomato is 20 g/day ≈ 7.3 kg/yr.
    expect(food(e, 'tomato').kgPerYear.typical).toBeCloseTo((20 * 365) / 1000, 5);
    expect(e.categories.salad.kgPerYear.typical).toBeCloseTo((60 * 365) / 1000, 5);
  });

  it('unticking half the salad raises the rest but keeps the category at 70–100% of before', () => {
    const before = estimateConsumption(ask({ foods: ALL, household: adult }), DATA);
    const half = { ...ALL }; delete half.cucumber; delete half.capsicum;
    const after = estimateConsumption(ask({ foods: half, household: adult }), DATA);
    expect(food(after, 'tomato').kgPerYear.typical).toBeGreaterThan(food(before, 'tomato').kgPerYear.typical);
    const ratio = after.categories.salad.kgPerYear.typical / before.categories.salad.kgPerYear.typical;
    expect(ratio).toBeGreaterThanOrEqual(0.7);
    expect(ratio).toBeLessThanOrEqual(1);
  });

  it('a toddler eats less than an adult, who eats less than a teenage boy', () => {
    const one = (p: object) => estimateConsumption(ask({ foods: ALL, household: { a: p as never } }), DATA).categories.salad.kgPerYear.typical;
    expect(one({ ageBand: '0-3' })).toBeLessThan(one({ ageBand: 'adult', sex: 'female' }));
    expect(one({ ageBand: 'adult', sex: 'female' })).toBeLessThan(one({ ageBand: '14-18', sex: 'male' }));
  });

  it('"loads" of tomatoes raises total salad by no more than 25%', () => {
    const some = estimateConsumption(ask({ foods: ALL, household: adult }), DATA);
    const loads = estimateConsumption(ask({ foods: { ...ALL, tomato: 'loads' }, household: adult }), DATA);
    expect(loads.categories.salad.kgPerYear.typical / some.categories.salad.kgPerYear.typical).toBeLessThanOrEqual(1.25);
    expect(food(loads, 'tomato').kgPerYear.typical).toBeGreaterThan(food(some, 'tomato').kgPerYear.typical);
  });

  it('20 litres of passata a year adds about 30–40 kg of tomatoes', () => {
    const plain = estimateConsumption(ask({ foods: ALL, household: adult }), DATA);
    const sauce = estimateConsumption(ask({ foods: ALL, household: adult, preserves: { tomato: { passata: 20 } } }), DATA);
    const added = food(sauce, 'tomato').kgPerYear.typical - food(plain, 'tomato').kgPerYear.typical;
    expect(added).toBeGreaterThanOrEqual(30);
    expect(added).toBeLessThanOrEqual(40);
  });

  it('after three "too much" seasons for zucchini, the estimate falls but stays above zero', () => {
    const m = feedbackMultiplier(['too much', 'too much', 'too much']);
    expect(m).toBeLessThan(1);
    expect(m).toBeGreaterThan(0.25);
    expect(feedbackMultiplier([])).toBe(1);
  });
});

describe('more of the model', () => {
  it('ranges stay ordered low ≤ typical ≤ high', () => {
    estimateConsumption(ask({ foods: ALL }), DATA).foods.forEach(f => {
      expect(f.kgPerYear.low).toBeLessThanOrEqual(f.kgPerYear.typical);
      expect(f.kgPerYear.typical).toBeLessThanOrEqual(f.kgPerYear.high);
    });
  });
  it('assumes two adults when no household is given, and says so', () => {
    const e = estimateConsumption(ask({ foods: ALL }), DATA);
    expect(e.assumedHousehold).toBe(true);
    expect(food(e, 'tomato').kgPerYear.typical).toBeCloseTo((2 * 20 * 365) / 1000, 5);
  });
  it('two adults and two children eat more than two adults, less than four', () => {
    const fam = { m: { ageBand: 'adult' }, f: { ageBand: 'adult' }, k1: { ageBand: '4-8' }, k2: { ageBand: '9-13' } };
    const e = estimateConsumption(ask({ foods: ALL, household: fam as never }), DATA).categories.salad.kgPerYear.typical;
    const two = estimateConsumption(ask({ foods: ALL }), DATA).categories.salad.kgPerYear.typical;
    expect(e).toBeGreaterThan(two);
    expect(e).toBeLessThan(two * 2);
  });
  it('eats more on "guidelines" than on "a bit more veg" than on "our usual"', () => {
    const k = (eating: Answers['eating']) => estimateConsumption(ask({ foods: ALL, eating }), DATA).categories.salad.kgPerYear.typical;
    expect(k('usual')).toBeLessThan(k('bit more veg'));
    expect(k('bit more veg')).toBeLessThan(k('guidelines'));
  });
  it('eating out shrinks it, and a disliked food is left out', () => {
    const home = estimateConsumption(ask({ foods: ALL }), DATA), out = estimateConsumption(ask({ foods: ALL, away: 'often out' }), DATA);
    expect(out.categories.salad.kgPerYear.typical).toBeCloseTo(home.categories.salad.kgPerYear.typical / 2, 5);
    expect(estimateConsumption(ask({ foods: ALL, dislikes: { tomato: true } }), DATA).foods.some(f => f.id === 'tomato')).toBe(false);
  });
  it('a weekly profile sums to the year and leans to its season', () => {
    const w = weeklyProfile(52, 'summer', 2);
    expect(w.reduce((a, b) => a + b, 0)).toBeCloseTo(52, 6);
    expect(w[2]).toBeGreaterThan(w[28]);
    expect(weeklyProfile(52, 'winter', 2)[28]).toBeGreaterThan(weeklyProfile(52, 'winter', 2)[2]);
  });
  it('reports how much of what they eat the ticked foods could cover', () => {
    const e = estimateConsumption(ask({ foods: { tomato: 'some' } }), DATA);
    expect(e.growableShare).toBeGreaterThan(0);
    expect(e.growableShare).toBeLessThan(0.2);
  });
});
