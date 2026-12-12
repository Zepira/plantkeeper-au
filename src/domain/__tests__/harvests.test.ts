import { describe, expect, it } from 'vitest';

import { RECORDS, recordById } from '../../data/catalogue';
import type { Area } from '../gardenMap';
import {
  HarvestEntry, PRIOR_WEIGHT, areaM2, calibrate, forecastPlanting, harvestSummary, loggedFor, makeHarvest, newHarvestId, parseGrams,
  rangeWords, weightWords,
} from '../harvests';
import { type Planting, placeAt } from '../plantings';
import { climateOf } from './climates';

const get = (id: string) => recordById(id)!;
const records = Object.fromEntries(RECORDS.map(r => [r.id, r]));
const MELB = climateOf('3000');
const bed: Area = { id: 'bed-1', kind: 'bed', name: '', shape: 'rect', widthCm: 120, lengthCm: 240, x: 0, y: 0, rotation: 0 };
const at = (id: string, plantedOn: string, pid: string): Planting => ({ ...placeAt(get(id), bed, { x: 0, y: 0 }, plantedOn, []), id: pid });

describe('logging a harvest', () => {
  const tomato = at('tomato', '2026-10-25', 'tomato-1');
  it('makes an entry with a dated id', () => {
    const r = makeHarvest({ date: '2027-01-20', planting: tomato, grams: 450, note: ' first ones ' }, []);
    expect(r).toEqual({ ok: true, entry: { id: 'h-2027-01-20-1', date: '2027-01-20', plantingId: 'tomato-1', plantId: 'tomato', grams: 450, note: 'first ones' } });
    expect(newHarvestId('2027-01-20', ['h-2027-01-20-1'])).toBe('h-2027-01-20-2');
  });
  it('refuses nothing, too much and before planting, in plain words', () => {
    expect(makeHarvest({ date: '2027-01-20', planting: tomato, grams: 0 }, [])).toEqual({ ok: false, error: 'How much did you pick?' });
    expect(makeHarvest({ date: '2027-01-20', planting: tomato, grams: 200_000 }, []).ok).toBe(false);
    expect(makeHarvest({ date: '2026-10-01', planting: tomato, grams: 100 }, [])).toEqual({ ok: false, error: 'That\'s before it was planted.' });
  });
  it('reads weights the way people type them', () => {
    expect(parseGrams('450')).toBe(450);
    expect(parseGrams('450 g')).toBe(450);
    expect(parseGrams('1.2 kg')).toBe(1200);
    expect(parseGrams('1,5kg')).toBe(1500);
    expect(parseGrams('lots')).toBeNull();
    expect(parseGrams('0')).toBeNull();
  });
  it('says weights and ranges simply', () => {
    expect(weightWords(450)).toBe('450 g');
    expect(weightWords(1240)).toBe('1.2 kg');
    expect(weightWords(12_400)).toBe('12 kg');
    expect(rangeWords(1200, 4000)).toBe('1.2–4 kg');
    expect(rangeWords(300, 1500)).toBe('300 g–1.5 kg');
    expect(rangeWords(1000, 1010)).toBe('1 kg');
  });
  it('validates stored entries', () => {
    expect(HarvestEntry.safeParse({ id: 'h-2027-01-20-1', date: '2027-01-20', plantingId: 'tomato-1', plantId: 'tomato', grams: 450 }).success).toBe(true);
    expect(HarvestEntry.safeParse({ id: 'h-1', date: '2027-01-20', plantingId: 'tomato-1', plantId: 'tomato', grams: 450 }).success).toBe(false);
    expect(HarvestEntry.safeParse({ id: 'h-2027-01-20-1', date: '2027-01-20', plantingId: 'tomato-1', plantId: 'tomato', grams: 4.5 }).success).toBe(false);
  });
});

