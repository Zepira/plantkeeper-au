import { describe, expect, it } from 'vitest';

import { RECORDS } from '../../data/catalogue';
import type { Area } from '../gardenMap';
import { addToArea } from '../placing';
import { MIX_BAG_L, shedText, shoppingList } from '../shed';
import { climateOf } from './climates';

const MELB = climateOf('3000');
const records = Object.fromEntries(RECORDS.map(r => [r.id, r]));
const beginner = { experience: 'none' as const, pets: [], children: false };
const bed: Area = { id: 'bed-1', kind: 'bed', name: '', shape: 'rect', widthCm: 240, lengthCm: 120, depthCm: 30, x: 0, y: 0, rotation: 0 };
const pot = (id: string, d: number): Area => ({ id, kind: 'pot', name: '', shape: 'circle', diameterCm: d, depthCm: 35, x: 400, y: 0, rotation: 0 });
const garden = (areas: Area[]) => ({ id: 'g', name: 'G', postcode: '3000', northDeg: 0, areas: Object.fromEntries(areas.map(a => [a.id, a])) });
const today = '2026-12-14';

describe('the Shed', () => {
  const areas = [bed, pot('pot-1', 40), pot('pot-2', 40), pot('pot-3', 30)];
  const tomatoes = addToArea({ garden: garden(areas), plantings: [], records, climate: MELB, household: beginner, from: today, stagger: false }, bed, 'tomato', 3).plantings;
  const list = shoppingList(areas, tomatoes, records, MELB, today);

  it('lists what still has to go in, by how it starts, with a get-by date', () => {
    const plant = list.find(i => i.group === 'plants' && i.plantId === 'tomato')!;
    expect(plant).toBeTruthy();
    expect(plant.getBy! >= today).toBe(true);
    expect(plant.title).toMatch(/3/);
  });
  it('counts pots by size and works out the potting mix', () => {
    const forty = list.find(i => i.key === 'container:pot:40')!;
    expect(forty.title).toMatch(/^2 pots, 40 cm across/);
    expect(list.find(i => i.key === 'container:pot:30')!.title).toMatch(/^1 pot,/);
    const mix = list.find(i => i.key === 'mix:pots')!;
    // Two 40 cm and one 30 cm pot, 35 cm deep: about 113 L, so 115 L, in 5 bags of 25 L.
    expect(mix.title).toBe('Potting mix: about 115 L');
    expect(mix.detail).toContain(`5 ${MIX_BAG_L} L bags`);
    expect(list.find(i => i.key === 'mix:beds')!.title).toMatch(/0\.9 m³/);
  });
  it('adds stakes for crops that need them, and netting', () => {
    expect(list.find(i => i.key === 'support:stake:tomato')!.title).toMatch(/3 tomato plants/);
    expect(list.some(i => i.key === 'support:net')).toBe(records.tomato.care.some(c => c.kind === 'net'));
  });
  it('leaves out what has already gone in, and copies as text without the ticked items', () => {
    const later = shoppingList(areas, tomatoes, records, MELB, '2027-12-31');
    expect(later.some(i => i.group === 'plants')).toBe(false);
    const text = shedText(list, new Set(['mix:pots']));
    expect(text).toContain('Plants and seed');
    expect(text).not.toContain('Potting mix');
  });
});
