import { describe, expect, it } from 'vitest';

import { ALL_RECORDS } from '../../data/catalogue';
import { GENERAL_CARE } from '../../data/generalCare';
import { addDays, daysBetween } from '../dates';
import { type Garden, Garden as GardenSchema } from '../gardenMap';
import { makeGeneralPlant } from '../generalCare';
import { addPlace, addPlant, ageWords, agesFor, myPlants, placesOf, plantedOnFor } from '../myPlants';
import { Planting } from '../plantings';
import type { CatalogueRecord } from '../schema';
import { tasksIn, todayList } from '../today';
import { COOL } from './fixtures';

const TODAY = '2026-12-19';
const byId = (id: string) => ALL_RECORDS.find(r => r.id === id)!;
const bed = { id: 'bed-1', kind: 'bed' as const, name: 'Veg bed', shape: 'rect' as const, widthCm: 240, lengthCm: 120, x: 0, y: 0, rotation: 0 };
const base: Garden = { id: 'g', name: 'Home', postcode: '3000', northDeg: 0, areas: { [bed.id]: bed } };
const recordsOf = (...rs: CatalogueRecord[]) => Object.fromEntries(rs.map(r => [r.id, r]));

describe('my plants (G4)', () => {
  it('adds a place with no drawing, and the garden still parses', () => {
    const { garden, place } = addPlace(base, 'Front bed');
    expect(place.id).toBe('place-2');
    expect(GardenSchema.parse(garden).places?.[place.id].name).toBe('Front bed');
    expect(placesOf(garden).map(w => [w.name, w.drawn])).toEqual([['Front bed', false], ['Veg bed', true]]);
    expect(Object.keys(garden.areas)).toEqual(['bed-1']);
  });

  it('asks only the ages that mean something for a plant', () => {
    expect(agesFor(byId('hydrangea'))).toEqual(['new', 'young', 'established']);
    expect(agesFor(byId('carnation'))).toEqual(['new', 'established']);
    expect(agesFor(byId('tomato'))).toEqual(['new']);
  });

  it('sets plantedOn back by a rough age', () => {
    expect(plantedOnFor('new', byId('hydrangea'), TODAY)).toBe(TODAY);
    expect(daysBetween(plantedOnFor('young', byId('hydrangea'), TODAY), TODAY)).toBe(730);
    expect(daysBetween(plantedOnFor('established', byId('hydrangea'), TODAY), TODAY)).toBe(1095);
    expect(plantedOnFor('established', byId('tomato'), TODAY)).toBe(TODAY);
  });

  it('adds a plant they already have, in the ground, as a valid planting', () => {
    const p = addPlant({ record: byId('hydrangea'), whereId: 'place-1', age: 'established', count: 2, heightCm: 30, today: TODAY, taken: [] });
    expect(Planting.parse(p)).toMatchObject({ areaId: 'place-1', planted: true, about: true, count: 2, heightCm: 30 });
    expect(ageWords(p, TODAY)).toBe('About 3 years old');
    expect(ageWords(addPlant({ record: byId('hydrangea'), whereId: 'place-1', age: 'new', today: TODAY, taken: [] }), TODAY)).toBe('Planted this year');
  });

  const setUp = () => {
    const { garden, place } = addPlace(base, 'Front bed');
    const records = recordsOf(byId('hydrangea'), byId('carnation'), byId('lilium'), byId('tomato'));
    const taken: string[] = [];
    const plantings = ['hydrangea', 'carnation', 'lilium'].map(id => {
      const p = addPlant({ record: byId(id), whereId: place.id, age: 'established', today: TODAY, taken });
      taken.push(p.id);
      return p;
    });
    return { garden, place, records, plantings };
  };

  it('lists plants by place, with care at a glance and the next job', () => {
    const { garden, records, plantings } = setUp();
    const list = myPlants({ garden, plantings, records, climate: COOL, today: TODAY });
    expect(list).toHaveLength(1);
    expect(list[0].where.name).toBe('Front bed');
    expect(list[0].plants.map(p => p.name)).toEqual(['Carnation', 'Hydrangea', 'Lilium']);
    const h = list[0].plants.find(p => p.record.id === 'hydrangea')!;
    expect(h.glance.find(g => g.question === 'prune')?.answer).toBe('yes');
    expect(h.next).not.toBeNull();
    expect(['water', 'feed']).not.toContain(h.next!.kind);
    expect(h.general).toBe(false);
    expect(h.verified).toBe(false);
  });

  it('gives an established plant this year\'s jobs straight away, and again next year', () => {
    const { garden, records, plantings } = setUp();
    const hydrangea = plantings[0];
    const year = tasksIn(garden, [hydrangea], records, COOL, TODAY, addDays(TODAY, 365)).filter(t => t.kind === 'prune');
    const two = tasksIn(garden, [hydrangea], records, COOL, TODAY, addDays(TODAY, 730)).filter(t => t.kind === 'prune');
    expect(year).toHaveLength(1);
    expect(two).toHaveLength(2);
    expect(year[0].areaId).toBe('place-2');
  });

  it('puts a place\'s jobs on Today, named by the place', () => {
    const { garden, records, plantings } = setUp();
    const t = todayList({ garden, plantings, records, climate: COOL, docs: {}, today: TODAY });
    const all = [...t.overdue, ...t.today, ...t.week, ...t.later];
    expect(all.length).toBeGreaterThan(0);
    expect(all.some(j => j.title.endsWith('in Front bed') && j.areaName === 'Front bed')).toBe(true);
  });

  it('waits on a size gate until the plant is tall enough', () => {
    const { garden, place } = setUp();
    const h = byId('hydrangea');
    const gated = { ...h, care: h.care.map(c => (c.kind === 'take cuttings' ? { ...c, ready: { minHeightCm: 40, note: 'Wait until it is 40 cm tall.' } } : c)) } as CatalogueRecord;
    const small = addPlant({ record: gated, whereId: place.id, age: 'young', heightCm: 20, today: TODAY, taken: [] });
    const cuttings = (heightCm: number) => tasksIn(garden, [{ ...small, heightCm }], recordsOf(gated), COOL, TODAY, addDays(TODAY, 365)).filter(t => t.kind === 'take cuttings');
    expect(cuttings(80).length).toBeGreaterThan(0);
    expect(cuttings(20)).toHaveLength(0);
  });

  it('shows a plant cared for by its kind as general', () => {
    const shrubs = GENERAL_CARE.find(g => g.kind === 'shrub')!;
    const own = makeGeneralPlant({ name: 'Mystery shrub', kind: 'shrub' }, shrubs, [], TODAY);
    const { garden, place } = setUp();
    const p = addPlant({ record: own, whereId: place.id, age: 'established', today: TODAY, taken: [] });
    const list = myPlants({ garden, plantings: [p], records: recordsOf(own), climate: COOL, today: TODAY });
    expect(list[0].plants[0].general).toBe(true);
    expect(list[0].plants[0].glance.find(g => g.question === 'prune')?.answer).toBe('yes');
  });

  it('leaves out what was pulled out and what isn\'t planted yet', () => {
    const { garden, records, plantings } = setUp();
    const gone = { ...plantings[0], removedOn: TODAY };
    const planned = { ...plantings[1], planted: false };
    const list = myPlants({ garden, plantings: [gone, planned, plantings[2]], records, climate: COOL, today: TODAY });
    expect(list[0].plants.map(p => p.record.id)).toEqual(['lilium']);
  });
});

