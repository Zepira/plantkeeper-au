import { describe, expect, it } from 'vitest';

import { RECORDS } from '../../data/catalogue';
import { bulbsByDayLength, dayLengthAdvice, dayLengthFor } from '../dayLength';

const byId = (id: string) => RECORDS.find(r => r.id === id)!;

describe('onion day length', () => {
  it('picks short-day varieties in the north and intermediate in the south', () => {
    expect(dayLengthFor(-27.5)).toBe('short-day'); // Brisbane
    expect(dayLengthFor(-33.9)).toBe('short-day'); // Sydney
    expect(dayLengthFor(-35.3)).toBe('intermediate'); // Canberra
    expect(dayLengthFor(-42.9)).toBe('intermediate'); // Hobart
  });
  it('gives advice for bulb onions only', () => {
    expect(bulbsByDayLength(byId('onion'))).toBe(true);
    expect(bulbsByDayLength(byId('spring-onion'))).toBe(false);
    expect(bulbsByDayLength(byId('tomato'))).toBe(false);
    expect(dayLengthAdvice(byId('tomato'), -27.5)).toBeNull();
    expect(dayLengthAdvice(byId('onion'), -12.4)).toMatch(/short-day/);
    expect(dayLengthAdvice(byId('onion'), -37.8)).not.toMatch(/later southern/);
    expect(dayLengthAdvice(byId('onion'), -42.9)).toMatch(/later southern/);
  });
});
