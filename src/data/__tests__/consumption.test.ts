import { describe, expect, it } from 'vitest';

import { Answers } from '../../domain/answers';
import { estimateConsumption, withVarieties } from '../../domain/consumption';
import { RECORDS } from '../catalogue';
import { MODEL_DATA } from '../consumption';

describe('the real consumption data', () => {
  it('covers every age band and the preserves the model asks about', () => {
    expect(MODEL_DATA.serves.veg.adult.unknown).toBeGreaterThan(4);
    expect(MODEL_DATA.serves.veg['0-3'].unknown).toBeLessThan(MODEL_DATA.serves.veg.adult.unknown);
    expect(MODEL_DATA.preserves.passata).toBeDefined();
  });
  it('two adults and two children who love tomatoes and citrus get ranges for each food', () => {
    const answers = Answers.parse({
      foods: { tomato: 'loads', lemon: 'some', lime: 'some', lettuce: 'some', potato: 'some' },
      household: { a: { ageBand: 'adult', sex: 'female' }, b: { ageBand: 'adult', sex: 'male' }, c: { ageBand: '4-8' }, d: { ageBand: '9-13' } },
    });
    const e = estimateConsumption(answers, MODEL_DATA);
    const tomato = e.foods.find(f => f.id === 'tomato')!;
    expect(tomato.kgPerYear.low).toBeGreaterThan(5);
    expect(tomato.kgPerYear.low).toBeLessThan(tomato.kgPerYear.high);
    expect(e.foods.map(f => f.id).sort()).toEqual(['lemon', 'lettuce', 'lime', 'potato', 'tomato']);
    expect(e.assumedHousehold).toBe(false);
  });
  it('20 litres of passata adds about 30–40 kg of tomatoes (the model doc\'s check)', () => {
    const base = Answers.parse({ foods: { tomato: 'some' }, household: { a: { ageBand: 'adult' } } });
    const plain = estimateConsumption(base, MODEL_DATA).foods[0].kgPerYear.typical;
    const sauce = estimateConsumption({ ...base, preserves: { tomato: { passata: 20 } } }, MODEL_DATA).foods[0].kgPerYear.typical;
    expect(sauce - plain).toBeGreaterThanOrEqual(30);
    expect(sauce - plain).toBeLessThanOrEqual(40);
  });
  it('files each food in the same group as its plant record', () => {
    for (const f of MODEL_DATA.baselines.foods) {
      const r = RECORDS.find(x => x.id === f.id);
      expect(r, f.id).toBeDefined();
      expect(r!.kitchen.foodGroup, f.id).toBe(f.category);
    }
  });
  it('a variety and its parent split the parent\'s baseline instead of doubling it', () => {
    const data = withVarieties(MODEL_DATA, [{ id: 'own-black-krim-tomato', identity: { variantOf: 'tomato' } }]);
    const one = estimateConsumption(Answers.parse({ eating: 'usual', foods: { tomato: 'some' } }), MODEL_DATA).categories.salad.tickedKgPerYear.typical;
    const both = estimateConsumption(Answers.parse({ eating: 'usual', foods: { tomato: 'some', 'own-black-krim-tomato': 'some' } }), data).categories.salad.tickedKgPerYear.typical;
    expect(both).toBeCloseTo(one, 5);
  });
});
