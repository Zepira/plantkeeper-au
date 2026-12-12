import { describe, expect, it } from 'vitest';

import { chillHours, dayLength, hourly } from '../chill.mjs';

const winter = (tmin: number, tmax: number, years = [2001, 2002, 2003]) =>
  years.flatMap(y => Array.from({ length: 123 }, (_, i) => {
    const doy = 121 + i; // 1 May .. 31 Aug
    const date = new Date(Date.UTC(y, 0, doy));
    return { y, m: date.getUTCMonth() + 1, d: date.getUTCDate(), doy, tmin, tmax };
  }));

describe('day length', () => {
  it('is short in a southern winter and long in summer, and 12 h at the equator', () => {
    expect(dayLength(-42.9, 172)).toBeGreaterThan(8.5); // Hobart, about 21 June
    expect(dayLength(-42.9, 172)).toBeLessThan(9.5);
    expect(dayLength(-42.9, 355)).toBeGreaterThan(15);
    expect(dayLength(0, 172)).toBeCloseTo(12, 0);
  });
});

describe('Linvill hourly temperatures', () => {
  const day = { tmin: 2, tmax: 14, doy: 172 };
  const h = hourly(-37.8, day, day, day);
  it('stays between the day\'s minimum and maximum', () => {
    expect(Math.min(...h)).toBeGreaterThanOrEqual(2 - 1e-9);
    expect(Math.max(...h)).toBeLessThanOrEqual(14 + 1e-9);
  });
  it('is warmest in the early afternoon and coldest before dawn', () => {
    const warmest = h.indexOf(Math.max(...h)), coldest = h.indexOf(Math.min(...h));
    expect(warmest).toBeGreaterThanOrEqual(12);
    expect(warmest).toBeLessThanOrEqual(15);
    expect(coldest).toBeLessThanOrEqual(8);
  });
});

describe('chill hours', () => {
  it('counts every hour when it never gets above 7.2 °C, and none when nights stay warm', () => {
    expect(chillHours(-42.9, winter(0, 6))).toBe(123 * 24);
    expect(chillHours(-12.4, winter(19, 31))).toBe(0);
  });
  it('rises as winters get colder', () => {
    const mild = chillHours(-33.9, winter(8, 18)), cool = chillHours(-37.8, winter(6, 14)), cold = chillHours(-42.9, winter(3, 12));
    expect(mild).toBeLessThan(cool);
    expect(cool).toBeLessThan(cold);
  });
  it('ignores days outside May to August and gives null with no winter days', () => {
    expect(chillHours(-42.9, [{ y: 2001, m: 1, d: 1, doy: 1, tmin: 0, tmax: 5 }])).toBeNull();
  });
});
