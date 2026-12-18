import { describe, expect, it } from 'vitest';

import { RECORDS } from '../../data/catalogue';
import type { Area, Garden } from '../gardenMap';
import { planYear } from '../planYear';
import { monthRows, monthsAhead, monthsShort, seasonsAhead } from '../seasonPlan';
import { climateOf } from './climates';

const records = Object.fromEntries(RECORDS.map(r => [r.id, r]));
const MELB = climateOf('3000');
const TODAY = '2026-12-18';
const beds = [0, 200, 400, 600].map((x, i): Area => ({ id: `bed-${i + 1}`, kind: 'bed', name: '', shape: 'rect', widthCm: 120, lengthCm: 360, x, y: 0, rotation: 0 }));
const garden: Garden = { id: 'g', name: 'G', postcode: '3000', northDeg: 0, areas: Object.fromEntries(beds.map(b => [b.id, b])) };

describe('Plan my year fills every month it can', () => {
  it('leaves no month short when there is room', () => {
    const wants = [{ plantId: 'carrot', count: 6 }, { plantId: 'silverbeet', count: 2 }];
    const input = { garden, plantings: [], records, climate: MELB, household: { experience: 'none' as const, pets: [], children: false }, from: TODAY, stagger: true };
    const res = planYear(input, wants, seasonsAhead(MELB, TODAY), TODAY);
    const months = monthsAhead(MELB, TODAY);
    expect(monthsShort(wants, res.plantings, records, MELB, months.map(m => m.start))).toEqual(months.map(() => 0));
    // And no month is topped up past the plan: at most what's asked, plus a crop's next batch going in late that month.
    for (const m of months) for (const r of monthRows(wants, res.plantings, records, MELB, m.start, m.end)) expect(r.placed).toBeLessThanOrEqual(r.wanted * 2);
  });
});
