import { describe, expect, it } from 'vitest';

import { recordById } from '../../data/catalogue';
import { Answers } from '../answers';
import { careTasksFor } from '../care';
import { checkPlanting } from '../checks';
import { estimateConsumption } from '../consumption';
import { isOwn, makeNewPlant, makeVariety, ownId } from '../userPlants';
import { COOL } from './fixtures';

const tomato = recordById('tomato')!;

describe('your own plants', () => {
  it('a Black Krim tomato is a variety of tomato: everything inherited, name its own', () => {
    const krim = makeVariety(tomato, { name: 'Black Krim tomato', daysToFirstPick: 80 }, []);
    expect(krim.id).toBe('own-black-krim-tomato');
    expect(isOwn(krim.id)).toBe(true);
    expect(krim.identity.names.au).toBe('Black Krim tomato');
    expect(krim.climate).toEqual(tomato.climate);
    expect(krim.care).toEqual(tomato.care);
    expect(krim.kitchen.foodGroup).toBe(tomato.kitchen.foodGroup);
    expect(krim.harvest.daysToFirstPick).toBe(80);
    expect(krim.identity.variantOf).toBe('tomato');
    expect(krim.provenance.verified).toBe(false);
    expect(krim.provenance.notes).toMatch(/variety of Tomato/);
  });

  it('never clashes with an id they already have', () => {
    expect(ownId('Black Krim tomato', ['own-black-krim-tomato'])).toBe('own-black-krim-tomato-2');
  });

  it('goes through the care engine and the checks like any plant', () => {
    const krim = makeVariety(tomato, { name: 'Black Krim tomato' }, []);
    expect(careTasksFor({ id: 'k', plantId: krim.id, method: 'seedling', plantedOn: '2026-10-20' }, krim, COOL, '2026-10-01', '2027-05-01').length).toBeGreaterThan(3);
    expect(checkPlanting({ plant: krim, method: 'seedling', plantedOn: '2026-06-01' }, COOL, { experience: 'none', pets: [], children: false }).map(i => i.code)).toContain('outside-window');
  });

  it('a new plant from the minimum fields is a valid record, marked estimated', () => {
    const p = makeNewPlant({ name: 'Okra', kind: 'vegetable', cycle: 'annual', method: 'direct seed', sameAs: null, spacingCm: 45, heightCm: 150, sun: 'full', water: 'medium' }, []);
    expect(p.id).toBe('own-okra');
    expect(p.provenance.notes).toMatch(/Estimated from defaults for a vegetable/);
    expect(p.kitchen.foodGroup).toBe('cooking veg');
    const like = makeNewPlant({ name: 'Rainbow chard', kind: 'vegetable', cycle: 'biennial', method: 'seedling', sameAs: recordById('silverbeet')!, spacingCm: 30, heightCm: 50, sun: 'part', water: 'medium' }, []);
    expect(like.climate).toEqual(recordById('silverbeet')!.climate);
  });

  it('can be ticked in the family\'s foods once the model knows its group', () => {
    const krim = makeVariety(tomato, { name: 'Black Krim tomato' }, []);
    expect(krim.kitchen.foodGroup).not.toBeNull();
    const data = {
      baselines: { categories: { salad: { gPerPersonDay: { low: 50, typical: 60, high: 70 } }, 'cooking veg': { gPerPersonDay: { low: 1, typical: 1, high: 1 } }, 'roots and storage': { gPerPersonDay: { low: 1, typical: 1, high: 1 } }, fruit: { gPerPersonDay: { low: 1, typical: 1, high: 1 } }, herbs: { gPerPersonDay: { low: 1, typical: 1, high: 1 } } },
        foods: [{ id: krim.id, category: 'salad' as const, gPerPersonDay: { low: 5, typical: 10, high: 15 } }] },
      serves: { serveG: { veg: 75, fruit: 150 }, veg: Object.fromEntries(['0-3', '4-8', '9-13', '14-18', 'adult', '70+'].map(a => [a, { male: 5, female: 5, unknown: 5 }])) as never, fruit: Object.fromEntries(['0-3', '4-8', '9-13', '14-18', 'adult', '70+'].map(a => [a, { male: 2, female: 2, unknown: 2 }])) as never },
      preserves: {},
    };
    expect(estimateConsumption(Answers.parse({ foods: { [krim.id]: 'some' } }), data).foods[0].id).toBe(krim.id);
  });
});
