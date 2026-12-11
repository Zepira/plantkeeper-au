import { describe, expect, it } from 'vitest';

import { toEnginePlant } from '../catalogue';
import { compareWithReference, weeksOfMonths } from '../referenceCalendar';
import { startWeeks } from '../windows';
import { COOL, TOMATO } from './fixtures';

describe('comparing with a published calendar', () => {
  it('turns months into weeks of the year', () => {
    expect(weeksOfMonths([1]).has(0)).toBe(true);
    expect(weeksOfMonths([1]).has(6)).toBe(false);
    expect(weeksOfMonths([12]).has(51)).toBe(true);
  });
  it('agrees with itself and flags a calendar that is months away', () => {
    const p = toEnginePlant(TOMATO);
    const ok = startWeeks(p, COOL);
    const months = [...new Set(ok.flatMap((v, w) => (v ? [new Date(Date.UTC(2026, 0, 1 + w * 7 + 3)).getUTCMonth() + 1] : [])))];
    expect(compareWithReference(p, COOL, months).missingWeeks).toBeLessThanOrEqual(2); // whole months vs weeks at the edges
    const winter = compareWithReference(p, COOL, [6, 7]);
    expect(winter.agrees).toBe(false);
    expect(winter.extraWeeks).toBeGreaterThan(0);
    expect(winter.missingWeeks).toBeGreaterThan(0);
  });
});
