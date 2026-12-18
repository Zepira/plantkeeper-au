import { describe, expect, it } from 'vitest';

import { toEnginePlant } from '../catalogue';
import { type Household, checkPlanting } from '../checks';
import { dateOfWeek } from '../dates';
import { PlantRecord } from '../schema';
import { startWeeks } from '../windows';
import { ASPARAGUS, COOL, LEMON, LEMON_IN, TOMATO, TOMATO_IN, TROPIC } from './fixtures';

const beginner: Household = { experience: 'none', pets: [], children: false };
const codes = (xs: { code: string }[]) => xs.map(x => x.code);

const LAVENDERISH = PlantRecord.parse({
  ...TOMATO_IN, id: 'lavender',
  identity: { ...TOMATO_IN.identity, names: { au: 'Lavender', aliases: [] }, kind: 'flower' },
  life: { cycle: 'perennial', lifespanYears: [5, 10], firstPickYear: 1, selfSeeds: false, deciduous: false },
  start: {
    methods: [
      { method: 'punnet seed', ok: true, beginnerFriendly: false, needs: ['stratify'], notes: 'Slow and uneven to come up.' },
      { method: 'seedling', ok: true, beginnerFriendly: true },
      { method: 'cutting', ok: true, beginnerFriendly: false },
    ],
    beginnerMethod: 'seedling',
  },
  site: { ...TOMATO_IN.site, frost: 'hardy' },
  climate: { sowMin: 10, growMax: 38, frostTender: false },
});

describe('start method', () => {
  it('catches lavender from seed for a beginner, and says why and what to do', () => {
    const [issue] = checkPlanting({ plant: LAVENDERISH, method: 'punnet seed', plantedOn: '2026-10-01' }, COOL, beginner);
    expect(issue).toMatchObject({ code: 'method-hard-for-beginners', severity: 'warning', plantId: 'lavender' });
    expect(issue.reason).toMatch(/needs stratify/);
    expect(issue.fix).toMatch(/planted as a seedling/);
  });
  it('lets an experienced gardener sow it', () => {
    expect(codes(checkPlanting({ plant: LAVENDERISH, method: 'punnet seed', plantedOn: '2026-10-01' }, COOL, { ...beginner, experience: 'experienced' })))
      .not.toContain('method-hard-for-beginners');
  });
  it('refuses a method that doesn\'t work', () => {
    const issues = checkPlanting({ plant: TOMATO, method: 'direct seed', plantedOn: '2026-11-01' }, COOL, beginner);
    expect(issues[0]).toMatchObject({ code: 'method-not-ok', severity: 'error' });
    expect(issues[0].reason).toMatch(/Too slow/);
  });
});

describe('perennials', () => {
  it('catches a first-year asparagus pick', () => {
    const issues = checkPlanting({ plant: ASPARAGUS, method: 'crown', plantedOn: '2026-07-20', expectsPickThisYear: true }, COOL, beginner);
    const i = issues.find(x => x.code === 'perennial-first-year')!;
    expect(i.severity).toBe('error');
    expect(i.reason).toMatch(/year 3 \(about 2028\)/);
  });
  it('only tips when nobody expects a pick this year', () => {
    const i = checkPlanting({ plant: ASPARAGUS, method: 'crown', plantedOn: '2026-07-20' }, COOL, beginner).find(x => x.code === 'perennial-first-year')!;
    expect(i.severity).toBe('tip');
  });
});

describe('timing', () => {
  it('warns outside the window and suggests the next start', () => {
    const issues = checkPlanting({ plant: TOMATO, method: 'seedling', plantedOn: '2026-06-01' }, COOL, beginner);
    const i = issues.find(x => x.code === 'outside-window')!;
    expect(i.severity).toBe('warning');
    expect(i.fix).toMatch(/Plant it from about \d+ (October|November)/);
  });
  it('flags frost when a tender plant goes in during the frost season', () => {
    expect(codes(checkPlanting({ plant: TOMATO, method: 'seedling', plantedOn: '2026-07-10' }, COOL, beginner))).toContain('frost-at-transplant');
    expect(codes(checkPlanting({ plant: TOMATO, method: 'seedling', plantedOn: '2026-11-10' }, COOL, beginner))).not.toContain('frost-at-transplant');
  });
  it('warns when picking will be cut short by the season', () => {
    // The last week of the window still pays off (half the picking), but not the full season.
    const ok = startWeeks(toEnginePlant(TOMATO), COOL);
    const last = ok.findIndex((v, w) => v && !ok[(w + 1) % 52]);
    const issues = checkPlanting({ plant: TOMATO, method: 'seedling', plantedOn: dateOfWeek(2026, last) }, COOL, beginner);
    expect(codes(issues)).toContain('harvest-cut-short');
    expect(codes(checkPlanting({ plant: TOMATO, method: 'seedling', plantedOn: '2026-10-20' }, COOL, beginner))).not.toContain('harvest-cut-short');
  });
  it('says when a plant doesn\'t suit the climate at all', () => {
    const fussy = PlantRecord.parse({ ...TOMATO_IN, climate: { ...TOMATO_IN.climate, growMax: 20 } });
    expect(codes(checkPlanting({ plant: fussy, method: 'seedling', plantedOn: '2026-07-01' }, TROPIC, beginner))).toContain('not-suited');
  });
});

