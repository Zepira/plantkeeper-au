import { describe, expect, it } from 'vitest';

import { PlantRecord } from '../schema';
import { harvestSavings, pricePerKg, roughly, savingsAud, setPrice } from '../value';
import { TOMATO, TOMATO_IN } from './fixtures';

const withRetail = (retailAud: unknown) => PlantRecord.parse({ ...TOMATO_IN, value: { band: 'high', retailAud } });
const PER_KG = withRetail({ low: 6, high: 12, per: 'kg', estimatedOn: '2026-12-12', basis: 'test' });
const PER_BUNCH = withRetail({ low: 3, high: 4, per: 'bunch', gramsPerUnit: 100, estimatedOn: '2026-12-12', basis: 'test' });

describe('pricePerKg', () => {
  it('uses our rough range, converting bunches to kg', () => {
    expect(pricePerKg(PER_KG)).toEqual({ low: 6, high: 12, mine: false });
    expect(pricePerKg(PER_BUNCH)).toEqual({ low: 30, high: 40, mine: false });
  });
  it('uses what they pay instead', () => {
    expect(pricePerKg(PER_KG, { tomato: { aud: 9, per: 'kg', updatedOn: '2026-12-12' } })).toEqual({ low: 9, high: 9, mine: true });
    // Their bunch, our grams per bunch.
    expect(pricePerKg(PER_BUNCH, { tomato: { aud: 5, per: 'bunch', updatedOn: '2026-12-12' } })).toEqual({ low: 50, high: 50, mine: true });
  });
  it('falls back to ours when theirs can\'t be converted, and is null with no price at all', () => {
    expect(pricePerKg(PER_KG, { tomato: { aud: 5, per: 'each', updatedOn: '2026-12-12' } })!.mine).toBe(false);
    expect(pricePerKg(TOMATO)).toBeNull();
  });
});

describe('savings', () => {
  it('multiplies the kg range by the price range', () => {
    expect(savingsAud({ low: 2, high: 5 }, PER_KG)).toEqual({ low: 12, high: 60, mine: false });
    expect(savingsAud({ low: 2, high: 5 }, TOMATO)).toBeNull();
  });
  it('always says roughly, rounded', () => {
    expect(roughly({ low: 12, high: 60 })).toBe('roughly $10–$60');
    expect(roughly({ low: 3.4, high: 3.6 })).toBe('roughly $3–$4');
    expect(roughly({ low: 0.2, high: 0.3 })).toBe('roughly $1');
    expect(roughly({ low: 123, high: 456 })).toBe('roughly $120–$460');
  });
});

describe('setPrice', () => {
  it('keeps a sensible price with the date, and removes a blank or silly one', () => {
    const p = setPrice({}, 'tomato', { aud: 8.499, per: 'kg' }, '2026-12-12');
    expect(p).toEqual({ tomato: { aud: 8.5, per: 'kg', updatedOn: '2026-12-12' } });
    expect(setPrice(p, 'tomato', null, '2026-12-13')).toEqual({});
    expect(setPrice(p, 'tomato', { aud: 0, per: 'kg' }, '2026-12-13')).toEqual({});
    expect(setPrice(p, 'tomato', { aud: 5000, per: 'kg' }, '2026-12-13')).toEqual({});
  });
});

describe('harvestSavings', () => {
  it('prices each harvest since a day, and counts those it can\'t price', () => {
    const entries = [
      { date: '2026-12-01', plantId: 'tomato', grams: 2000 },
      { date: '2026-12-05', plantId: 'tomato', grams: 500 },
      { date: '2025-01-01', plantId: 'tomato', grams: 9000 },
      { date: '2026-12-06', plantId: 'mystery', grams: 100 },
    ];
    expect(harvestSavings(entries, { tomato: PER_KG }, {}, '2026-01-01')).toEqual({ low: 15, high: 30, mine: false, unpriced: 1 });
  });
});
