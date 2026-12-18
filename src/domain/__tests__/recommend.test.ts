import { describe, expect, it } from 'vitest';

import { Answers } from '../answers';
import { recommendStarters } from '../recommend';
import { PlantRecord } from '../schema';
import { ASPARAGUS, COOL, LEMON, LEMON_IN, TOMATO, TOMATO_IN, TROPIC } from './fixtures';

const LIME = PlantRecord.parse({ ...LEMON_IN, id: 'lime', identity: { ...LEMON_IN.identity, names: { au: 'Lime', aliases: [] } } });
const HERB = PlantRecord.parse({
  ...TOMATO_IN, id: 'thyme',
  identity: { ...TOMATO_IN.identity, names: { au: 'Thyme', aliases: [] }, family: 'Lamiaceae', kind: 'herb' },
  life: { cycle: 'perennial', lifespanYears: [3, 5], firstPickYear: 1, selfSeeds: false, deciduous: false },
  site: { ...TOMATO_IN.site, frost: 'hardy' },
  climate: { sowMin: 8, growMax: 38, frostTender: false },
  care: [{ kind: 'cut back', when: { season: 'autumn' }, howTo: 'Trim.', why: 'Bushy.', skill: 'easy' }],
  kitchen: { ...TOMATO_IN.kitchen, foodGroup: 'herbs' },
  value: { band: 'high', retailAud: null },
  beginner: { ...TOMATO_IN.beginner, score: 5 },
});
const FLOWER = PlantRecord.parse({
  ...TOMATO_IN, id: 'cosmos',
  identity: { ...TOMATO_IN.identity, names: { au: 'Cosmos', aliases: [] }, kind: 'flower' },
  kitchen: { ...TOMATO_IN.kitchen, foodGroup: null },
  permaculture: { ...TOMATO_IN.permaculture, functions: ['pollinator attractor'] },
});
const CATALOGUE = [TOMATO, ASPARAGUS, LEMON, LIME, HERB, FLOWER];
const ask = (a: object) => Answers.parse(a);
const ids = (rs: { plant: { id: string } }[]) => rs.map(r => r.plant.id);

describe('recommendStarters', () => {
  const family = ask({ foods: { tomato: 'loads', lemon: 'some' }, goals: ['feed the family'] });

  it('puts a tree first for a family that loves citrus, and says why', () => {
    const r = recommendStarters(family, COOL, CATALOGUE, '2026-10-15');
    expect(ids(r.tree)).toEqual(['lemon', 'lime']);
    expect(r.tree[0].why).toBe('Lemon: lemon is on your list; trees take the longest (2–3 years to fruit), so plant this first.');
    expect(r.tree[1].why).toMatch(/^Lime: citrus is on your list/);
  });

  it('picks this season\'s food they eat, when the season suits', () => {
    const spring = ids(recommendStarters(family, COOL, CATALOGUE, '2026-10-15').season);
    expect(spring[0]).toBe('tomato'); // what they love comes first; other foods can follow
    expect(ids(recommendStarters(family, COOL, CATALOGUE, '2026-06-15').season)).not.toContain('tomato'); // winter
  });

  it('takes how keen they are from their amounts when given (ADR 0016)', () => {
    const r = recommendStarters(ask({ goals: ['feed the family'] }), COOL, CATALOGUE, '2026-10-15', { tomato: 'loads', lemon: 'none' });
    expect(ids(r.season)[0]).toBe('tomato');
    expect(ids(r.tree)).not.toContain('lemon');
  });

  it('never suggests a food the family won\'t eat, however good it is', () => {
    const r = recommendStarters(ask({ ...family, dislikes: { lemon: true } }), COOL, CATALOGUE, '2026-10-15');
    expect(ids(r.tree)).not.toContain('lemon');
    const tom = recommendStarters(ask({ foods: { lemon: 'some' }, dislikes: { tomato: true } }), COOL, CATALOGUE, '2026-10-15');
    expect(ids(tom.season)).not.toContain('tomato');
  });

  it('gives easy herbs, and an easy first garden when the questions were skipped', () => {
    const skipped = recommendStarters(ask({}), COOL, CATALOGUE, '2026-10-15');
    expect(ids(skipped.herbs)).toEqual(['thyme']);
    expect(ids(skipped.season)).toContain('tomato');
    expect(skipped.herbs[0].why).toMatch(/easy for beginners|costs a lot in shops/);
  });

  it('gives renters and pot gardens no trees', () => {
    expect(recommendStarters(ask({ ...family, renting: true }), COOL, CATALOGUE, '2026-10-15').tree).toEqual([]);
    expect(recommendStarters(ask({ ...family, space: 'pots' }), COOL, CATALOGUE, '2026-10-15').tree).toEqual([]);
  });

  it('leaves out fruit that needs more chill than the postcode gets', () => {
    const apple = PlantRecord.parse({ ...LEMON_IN, id: 'apple', identity: { ...LEMON_IN.identity, names: { au: 'Apple', aliases: [] }, family: 'Rosaceae' }, climate: { ...LEMON_IN.climate, chillHours: [500, 1000] } });
    const r = recommendStarters(ask({ foods: { apple: 'loads' } }), { ...TROPIC, chillHours: 0 }, [apple], '2026-06-01');
    expect(r.tree).toEqual([]);
  });

  it('adds flowers only for bees or kids', () => {
    expect(recommendStarters(family, COOL, CATALOGUE, '2026-10-15').season.some(r => r.plant.id === 'cosmos')).toBe(false);
    const bees = recommendStarters(ask({ ...family, goals: ['flowers for bees'] }), COOL, CATALOGUE, '2026-10-15');
    expect(ids(bees.season)).toContain('cosmos');
  });
});
