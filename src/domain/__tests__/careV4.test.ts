import { describe, expect, it } from 'vitest';

import hydrangeaJson from '../../../data/plants/hydrangea.json';
import { type Planting, careTasksFor, glanceOf } from '../care';
import { declaredWeedIn, lookAlikesOf } from '../catalogue';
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

/** The catalogue's hydrangea as it was in v3 (water, a late-winter prune, mulch), so these tests don't move with the data. */
const BASE = (): OrnamentalRecordInput => {
  const r = clone(hydrangeaJson) as unknown as OrnamentalRecordInput & { glance?: unknown };
  r.schemaVersion = 3;
  delete r.glance;
  delete r.identity.lookAlike;
  const keep = (k: string) => r.care.find(c => c.kind === k)!;
  r.care = [keep('water'), { ...keep('prune'), when: { season: 'winter', part: 'late' } }, keep('mulch')];
  return r;
};
const HYDRANGEA_IN = (): OrnamentalRecordInput => {
  const r = BASE();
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
    expect(parseCatalogueRecord(BASE()).success).toBe(true);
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
    expect(glanceOf(OrnamentalRecord.parse(BASE()), COOL, today)).toEqual([]);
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

describe('"while growing" for an ornamental', () => {
  it('runs from spring to the end of autumn each year, not through winter', () => {
    const water = year.filter(t => t.kind === 'water');
    expect(water.length).toBeGreaterThan(20);
    expect(water.some(t => weeksApart(weekOf(t.date), seasons.winter!.start + 6) <= 3)).toBe(false);
  });
});

describe('G3 additions', () => {
  it('repeats a job while it flowers, and only then', () => {
    const r = HYDRANGEA_IN();
    r.care[3] = { ...r.care[3], when: { every: 2, unit: 'weeks', during: 'flowering' } };
    const t = careTasksFor(established, OrnamentalRecord.parse(r), COOL, '2026-07-01', '2027-06-30').filter(x => x.kind === 'deadhead');
    expect(t.length).toBeGreaterThanOrEqual(5);
    // Summer flowering only: nothing in winter.
    expect(t.some(x => weeksApart(weekOf(x.date), seasons.winter!.start + 6) <= 4)).toBe(false);
  });

  it('says "now" for a job that fell due in the last few weeks', () => {
    const r = HYDRANGEA_IN();
    const c = r.care.find(x => x.kind === 'take cuttings')!;
    c.when = { flowers: 'start' };
    const rec = OrnamentalRecord.parse(r);
    const start = careTasksFor(established, rec, COOL, '2026-07-01', '2027-06-30').find(x => x.kind === 'take cuttings')!.date;
    const g = glanceOf(rec, COOL, addDays(start, 10)).find(a => a.question === 'cuttings')!;
    expect(g.now).toBe(true);
    expect(g.next).toBe(start);
    expect(glanceOf(rec, COOL, addDays(start, -10)).find(a => a.question === 'cuttings')!.now).toBeUndefined();
  });

  it('gives a short-lived plant this year\'s jobs as an established plant', () => {
    const r = HYDRANGEA_IN();
    r.life!.lifespanYears = [2, 3];
    expect(glanceOf(OrnamentalRecord.parse(r), COOL, '2026-07-01').find(a => a.question === 'prune')!.next).toBeDefined();
  });

  it('wants v4 for a bulb, a look-alike group or a weed status', () => {
    for (const change of [
      (r: OrnamentalRecordInput) => { r.identity.lookAlike = 'hydrangea'; },
      (r: OrnamentalRecordInput) => { r.start.methods.push({ method: 'bulb', ok: true, beginnerFriendly: true }); },
      (r: OrnamentalRecordInput) => { r.safety.weed = { declared: ['WA'], environmental: [], note: 'x' }; },
    ]) {
      const r = BASE();
      change(r);
      expect(parseCatalogueRecord(r).success).toBe(false);
      r.schemaVersion = 4;
      expect(parseCatalogueRecord(r).success).toBe(true);
    }
  });
});

describe('look-alikes and weeds', () => {
  const a = OrnamentalRecord.parse({ ...HYDRANGEA_IN(), id: 'a', identity: { ...HYDRANGEA_IN().identity, lookAlike: 'lily' } });
  const b = OrnamentalRecord.parse({ ...HYDRANGEA_IN(), id: 'b', identity: { ...HYDRANGEA_IN().identity, lookAlike: 'lily' },
    safety: { ...HYDRANGEA_IN().safety, weed: { declared: ['WA', 'SA'], environmental: ['VIC'], note: 'x' } } });
  const c = OrnamentalRecord.parse({ ...HYDRANGEA_IN(), id: 'c' });

  it('lists the plants people mix up, this one first', () => {
    expect(lookAlikesOf(b, [a, b, c]).map(r => r.id)).toEqual(['b', 'a']);
    expect(lookAlikesOf(c, [a, b, c]).map(r => r.id)).toEqual(['c']);
  });

  it('knows where a plant is a declared weed', () => {
    expect(declaredWeedIn(b, 'wa')).toBe(true);
    expect(declaredWeedIn(b, 'VIC')).toBe(false);
    expect(declaredWeedIn(b, null)).toBe(false);
    expect(declaredWeedIn(a, 'WA')).toBe(false);
  });

  it('plants:check wants a look-alike group of two or more', () => {
    const registry: RegistrySource[] = [{ id: 'rhs', use: 'source' }];
    const one = checkCatalogue([{ file: 'data/plants/hydrangea.json', json: HYDRANGEA_IN() }], registry).problems;
    expect(one.some(p => /look-alike group/.test(p))).toBe(false);
    const r = HYDRANGEA_IN(); r.identity.lookAlike = 'lonely';
    expect(checkCatalogue([{ file: 'data/plants/hydrangea.json', json: r }], registry).problems.some(p => /look-alike group "lonely"/.test(p))).toBe(true);
  });
});

describe('the real records (G3)', async () => {
  const { ALL_RECORDS } = await import('../../data/catalogue');
  const byId = (id: string) => ALL_RECORDS.find(r => r.id === id)!;

  it('groups the lilies and the hydrangeas', () => {
    expect(lookAlikesOf(byId('lilium'), ALL_RECORDS).map(r => r.id).sort()).toEqual(['agapanthus', 'alstroemeria', 'arum-lily', 'calla-lily', 'daylily', 'gymea-lily', 'lilium', 'peace-lily']);
    expect(lookAlikesOf(byId('hydrangea'), ALL_RECORDS).map(r => r.id).sort()).toEqual(['hydrangea', 'hydrangea-panicle']);
  });

  it('dates deadheading for a plant that flowers all year', () => {
    const g = Object.fromEntries(glanceOf(byId('grevillea-robyn-gordon'), COOL, '2026-12-19').map(x => [x.question, x]));
    expect(g.deadhead.answer).toBe('optional');
    expect(g.deadhead.next).toBeDefined();
  });

  it('keeps a short-lived bulb for its longer lifespan', () => {
    const tulip = byId('tulip');
    const p: Planting = { id: 't', plantId: 'tulip', method: tulip.start.beginnerMethod, plantedOn: '2026-05-01' };
    const t = careTasksFor(p, tulip, COOL, '2026-05-01', '2028-05-01');
    expect(t.filter(x => x.kind === 'cut back').length).toBe(2);
    expect(t.some(x => x.kind === 'renew')).toBe(false);
  });

  it('answers Alana\'s questions', () => {
    const today = '2026-12-19';
    const g = (id: string) => Object.fromEntries(glanceOf(byId(id), COOL, today).map(a => [a.question, a]));
    expect(g('hydrangea').deadhead.answer).toBe('optional');
    expect(g('hydrangea').cuttings.answer).toBe('yes');
    expect(g('lilium').cutBack).toMatchObject({ answer: 'yes', howFar: 'to the ground' });
    expect(g('lilium').deadhead.answer).toBe('yes');
    expect(g('carnation').deadhead.answer).toBe('yes');
  });

  it('marks the white arum lily as declared in WA and SA', () => {
    expect(declaredWeedIn(byId('arum-lily'), 'WA')).toBe(true);
    expect(declaredWeedIn(byId('calla-lily'), 'WA')).toBe(false);
  });
});
