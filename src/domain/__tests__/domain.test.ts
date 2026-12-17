import { describe, expect, it } from 'vitest';
import { PLANTS, RECORDS } from '../../data/catalogue';
import { atWeek, cycleOf, jobsFor, muggyAt, stageAt, windows, windowWords, zoneOf } from '../windows';
import { fill, gardenOf, layoutBed, usedIn } from '../garden';
import type { Climate } from '../types';

const byId = (id: string) => PLANTS.find(p => p.id === id);

/*
 * SYNTHETIC test climates. Shaped like a cool southern city and a tropical northern one so the rules can be tested.
 * They are not real station data and are never shipped in the app.
 */
const base = { postcode: '0000', place: 'Test', state: 'X', lat: -30, lon: 145, rain: Array(12).fill(50), lastFrost: null, firstFrost: null, period: 'synthetic', source: 'test' };
const COOL: Climate = {
  ...base,
  tmin: [14, 14, 12, 9, 7, 5, 4, 5, 6, 8, 10, 12],
  tmax: [26, 26, 24, 20, 17, 14, 13, 15, 17, 20, 22, 24],
  frostDays: [0, 0, 0, 1, 4, 8, 10, 8, 4, 1, 0, 0],
};
const TROPIC: Climate = {
  ...base, lat: -12,
  tmin: [25, 25, 24, 24, 22, 20, 19, 21, 23, 25, 25, 25],
  tmax: [32, 32, 32, 33, 32, 31, 30.5, 31, 32, 33, 33, 33],
  frostDays: Array(12).fill(0),
  rain: [400, 350, 300, 100, 20, 0, 0, 5, 15, 70, 140, 250],
};

describe('climate interpolation', () => {
  it('returns the monthly value at mid-month and wraps round New Year', () => {
    expect(atWeek(COOL.tmax, 15 / 7)).toBeCloseTo(26, 5);
    const lateDec = atWeek(COOL.tmax, 360 / 7);
    expect(lateDec).toBeGreaterThan(24);
    expect(lateDec).toBeLessThan(26);
  });
});

describe('zones', () => {
  it('labels the synthetic climates', () => {
    expect(zoneOf(TROPIC)).toBe('tropical');
    expect(zoneOf(COOL)).toBe('cool');
  });
});

describe('planting windows', () => {
  const tomato = byId('tomato')!, lettuce = byId('lettuce')!;
  it('puts warm crops in spring and summer in a cool climate', () => {
    const c = cycleOf(tomato, COOL)!;
    expect(c).not.toBeNull();
    const month = new Date(2025, 0, 1 + Math.round(c.out * 7)).getMonth();
    expect(month).toBeGreaterThanOrEqual(9); // October or later
    expect(c.punnets).toBe(c.out - 6);
  });
  it('keeps tomatoes out of the coldest months', () => {
    expect(stageAt(cycleOf(tomato, COOL), 27)).toBe('before'); // early July
  });
  it('grows lettuce in the dry season in the tropics, not the hottest weeks', () => {
    const runs = windows(lettuce, TROPIC);
    expect(runs.length).toBeGreaterThan(0);
    expect(windowWords(runs)).not.toBe('All year');
  });
  it('says when a plant does not suit the climate', () => {
    const fussy = { ...lettuce, temp: { ...lettuce.temp, growMax: 20 } };
    expect(cycleOf(fussy, TROPIC)).toBeNull();
    expect(windowWords([])).toBe('Not suited');
  });
  it('makes four jobs for a seedling crop and three for a direct-sown one', () => {
    const cycles = { tomato: cycleOf(tomato, COOL), radish: cycleOf(byId('radish')!, COOL) };
    const jobs = jobsFor([tomato, byId('radish')!], cycles);
    expect(jobs.filter(j => j.plant === 'tomato')).toHaveLength(4);
    expect(jobs.filter(j => j.plant === 'radish')).toHaveLength(3);
    expect(jobs.every((j, i) => i === 0 || jobs[i - 1].week <= j.week)).toBe(true);
  });
});

