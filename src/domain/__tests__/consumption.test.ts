import { describe, expect, it } from 'vitest';

import { Answers, type AnswersInput } from '../answers';
import { type ModelData, estimateConsumption, feedbackMultiplier, starchFactor, weeklyProfile } from '../consumption';
import { amountFromKg, amountsFromTicks, foodDefaults, foodUnits, kgFromAmount, niceAmount, tastes } from '../consumption';
import { MODEL_DATA } from '../../data/consumption';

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

describe('diet style, starches and the sanity check (steps 3a, 3b, 8a)', () => {
  const ALL_REAL = Object.fromEntries(MODEL_DATA.baselines.foods.map(f => [f.id, 'some' as const]));
  const people = { a: { ageBand: 'adult' as const }, b: { ageBand: 'adult' as const } };
  const veg = (e: ReturnType<typeof estimateConsumption>) => e.foods.filter(f => f.category !== 'fruit').reduce((t, f) => t + f.kgPerYear.typical, 0);
  const potato = (e: ReturnType<typeof estimateConsumption>) => e.foods.find(f => f.id === 'potato')!.kgPerYear.typical;
  it('a vegan household eats more vegetables than a meat-most-days one of the same people', () => {
    const meat = estimateConsumption(ask({ foods: ALL_REAL, household: people }), MODEL_DATA);
    const vegan = estimateConsumption(ask({ foods: ALL_REAL, household: people, diet: 'vegan' }), MODEL_DATA);
    expect(veg(vegan) / veg(meat)).toBeCloseTo(1.35, 2);
  });
  it('ranking rice first without potatoes cuts the potato need to a quarter; potatoes first raises it by half', () => {
    const plain = estimateConsumption(ask({ foods: ALL_REAL, household: people }), MODEL_DATA);
    const rice = estimateConsumption(ask({ foods: ALL_REAL, household: people, starches: ['rice', 'pasta'] }), MODEL_DATA);
    const spuds = estimateConsumption(ask({ foods: ALL_REAL, household: people, starches: ['potatoes', 'rice'] }), MODEL_DATA);
    expect(potato(rice) / potato(plain)).toBeCloseTo(0.25, 2);
    expect(potato(spuds) / potato(plain)).toBeCloseTo(1.5, 2);
    expect(starchFactor('carrot', ['rice'])).toBe(1);
  });
  it('"less" lowers every food by a quarter and never changes which foods are ticked', () => {
    const right = estimateConsumption(ask({ foods: ALL_REAL, household: people }), MODEL_DATA);
    const less = estimateConsumption(ask({ foods: ALL_REAL, household: people, looks: 'less' }), MODEL_DATA);
    expect(less.foods.map(f => f.id)).toEqual(right.foods.map(f => f.id));
    for (const f of less.foods) expect(f.kgPerYear.typical).toBeCloseTo(right.foods.find(g => g.id === f.id)!.kgPerYear.typical * 0.75, 5);
  });
});

describe('their own amounts', () => {
  const ALL_REAL = Object.fromEntries(MODEL_DATA.baselines.foods.map(f => [f.id, 'some' as const]));
  it('uses their figure for a food, leaves out a 0, and still estimates the rest', () => {
    const plain = estimateConsumption(ask({ foods: ALL_REAL }), MODEL_DATA);
    const own = estimateConsumption(ask({ foods: ALL_REAL, amounts: { tomato: 3, potato: 0 } }), MODEL_DATA);
    const tom = own.foods.find(f => f.id === 'tomato')!;
    expect(tom.kgPerYear).toEqual({ low: 3, typical: 3, high: 3 });
    expect(tom.weekly.reduce((a, b) => a + b, 0)).toBeCloseTo(3, 5);
    expect(own.foods.some(f => f.id === 'potato')).toBe(false);
    expect(own.foods.find(f => f.id === 'carrot')!.kgPerYear).toEqual(plain.foods.find(f => f.id === 'carrot')!.kgPerYear);
  });
});