describe('my garden next jobs (G5)', () => {
  it("shows a window that opened in the last few weeks as now, not next year's", () => {
    const h = byId('hydrangea');
    const { garden, place } = addPlace(base, 'Front bed');
    const p = addPlant({ record: h, whereId: place.id, age: 'young', count: 1, heightCm: 20, today: TODAY, taken: [] });
    const [mine] = myPlants({ garden, plantings: [p], records: recordsOf(h), climate: COOL, today: TODAY });
    const cut = mine.plants[0].glance.find(g => g.question === 'cuttings');
    expect(cut?.now).toBe(true);
    expect(mine.plants[0].next?.kind).toBe('take cuttings');
    expect(mine.plants[0].next!.date < TODAY).toBe(true);
  });

  it('keeps a job with a window on Home until the window closes, even for a plant added today', () => {
    const h = byId('hydrangea');
    const { garden, place } = addPlace(base, 'Front bed');
    const p = addPlant({ record: h, whereId: place.id, age: 'young', count: 1, heightCm: 20, today: TODAY, taken: [] });
    const list = todayList({ garden, plantings: [p], records: recordsOf(h), climate: COOL, docs: {}, today: TODAY });
    const cut = list.overdue.find(j => j.kind === 'take cuttings');
    expect(cut, 'cuttings still in season').toBeDefined();
    expect(cut!.until! >= TODAY).toBe(true);
    expect(daysBetween(cut!.date, TODAY)).toBeGreaterThan(14);
    // Once the window has closed it drops off.
    const later = todayList({ garden, plantings: [p], records: recordsOf(h), climate: COOL, docs: {}, today: addDays(cut!.until!, 15) });
    expect(later.overdue.some(j => j.kind === 'take cuttings' && j.date === cut!.date)).toBe(false);
  });

  it("doesn't list jobs from before a plant was added as missed", () => {
    const h = byId('hydrangea');
    const { garden, place } = addPlace(base, 'Front bed');
    const p = addPlant({ record: h, whereId: place.id, age: 'established', count: 1, today: TODAY, taken: [] });
    expect(p.addedOn).toBe(TODAY);
    const list = todayList({ garden, plantings: [p], records: recordsOf(h), climate: COOL, docs: {}, today: TODAY });
    // Only jobs still in season stay; nothing from a single day before it was added.
    expect(list.overdue.every(j => j.until && j.until >= TODAY)).toBe(true);
    const before = todayList({ garden, plantings: [{ ...p, addedOn: undefined }], records: recordsOf(h), climate: COOL, docs: {}, today: TODAY });
    expect(before.overdue.length).toBeGreaterThan(0);
  });
});

describe('postcodes and weeds', () => {
  it('finds the state from a postcode', async () => {
    const { stateOfPostcode } = await import('../catalogue');
    expect(['2000', '2600', '3175', '4000', '5000', '6000', '7000', '0800', '', 'abcd'].map(stateOfPostcode))
      .toEqual(['NSW', 'ACT', 'VIC', 'QLD', 'SA', 'WA', 'TAS', 'NT', null, null]);
  });
  it('says where a plant is a weed', async () => {
    const { weedIn } = await import('../catalogue');
    expect(weedIn(byId('arum-lily'), 'WA')).toBe('declared');
    expect(weedIn(byId('arum-lily'), 'VIC')).toBe('environmental');
    expect(weedIn(byId('arum-lily'), 'QLD')).toBeNull();
    expect(weedIn(byId('hydrangea'), 'WA')).toBeNull();
  });
});
