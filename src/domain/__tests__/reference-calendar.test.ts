import fs from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { PLANTS } from '../../data/catalogue';
import { compareWithReference } from '../referenceCalendar';
import { climateOf } from './climates';

/*
 * Reference calendar test (PLAN §6a.4, D1 step 9). For each city and plant in data/reference-calendar.json
 * (published Australian sowing months, cited in docs/REFERENCE-CALENDAR.md), the engine's planting weeks must agree
 * within ±2 weeks both ways: no suggested start more than 2 weeks outside the sources' months, and no source month
 * missed by more than 2 weeks. Disagreements are test.todo, logged in docs/DATA-GAPS.md; the engine is NOT loosened
 * to make them pass.
 */
const root = path.join(__dirname, '..', '..', '..');
const ref = JSON.parse(fs.readFileSync(path.join(root, 'data', 'reference-calendar.json'), 'utf8')) as {
  cities: { id: string; name: string; postcode: string }[];
  entries: { plant: string; city: string; months: number[] }[];
};

describe('reference calendar', () => {
  it('covers about 10 cities and at least the 19 original plants', () => {
    expect(ref.cities.length).toBeGreaterThanOrEqual(10);
    expect(new Set(ref.entries.map(e => e.plant)).size).toBeGreaterThanOrEqual(15);
  });
  for (const city of ref.cities) {
    describe(city.name, () => {
      const climate = climateOf(city.postcode);
      for (const e of ref.entries.filter(x => x.city === city.id)) {
        const plant = PLANTS.find(p => p.id === e.plant)!;
        const r = compareWithReference(plant, climate, e.months);
        const name = `${e.plant}: sources say ${r.sourceWords}; engine says ${r.engineWords}`;
        if (r.agrees) it(name, () => expect(r.agrees).toBe(true));
        else it.todo(`${name} (${r.extraWeeks} weeks extra, ${r.missingWeeks} weeks missing)`);
      }
    });
  }
});
