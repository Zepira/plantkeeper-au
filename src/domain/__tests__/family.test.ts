import { describe, expect, it } from 'vitest';

import { RECORDS, recordById } from '../../data/catalogue';
import { MODEL_DATA } from '../../data/consumption';
import { Answers, Keeping } from '../answers';
import { applyFeedback, estimateConsumption, readFeedback } from '../consumption';
import { HORIZON, LOW_YIELD_M2, MAX_SUGGEST_M2, feedbackDue, feedMyFamily, gapExtras, gapWants, groundCapM2, runway, tooMuch, usefulKg, yearSummary, kgPerM2, m2ForAll, needOf, nextStart, supplyByFood, unitM2, bedM2 } from '../family';
import type { Area } from '../gardenMap';
import { type Planting, placeAt } from '../plantings';
import { climateOf } from './climates';

const get = (id: string) => recordById(id)!;
const records = Object.fromEntries(RECORDS.map(r => [r.id, r]));
const MELB = climateOf('3000');
const bed: Area = { id: 'bed-1', kind: 'bed', name: '', shape: 'rect', widthCm: 120, lengthCm: 240, x: 0, y: 0, rotation: 0 };
const at = (id: string, plantedOn: string, pid: string, count = 1): Planting => {
  const p = { ...placeAt(get(id), bed, { x: 0, y: 0 }, plantedOn, []), id: pid };
  return p.spots && count > 1 ? { ...p, count, spots: Array.from({ length: count }, (_, i) => ({ x: i * 40, y: 0, pinned: false })) } : p;
};
const answers = Answers.parse({ foods: { tomato: 'some', capsicum: 'some', pumpkin: 'some', coriander: 'some', lemon: 'some' } });
const estimate = estimateConsumption(answers, MODEL_DATA, 2);
const storage = new Set(MODEL_DATA.baselines.foods.filter(f => f.storage).map(f => f.id));
const TODAY = '2026-10-01';

describe('supply and need', () => {
  it('spreads a planting\'s forecast over its picking weeks, inside the horizon', () => {
    const s = supplyByFood({ estimate, plantings: [at('tomato', TODAY, 't')], records, climate: MELB, today: TODAY, storage });
    const tom = s.get('tomato')!;
    expect(tom.typical).toHaveLength(HORIZON);
    expect(tom.typical.slice(0, 4).every(x => x === 0)).toBe(true); // not picking in the first weeks
    expect(tom.typical.some(x => x > 0)).toBe(true);
    for (let k = 0; k < HORIZON; k += 1) expect(tom.low[k]).toBeLessThanOrEqual(tom.typical[k] + 1e-9);
  });
  it('counts an annual\'s one harvest once (it was added three times until 19 Dec 2026)', () => {
    const total = (id: string) => supplyByFood({ estimate, plantings: [at(id, TODAY, 'one')], records, climate: MELB, today: TODAY, storage: new Set() }).get(id)!.typical.reduce((a, b) => a + b, 0);
    expect(total('tomato')).toBeCloseTo(records.tomato.yield!.typical, 1);
    expect(total('capsicum')).toBeCloseTo(records.capsicum.yield!.typical, 1);
  });
  it('lets storage crops feed the weeks after picking', () => {
    const p = [at('pumpkin', TODAY, 'p')];
    const kept = supplyByFood({ estimate, plantings: p, records, climate: MELB, today: TODAY, storage }).get('pumpkin')!;
    const fresh = supplyByFood({ estimate, plantings: p, records, climate: MELB, today: TODAY, storage: new Set() }).get('pumpkin')!;
    const lastWeek = (a: number[]) => a.reduce((m, x, k) => (x > 0 ? k : m), -1);
    expect(lastWeek(kept.typical)).toBeGreaterThan(lastWeek(fresh.typical));
  });
  it('reads need from the week-of-year profile, starting this week', () => {
    const weekly = Array.from({ length: 52 }, (_, w) => w);
    expect(needOf(weekly, '2026-01-01').slice(0, 3)).toEqual([0, 1, 2]);
    expect(needOf(weekly, '2026-12-28')[0]).toBe(51);
    expect(needOf(weekly, '2026-12-28')[1]).toBe(0);
  });
});

