import { describe, expect, it } from 'vitest';

import { NO_POT_CM, allSourceIds, toEnginePlant } from '../catalogue';
import { PlantRecord, When } from '../schema';
import { ASPARAGUS, LEMON, TOMATO, TOMATO_IN } from './fixtures';

describe('PlantRecord', () => {
  it('parses complete records and fills defaults', () => {
    expect(TOMATO.identity.names.au).toBe('Tomato');
    expect(TOMATO.care.find(c => c.kind === 'feed')!.optional).toBe(false);
    expect(LEMON.tree!.pollination).toBe('self-fertile');
  });

  it('needs the beginner method to be one that works', () => {
    const bad = { ...TOMATO_IN, start: { ...TOMATO_IN.start, beginnerMethod: 'direct seed' } };
    expect(PlantRecord.safeParse(bad).success).toBe(false);
  });

  it('only accepts verified with who and when', () => {
    const half = { ...TOMATO_IN, provenance: { ...TOMATO_IN.provenance, verified: true } };
    expect(PlantRecord.safeParse(half).success).toBe(false);
    const full = { ...TOMATO_IN, provenance: { ...TOMATO_IN.provenance, verified: true, verifiedBy: 'Reviewer', verifiedOn: '2026-12-12' } };
    expect(PlantRecord.safeParse(full).success).toBe(true);
  });

  it('refuses an annual picked in a later year, and a fruit tree without its tree block', () => {
    expect(PlantRecord.safeParse({ ...TOMATO_IN, life: { ...TOMATO_IN.life, firstPickYear: 2 } }).success).toBe(false);
    expect(PlantRecord.safeParse({ ...TOMATO_IN, identity: { ...TOMATO_IN.identity, kind: 'fruit tree' } }).success).toBe(false);
  });

  it('refuses bad ids, ranges and yields', () => {
    expect(PlantRecord.safeParse({ ...TOMATO_IN, id: 'Tomato' }).success).toBe(false);
    expect(PlantRecord.safeParse({ ...TOMATO_IN, life: { ...TOMATO_IN.life, lifespanYears: [2, 1] } }).success).toBe(false);
    expect(PlantRecord.safeParse({ ...TOMATO_IN, yield: { basis: 'per plant', low: 3, typical: 2, high: 4 } }).success).toBe(false);
  });
});

describe('When (care timing)', () => {
  it('takes the five kinds of timing', () => {
    for (const w of [
      { after: 'transplant', weeks: 2 }, { every: 14, unit: 'days', during: 'picking' }, { season: 'winter', part: 'late' },
      { climate: 'before first frost' }, { everyYears: 2, season: 'spring' },
    ]) expect(When.safeParse(w).success).toBe(true);
  });
  it('has no way to say a month', () => {
    expect(When.safeParse({ month: 'August' }).success).toBe(false);
    expect(When.safeParse({ season: 'August' }).success).toBe(false);
    expect(When.safeParse({ season: 'winter', month: 8 }).success).toBe(false);
  });
});

describe('toEnginePlant', () => {
  it('gives the engine the fields it used before', () => {
    const p = toEnginePlant(TOMATO);
    expect(p).toMatchObject({
      id: 'tomato', name: 'Tomato', category: 'vegetables', start: 'seedling', weeksInPunnets: 6, days: 75, pickWeeks: 10,
      squares: 4, heightCm: 150, sun: 'full', water: 'moderate', difficulty: 'easy', minPotCm: 50, sill: false,
      temp: { sowMin: 14, growMax: 33, frostTender: true, nightMax: 22, humidTender: true }, verified: false, colour: '#C2452D',
    });
    expect(p.care).toEqual(['Put in a stake at planting.', 'Feed with a liquid fertiliser.']); // optional tasks left out
    expect(p.companions).toEqual([{ id: 'basil', why: 'Same needs.', evidence: 'practical' }]);
  });
  it('maps kinds, start methods and pots', () => {
    const a = toEnginePlant(ASPARAGUS);
    expect(a.start).toBe('seedling');
    expect(a.minPotCm).toBe(NO_POT_CM);
    expect(a.difficulty).toBe('moderate');
    expect(toEnginePlant(LEMON).category).toBe('fruit');
  });
  it('carries a verification', () => {
    const v = PlantRecord.parse({ ...TOMATO_IN, provenance: { ...TOMATO_IN.provenance, verified: true, verifiedBy: 'R', verifiedOn: '2026-12-12' } });
    expect(toEnginePlant(v).verified).toEqual({ by: 'R', on: '2026-12-12', sources: ['test-source'] });
    expect(allSourceIds(v)).toEqual(['test-source']);
  });
});
