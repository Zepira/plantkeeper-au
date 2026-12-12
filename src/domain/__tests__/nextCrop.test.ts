import { describe, expect, it } from 'vitest';

import { RECORDS, recordById } from '../../data/catalogue';
import { toDay } from '../dates';
import type { Area } from '../gardenMap';
import { fitsArea, nextCrops, potOf, startWithin } from '../nextCrop';
import { climateOf } from './climates';

const get = (id: string) => recordById(id)!;
const MELB = climateOf('3000');
const bed: Area = { id: 'bed-1', kind: 'bed', name: '', shape: 'rect', widthCm: 120, lengthCm: 240, x: 0, y: 0, rotation: 0 };
const pot: Area = { id: 'pot-1', kind: 'pot', name: '', shape: 'circle', diameterCm: 30, depthCm: 25, x: 0, y: 0, rotation: 0 };

describe('what fits a spot', () => {
  it('treats pots, bags and boxes as containers', () => {
    expect(potOf(pot)).toEqual({ diameterCm: 30, depthCm: 25 });
    expect(potOf(bed)).toBeNull();
  });
  it('keeps big plants out of small pots and sun lovers out of shade', () => {
    expect(fitsArea(get('pumpkin'), pot)).toBe(false);
    expect(fitsArea(get('radish'), pot)).toBe(true);
    expect(fitsArea(get('tomato'), { ...bed, sunHours: 3 })).toBe(false);
    expect(fitsArea(get('warrigal-greens'), { ...bed, sunHours: 3 })).toBe(true);
  });
});

describe('what could go in next', () => {
  it('finds a start within the weeks given, never before the day', () => {
    const d = startWithin(get('lettuce'), MELB, '2026-09-01', 6)!;
    expect(toDay(d)).toBeGreaterThanOrEqual(toDay('2026-09-01'));
    expect(startWithin(get('tomato'), MELB, '2026-05-01', 2)).toBeNull();
  });
  it('suggests quick food crops from another family, earliest first', () => {
    const next = nextCrops(RECORDS, bed, MELB, '2026-11-15', { afterFamily: 'Brassicaceae' });
    expect(next.length).toBeGreaterThan(0);
    expect(next.length).toBeLessThanOrEqual(3);
    next.forEach(n => {
      expect(n.record.identity.family).not.toBe('Brassicaceae');
      expect(n.record.life.cycle).not.toBe('perennial');
    });
    const days = next.map(n => toDay(n.plantOn));
    expect(days).toEqual([...days].sort((a, b) => a - b));
  });
});
