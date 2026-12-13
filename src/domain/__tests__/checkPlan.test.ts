import { describe, expect, it } from 'vitest';

import { RECORDS, recordById } from '../../data/catalogue';
import { type PlanInput, checkPlan, sunFor, sunSeasonOf, worstByPlanting } from '../checkPlan';
import type { Area, Garden } from '../gardenMap';
import { type Planting, placeAt } from '../plantings';
import { climateOf } from './climates';

const get = (id: string) => recordById(id)!;
const MELB = climateOf('3000');
const records = Object.fromEntries(RECORDS.map(r => [r.id, r]));
const beginner = { experience: 'none' as const, pets: [], children: false };
const bed: Area = { id: 'bed-1', kind: 'bed', name: '', shape: 'rect', widthCm: 120, lengthCm: 240, x: 0, y: 0, rotation: 0 };
const pot: Area = { id: 'pot-1', kind: 'pot', name: '', shape: 'circle', diameterCm: 40, depthCm: 40, x: 300, y: 0, rotation: 0 };
const house: Area = { id: 'house-1', kind: 'house', name: '', shape: 'rect', widthCm: 800, lengthCm: 600, x: 0, y: -800, rotation: 0 };
const garden = (areas: Area[] = [bed, pot, house], northDeg = 0): Garden => ({ id: 'g', name: 'G', postcode: '3000', northDeg, areas: Object.fromEntries(areas.map(a => [a.id, a])) });

let n = 0;
const plant = (id: string, x: number, y: number, on = '2026-10-25', a: Area = bed): Planting => {
  n += 1;
  return { ...placeAt(get(id), a, { x, y }, on, []), id: `${id}-${n}` };
};
const run = (plantings: Planting[], over: Partial<PlanInput> = {}) =>
  checkPlan({ garden: garden(), plantings, records, climate: MELB, household: beginner, today: '2026-10-01', ...over });
const codes = (xs: { code: string }[]) => xs.map(x => x.code);

describe('space', () => {
  it('passes two tomatoes at their spacing', () => {
    const s = get('tomato').space.spacingCm.inRow;
    expect(codes(run([plant('tomato', 0, 0), plant('tomato', s, 0)]))).not.toContain('crowded');
  });
  it('catches plants on top of each other, and marks both', () => {
    const a = plant('tomato', 0, 0), b = plant('tomato', 10, 0);
    const issues = run([a, b]);
    expect(issues[0]).toMatchObject({ code: 'crowded', severity: 'error', plantingId: b.id, otherId: a.id, areaId: 'bed-1' });
    expect(worstByPlanting(issues)).toMatchObject({ [a.id]: 'error', [b.id]: 'error' });
  });
  it('only a warning when they are a little close', () => {
    const s = get('tomato').space.spacingCm.inRow;
    const issues = run([plant('tomato', 0, 0), plant('tomato', s - 10, 0)]);
    expect(issues.find(i => i.code === 'close')?.severity).toBe('warning');
    expect(codes(issues)).not.toContain('crowded');
  });
  it('ignores plants that are never in the ground at the same time', () => {
    expect(codes(run([plant('radish', 0, 0, '2026-09-10'), plant('lettuce', 0, 0, '2027-03-01')], { today: '2026-09-01' }))).not.toContain('crowded');
  });
  it('catches a plant outside its bed, and one on the house', () => {
    expect(codes(run([plant('tomato', 200, 0)]))).toContain('outside-area');
    const onHouse = { ...plant('tomato', 0, 0), areaId: 'house-1' };
    expect(run([onHouse])[0]).toMatchObject({ code: 'not-in-an-area', severity: 'error' });
  });
  it('catches a patch sown too thickly', () => {
    const p = plant('radish', 0, 0);
    expect(codes(run([{ ...p, count: p.count * 2 }]))).toContain('patch-crowded');
    expect(codes(run([p]))).not.toContain('patch-crowded');
  });
});

