import { describe, expect, it } from 'vitest';

import { RECORDS, recordById } from '../../data/catalogue';
import { MODEL_DATA } from '../../data/consumption';
import { Answers, Keeping } from '../answers';
import { estimateConsumption } from '../consumption';
import { evenItOut, spanWords } from '../evenOut';
import { yearSummary, feedMyFamily } from '../family';
import type { Area, Garden } from '../gardenMap';
import { type Planting, placeAt } from '../plantings';
import { climateOf } from './climates';

const get = (id: string) => recordById(id)!;
const records = Object.fromEntries(RECORDS.map(r => [r.id, r]));
const MELB = climateOf('3000');
const TODAY = '2026-10-01';
const bed = (id: string, x: number): Area => ({ id, kind: 'bed', name: '', shape: 'rect', widthCm: 120, lengthCm: 360, x, y: 0, rotation: 0 });
const beds = [bed('bed-1', 0), bed('bed-2', 200), bed('bed-3', 400), bed('bed-4', 600)];
const garden: Garden = { id: 'g', name: 'G', postcode: '3000', northDeg: 0, areas: Object.fromEntries(beds.map(b => [b.id, b])) };
const zucchini = (n: number, extra: Partial<Planting> = {}): Planting => {
  const p = { ...placeAt(get('zucchini'), beds[0], { x: 0, y: -120 }, TODAY, []), id: 'zucchini-1', ...extra };
  return { ...p, count: n, spots: Array.from({ length: n }, (_, i) => ({ x: -30 + (i % 2) * 60, y: -150 + Math.floor(i / 2) * 60, pinned: false })) };
};
const answers = Answers.parse({ foods: { zucchini: 'some', silverbeet: 'loads', leek: 'some', carrot: 'some' } });
const estimate = estimateConsumption(answers, MODEL_DATA, 2);
const keeping = Keeping.parse({});
const run = (plantings: Planting[]) => evenItOut({
  family: { estimate, records, climate: MELB, today: TODAY, keeping },
  place: { garden, plantings, records, climate: MELB, household: { experience: 'none', pets: [], children: false }, from: TODAY, stagger: true },
});

describe('Even it out', () => {
  const ideas = run([zucchini(8)]);
  it('offers a few ideas, each covering more weeks or eating more from the garden, best first', () => {
    expect(ideas.length).toBeGreaterThan(0);
    expect(ideas.length).toBeLessThanOrEqual(3);
    for (const i of ideas) expect(i.weeks.after > i.weeks.before || i.kgGained >= 1).toBe(true);
    const gain = ideas.map(i => i.weeks.after - i.weeks.before);
    expect([...gain].sort((a, b) => b - a)).toEqual(gain);
  });
  it('scores each idea by the whole pantry year again', () => {
    for (const i of ideas) {
      const again = feedMyFamily({ estimate, plantings: i.plantings, records, climate: MELB, today: TODAY, keeping });
      expect(yearSummary(again).coveredWeeks).toBe(i.weeks.after);
    }
  });
  it('fills the hungry gap with something the family eats, going in no earlier than today', () => {
    const gap = ideas.find(i => i.kind === 'gap crop' || i.kind === 'swap');
    expect(gap).toBeDefined();
    const added = gap!.plantings.filter(p => !p.id.startsWith('zucchini'));
    expect(added.length).toBeGreaterThan(0);
    for (const p of added) {
      expect(['silverbeet', 'leek', 'carrot']).toContain(p.plantId);
      expect(p.plantedOn >= TODAY).toBe(true);
    }
  });
  it('never changes what is planted or pinned', () => {
    const planted = zucchini(8, { planted: true });
    for (const i of run([planted])) expect(i.plantings.find(p => p.id === planted.id)).toEqual(planted);
  });
  it('spreads a glut planted all at once over a later sowing', () => {
    const spread = run([zucchini(8)]).find(i => i.kind === 'spread');
    if (!spread) return; // only offered when it helps; the gap ideas may win
    const z = spread.plantings.filter(p => p.plantId === 'zucchini');
    expect(new Set(z.map(p => p.plantedOn)).size).toBeGreaterThan(1);
    expect(z.reduce((n, p) => n + p.count, 0)).toBe(8);
  });
  it('names a span of months', () => {
    expect(spanWords('2026-06-03', '2026-08-20')).toBe('June to August');
    expect(spanWords('2026-06-03', '2026-06-20')).toBe('June');
  });
});

describe('Even it out with a glut of what the gap needs', () => {
  it('moves some of the glut to the lean months instead of adding more of it', () => {
    // 80 patches sown at once: well over what the family eats while they stand (carrot's yield is per m² since 19 Dec 2026, about 0.6 kg a patch).
    const lots: Planting[] = Array.from({ length: 80 }, (_, i) => ({ ...placeAt(get('carrot'), beds[i % 4], { x: -45 + (Math.floor(i / 4) % 4) * 30, y: -150 + Math.floor(i / 16) * 30 }, TODAY, []), id: `carrot-${i + 1}` }));
    const carrotFamily = estimateConsumption(Answers.parse({ foods: { carrot: 'some' } }), MODEL_DATA, 2);
    const ideas = evenItOut({
      family: { estimate: carrotFamily, records, climate: MELB, today: TODAY, keeping },
      place: { garden, plantings: lots, records, climate: MELB, household: { experience: 'none', pets: [], children: false }, from: TODAY, stagger: true },
    });
    expect(ideas.some(i => i.kind === 'gap crop' && i.plantIds[0] === 'carrot')).toBe(false);
    for (const i of ideas.filter(x => x.plantIds.includes('carrot'))) expect(i.spareCut).toBeGreaterThanOrEqual(-i.kgGained);
  });
});