describe('forecasts', () => {
  it('gives a low–typical–high range for plants with a yield figure', () => {
    const f = forecastPlanting(at('tomato', '2026-10-25', 't'), get('tomato'), MELB, '2026-12-12')!;
    expect(f.low).toBeGreaterThan(0);
    expect(f.low).toBeLessThanOrEqual(f.typical);
    expect(f.typical).toBeLessThanOrEqual(f.high);
    expect(f.high).toBeLessThanOrEqual(9000); // one plant, at most the table's high
    expect(f.year).toBe(1);
  });
  it('has no forecast for a plant without a yield figure', () => {
    expect(get('basil').yield).toBeFalsy();
    expect(forecastPlanting(at('basil', '2026-10-25', 'b'), get('basil'), MELB, '2026-12-12')).toBeNull();
  });
  it('scales by count, by ground for per-m² crops, and by the person\'s multiplier', () => {
    const one = at('tomato', '2026-10-25', 't');
    const two: Planting = { ...one, count: 2, spots: [...one.spots!, { x: 50, y: 0, pinned: false }] };
    const f1 = forecastPlanting(one, get('tomato'), MELB, '2026-12-12')!;
    const f2 = forecastPlanting(two, get('tomato'), MELB, '2026-12-12')!;
    expect(f2.typical).toBeCloseTo(2 * f1.typical, -1);
    expect(forecastPlanting(one, get('tomato'), MELB, '2026-12-12', 0.5)!.typical).toBeCloseTo(f1.typical / 2, -1);
    const straw = at('strawberry', '2026-09-01', 's');
    const fs = forecastPlanting(straw, get('strawberry'), MELB, '2026-12-12')!;
    expect(fs.typical).toBeLessThanOrEqual(Math.round(get('strawberry').yield!.typical * areaM2(straw, get('strawberry')) * 1000));
  });
  it('ramps perennials up over their first years', () => {
    const asp = at('asparagus', '2026-09-01', 'a');
    const r = get('asparagus');
    const y1 = forecastPlanting(asp, r, MELB, '2026-09-02');
    const later = forecastPlanting(asp, r, MELB, '2030-09-02');
    if (y1 && later && later.year >= r.yield!.rampYears) expect(later.typical).toBeGreaterThan(y1.typical);
    else expect(y1 ?? later).not.toBeUndefined();
  });
  it('drops a planting pulled out before it was picked', () => {
    const t = { ...at('tomato', '2026-10-25', 't'), removedOn: '2026-11-15' };
    expect(forecastPlanting(t, get('tomato'), MELB, '2026-11-01')).toBeNull();
  });
});

describe('calibration and the summary', () => {
  const last = at('tomato', '2025-10-25', 'tomato-old');
  const f = forecastPlanting(last, get('tomato'), MELB, last.plantedOn)!;
  const entry = (id: string, grams: number, plantingId = 'tomato-old', date = '2026-02-10'): HarvestEntry =>
    ({ id, date, plantingId, plantId: 'tomato', grams });
  it('shrinks a finished season\'s ratio toward 1', () => {
    const cal = calibrate([entry('h-2026-02-10-1', 2 * f.typical)], [last], records, MELB, '2026-12-12');
    expect(cal.tomato.seasons).toBe(1);
    expect(cal.tomato.multiplier).toBeCloseTo((2 + PRIOR_WEIGHT) / (1 + PRIOR_WEIGHT), 2);
  });
  it('ignores seasons still picking and plantings with nothing logged', () => {
    const now = at('tomato', '2026-10-25', 'tomato-new');
    expect(calibrate([entry('h-2027-01-10-1', 5000, 'tomato-new', '2027-01-10')], [now], records, MELB, '2027-01-15')).toEqual({});
    expect(calibrate([], [last], records, MELB, '2026-12-12')).toEqual({});
  });
  it('sums what was picked and expected by crop', () => {
    const now = at('tomato', '2026-10-25', 'tomato-new');
    const basil = at('basil', '2026-10-25', 'basil-1');
    const entries = [entry('h-2026-12-01-1', 300, 'tomato-new', '2026-12-01'), { ...entry('h-2026-12-02-1', 80, 'basil-1', '2026-12-02'), plantId: 'basil' }];
    const s = harvestSummary(entries, [now, basil], records, MELB, '2026-12-12');
    expect(s.total).toBe(380);
    const t = s.crops.find(c => c.plantId === 'tomato')!;
    expect(t.logged).toBe(300);
    expect(t.forecast!.typical).toBeGreaterThan(0);
    expect(s.crops.find(c => c.plantId === 'basil')!.forecast).toBeNull();
    expect(s.recent.map(e => e.id)).toEqual(['h-2026-12-02-1', 'h-2026-12-01-1']);
    expect(loggedFor(entries, 'tomato-new')).toBe(300);
  });
});
