import { describe, expect, it } from 'vitest';

import hydrangeaJson from '../../../data/plants/hydrangea.json';
import { type Planting, careTasksFor, glanceOf } from '../care';
import { type RegistrySource, checkCatalogue } from '../catalogueCheck';
import { addDays, toDay, weekOf } from '../dates';
import { OrnamentalRecord, type OrnamentalRecordInput, parseCatalogueRecord } from '../schema';
import { seasonsOf } from '../seasons';
import { COOL, TOMATO, TOMATO_IN } from './fixtures';

/*
 * Schema v4 (ADR 0017): care for the garden people already have. The hydrangea here is the catalogue's record with
 * made-up v4 care for testing, not data.
 */

const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));

const HYDRANGEA_IN = (): OrnamentalRecordInput => {
  const r = clone(hydrangeaJson) as unknown as OrnamentalRecordInput;
  r.schemaVersion = 4;
  r.care = [
    ...r.care,
    { kind: 'deadhead', when: { flowers: 'end', weeks: 1 }, howTo: 'Cut spent heads back to the first pair of fat buds.', why: 'Tidy, and keeps next year\'s buds.', skill: 'easy', optional: true },
    {
      kind: 'take cuttings', cutting: 'softwood', when: { flowers: 'start' }, howTo: 'Take 10 cm tips from shoots without flowers.',
      why: 'Soft new growth roots quickly.', skill: 'moderate', optional: true,
      ready: { minHeightCm: 40, note: 'Once it has several shoots without flowers.' },
    },
  ];
  r.glance = {
    deadhead: { answer: 'optional', why: 'Only for looks; the plant flowers again either way.' },
    prune: { answer: 'yes', why: 'Keeps it compact and flowering.' },
    cuttings: { answer: 'yes', why: 'Roots easily from soft tips.' },
    cutBack: { answer: 'no', why: 'Cutting it to the ground loses a year of flowers.' },
    dont: [{ what: 'Don\'t prune in autumn.', why: 'That cuts off next year\'s flower buds.' }],
  };
  return r;
};
const HYDRANGEA = OrnamentalRecord.parse(HYDRANGEA_IN());

const established: Planting = { id: 'h', plantId: 'hydrangea', method: 'seedling', plantedOn: '2023-09-01' };
const year = careTasksFor(established, HYDRANGEA, COOL, '2026-07-01', '2027-06-30');
const seasons = seasonsOf(COOL);
/** Weeks apart, around the year. */
const weeksApart = (a: number, b: number) => Math.min((a - b + 52) % 52, (b - a + 52) % 52);

describe('schema v4', () => {
  it('accepts glance, cuttings, flowering timing and a size gate in a v4 record', () => {
    expect(parseCatalogueRecord(HYDRANGEA_IN()).success).toBe(true);
  });

  it('wants schemaVersion 4 for any of them', () => {
    const r = HYDRANGEA_IN();
    r.schemaVersion = 3;
    const res = parseCatalogueRecord(r);
    expect(res.success).toBe(false);
    expect(res.error?.issues.some(i => /schema v4/.test(i.message))).toBe(true);
  });

  it('wants a cutting type on "take cuttings", and only there', () => {
    const r = HYDRANGEA_IN();
    delete (r.care[4] as { cutting?: string }).cutting;
    expect(parseCatalogueRecord(r).success).toBe(false);
    const s = HYDRANGEA_IN();
    (s.care[0] as { cutting?: string }).cutting = 'softwood';
    expect(parseCatalogueRecord(s).success).toBe(false);
  });

  it('still reads v3 records as they were', () => {
    expect(parseCatalogueRecord(hydrangeaJson).success).toBe(true);
  });
});

describe('care for an ornamental (no harvest)', () => {
  it('gives yearly jobs to an established plant, with no picking', () => {
    expect(year.some(t => t.kind === 'prune')).toBe(true);
    expect(year.some(t => t.kind === 'first pick' || t.kind === 'pull out')).toBe(false);
  });

  it('deadheads a week after it finishes flowering, in this postcode\'s seasons', () => {
    const d = year.filter(t => t.kind === 'deadhead');
    expect(d).toHaveLength(1);
    // Flowers in summer: finishes at the end of summer, then a week.
    expect(weeksApart(weekOf(d[0].date), (seasons.summer!.end + 2) % 52)).toBeLessThanOrEqual(1);
  });

  it('takes cuttings as it starts flowering, and says which cutting and how to tell it\'s ready', () => {
    const c = year.find(t => t.kind === 'take cuttings')!;
    expect(c.title).toBe('Take cuttings from hydrangea');
    expect(c.cutting).toBe('softwood');
    expect(c.ready).toMatch(/several shoots/);
    expect(weeksApart(weekOf(c.date), seasons.summer!.start + Math.floor(13 / 3))).toBeLessThanOrEqual(1);
  });

  it('waits for a plant known to be too small, and not for one big enough or of unknown size', () => {
    const small = careTasksFor({ ...established, heightCm: 20 }, HYDRANGEA, COOL, '2026-07-01', '2027-06-30');
    expect(small.some(t => t.kind === 'take cuttings')).toBe(false);
    const big = careTasksFor({ ...established, heightCm: 60 }, HYDRANGEA, COOL, '2026-07-01', '2027-06-30');
    expect(big.some(t => t.kind === 'take cuttings')).toBe(true);
  });

  it('respects fromYear on flowering timing', () => {
    const r = HYDRANGEA_IN();
    r.care[3] = { ...r.care[3], when: { flowers: 'end', weeks: 1, fromYear: 2 } };
    const rec = OrnamentalRecord.parse(r);
    const fresh = careTasksFor({ ...established, plantedOn: '2026-07-01' }, rec, COOL, '2026-07-01', '2028-06-30').filter(t => t.kind === 'deadhead');
    expect(fresh.length).toBe(1);
    expect(fresh[0].year).toBe(2);
  });
});

