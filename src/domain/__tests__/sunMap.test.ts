import { describe, expect, it } from 'vitest';

import type { Area, Garden } from '../gardenMap';
import { bandOf, bestSpots, sunGrid } from '../sunMap';

const house: Area = { id: 'house-1', kind: 'house', name: '', shape: 'rect', widthCm: 1000, lengthCm: 800, x: 0, y: 0, rotation: 0, heightCm: 500 };
const bed: Area = { id: 'bed-1', kind: 'bed', name: '', shape: 'rect', widthCm: 120, lengthCm: 240, x: -300, y: 700, rotation: 0 };
const fence: Area = { id: 'fence-1', kind: 'fence', name: '', shape: 'line', points: [{ x: -800, y: 0 }, { x: 800, y: 0 }], x: 0, y: 1200, rotation: 0, heightCm: 180 };
// North is up: the house's south side (y > 400) is in its shadow; its north side (y < -400) is sunny.
const g: Garden = { id: 'g', name: 'G', postcode: '3000', northDeg: 0, areas: { [house.id]: house, [bed.id]: bed, [fence.id]: fence } };

describe('the sun map', () => {
  const start = Date.now();
  const { cells, step } = sunGrid(g, -37.8, {}, 'winter');
  const took = Date.now() - start;
  it('covers the garden in at most the cells asked for, leaving out the house', () => {
    expect(cells.length).toBeLessThanOrEqual(400);
    expect(step).toBeGreaterThanOrEqual(25);
    expect(cells.some(c => Math.abs(c.x) < 400 && Math.abs(c.y) < 300)).toBe(false);
    expect(cells.some(c => c.x > -360 && c.x < -240 && c.y > 580 && c.y < 820 && !c.open)).toBe(true);
  });
  it('finds the north side of the house sunnier than the south in winter', () => {
    const avg = (f: (y: number) => boolean) => { const cs = cells.filter(c => f(c.y) && Math.abs(c.x) < 400); return cs.reduce((n, c) => n + c.hours, 0) / cs.length; };
    expect(avg(y => y < -450)).toBeGreaterThan(avg(y => y > 450 && y < 900) + 1);
    const best = bestSpots(cells);
    expect(best.length).toBe(3);
    expect(best.every(c => c.open)).toBe(true);
    for (const a of best) for (const b of best) if (a !== b) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(200);
  });
  it('bands hours for the key, and works it out quickly enough to draw', () => {
    expect(bandOf(9)).toBe(0);
    expect(bandOf(6.5)).toBe(1);
    expect(bandOf(1)).toBe(4);
    expect(took).toBeLessThan(4000);
  });
});
