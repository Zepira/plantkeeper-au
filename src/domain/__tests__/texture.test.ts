import { describe, expect, it } from 'vitest';

import { type Area, materialOf } from '../gardenMap';
import { MAX_CLODS, seeded, soilMarks } from '../texture';

describe('painted soil', () => {
  it('draws the same marks for the same bed every time, and different ones for another bed', () => {
    expect(soilMarks('bed-1', 120, 240)).toEqual(soilMarks('bed-1', 120, 240));
    expect(soilMarks('bed-2', 120, 240)).not.toEqual(soilMarks('bed-1', 120, 240));
    const r = seeded('x');
    for (let i = 0; i < 50; i += 1) { const v = r(); expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThan(1); }
  });
  it('keeps every mark inside the box, and a big plot to a few hundred bigger clods', () => {
    const bed = soilMarks('bed-1', 120, 240);
    for (const c of bed.clods) { expect(c.x).toBeLessThanOrEqual(120); expect(c.y).toBeLessThanOrEqual(240); }
    const plot = soilMarks('plot-1', 1000, 2000);
    expect(plot.clods.length).toBe(MAX_CLODS);
    const mean = (m: typeof bed) => m.clods.reduce((n, c) => n + c.r, 0) / m.clods.length;
    expect(mean(plot)).toBeGreaterThan(mean(bed));
  });
});

describe('what things are made of', () => {
  const pot: Area = { id: 'pot-1', kind: 'pot', name: '', shape: 'circle', diameterCm: 40, x: 0, y: 0, rotation: 0 };
  it('gives each kind a typical material, keeps a chosen one, and ignores one that doesn’t suit the kind', () => {
    expect(materialOf(pot)).toBe('terracotta');
    expect(materialOf({ ...pot, material: 'glazed' })).toBe('glazed');
    expect(materialOf({ ...pot, material: 'brick' })).toBe('terracotta');
    expect(materialOf({ ...pot, kind: 'house', shape: 'rect', widthCm: 500, lengthCm: 500 })).toBeNull();
  });
});
