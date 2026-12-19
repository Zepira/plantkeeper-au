import { describe, expect, it } from 'vitest';

import type { Area, Garden } from '../gardenMap';
import { CASTS_FROM_CM, DEFAULT_HEIGHT_CM, SEASON_DAYS, areaSun, bearingOnMap, isBare, obstaclesOf, plantedCasters, sunHoursAt, sunPosition } from '../shade';

const MELB = -37.8;
const bed = (x: number, y: number): Area => ({ id: 'bed-1', kind: 'bed', name: '', shape: 'rect', widthCm: 240, lengthCm: 120, x, y, rotation: 0 });
const house = (x: number, y: number, heightCm?: number): Area => ({ id: 'house-1', kind: 'house', name: '', shape: 'rect', widthCm: 1000, lengthCm: 800, x, y, rotation: 0, ...(heightCm != null ? { heightCm } : {}) });
const garden = (areas: Area[], northDeg = 0): Garden => ({ id: 'g', name: 'G', postcode: '3000', northDeg, areas: Object.fromEntries(areas.map(a => [a.id, a])) });

describe('the sun', () => {
  it('is to the north at noon in a southern city, higher in summer than winter', () => {
    const summer = sunPosition(MELB, SEASON_DAYS.summer, 12), winter = sunPosition(MELB, SEASON_DAYS.winter, 12);
    expect(summer.azimuth === 0 || summer.azimuth > 350 || summer.azimuth < 10).toBe(true);
    expect(winter.azimuth === 0 || winter.azimuth > 350 || winter.azimuth < 10).toBe(true);
    expect(summer.elevation).toBeCloseTo(90 - 37.8 + 23.45, 0);
    expect(winter.elevation).toBeCloseTo(90 - 37.8 - 23.45, 0);
  });
  it('rises in the east and sets in the west', () => {
    expect(sunPosition(MELB, SEASON_DAYS.spring, 8).azimuth).toBeGreaterThan(45);
    expect(sunPosition(MELB, SEASON_DAYS.spring, 8).azimuth).toBeLessThan(135);
    expect(sunPosition(MELB, SEASON_DAYS.spring, 16).azimuth).toBeGreaterThan(225);
    expect(sunPosition(MELB, SEASON_DAYS.spring, 16).azimuth).toBeLessThan(315);
  });
  it('turns compass bearings with the map', () => {
    const n = bearingOnMap(0, 0), e = bearingOnMap(90, 0);
    expect(n.x).toBeCloseTo(0); expect(n.y).toBeCloseTo(-1);
    expect(e.x).toBeCloseTo(1); expect(e.y).toBeCloseTo(0);
    const turned = bearingOnMap(0, 90); // map turned so north points to the screen's left
    expect(turned.x).toBeCloseTo(-1); expect(turned.y).toBeCloseTo(0);
  });
});