describe('feed my family', () => {
  const plantings = [at('tomato', TODAY, 't', 2), at('capsicum', TODAY, 'c'), at('pumpkin', TODAY, 'p')];
  const pic = feedMyFamily({ estimate, plantings, records, climate: MELB, today: TODAY, storage });
  it('never counts more than the need as covered, so a glut doesn\'t hide a gap', () => {
    for (const f of pic.foods) {
      expect(f.covered.typical).toBeLessThanOrEqual(f.needKg + 1e-9);
      expect(f.covered.low).toBeLessThanOrEqual(f.covered.typical + 1e-9);
    }
    expect(pic.coverage.veg.typical).toBeGreaterThan(0);
    expect(pic.coverage.veg.typical).toBeLessThanOrEqual(1);
    expect(pic.coverage.veg.low).toBeLessThanOrEqual(pic.coverage.veg.typical);
    expect(pic.coverage.fruit.typical).toBe(0); // no fruit planted
  });
  it('finds surplus weeks when the garden gives far more than the family eats', () => {
    const lots = [at('tomato', TODAY, 't', 8)];
    const p2 = feedMyFamily({ estimate, plantings: lots, records, climate: MELB, today: TODAY, storage });
    const t = p2.foods.find(f => f.id === 'tomato')!;
    expect(t.surplusKg).toBeGreaterThan(0);
    expect(t.surplusWeeks.length).toBeGreaterThan(0);
  });
  it('suggests crops with yield figures for the gaps, sized and timed for here', () => {
    expect(pic.suggestions.length).toBeGreaterThan(0);
    for (const s of pic.suggestions) {
      expect(records[s.plantId].yield).toBeTruthy();
      expect(s.m2).toBeGreaterThan(0);
      expect(s.m2).toBeLessThanOrEqual(10);
    }
    // Coriander and lemon have no yield figure: named, not suggested.
    expect(pic.noFigures).toEqual(expect.arrayContaining(['coriander', 'lemon']));
    expect(pic.suggestions.some(s => s.plantId === 'coriander')).toBe(false);
  });
  it('keeps a low-yield crop like strawberries to its share of the ground, and stops suggesting it once that is in', () => {
    expect(groundCapM2(get('strawberry'), MELB)).toBe(LOW_YIELD_M2);
    expect(groundCapM2(get('tomato'), MELB)).toBe(MAX_SUGGEST_M2);
    const berries = Answers.parse({ foods: { strawberry: 'loads', tomato: 'some' }, household: { a: { ageBand: 'adult' }, b: { ageBand: 'adult' }, c: { ageBand: '9-13' } } });
    const est = estimateConsumption(berries, MODEL_DATA, 2);
    const none = feedMyFamily({ estimate: est, plantings: [], records, climate: MELB, today: TODAY, storage });
    const s = none.suggestions.find(x => x.plantId === 'strawberry')!;
    expect(s.m2).toBeLessThanOrEqual(LOW_YIELD_M2);
    const full = Math.floor(LOW_YIELD_M2 / unitM2(get('strawberry')));
    const planted = feedMyFamily({ estimate: est, plantings: [at('strawberry', TODAY, 's', full)], records, climate: MELB, today: TODAY, storage });
    expect(planted.suggestions.some(x => x.plantId === 'strawberry')).toBe(false);
  });
  it('turns To cover more into plantings for Fill my garden: what is in the ground plus what the m² holds', () => {
    const tomatoes = [at('tomato', TODAY, 't', 2)];
    const p = feedMyFamily({ estimate, plantings: tomatoes, records, climate: MELB, today: TODAY, storage });
    const wants = gapWants(gapExtras(p, records), tomatoes, records, MELB, TODAY);
    const sTom = p.suggestions.find(x => x.plantId === 'tomato');
    if (sTom) expect(wants.find(w => w.plantId === 'tomato')!.count).toBe(2 + Math.max(1, Math.round(sTom.m2 / bedM2(get('tomato')))));
    for (const w of wants) expect(p.suggestions.find(x => x.plantId === w.plantId)!.plantFrom).toBeTruthy();
    expect(wants.length).toBeGreaterThan(0);
  });
  it('counts only what more planting would cover when most of the shortfall is outside the crop’s season', () => {
    // Plenty of capsicums now: their summer is covered; a later batch adds a few weeks, the rest of the year stays short.
    const est = estimateConsumption(Answers.parse({ foods: { capsicum: 'loads' } }), MODEL_DATA, 2);
    const p = feedMyFamily({ estimate: est, plantings: [at('capsicum', TODAY, 'c', 30)], records, climate: MELB, today: TODAY, storage });
    const s = p.suggestions.find(x => x.plantId === 'capsicum');
    if (s) {
      expect(s.coverKg).toBeLessThan(s.gapKg / 2);
      expect(s.m2).toBeLessThan(m2ForAll(s.gapKg, get('capsicum'))!);
    } else expect(p.outOfSeason).toContain('capsicum');
  });
  it('sizes a suggestion by what one more planting would cover, never more than the gap', () => {
    for (const s of pic.suggestions.filter(x => x.plantFrom)) {
      expect(s.coverKg).toBeGreaterThan(0);
      expect(s.coverKg).toBeLessThanOrEqual(s.gapKg + 1e-6);
    }
  });
  it('builds 52 weeks for the chart', () => {
    expect(pic.weeks).toHaveLength(HORIZON);
    expect(pic.weeks[0].start).toBe(TODAY);
    expect(pic.weeks.some(w => Object.keys(w.byFood).length > 0)).toBe(true);
    expect(pic.weeks.every(w => w.need > 0)).toBe(true);
  });
  it('works out ground and timing from the plant data', () => {
    expect(kgPerM2(get('mint'))).toBeNull();
    const t = kgPerM2(get('tomato'))!;
    expect(t).toBeGreaterThan(0);
    expect(m2ForAll(10 * t, get('tomato'))).toBeCloseTo(10);
    const from = nextStart(get('tomato'), MELB, TODAY);
    expect(from).not.toBeNull();
    expect(from! >= TODAY).toBe(true);
  });
});

