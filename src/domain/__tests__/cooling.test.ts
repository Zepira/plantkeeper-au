import { describe, expect, it } from 'vitest';

import { RECORDS } from '../../data/catalogue';
import { dateOfWeek } from '../dates';
import { plantingWeeks } from '../planting';
import { cooling } from '../windows';
import { climateOf } from './climates';

const garlic = RECORDS.find(r => r.id === 'garlic')!;
const month = (w: number) => Number(dateOfWeek(2027, w).slice(5, 7));

describe('starting only while the weather cools (garlic)', () => {
  it('garlic is started from autumn into winter, never in spring or summer, in Melbourne, Brisbane and Hobart', () => {
    for (const pc of ['3000', '4000', '7000']) {
      const weeks = plantingWeeks(garlic, climateOf(pc));
      const months = new Set(weeks.flatMap((ok, w) => (ok ? [month(w)] : [])));
      expect(months.size).toBeGreaterThan(0);
      // Never from late spring to midsummer (when sources say it makes small bulbs).
      for (const m of [10, 11, 12, 1, 2]) expect(months.has(m)).toBe(false);
      // Autumn is always in.
      expect(months.has(4)).toBe(true);
    }
  });
  it('runs from the start of the postcode’s autumn to about eight weeks after the shortest day', () => {
    const melb = climateOf('3000');
    expect(cooling(melb, 4)).toBe(false); // late January: still summer
    expect(cooling(melb, 7)).toBe(false); // mid-February: still summer
    expect(cooling(melb, 15)).toBe(true); // mid-April
    expect(cooling(melb, 30)).toBe(true); // late July
    expect(cooling(melb, 40)).toBe(false); // early October
  });
});
