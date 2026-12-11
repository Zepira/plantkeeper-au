import fs from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { RECORDS, recordById } from '../../data/catalogue';
import { Answers } from '../answers';
import { careTasksFor } from '../care';
import { checkPlanting } from '../checks';
import { recommendStarters } from '../recommend';
import type { Climate } from '../types';

/* The real catalogue (src/data/catalogue.json, built from data/plants/) and real postcode climates (data/climate.json). */
const climates = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', '..', 'data', 'climate.json'), 'utf8'));
export function climateOf(pc: string): Climate {
  const [lat, lon, state, tmin, tmax, frostDays, rain, lastFrost, firstFrost, dewpoint, chillHours] = climates.postcodes[pc];
  return { postcode: pc, place: pc, state, lat, lon, tmin, tmax, frostDays, rain, dewpoint, lastFrost, firstFrost, chillHours, period: climates.meta.period, source: climates.meta.source };
}
const get = (id: string) => recordById(id)!;
const beginner = { experience: 'none' as const, pets: [], children: false };

describe('the catalogue', () => {
  it('has about 40 or more draft plants, none verified by Claude', () => {
    expect(RECORDS.length).toBeGreaterThanOrEqual(40);
    RECORDS.forEach(r => expect(r.provenance.verified).toBe(false));
  });
  it('keeps the prototype\'s 19 ids', () => {
    for (const id of ['tomato', 'capsicum', 'lettuce', 'carrot', 'cucumber', 'beans', 'zucchini', 'radish', 'basil', 'coriander', 'mint', 'parsley', 'chives', 'marigold', 'zinnia', 'sunflower', 'nasturtium', 'cosmos', 'lavender']) {
      expect(recordById(id), id).toBeDefined();
    }
  });
  it('gives fruit trees their tree details', () => {
    RECORDS.filter(r => r.identity.kind === 'fruit tree').forEach(r => {
      expect(r.tree, r.id).toBeDefined();
      expect(r.care.some(c => c.kind === 'prune'), `${r.id} has pruning`).toBe(true);
    });
  });
});

describe('plant-level checks on real records', () => {
  const melbourne = climateOf('3175');
  it('catch lavender from seed for a beginner', () => {
    const issues = checkPlanting({ plant: get('lavender'), method: 'punnet seed', plantedOn: '2026-10-01' }, melbourne, beginner);
    expect(issues.map(i => i.code)).toContain('method-hard-for-beginners');
  });
  it('catch a first-year asparagus pick', () => {
    const issues = checkPlanting({ plant: get('asparagus'), method: 'crown', plantedOn: '2026-07-20', expectsPickThisYear: true }, melbourne, beginner);
    expect(issues.find(i => i.code === 'perennial-first-year')?.severity).toBe('error');
  });
});

describe('care tasks on real records', () => {
  it('every plant gives dated tasks for a planting in its first year in Melbourne', () => {
    for (const r of RECORDS) {
      const method = r.start.beginnerMethod;
      const tasks = careTasksFor({ id: 'x', plantId: r.id, method, plantedOn: '2026-10-15' }, r, climateOf('3175'), '2026-10-15', '2027-10-14');
      expect(tasks.length, r.id).toBeGreaterThan(0);
    }
  });
});

describe('Start here for a family that loves tomatoes and citrus', () => {
  const answers = Answers.parse({ foods: { tomato: 'loads', lemon: 'some', lime: 'some' }, goals: ['feed the family'] });
  it('Melbourne 3175 in early summer: citrus trees, easy herbs, tomatoes this season', () => {
    const r = recommendStarters(answers, climateOf('3175'), RECORDS, '2026-12-12');
    expect(r.tree.map(x => x.plant.id)).toEqual(expect.arrayContaining(['lemon']));
    expect(r.tree[0].why).toMatch(/is on your list; trees take the longest/);
    expect(r.herbs.length).toBeGreaterThan(0);
    expect(r.season[0].plant.id).toBe('tomato');
  });
  it('Darwin 0810 in the wet: citrus trees and herbs, but no tomatoes until the dry', () => {
    const r = recommendStarters(answers, climateOf('0810'), RECORDS, '2026-12-12');
    expect(r.tree.map(x => x.plant.id).some(id => id === 'lemon' || id === 'lime')).toBe(true);
    expect(r.season.map(x => x.plant.id)).not.toContain('tomato');
    const dry = recommendStarters(answers, climateOf('0810'), RECORDS, '2026-05-15');
    expect(dry.season[0].plant.id).toBe('tomato');
  });
});