describe('chill', () => {
  const APPLEISH = PlantRecord.parse({ ...LEMON_IN, id: 'apple', climate: { ...LEMON_IN.climate, frostTender: false, chillHours: [400, 1000] } });
  it('errors when the postcode gets far too little chill', () => {
    const i = checkPlanting({ plant: APPLEISH, method: 'grafted tree', plantedOn: '2026-07-01' }, { ...TROPIC, chillHours: 0 }, beginner).find(x => x.code === 'not-enough-chill')!;
    expect(i.severity).toBe('error');
    expect(i.fix).toMatch(/doesn't need chill/); // at almost no chill no variety will do
  });
  it('shows chill portions alongside hours when the postcode has them', () => {
    const i = checkPlanting({ plant: APPLEISH, method: 'grafted tree', plantedOn: '2026-07-01' }, { ...TROPIC, chillHours: 120, chillPortions: 8.4 }, beginner).find(x => x.code === 'not-enough-chill')!;
    expect(i.reason).toMatch(/about 120 chill hours a winter \(8 chill portions\)/);
  });
  it('warns when it is a little short, passes when there is enough, and tips when we don\'t know', () => {
    const at = (chillHours: number | null | undefined) => codes(checkPlanting({ plant: APPLEISH, method: 'grafted tree', plantedOn: '2026-07-01' }, { ...COOL, chillHours }, beginner));
    expect(at(300)).toContain('not-enough-chill');
    expect(at(800)).not.toContain('not-enough-chill');
    expect(at(undefined)).toContain('chill-unknown');
  });
});

describe('pots', () => {
  it('flags a pot that is too small or shallow, and plants that don\'t suit pots', () => {
    const small = checkPlanting({ plant: LEMON, method: 'grafted tree', plantedOn: '2026-09-01', pot: { diameterCm: 40, depthCm: 30 } }, COOL, beginner);
    expect(small.find(x => x.code === 'pot-too-small')!.fix).toMatch(/50 cm across and 50 cm deep/);
    expect(codes(checkPlanting({ plant: ASPARAGUS, method: 'crown', plantedOn: '2026-07-20', pot: { diameterCm: 60, depthCm: 60 } }, COOL, beginner))).toContain('no-pot');
  });
});

describe('safety', () => {
  it('warns only households with the pets it harms', () => {
    expect(codes(checkPlanting({ plant: TOMATO, method: 'seedling', plantedOn: '2026-11-01' }, COOL, beginner))).not.toContain('pet-toxic');
    const horses = checkPlanting({ plant: TOMATO, method: 'seedling', plantedOn: '2026-11-01' }, COOL, { ...beginner, pets: ['horses', 'dogs'] });
    const i = horses.find(x => x.code === 'pet-toxic')!;
    expect(i.severity).toBe('warning');
    expect(i.reason).toMatch(/toxic to horses \(leaves, stems\)/);
  });
  it('tips households with children about toxic parts', () => {
    expect(codes(checkPlanting({ plant: TOMATO, method: 'seedling', plantedOn: '2026-11-01' }, COOL, { ...beginner, children: true }))).toContain('children');
  });
  it('lists errors first', () => {
    const issues = checkPlanting({ plant: ASPARAGUS, method: 'crown', plantedOn: '2026-07-20', expectsPickThisYear: true, pot: { diameterCm: 30, depthCm: 30 } }, COOL, beginner);
    expect(issues.map(i => i.severity)).toEqual([...issues.map(i => i.severity)].sort((a, b) => ['error', 'warning', 'tip'].indexOf(a) - ['error', 'warning', 'tip'].indexOf(b)));
  });
});
