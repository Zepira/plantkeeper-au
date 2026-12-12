import { describe, expect, it } from 'vitest';

import { PLANTS } from '../../data/catalogue';
import { toEnginePlant } from '../catalogue';
import { MAX_BATCHES, jobsForBatches, readyAtOnce, pickingSpan, successionInterval, successionOf } from '../succession';
import { startWeeks } from '../windows';
import { climateOf } from './climates';
import { ASPARAGUS, COOL, TOMATO } from './fixtures';

const tomato = toEnginePlant(TOMATO);
const byId = (id: string) => PLANTS.find(p => p.id === id)!;

describe('succession planting', () => {
  it('staggers several tomato plants so they are not all ripe at once', () => {
    const one = successionOf(tomato, COOL, 3, 30, false);
    const staggered = successionOf(tomato, COOL, 3, 30);
    expect(one).toHaveLength(1);
    expect(staggered.length).toBeGreaterThan(1);
    expect(readyAtOnce(one)).toBe(1);
    expect(readyAtOnce(staggered)).toBeLessThan(1);
    const [a, b] = [pickingSpan(one)!, pickingSpan(staggered)!];
    expect(b[1] - b[0]).toBeGreaterThan(a[1] - a[0]); // picking runs longer
  });
  it('spaces batches by the interval, and every batch starts inside the window', () => {
    const batches = successionOf(tomato, COOL, 4, 30);
    const ok = startWeeks(tomato, COOL);
    batches.slice(1).forEach((b, i) => {
      expect(b.cycle.out - batches[i].cycle.out).toBeCloseTo(successionInterval(tomato), 5);
      expect(ok[Math.floor(b.cycle.out) % 52]).toBe(true);
    });
  });
  it('shares the plantings out, earlier batches first, and never more than the cap', () => {
    const b = successionOf(byId('radish'), climateOf('3000'), 10, 30);
    expect(b.length).toBeLessThanOrEqual(MAX_BATCHES);
    expect(b.reduce((s, x) => s + x.plantings, 0)).toBe(10);
    b.slice(1).forEach((x, i) => expect(x.plantings).toBeLessThanOrEqual(b[i].plantings));
  });
  it('keeps one planting, perennials and trees as a single batch', () => {
    expect(successionOf(tomato, COOL, 1, 30)).toHaveLength(1);
    expect(successionOf(toEnginePlant(ASPARAGUS), COOL, 4, 20)).toHaveLength(1);
  });
  it('uses a record\'s own interval, else about 60% of its picking weeks (2–6)', () => {
    expect(successionInterval({ ...tomato, successionWeeks: 3 })).toBe(3);
    expect(successionInterval({ ...tomato, pickWeeks: 10 })).toBe(6);
    expect(successionInterval({ ...tomato, pickWeeks: 2 })).toBe(2);
  });
  it('labels each batch in the jobs', () => {
    const batches = { tomato: successionOf(tomato, COOL, 3, 30) };
    const texts = jobsForBatches([tomato], batches).map(j => j.text);
    expect(texts.some(t => /batch 2 of/.test(t))).toBe(true);
    expect(texts.filter(t => /First tomato ready/.test(t))).toHaveLength(batches.tomato.length);
  });
  it('says "plant", not "sow direct", for trees and seedlings without punnets', () => {
    const texts = jobsForBatches([byId('mulberry'), byId('radish')], { mulberry: successionOf(byId('mulberry'), climateOf('3175'), 1, 30), radish: successionOf(byId('radish'), climateOf('3175'), 1, 30) }).map(j => j.text);
    expect(texts).toContain('Plant mulberry');
    expect(texts).toContain('Sow radish direct');
  });
  it('is empty when the climate never suits the plant', () => {
    expect(successionOf({ ...tomato, temp: { ...tomato.temp, growMax: 15 } }, COOL, 3, 30)).toEqual([]);
  });
});