describe('season-end feedback', () => {
  it('asks once about each finished planting, for foods the family eats', () => {
    const p = [at('tomato', '2025-10-01', 'old'), at('tomato', '2026-10-01', 'new'), at('basil', '2025-10-01', 'b')];
    const foods = new Set(estimate.foods.map(f => f.id));
    const due = feedbackDue(p, records, MELB, '2026-04-20', foods, {});
    expect(due.map(d => d.plantingId)).toEqual(['old']);
    expect(feedbackDue(p, records, MELB, '2026-04-20', foods, { tomato: { old: 'about right' } })).toEqual([]);
    expect(feedbackDue(p, records, MELB, '2027-12-01', foods, {})).toEqual([]); // too long ago
  });
  it('moves a food\'s estimate and its category with the answers', () => {
    const tomato = estimate.foods.find(f => f.id === 'tomato')!;
    const after = applyFeedback(estimate, { tomato: { a: 'too much', b: 'too much', c: 'too much' } });
    const t2 = after.foods.find(f => f.id === 'tomato')!;
    expect(t2.kgPerYear.typical).toBeLessThan(tomato.kgPerYear.typical);
    expect(t2.kgPerYear.typical).toBeGreaterThan(0);
    expect(after.categories.salad.kgPerYear.typical).toBeCloseTo(estimate.categories.salad.kgPerYear.typical - (tomato.kgPerYear.typical - t2.kgPerYear.typical), 6);
    expect(applyFeedback(estimate, {})).toEqual(estimate);
  });
  it('reads a stored log, dropping what it doesn\'t understand', () => {
    expect(readFeedback({ tomato: { 'tomato-1': 'not enough', bad: 'meh' }, 'Bad Id': { x: 'too much' } })).toEqual({ tomato: { 'tomato-1': 'not enough' } });
    expect(readFeedback(null)).toEqual({});
  });
});

describe('feed my family with the pantry (ADR 0015)', () => {
  const pumpkinFamily = estimateConsumption(Answers.parse({ foods: { pumpkin: 'loads' } }), MODEL_DATA, 2);
  const crop = [at('pumpkin', TODAY, 'p', 4)];
  it('carries a stored crop into later weeks, covering more than eating it as it’s picked', () => {
    const fresh = feedMyFamily({ estimate: pumpkinFamily, plantings: crop, records, climate: MELB, today: TODAY, keeping: Keeping.parse({ coolSpot: 'none', putBy: [] }) });
    const kept = feedMyFamily({ estimate: pumpkinFamily, plantings: crop, records, climate: MELB, today: TODAY, keeping: Keeping.parse({ coolSpot: 'plenty' }) });
    const f = fresh.foods.find(x => x.id === 'pumpkin')!, k = kept.foods.find(x => x.id === 'pumpkin')!;
    expect(k.covered.typical).toBeGreaterThan(f.covered.typical);
    expect(k.pantry!.fromStore.reduce((a, b) => a + b, 0)).toBeGreaterThan(0);
  });
  it('never covers more than the garden grows, and keeps low ≤ typical ≤ high', () => {
    const p = feedMyFamily({ estimate, plantings: [at('tomato', TODAY, 't', 6), ...crop], records, climate: MELB, today: TODAY, keeping: Keeping.parse({}) });
    for (const f of p.foods) {
      const grown = f.supply.high.reduce((a, b) => a + b, 0);
      expect(f.covered.high).toBeLessThanOrEqual(grown * 2 + 1e-6); // two years run, the second reported
      expect(f.covered.low).toBeLessThanOrEqual(f.covered.typical + 1e-6);
      expect(f.covered.typical).toBeLessThanOrEqual(f.covered.high + 1e-6);
      expect(f.covered.typical).toBeLessThanOrEqual(f.needKg + 1e-6);
    }
  });
});

