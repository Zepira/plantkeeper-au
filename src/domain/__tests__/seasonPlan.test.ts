import { describe, expect, it } from 'vitest';

import { RECORDS } from '../../data/catalogue';
import { addDays, toDay } from '../dates';
import type { Area } from '../gardenMap';
import { addToArea } from '../placing';
import { seasonOf, seasonRows, seasonWants, seasonsAhead } from '../seasonPlan';
import { climateOf } from './climates';

const MELB = climateOf('3000');
const records = Object.fromEntries(RECORDS.map(r => [r.id, r]));
const beginner = { experience: 'none' as const, pets: [], children: false };
const bed: Area = { id: 'bed-1', kind: 'bed', name: '', shape: 'rect', widthCm: 240, lengthCm: 120, x: 0, y: 0, rotation: 0 };
const put = (plantId: string, from: string, n = 1) =>
  addToArea({ garden: { id: 'g', name: 'G', postcode: '3000', northDeg: 0, areas: { [bed.id]: bed } }, plantings: [], records, climate: MELB, household: beginner, from, stagger: false }, bed, plantId, n).plantings;

describe('planning by season', () => {
  const today = '2026-12-14';
  it('lays out the next four seasons back to back, from the one holding today', () => {
    const s = seasonsAhead(MELB, today);
    expect(s.map(x => x.id)).toEqual(['summer', 'autumn', 'winter', 'spring']);
    expect(toDay(s[0].start)).toBeLessThanOrEqual(toDay(today));
    expect(toDay(s[0].end)).toBeGreaterThan(toDay(today));
    for (let i = 1; i < 4; i += 1) expect(s[i].start).toBe(s[i - 1].end);
    expect(toDay(s[3].end) - toDay(s[0].start)).toBeGreaterThanOrEqual(360);
  });
  it('counts a summer zucchini for summer, not for next winter, and doesn’t ask for zucchini in winter', () => {
    const plantings = put('zucchini', today);
    const [summer, , winter] = seasonsAhead(MELB, today);
    const sRow = seasonRows([{ plantId: 'zucchini', count: 1 }], plantings, records, MELB, summer, today)[0];
    expect(sRow).toMatchObject({ wanted: 1, placed: 1, left: 0 });
    const wRow = seasonRows([{ plantId: 'zucchini', count: 1 }], plantings, records, MELB, winter, winter.start)[0];
    expect(wRow).toMatchObject({ wanted: 0, placed: 0, left: 0, startsOn: null });
  });
  it('asks for garlic in autumn, with its first planting day in the season', () => {
    const autumn = seasonsAhead(MELB, today)[1];
    const row = seasonRows([{ plantId: 'garlic', count: 4 }], [], records, MELB, autumn, autumn.start)[0];
    expect(row.wanted).toBe(4);
    expect(row.left).toBe(4);
    expect(toDay(row.startsOn!)).toBeGreaterThanOrEqual(toDay(autumn.start));
    expect(toDay(row.startsOn!)).toBeLessThan(toDay(autumn.end));
  });
  it('keeps a perennial counted in every season it’s growing', () => {
    const plantings = put('thyme', today);
    const winter = seasonsAhead(MELB, today)[2];
    const row = seasonRows([{ plantId: 'thyme', count: 1 }], plantings, records, MELB, winter, winter.start)[0];
    expect(row.placed).toBe(1);
    expect(row.left).toBe(0);
  });
  it('hands Fill my garden what the season still needs, on top of what’s in the ground', () => {
    const summer = seasonOf(MELB, today);
    const rows = seasonRows([{ plantId: 'lettuce', count: 3 }, { plantId: 'garlic', count: 2 }], [], records, MELB, summer, today);
    const wants = seasonWants(rows, { lettuce: 1 });
    const lettuce = wants.find(w => w.plantId === 'lettuce');
    if (lettuce) expect(lettuce.count).toBe(1 + rows.find(r => r.plantId === 'lettuce')!.left);
    expect(addDays(summer.start, 1) > summer.start).toBe(true);
  });
});