describe('sun', () => {
  it('warns when the area gets less sun than the plant needs', () => {
    const shady = { ...bed, sunHours: 3 };
    const issues = checkPlan({ garden: garden([shady]), plantings: [plant('tomato', 0, 0)], records, climate: MELB, household: beginner, today: '2026-10-01' });
    expect(issues.find(i => i.code === 'too-little-sun')?.reason).toMatch(/at least 7 hours/);
  });
  it('uses the map\'s sun for the season the crop grows in', () => {
    const sun = { 'bed-1': { summer: 12, spring: 8, winter: 3 } };
    // Tomato planted in late spring grows through summer: 12 h is plenty.
    expect(codes(run([plant('tomato', 0, 0, '2026-10-25')], { sun }))).not.toContain('too-little-sun');
    // Broccoli planted in autumn grows through winter: 3 h is too little, and the reason says when.
    const winter = run([plant('broccoli', 0, 0, '2026-04-20')], { sun, today: '2026-04-01' }).find(i => i.code === 'too-little-sun');
    expect(winter?.reason).toMatch(/about 3 in winter, when it grows/);
  });
  it('keeps the person\'s own sun hours over the map', () => {
    const est = { summer: 12, spring: 8, winter: 3 };
    expect(sunFor({ ...bed, sunHours: 6 }, est, '2026-05-01', '2026-08-01')).toEqual({ hours: 6, when: '' });
    // "Use 8 h" copied the equinox figure, so the map still decides.
    expect(sunFor({ ...bed, sunHours: 8 }, est, '2026-05-01', '2026-08-01')?.hours).toBe(3);
    expect(sunFor(bed, undefined, '2026-05-01', '2026-08-01')).toBeNull();
    expect([sunSeasonOf(10), sunSeasonOf(180), sunSeasonOf(100), sunSeasonOf(340)]).toEqual(['summer', 'winter', 'spring', 'summer']);
  });
  it('catches a short plant on the south side of a tall one, using the hemisphere', () => {
    // North is up (-y), so south is +y: capsicum 60 cm south of a tomato is in its shade.
    const tall = plant('tomato', 0, 0), short = plant('capsicum', 0, 60);
    const issue = run([tall, short]).find(i => i.code === 'shaded')!;
    expect(issue).toMatchObject({ plantingId: short.id, otherId: tall.id, severity: 'warning' });
    expect(issue.reason).toMatch(/south side/);
    // On the north side it gets the sun.
    expect(codes(run([plant('tomato', 0, 0), plant('capsicum', 0, -60)]))).not.toContain('shaded');
  });
  it('turns with the bed and the map', () => {
    // The map's up points south (northDeg 180): +y on screen is now north, so the capsicum at +y is in the sun.
    const flipped = checkPlan({ garden: garden([bed], 180), plantings: [plant('tomato', 0, 0), plant('capsicum', 0, 60)], records, climate: MELB, household: beginner, today: '2026-10-01' });
    expect(codes(flipped)).not.toContain('shaded');
  });
  it('lets part-shade plants off with a tip', () => {
    expect(run([plant('tomato', 0, 0), plant('lettuce', 0, 50)]).find(i => i.code === 'shaded')?.severity).toBe('tip');
  });
});

describe('water and neighbours', () => {
  it('warns about dry and thirsty plants in one bed', () => {
    const issues = run([plant('rosemary', 0, -80), plant('lettuce', 0, 80)]);
    expect(issues.find(i => i.code === 'mixed-water')?.reason).toMatch(/Rosemary likes it dry/);
  });
  it('warns about plants that should be kept apart, within 30 cm', () => {
    expect(codes(run([plant('tomato', 0, -60), plant('potato', 0, 0)]))).toContain('keep-apart');
    expect(codes(run([plant('tomato', 0, -100), plant('potato', 0, 100)]))).not.toContain('keep-apart');
  });
});

describe('timing', () => {
  it('checks the planting date of plants not yet in', () => {
    const issues = run([plant('tomato', 0, 0, '2027-06-15')], { today: '2026-10-01' });
    expect(codes(issues).some(c => c === 'outside-window' || c === 'frost-at-transplant')).toBe(true);
  });
  it('leaves plants already in the ground alone', () => {
    const issues = run([plant('tomato', 0, 0, '2026-06-15')], { today: '2026-07-01' });
    expect(codes(issues)).not.toContain('outside-window');
    expect(codes(issues)).not.toContain('frost-at-transplant');
  });
  it('checks pots against the plant', () => {
    // The 40 cm pot is smaller than the record's smallest pot for pumpkin.
    expect(codes(run([plant('pumpkin', 0, 0, '2026-10-25', pot)]))).toContain('pot-too-small');
  });
});

describe('gaps and rotation', () => {
  it('suggests something for the spot a one-off crop leaves empty', () => {
    const issues = run([plant('radish', 0, 0, '2026-09-15')], { today: '2026-09-01', catalogue: RECORDS });
    const gap = issues.find(i => i.code === 'gap')!;
    expect(gap.severity).toBe('tip');
    expect(gap.fix).toMatch(/^Follow it with /);
    expect(gap.fix).not.toMatch(/radish/); // not the same family again
  });
  it('is quiet when something follows it', () => {
    const issues = run([plant('radish', 0, 0, '2026-09-15'), plant('lettuce', 0, 0, '2026-11-10')], { today: '2026-09-01', catalogue: RECORDS });
    expect(codes(issues)).not.toContain('gap');
  });
  it('warns about the same family in the same spot within 3 years', () => {
    const before = plant('tomato', 0, 0, '2026-10-25'), after = plant('potato', 0, 0, '2027-08-20');
    const issue = run([before, after], { today: '2027-08-01' }).find(i => i.code === 'rotation')!;
    expect(issue).toMatchObject({ plantingId: after.id, otherId: before.id, severity: 'warning' });
    expect(issue.reason).toMatch(/Solanaceae/);
    expect(codes(run([before, plant('potato', 0, 100, '2027-08-20')], { today: '2027-08-01' }))).not.toContain('rotation');
  });
});