describe('amounts in place of ticks (ADR 0016)', () => {
  const UNITS = foodUnits([
    { id: 'lettuce', value: { retailAud: { per: 'each', gramsPerUnit: 400 } } },
    { id: 'basil', value: { retailAud: { per: 'bunch', gramsPerUnit: 40 } } },
    { id: 'tomato', value: { retailAud: { per: 'kg' } } },
    { id: 'lemon', value: { retailAud: null } },
  ]);

  it('someone who says nothing eats every food at our estimate for the household', () => {
    const e = estimateConsumption(ask({ household: adult }), DATA);
    expect(e.foods.map(f => f.id).sort()).toEqual(DATA.baselines.foods.map(f => f.id).sort());
    expect(food(e, 'tomato').kgPerYear.typical).toBeCloseTo((20 * 365) / 1000, 5);
    expect(foodDefaults(ask({ household: adult }), DATA).tomato).toBeCloseTo((20 * 365) / 1000, 5);
  });
  it('0 means we don\'t eat it, and nothing moves to the other foods', () => {
    const all = estimateConsumption(ask({ household: adult }), DATA);
    const e = estimateConsumption(ask({ household: adult, amounts: { cucumber: 0 } }), DATA);
    expect(e.foods.some(f => f.id === 'cucumber')).toBe(false);
    expect(food(e, 'tomato').kgPerYear.typical).toBeCloseTo(food(all, 'tomato').kgPerYear.typical, 5);
    expect(e.categories.salad.kgPerYear.typical).toBeLessThan(all.categories.salad.kgPerYear.typical);
  });
  it('an amount replaces our estimate, whoever is at home', () => {
    const four = { a: { ageBand: 'adult' as const }, b: { ageBand: 'adult' as const }, c: { ageBand: '4-8' as const }, d: { ageBand: '0-3' as const } };
    expect(food(estimateConsumption(ask({ household: four, amounts: { tomato: 52 } }), DATA), 'tomato').kgPerYear.typical).toBe(52);
  });
  it('our estimate for a food doesn\'t depend on what they said about single foods', () => {
    const d = foodDefaults(ask({ household: adult, foods: { tomato: 'loads' }, dislikes: { lettuce: true }, amounts: { cucumber: 0, tomato: 99 } }), DATA);
    expect(d.tomato).toBeCloseTo((20 * 365) / 1000, 5);
    expect(d.lettuce).toBeCloseTo((15 * 365) / 1000, 5);
    expect(d.cucumber).toBeGreaterThan(0);
  });
  it('turns a lettuce a week or a bunch a month into kg a year, and back', () => {
    expect(kgFromAmount(2, 'lettuce', 'week', UNITS)).toBeCloseTo(41.6, 5);
    expect(kgFromAmount(1, 'basil', 'month', UNITS)).toBeCloseTo(0.48, 5);
    expect(kgFromAmount(0.5, 'tomato', 'week', UNITS)).toBe(26);
    expect(kgFromAmount(1, 'lemon', 'week', UNITS)).toBe(52); // no unit weight: asked in kg
    expect(niceAmount(amountFromKg(41.6, 'lettuce', 'week', UNITS))).toBe(2);
    expect(niceAmount(amountFromKg(0.48, 'basil', 'month', UNITS))).toBe(1);
    expect(niceAmount(amountFromKg(26, 'tomato', 'month', UNITS))).toBe(2.2);
    expect(kgFromAmount(9999, 'tomato', 'week', UNITS)).toBe(2000);
  });
  it('rounds amounts for showing', () => {
    expect([niceAmount(12.4), niceAmount(2.46), niceAmount(0.36), niceAmount(0.044)]).toEqual([12, 2.5, 0.4, 0.04]);
  });
  it('rewrites a ticked plan as amounts: unticked 0, "some" left to our estimate, "loads" written out', () => {
    const a = ask({ household: adult, foods: { tomato: 'loads', lettuce: 'some', potato: 'a little' }, dislikes: { basil: true }, amounts: { potato: 30 } });
    const next = amountsFromTicks(a, DATA);
    expect(next.foods).toEqual({});
    expect(next.dislikes).toEqual({});
    expect(next.amounts.lettuce).toBeUndefined();
    expect(next.amounts.cucumber).toBe(0);
    expect(next.amounts.basil).toBe(0);
    expect(next.amounts.tomato).toBeCloseTo(((20 * 365) / 1000) * 1.75, 2);
    expect(next.amounts.potato).toBe(30); // an amount they already gave is kept
    // The rewritten plan eats the same foods as the ticked one.
    expect(estimateConsumption({ ...a, ...next }, DATA).foods.map(f => f.id).sort()).toEqual(estimateConsumption(a, DATA).foods.map(f => f.id).sort());
  });
  it('a plan with no ticks only turns its dislikes into 0', () => {
    expect(amountsFromTicks(ask({ dislikes: { tomato: true } }), DATA)).toEqual({ amounts: { tomato: 0 }, foods: {}, dislikes: {} });
    expect(amountsFromTicks(ask({}), DATA).amounts).toEqual({});
  });
  it('reads how keen they are from the amount: loads, a little, none', () => {
    const own = (20 * 365) / 1000;
    expect(tastes(ask({ household: adult, amounts: { tomato: own * 2, lettuce: 1, cucumber: 0, potato: (40 * 365) / 1000, chilli: 2 } }), DATA))
      .toEqual({ tomato: 'loads', lettuce: 'a little', cucumber: 'none', potato: 'some', chilli: 'some' });
    expect(tastes(ask({ foods: { lemon: 'some' }, dislikes: { tomato: true } }), DATA)).toEqual({ lemon: 'some', tomato: 'none' });
  });
});
