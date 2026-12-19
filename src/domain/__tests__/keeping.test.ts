import { describe, expect, it } from 'vitest';

import { RECORDS } from '../../data/catalogue';
import { Keeping } from '../answers';
import { KEEP_ORDER, keepingWays } from '../keeping';
import { climateOf } from './climates';

/* How a food keeps in this house, least work first (knowledge base Part F, rule R41). Real catalogue, Melbourne. */
const MELB = climateOf('3000');
const records = Object.fromEntries(RECORDS.map(r => [r.id, r]));
const today = '2026-12-14';
const usual = Keeping.parse({});
const ways = (id: string, keeping = usual) => keepingWays(records[id], keeping, MELB, today);
const hows = (id: string, keeping = usual) => ways(id, keeping).map(w => w.how);

describe('how a food keeps', () => {
  it('lists the ways least work first: in the ground, a shelf, the fridge, drying, freezing, then pickling and bottling', () => {
    for (const r of RECORDS.filter(x => x.kitchen.foodGroup)) {
      const order = keepingWays(r, usual, MELB, today).map(w => KEEP_ORDER.indexOf(w.how));
      expect(order).toEqual([...order].sort((a, b) => a - b));
    }
    expect(hows('carrot')).toEqual(['ground', 'fridge', 'freeze']);
    expect(hows('tomato')).toEqual(['freeze', 'bottle']);
  });
  it('gives nothing for a food that is only eaten fresh', () => {
    expect(ways('lettuce')).toEqual([]);
  });
  it('never suggests bottling or pickling what keeps on a shelf for months', () => {
    expect(hows('pumpkin')).toContain('shelf');
    expect(hows('pumpkin')).not.toContain('bottle');
    expect(hows('onion')).not.toContain('pickle');
    // A tomato doesn't keep on a shelf, so bottling stays.
    expect(hows('tomato')).toContain('bottle');
  });
  it('says how long, with the curing first, and frozen tomatoes are for cooking', () => {
    const onion = ways('onion').find(w => w.how === 'shelf')!;
    expect(onion.cureDays).toBe(records.onion.harvest.stores![0].cureDays);
    expect(onion.weeks[0]).toBeLessThanOrEqual(onion.weeks[1]);
    expect(onion.weeks[1]).toBeGreaterThan(0);
    expect(ways('carrot').find(w => w.how === 'ground')!.weeks).toEqual([8, 8]);
    const frozen = ways('tomato').find(w => w.how === 'freeze')!;
    expect(frozen.cookingOnly).toBe(true);
    expect(frozen.weeks[0]).toBeGreaterThanOrEqual(30); // months, in weeks
  });
  it('marks what the household can do with what it has', () => {
    // The usual house: a shelf, a crisper, a freezer drawer, and it freezes but doesn't bottle.
    expect(ways('tomato').map(w => [w.how, w.has])).toEqual([['freeze', true], ['bottle', false]]);
    expect(ways('pumpkin').find(w => w.how === 'shelf')!.has).toBe(true);
    const none = Keeping.parse({ coolSpot: 'none', putBy: [] });
    expect(ways('pumpkin', none).find(w => w.how === 'shelf')!.has).toBe(false);
    expect(ways('tomato', none).every(w => !w.has)).toBe(true);
    // The fridge is always there.
    expect(ways('carrot', none).find(w => w.how === 'fridge')!.has).toBe(true);
    expect(ways('tomato', Keeping.parse({ putBy: ['freeze', 'bottle'] })).every(w => w.has)).toBe(true);
  });
  it('a shelf keeps for less in a warm place than a cool one', () => {
    const cool = keepingWays(records.pumpkin, usual, climateOf('7000'), today).find(w => w.how === 'shelf')!;
    const warm = keepingWays(records.pumpkin, usual, climateOf('0800'), today).find(w => w.how === 'shelf');
    if (warm) expect(warm.weeks[1]).toBeLessThanOrEqual(cool.weeks[1]);
    expect(cool.weeks[1]).toBeGreaterThan(0);
  });
});
