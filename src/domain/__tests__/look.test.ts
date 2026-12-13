import { describe, expect, it } from 'vitest';

import { type RegistrySource, checkCatalogue, coverage } from '../catalogueCheck';
import { type Look, OrnamentalRecord, PlantRecord, isFoodRecord, parseCatalogueRecord } from '../schema';
import { TOMATO_IN } from './fixtures';

/* Schema v3: the look group and ornamental records (docs/adr/0008-look-group-and-ornamentals.md). Synthetic data. */

const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));
const src = [{ id: 'test-source', checked: '2026-12-13' }];
const registry: RegistrySource[] = [{ id: 'test-source', use: 'source' }, { id: 'gardenate', use: 'cross-check only' }];

const LOOK: Look = {
  form: 'mound',
  foliage: { colour: ['#55703F'], texture: 'fine', variegated: false },
  flowers: { colours: ['#7A5AA8'], seasons: ['spring', 'summer'], showy: true },
  yearsToMature: [2, 3],
  growthRate: 'medium',
  plantingSize: { pot: '140mm' },
  model: { id: 'test-shrub', stages: ['young', 'mature'] },
};

const { harvest: _h, kitchen: _k, value: _v, ...noFood } = clone(TOMATO_IN);
const SHRUB_IN = {
  ...noFood,
  id: 'test-shrub',
  schemaVersion: 3,
  identity: { ...TOMATO_IN.identity, names: { au: 'Test shrub', aliases: [] }, kind: 'shrub' },
  life: { ...TOMATO_IN.life, cycle: 'perennial', lifespanYears: [5, 15] },
  neighbours: { companions: [], apart: [] },
  look: LOOK,
  provenance: {
    ...TOMATO_IN.provenance,
    sources: Object.fromEntries(Object.entries(TOMATO_IN.provenance.sources).filter(([g]) => g !== 'harvest').concat([['look', src]])),
    confidence: { identity: 'high', look: 'low' },
  },
};

describe('schema v3', () => {
  it('still accepts v2 food records, and food records with look at v3', () => {
    expect(PlantRecord.safeParse(TOMATO_IN).success).toBe(true);
    expect(PlantRecord.safeParse({ ...TOMATO_IN, schemaVersion: 3, look: LOOK }).success).toBe(true);
  });

  it('needs v3 for a record with look', () => {
    expect(PlantRecord.safeParse({ ...TOMATO_IN, look: LOOK }).success).toBe(false);
  });

  it('accepts an ornamental without harvest, kitchen or value', () => {
    const r = OrnamentalRecord.parse(SHRUB_IN);
    expect(r.harvest).toBeUndefined();
    expect(isFoodRecord(r)).toBe(false);
  });

  it('keeps ornamental kinds out of PlantRecord, so PlantKeeper never sees them', () => {
    expect(PlantRecord.safeParse({ ...TOMATO_IN, identity: { ...TOMATO_IN.identity, kind: 'shrub' } }).success).toBe(false);
  });

  it('picks the schema by kind', () => {
    expect(parseCatalogueRecord(SHRUB_IN).success).toBe(true);
    expect(parseCatalogueRecord(noFood).success).toBe(false); // a vegetable still needs harvest
  });

  it('checks look values', () => {
    const bad = (look: unknown) => OrnamentalRecord.safeParse({ ...SHRUB_IN, look }).success;
    expect(bad({ ...LOOK, foliage: { ...LOOK.foliage, colour: [] } })).toBe(false);
    expect(bad({ ...LOOK, foliage: { ...LOOK.foliage, colour: ['#111111', '#222222', '#333333', '#444444'] } })).toBe(false);
    expect(bad({ ...LOOK, foliage: { ...LOOK.foliage, colour: ['green'] } })).toBe(false);
    expect(bad({ ...LOOK, flowers: { ...LOOK.flowers, seasons: ['October'] } })).toBe(false);
    expect(bad({ ...LOOK, yearsToMature: [3, 2] })).toBe(false);
    expect(bad({ ...LOOK, flowers: null })).toBe(true);
  });
  it('takes a Commons reference photo under a licence that allows commercial use only', () => {
    const ok = (photo: unknown) => OrnamentalRecord.safeParse({ ...SHRUB_IN, look: { ...LOOK, photo } }).success;
    const photo = { page: 'https://commons.wikimedia.org/wiki/File:Test_shrub.jpg', image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/Test_shrub.jpg/640px-Test_shrub.jpg', author: 'A. Photographer', licence: 'CC BY-SA 4.0' };
    expect(ok(photo)).toBe(true);
    expect(ok({ ...photo, licence: 'CC BY-NC 4.0' })).toBe(false);
    expect(ok({ ...photo, page: 'https://www.inaturalist.org/photos/1' })).toBe(false);
    expect(ok({ ...photo, image: 'https://example.com/a.jpg' })).toBe(false);
  });
});

describe('plants:check with look', () => {
  const run = (json: unknown) => checkCatalogue([{ file: 'data/plants/test-shrub.json', json }], registry, ['basil']);

  it('passes a sourced ornamental', () => {
    expect(run(clone(SHRUB_IN)).problems).toEqual([]);
  });

  it('needs look sourced and given a confidence when present', () => {
    const r = clone(SHRUB_IN);
    delete (r.provenance.sources as Record<string, unknown>).look;
    delete (r.provenance.confidence as Record<string, unknown>).look;
    const p = run(r).problems.join('\n');
    expect(p).toMatch(/no source for look/);
    expect(p).toMatch(/look needs a confidence/);
  });

  it('refuses a cross-check-only source for look', () => {
    const r = clone(SHRUB_IN);
    (r.provenance.sources as Record<string, unknown>).look = [{ id: 'gardenate', checked: '2026-12-13' }];
    expect(run(r).problems.join('\n')).toMatch(/look cites "gardenate"/);
  });

  it('still needs harvest sourced when an ornamental has a harvest', () => {
    const r = { ...clone(SHRUB_IN), harvest: clone(TOMATO_IN.harvest) };
    expect(run(r).problems.join('\n')).toMatch(/no source for harvest/);
  });

  // Look has no free text today (seasons are an enum, model ids are lowercase), but it is in the month and orientation
  // scan so any text field added later is covered.

  it('reports food-only groups as not applying to an ornamental', () => {
    const [row] = coverage(run(clone(SHRUB_IN)).records);
    expect(row.cells.harvest.filled).toBe('n/a');
    expect(row.cells.kitchen.filled).toBe('n/a');
    expect(row.cells.look).toEqual({ filled: 'yes', sourced: true, confidence: 'low' });
  });
});

describe('the shared catalogue', async () => {
  const { ALL_RECORDS, RECORDS } = await import('../../data/catalogue');

  it('keeps ornamentals out of what PlantKeeper uses', () => {
    expect(RECORDS.every(isFoodRecord)).toBe(true);
    expect(ALL_RECORDS.length).toBeGreaterThan(RECORDS.length);
  });

  it('gives every ornamental a look', () => {
    const ornamentals = ALL_RECORDS.filter(r => !isFoodRecord(r));
    expect(ornamentals.length).toBeGreaterThanOrEqual(40);
    ornamentals.forEach(r => expect(r.look, r.id).toBeDefined());
  });
});