describe('humidity', () => {
  const weekOf = (m: number) => (m * 30.4 + 15) / 7;
  it('treats the wet season as muggy when there is no dew point', () => {
    expect(muggyAt(TROPIC, weekOf(0))).toBe(true); // January: 400 mm, nights 25 °C
    expect(muggyAt(TROPIC, weekOf(6))).toBe(false); // July: dry
    expect(muggyAt(COOL, weekOf(0))).toBe(false);
  });
  it('uses the dew point when the climate build provides it', () => {
    const humid = { ...COOL, dewpoint: [21, 21, 19, 15, 12, 10, 9, 10, 12, 14, 17, 20] };
    expect(muggyAt(humid, weekOf(0))).toBe(true);
    expect(muggyAt(humid, weekOf(6))).toBe(false);
  });
  it('keeps humid-tender crops out of the wet season', () => {
    const c = cycleOf(byId('capsicum')!, TROPIC)!;
    expect(c).not.toBeNull();
    for (let w = Math.ceil(c.out); w <= c.pickStart; w += 1) expect(muggyAt(TROPIC, w)).toBe(false);
    expect(windowWords(windows(byId('basil')!, TROPIC))).toBe('All year'); // basil copes with the wet
  });
});

describe('the bed', () => {
  const g = gardenOf({ kind: 'bed', size: 3, sill: 90, pot: 30, pots: 3 }); // 4 × 8 squares
  const picks = ['tomato', 'basil', 'lettuce', 'radish', 'sunflower'].map(id => byId(id)!);
  it('is 1.2 by 2.4 m', () => {
    expect(g.label).toBe('Raised bed, 1.2 m by 2.4 m');
    expect(g.capacity).toBe(32);
  });
  it('gives every plant one block inside the bed', () => {
    const { blocks, over } = layoutBed(picks, {}, g.rows, g.cols);
    expect(blocks).toHaveLength(picks.length);
    expect(over).toBe(0);
    blocks.forEach(b => {
      expect(b.x).toBeGreaterThanOrEqual(-1e-9);
      expect(b.y).toBeGreaterThanOrEqual(-1e-9);
      expect(b.x + b.w).toBeLessThanOrEqual(g.cols + 1e-9);
      expect(b.y + b.h).toBeLessThanOrEqual(g.rows + 1e-9);
    });
  });
  it('puts tall plants on the south (bottom) edge', () => {
    const { blocks } = layoutBed(picks, {}, g.rows, g.cols);
    const sun = blocks.find(b => b.plant.id === 'sunflower')!;
    expect(sun.y + sun.h).toBeCloseTo(g.rows, 6);
  });
  it('fills the bed without going over', () => {
    const counts = fill(g, picks);
    expect(usedIn(g, picks, counts)).toBeLessThanOrEqual(g.capacity);
    expect(usedIn(g, picks, counts)).toBeGreaterThan(g.capacity - 1);
  });
  it('flags pots that are too small', () => {
    const pots = gardenOf({ kind: 'pots', size: 0, sill: 90, pot: 25, pots: 2 });
    expect(pots.misfit(byId('tomato')!)).toMatch(/50 cm/);
    expect(pots.misfit(byId('basil')!)).toBe('');
    // A plant with no pot size isn't a pot plant at all (not "999 cm").
    expect(pots.misfit({ ...byId('basil')!, minPotCm: 999 })).toBe('Doesn’t grow in a pot');
  });
});

describe('plant table', () => {
  it('has unique ids and sane numbers', () => {
    expect(new Set(PLANTS.map(p => p.id)).size).toBe(PLANTS.length);
    PLANTS.forEach(p => {
      expect(p.days).toBeGreaterThan(0);
      expect(p.squares).toBeGreaterThan(0);
      expect(p.temp.growMax).toBeGreaterThan(p.temp.sowMin);
      expect(p.care.length).toBeGreaterThanOrEqual(1);
    });
    RECORDS.forEach(r => expect(r.care.length).toBeGreaterThanOrEqual(3)); // every plant has real care tasks
  });
});