describe('flowering timing on a food plant', () => {
  it('falls about three weeks before each first pick, or at it', () => {
    const rec = { ...TOMATO, care: [{ kind: 'deadhead' as const, when: { flowers: 'end' as const, weeks: 0 }, howTo: 'x', why: 'y', skill: 'easy' as const, optional: false }] };
    const t = careTasksFor({ id: 't', plantId: 'tomato', method: 'seedling', plantedOn: '2026-10-15' }, rec, COOL, '2026-10-01', '2027-06-30');
    const first = t.find(x => x.kind === 'first pick')!;
    expect(t.find(x => x.kind === 'deadhead')!.date).toBe(first.date);
  });
});

describe('care at a glance', () => {
  const today = '2026-07-01';
  const g = glanceOf(HYDRANGEA, COOL, today);

  it('answers each question the record answers, in a fixed order', () => {
    expect(g.map(a => a.question)).toEqual(['deadhead', 'cutBack', 'prune', 'cuttings']);
  });

  it('gives the next date for a yes or optional, from its care job, and none for a no', () => {
    const by = Object.fromEntries(g.map(a => [a.question, a]));
    expect(by.cutBack.answer).toBe('no');
    expect(by.cutBack.next).toBeUndefined();
    for (const q of ['deadhead', 'prune', 'cuttings']) {
      expect(toDay(by[q].next!)).toBeGreaterThanOrEqual(toDay(today));
      expect(toDay(by[q].next!)).toBeLessThanOrEqual(toDay(addDays(today, 365)));
    }
    expect(by.cuttings.cutting).toBe('softwood');
    expect(by.cuttings.ready).toMatch(/several shoots/);
  });

  it('is empty for a record without one', () => {
    expect(glanceOf(OrnamentalRecord.parse(hydrangeaJson), COOL, today)).toEqual([]);
  });
});

describe('plants:check on v4', () => {
  const registry: RegistrySource[] = [{ id: 'test-source', use: 'source' }, { id: 'rhs', use: 'source' }, { id: 'abc-gardening-australia', use: 'source' }, { id: 'plant-selector', use: 'source' }, { id: 'aspca', use: 'source' }];
  const run = (json: unknown) => checkCatalogue([{ file: 'data/plants/hydrangea.json', json }], registry, ['basil']).problems;
  const ownProblems = (json: unknown) => run(json).filter(p => /glance|flowering|month/.test(p));

  it('passes a glance that agrees with the care jobs', () => {
    expect(ownProblems(HYDRANGEA_IN())).toEqual([]);
  });

  it('flags a yes with no job to say when, and a no with a job', () => {
    const r = HYDRANGEA_IN();
    r.glance!.cutBack = { answer: 'yes', why: 'x' };
    r.glance!.prune = { answer: 'no', why: 'x' };
    const p = ownProblems(r);
    expect(p.some(x => /glance\.cutBack is "yes"/.test(x))).toBe(true);
    expect(p.some(x => /glance\.prune is "no"/.test(x))).toBe(true);
  });

  it('flags flowering timing on a plant with no flowers listed', () => {
    const r = HYDRANGEA_IN();
    r.look!.flowers = null;
    expect(ownProblems(r).some(x => /timed by flowering/.test(x))).toBe(true);
  });

  it('scans glance for month names', () => {
    const r = HYDRANGEA_IN();
    r.glance!.dont = [{ what: 'Don\'t prune in March.', why: 'x' }];
    expect(ownProblems(r).some(x => /glance\.dont.*names a month/.test(x))).toBe(true);
  });

  it('leaves food records without v4 fields alone', () => {
    expect(checkCatalogue([{ file: 'data/plants/tomato.json', json: clone(TOMATO_IN) }], [{ id: 'test-source', use: 'source' }], ['basil']).problems).toEqual([]);
  });
});