describe('shade', () => {
  it('a house to the north shades a bed close behind it, much more in winter', () => {
    // y grows south: the house is north of the bed, 2 m away.
    const g = garden([bed(0, 0), house(0, -660)]);
    const s = areaSun(g.areas['bed-1'], g, MELB)!;
    expect(s.winter).toBeLessThan(s.open.winter);
    expect(s.winter).toBeLessThan(2);
    expect(s.summer).toBeGreaterThan(s.winter);
    expect(s.shadedBy).toEqual(['house-1']);
  });
  it('a house to the south barely matters', () => {
    const g = garden([bed(0, 0), house(0, 660)]);
    const s = areaSun(g.areas['bed-1'], g, MELB)!;
    expect(s.winter).toBe(s.open.winter);
    expect(s.spring).toBeGreaterThanOrEqual(s.open.spring - 0.5);
  });
  it('turning the map moves where north is', () => {
    // Same layout, but the map is turned 180°: now the house is to the true south.
    const g = garden([bed(0, 0), house(0, -660)], 180);
    const s = areaSun(g.areas['bed-1'], g, MELB)!;
    expect(s.winter).toBe(s.open.winter);
  });
  it('uses each shape\'s own height, or a typical one, and paths cast none', () => {
    const path: Area = { id: 'path-1', kind: 'path', name: '', shape: 'rect', widthCm: 300, lengthCm: 90, x: 0, y: -200, rotation: 0 };
    const obs = obstaclesOf(garden([bed(0, 0), house(0, -660, 250), path]));
    expect(obs.map(o => [o.area.id, o.heightCm])).toEqual([['house-1', 250]]);
    expect(obstaclesOf(garden([house(0, -660)]))[0].heightCm).toBe(DEFAULT_HEIGHT_CM.house);
    const low = sunHoursAt({ x: 0, y: 0 }, obstaclesOf(garden([house(0, -660, 100)])), MELB, 0, SEASON_DAYS.winter);
    const high = sunHoursAt({ x: 0, y: 0 }, obstaclesOf(garden([house(0, -660, 600)])), MELB, 0, SEASON_DAYS.winter);
    expect(high).toBeLessThan(low);
  });
  it('gives no estimate for the house itself', () => {
    const g = garden([house(0, 0)]);
    expect(areaSun(g.areas['house-1'], g, MELB)).toBeNull();
  });
  it('gives a pot garden an estimate (a balcony behind the house is shady), and it casts no shade itself', () => {
    const pots: Area = { id: 'pots-1', kind: 'pot garden', name: '', shape: 'rect', widthCm: 240, lengthCm: 120, x: 0, y: 0, rotation: 0 };
    const g = garden([pots, house(0, -660)]);
    const s = areaSun(g.areas['pots-1'], g, MELB)!;
    expect(s.winter).toBeLessThan(s.open.winter);
    expect(s.shadedBy).toEqual(['house-1']);
    expect(obstaclesOf(g).map(o => o.area.id)).toEqual(['house-1']);
  });
});

describe('trees and tall plants', () => {
  const tree = (deciduous?: boolean): Area => ({ id: 'tree-1', kind: 'existing tree', name: '', shape: 'circle', diameterCm: 500, x: 0, y: -450, rotation: 0, ...(deciduous != null ? { deciduous } : {}) });
  it('a deciduous tree lets the winter sun through but shades in summer like an evergreen', () => {
    const ever = garden([bed(0, 0), tree(false)]), bare = garden([bed(0, 0), tree(true)]);
    const e = areaSun(ever.areas['bed-1'], ever, MELB)!, d = areaSun(bare.areas['bed-1'], bare, MELB)!;
    expect(e.winter).toBeLessThan(e.open.winter);
    expect(d.winter).toBe(d.open.winter);
    expect(d.summer).toBe(e.summer);
    expect(isBare(SEASON_DAYS.winter)).toBe(true);
    expect(isBare(SEASON_DAYS.summer)).toBe(false);
  });
  it('a planted fruit tree shades the bed behind it; short crops don\'t', () => {
    const fruit: Area = { id: 'tree-2', kind: 'tree', name: '', shape: 'circle', diameterCm: 300, x: 0, y: -350, rotation: 0 };
    const g = garden([bed(0, 0), fruit]);
    expect(areaSun(g.areas['bed-1'], g, MELB)!.shadedBy).toEqual([]);
    const casters = plantedCasters([
      { areaId: 'tree-2', plantId: 'lettuce', heightCm: 25, deciduous: false },
      { areaId: 'tree-2', plantId: 'lemon', heightCm: 350, deciduous: false },
    ]);
    expect(casters['tree-2'].plantId).toBe('lemon');
    const s = areaSun(g.areas['bed-1'], g, MELB, casters)!;
    expect(s.shadedBy).toEqual(['tree-2']);
    expect(s.winter).toBeLessThan(s.open.winter);
    expect(plantedCasters([{ areaId: 'bed-1', plantId: 'basil', heightCm: CASTS_FROM_CM - 1, deciduous: false }])).toEqual({});
  });
  it('an area\'s own plants don\'t shade it', () => {
    const g = garden([bed(0, 0)]);
    const s = areaSun(g.areas['bed-1'], g, MELB, { 'bed-1': { heightCm: 250, deciduous: false, plantId: 'sweet-corn' } })!;
    expect(s.winter).toBe(s.open.winter);
  });
});