describe('the year in sentences', () => {
  const pumpkinFamily = estimateConsumption(Answers.parse({ foods: { pumpkin: 'loads', tomato: 'some' } }), MODEL_DATA, 2);
  const p = feedMyFamily({ estimate: pumpkinFamily, plantings: [at('pumpkin', TODAY, 'p', 4), at('tomato', TODAY, 't', 12)], records, climate: MELB, today: TODAY, keeping: Keeping.parse({ coolSpot: 'plenty' }) });
  it('counts covered weeks, finds the hungry gap, and totals what has nowhere to go', () => {
    const y = yearSummary(p);
    expect(y.coveredWeeks).toBeGreaterThanOrEqual(0);
    expect(y.coveredWeeks).toBeLessThanOrEqual(p.weeks.length);
    expect(y.hungryGap).not.toBeNull();
    expect(y.hungryGap!.to).toBeGreaterThanOrEqual(y.hungryGap!.from);
    expect(y.spareKg).toBeCloseTo(p.foods.reduce((t, f) => t + (f.pantry?.surplus.reduce((a, b) => a + b, 0) ?? 0), 0), 6);
  });
  it('says how long a stored crop lasts after it’s picked', () => {
    const r = runway(p.foods.find(f => f.id === 'pumpkin')!);
    expect(r).not.toBeNull();
    expect(r!.lasts).toBeGreaterThan(r!.picked);
  });
});

describe('sizing by job and a cap with a reason (step 6)', () => {
  it('grows no more of a glut than the family eats while it crops, keeps, or puts by', () => {
    const tomato = records.tomato;
    const year = 40;
    const none = usefulKg(tomato, year, Keeping.parse({ putBy: [] }), MELB, TODAY);
    const freezes = usefulKg(tomato, year, Keeping.parse({ putBy: ['freeze'] }), MELB, TODAY);
    expect(none).toBeLessThan(year);
    expect(freezes).toBeGreaterThan(none);
    expect(freezes).toBeLessThanOrEqual(year);
  });
  it('names a crop grown well past what is eaten or kept, with about how many would do', () => {
    // 36 plants: about 70 kg where a couple eats a few (each harvest is counted once since 19 Dec 2026, not three times).
    const lots = [at('zucchini', TODAY, 'z', 36)];
    const est = estimateConsumption(Answers.parse({ foods: { zucchini: 'some' } }), MODEL_DATA, 2);
    const p = feedMyFamily({ estimate: est, plantings: lots, records, climate: MELB, today: TODAY, keeping: Keeping.parse({}) });
    const t = tooMuch(p, lots, records, MELB, TODAY);
    expect(t[0].plantId).toBe('zucchini');
    expect(t[0].enough).toBeLessThan(t[0].have);
    expect(t[0].spareKg).toBeGreaterThan(5);
  });
});

describe('planning and the forecast agree on a patch', () => {
  it('a carrot, beetroot or radish patch is planned at the kg its forecast gives', async () => {
    const { kgPerUnit } = await import('../family');
    const { forecastPlanting } = await import('../harvests');
    const { defaultPatch, placeAt: put } = await import('../plantings');
    for (const id of ['carrot', 'beetroot', 'radish']) {
      const r = get(id);
      const p = put(r, bed, { x: 0, y: 0 }, TODAY, []);
      // One patch as the planner counts it: its squares of 30 cm, with the plants they hold.
      const one = { ...p, patch: { ...p.patch!, w: 30, h: 30 * r.space.squares }, count: r.space.perSquare! * r.space.squares };
      expect(defaultPatch(r, bed).w).toBeGreaterThan(0);
      const f = forecastPlanting(one, r, MELB, TODAY)!;
      expect(f.typical / 1000).toBeCloseTo(kgPerUnit(r)!, 1);
    }
  });
});
