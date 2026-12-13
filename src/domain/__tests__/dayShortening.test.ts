import { describe, expect, it } from 'vitest';

import { recordById } from '../../data/catalogue';
import { toEnginePlant } from '../catalogue';
import { daysShortening, startWeeks, windows } from '../windows';
import { climateOf } from './climates';

/* ADR 0010: crops started only while the days are getting shorter (onions). */

describe('days shortening', () => {
  it('runs from the longest day to about 8 weeks after the shortest, in the south', () => {
    expect(daysShortening(-37.8, 51)).toBe(true); // just after the longest day
    expect(daysShortening(-37.8, 12)).toBe(true); // autumn
    expect(daysShortening(-37.8, 30)).toBe(true); // late winter, inside the tail
    expect(daysShortening(-37.8, 36)).toBe(false); // spring: days lengthening
    expect(daysShortening(-37.8, 46)).toBe(false);
  });
  it('swaps in the north', () => {
    expect(daysShortening(40, 30)).toBe(true);
    expect(daysShortening(40, 12)).toBe(false);
  });
  it('stops onions being planted all year, without losing the Queensland season', () => {
    const onion = toEnginePlant(recordById('onion')!);
    const melb = startWeeks(onion, climateOf('3000'));
    expect(melb.some(Boolean)).toBe(true);
    expect(melb.every(Boolean)).toBe(false);
    expect(melb[40]).toBe(false); // spring
    expect(windows(onion, climateOf('4000')).length).toBeGreaterThan(0); // Brisbane
  });
});
