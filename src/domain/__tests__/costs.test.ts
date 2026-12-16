import { describe, expect, it } from 'vitest';

import { RECORDS } from '../../data/catalogue';
import { type CostEntry, CostEntrySchema as CostSchema, bestValue, breakEven, setItemCost, spent, valueToCome } from '../costs';
import type { Planting } from '../plantings';
import { picksOf } from '../plantings';
import { climateOf } from './climates';

const MELB = climateOf('3000');
const records = Object.fromEntries(RECORDS.map(r => [r.id, r]));
const tomato: Planting = { id: 'tomato-1', areaId: 'bed-1', plantId: 'tomato', method: 'seedling', plantedOn: '2026-10-15', spots: [{ x: 0, y: 0, pinned: false }, { x: 50, y: 0, pinned: false }], count: 2 };
const today = '2026-11-01';

describe('savings and costs', () => {
  it('adds up costs, and sets or clears a Shed item\'s cost', () => {
    let costs: CostEntry[] = [{ id: 'c-1', label: 'Hose fittings', aud: 12.5, date: today }];
    costs = setItemCost(costs, 'mix:pots', 'Potting mix', 39.95, today);
    expect(spent(costs)).toBeCloseTo(52.45);
    costs = setItemCost(costs, 'mix:pots', 'Potting mix', 45, today);
    expect(costs.filter(c => c.key === 'mix:pots')).toHaveLength(1);
    expect(spent(setItemCost(costs, 'mix:pots', 'Potting mix', null, today))).toBeCloseTo(12.5);
    expect(CostSchema.safeParse(costs[1]).success).toBe(true);
  });
  it('values what the plantings should still give, over their picking window', () => {
    const come = valueToCome([tomato], records, MELB, {}, today);
    expect(come).toHaveLength(1);
    expect(come[0].aud).toBeGreaterThan(0);
    const picks = picksOf(tomato, records.tomato, MELB)!;
    expect(come[0].from).toBe(picks.first);
    // Mid-way through picking, only the rest is still to come.
    const later = valueToCome([tomato], records, MELB, {}, picks.last)[0];
    expect(later.aud).toBeLessThan(come[0].aud);
  });
  it('breaks even when the value so far and to come reaches what was spent', () => {
    const come = valueToCome([tomato], records, MELB, {}, today);
    expect(breakEven(10, 20, come, today)).toBe(today);
    const d = breakEven(come[0].aud / 2, 0, come, today)!;
    expect(d > come[0].from && d < come[0].to).toBe(true);
    expect(breakEven(come[0].aud * 10, 0, come, today)).toBeNull();
  });
  it('ranks crops by value for the ground they take', () => {
    const lettuce: Planting = { id: 'lettuce-1', areaId: 'bed-1', plantId: 'lettuce', method: 'seedling', plantedOn: '2026-10-15', patch: { x: 0, y: 0, w: 30, h: 30, pinned: false }, count: 4 };
    const ranked = bestValue(valueToCome([tomato, lettuce], records, MELB, {}, today));
    expect(ranked.length).toBe(2);
    expect(ranked[0].perM2).toBeGreaterThanOrEqual(ranked[1].perM2);
  });
});
