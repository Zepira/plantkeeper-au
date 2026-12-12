import { describe, expect, it } from 'vitest';

import { plantingWeeks, suitsClimate } from '../planting';
import { PlantRecord } from '../schema';
import { ASPARAGUS, COOL, LEMON, LEMON_IN, TOMATO, TROPIC } from './fixtures';

describe('planting weeks', () => {
  it('uses the annual window engine for annuals', () => {
    expect(plantingWeeks(TOMATO, COOL).some(Boolean)).toBe(true);
    expect(plantingWeeks(TOMATO, COOL)[26]).toBe(false); // midwinter
  });
  it('lets perennials go in when they can establish, not only when a whole crop fits', () => {
    const lemon = plantingWeeks(LEMON, COOL);
    expect(lemon.some(Boolean)).toBe(true);
    expect(lemon[26]).toBe(false); // not into midwinter frost
    expect(plantingWeeks(ASPARAGUS, COOL).some(Boolean)).toBe(true);
  });
  it('rules out frost-tender perennials where frost is common, and fruit with far too little chill', () => {
    const tender = PlantRecord.parse({ ...LEMON_IN, site: { ...LEMON_IN.site, frost: 'tender' } });
    expect(suitsClimate(tender, COOL)).toBe(false); // 36 frosty nights a year
    expect(suitsClimate(tender, TROPIC)).toBe(true);
    const apple = PlantRecord.parse({ ...LEMON_IN, climate: { ...LEMON_IN.climate, chillHours: [600, 1000] } });
    expect(suitsClimate(apple, { ...TROPIC, chillHours: 0 })).toBe(false);
    expect(plantingWeeks(apple, { ...TROPIC, chillHours: 0 }).some(Boolean)).toBe(false);
  });
});
