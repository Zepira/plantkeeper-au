import { describe, expect, it } from 'vitest';

import { Garden, type PlanImage } from '../gardenMap';
import { insidePlan, mapToPlan, placePlan, planCorners, planHeight, planToMap, resizePlan, scalePlan, turnNorth, turnPlan } from '../planImage';

const file = { path: 'plantkeeper-au/users/ann/gardens/g/plan-1.jpg', pxW: 2000, pxH: 1000 };
const base: PlanImage = { ...file, x: 0, y: 0, widthCm: 1000, rotation: 0, opacity: 0.6, locked: false };
const close = (a: { x: number; y: number }, b: { x: number; y: number }) => {
  expect(a.x).toBeCloseTo(b.x, 6);
  expect(a.y).toBeCloseTo(b.y, 6);
};

describe('plan image', () => {
  it('keeps the picture’s shape: height follows from its pixels', () => {
    expect(planHeight(base)).toBe(500);
    const c = planCorners(base);
    close(c.nw, { x: -500, y: -250 });
    close(c.se, { x: 500, y: 250 });
  });

  it('goes into and out of its own frame when turned', () => {
    const p = { ...base, x: 100, y: 50, rotation: 30 };
    const q = { x: 123, y: -45 };
    close(planToMap(p, mapToPlan(p, q)), q);
    expect(insidePlan(p, { x: 100, y: 50 })).toBe(true);
    expect(insidePlan(p, { x: 900, y: 50 })).toBe(false);
  });

  it('lands centred and fitting the view, unlocked and half see-through', () => {
    const p = placePlan(file, { x: 300, y: 200 }, 2000, 600);
    // 80% of the height (480 cm) limits it: 960 cm wide.
    expect(p).toMatchObject({ x: 300, y: 200, widthCm: 960, rotation: 0, locked: false, opacity: 0.5 });
  });

  it('stretches from a corner about the opposite one, keeping its shape', () => {
    const p = resizePlan(base, 'se', 500, 250);
    expect(p.widthCm).toBeCloseTo(1500, 6);
    close(planCorners(p).nw, planCorners(base).nw);
    // A drag across the diagonal does nothing.
    expect(resizePlan(base, 'se', 250, -500).widthCm).toBeCloseTo(1000, 6);
  });

  it('turns to face the handle, 0° straight up', () => {
    expect(turnPlan(base, { x: 0, y: -100 }).rotation).toBe(0);
    expect(turnPlan(base, { x: 100, y: 0 }).rotation).toBe(90);
    expect(turnPlan(base, { x: -100, y: 0 }).rotation).toBe(-90);
  });

  it('sets the scale from a known length, stretching about the first mark', () => {
    // A wall drawn 200 cm long on the picture is really 1200 cm: everything grows 6 times about the first mark.
    const a = { x: -100, y: 0 }, b = { x: 100, y: 0 };
    const p = scalePlan({ ...base, x: 50, y: 20 }, a, b, 1200)!;
    expect(p.widthCm).toBeCloseTo(6000, 6);
    close({ x: p.x, y: p.y }, { x: -100 + 150 * 6, y: 120 });
    // The first mark stays put on the picture: same point in the picture's frame, scaled.
    const before = mapToPlan({ ...base, x: 50, y: 20 }, a), after = mapToPlan(p, a);
    close(after, { x: before.x * 6, y: before.y * 6 });
  });

  it('refuses marks on top of each other and absurd scales', () => {
    expect(scalePlan(base, { x: 0, y: 0 }, { x: 0.5, y: 0 }, 500)).toBeNull();
    expect(scalePlan(base, { x: 0, y: 0 }, { x: 100, y: 0 }, 0)).toBeNull();
    expect(scalePlan(base, { x: 0, y: 0 }, { x: 1000, y: 0 }, 1)).toBeNull();
  });

  it('turns north in steps, within ±180', () => {
    expect(turnNorth(175, 10)).toBe(-175);
    expect(turnNorth(-5, -5)).toBe(-10);
  });

  it('is part of a saved garden, and optional', () => {
    const g = { id: 'g', name: 'Home', postcode: '3000', northDeg: 0, areas: {} };
    expect(Garden.parse(g).plan).toBeUndefined();
    expect(Garden.parse({ ...g, plan: base }).plan).toEqual(base);
    expect(Garden.safeParse({ ...g, plan: { ...base, opacity: 0 } }).success).toBe(false);
  });
});
