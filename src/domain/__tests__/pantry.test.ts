import { describe, expect, it } from 'vitest';

import { RECORDS } from '../../data/catalogue';
import { Keeping } from '../answers';
import { type Band, type PantryFood, FREEZER_L, keepsWeeksHere, runPantry } from '../pantry';
import { climateOf } from './climates';

const records = Object.fromEntries(RECORDS.map(r => [r.id, r]));
const MELB = climateOf('3000'), DARWIN = climateOf('0800');
const typical = Keeping.parse({});
const weeks = (n: number, f: (w: number) => number) => Array.from({ length: n }, (_, w) => f(w));
const food = (id: string, harvest: number[], need: number[]): PantryFood => ({ id, record: records[id], harvest, need });
const sum = (a: number[]) => a.reduce((t, x) => t + x, 0);
const run = (foods: PantryFood[], keeping = typical, climate = MELB, band: Band = 'typical', startWeek = 14) => runPantry({ foods, keeping, climate, startWeek, band });

describe('the pantry', () => {
  it('feeds weeks into winter from an autumn pumpkin crop in Melbourne, and keeps it less long in Darwin', () => {
    const autumn = 14; // mid-April
    const pumpkin = records.pumpkin.harvest.stores![0];
    expect(keepsWeeksHere(pumpkin, MELB, autumn, 'typical')).toBeGreaterThan(keepsWeeksHere(pumpkin, DARWIN, autumn, 'typical'));
    const harvest = weeks(52, w => (w === 0 ? 30 : 0)), need = weeks(52, () => 1);
    const mel = run([food('pumpkin', harvest, need)]).byFood.pumpkin;
    expect(sum(mel.fromStore)).toBeGreaterThan(10);
    const dar = run([food('pumpkin', harvest, need)], typical, DARWIN).byFood.pumpkin;
    expect(sum(dar.fromStore)).toBeLessThan(sum(mel.fromStore));
  });
  it('never eats stored food after its keeping time, and counts what spoils', () => {
    const harvest = weeks(52, w => (w === 0 ? 30 : 0)), need = weeks(52, () => 0.05);
    const p = run([food('pumpkin', harvest, need)]).byFood.pumpkin;
    const life = keepsWeeksHere(records.pumpkin.harvest.stores![0], MELB, 14, 'typical');
    p.fromStore.forEach((x, w) => { if (w > Math.ceil(life)) expect(x).toBe(0); });
    expect(sum(p.spoiled)).toBeGreaterThan(0);
  });
  it('accounts for every kilo: in = eaten + spare + spoiled + still kept', () => {
    const harvest = weeks(104, w => (w % 52 < 10 ? 8 : 0)), need = weeks(104, () => 1.5);
    for (const id of ['tomato', 'pumpkin', 'carrot', 'lettuce']) {
      const res = run([food(id, harvest, need)], Keeping.parse({ freezer: 'a chest freezer', putBy: ['freeze', 'bottle'] }));
      const o = res.byFood[id], l = res.left[id];
      const out = sum(o.fresh) + sum(o.fromStore) + sum(o.fromPreserves) + sum(o.surplus) + sum(o.spoiled) + l.standing + l.store + l.preserved;
      expect(out).toBeCloseTo(sum(harvest), 6);
    }
  });
  it('with no freezer use and no jars a tomato glut is spare; with a chest freezer it covers the cooked share for months, never the salad share', () => {
    const harvest = weeks(52, w => (w < 8 ? 15 : 0)), need = weeks(52, () => 1);
    const none = run([food('tomato', harvest, need)], Keeping.parse({ putBy: [] })).byFood.tomato;
    expect(sum(none.fromPreserves)).toBe(0);
    expect(sum(none.surplus)).toBeGreaterThan(50);
    const chest = run([food('tomato', harvest, need)], Keeping.parse({ freezer: 'a chest freezer', putBy: ['freeze'] })).byFood.tomato;
    const share = records.tomato.kitchen.cookedShare!;
    expect(sum(chest.fromPreserves)).toBeGreaterThan(10);
    chest.fromPreserves.forEach((x, w) => expect(x).toBeLessThanOrEqual(need[w] * share + 1e-9));
  });
  it('can’t freeze more than the freezer holds', () => {
    const harvest = weeks(20, w => (w === 0 ? 50 : 0)), need = weeks(20, () => 0);
    const p = run([food('beans', harvest, need)], Keeping.parse({ freezer: 'a drawer' })).byFood.beans;
    expect(Math.max(...p.inFreezerL)).toBeLessThanOrEqual(FREEZER_L['a drawer'] + 1e-9);
    expect(sum(p.surplus)).toBeGreaterThan(30);
  });
  it('lets a standing crop cover the weeks it can wait in the ground, with no store at all', () => {
    const holds = records.silverbeet.harvest.holdsWeeks!;
    const harvest = weeks(30, w => (w === 0 ? holds : 0)), need = weeks(30, () => 1);
    const p = run([food('silverbeet', harvest, need)], Keeping.parse({ putBy: [], fridge: 'a crisper' })).byFood.silverbeet;
    expect(sum(p.fresh)).toBeCloseTo(holds, 6);
    p.fresh.slice(0, holds).forEach(x => expect(x).toBeCloseTo(1, 6));
  });
  it('keeps low within typical within high', () => {
    const harvest = weeks(52, w => (w === 0 ? 30 : 0)), need = weeks(52, () => 1);
    const eaten = (b: Band) => { const o = run([food('pumpkin', harvest, need)], typical, MELB, b).byFood.pumpkin; return sum(o.fresh) + sum(o.fromStore); };
    expect(eaten('low')).toBeLessThanOrEqual(eaten('typical'));
    expect(eaten('typical')).toBeLessThanOrEqual(eaten('high'));
  });
});
