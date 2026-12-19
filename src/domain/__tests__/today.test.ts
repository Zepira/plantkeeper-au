import { describe, expect, it } from 'vitest';

import { RECORDS, recordById } from '../../data/catalogue';
import { addDays } from '../dates';
import type { Area, Garden } from '../gardenMap';
import { type Planting, placeAt } from '../plantings';
import {
  type CustomJob, type TaskDoc, TaskDoc as TaskDocSchema, jobsFor, newJobId, skip, snooze, staleStates, taskKey, tasksIn, tick,
  todayList, untick,
} from '../today';
import { climateOf } from './climates';

const get = (id: string) => recordById(id)!;
const records = Object.fromEntries(RECORDS.map(r => [r.id, r]));
const MELB = climateOf('3000');
const bed: Area = { id: 'bed-1', kind: 'bed', name: '', shape: 'rect', widthCm: 120, lengthCm: 240, x: 0, y: 0, rotation: 0 };
const pot: Area = { id: 'pot-1', kind: 'pot', name: 'Lemon pot', shape: 'circle', diameterCm: 50, depthCm: 45, x: 300, y: 0, rotation: 0 };
const garden: Garden = { id: 'g', name: 'G', postcode: '3000', northDeg: 0, areas: { [bed.id]: bed, [pot.id]: pot } };
const tomato = { ...placeAt(get('tomato'), bed, { x: 0, y: 60 }, '2026-10-25', []), id: 'tomato-1', planted: true };
const basil = { ...placeAt(get('basil'), bed, { x: 0, y: -60 }, '2026-10-25', []), id: 'basil-1', planted: true };
const plantings: Planting[] = [tomato, basil];
const docsOf = (list: TaskDoc[]) => Object.fromEntries(list.map(d => [d.id, d]));

describe('jobs', () => {
  it('groups a bed\'s tasks by kind and day, naming the plants and the bed', () => {
    const tasks = tasksIn(garden, plantings, records, MELB, '2026-10-20', '2026-12-31');
    const jobs = jobsFor(garden, tasks, records, {});
    const water = jobs.find(j => j.kind === 'water' && j.plantIds.length === 2)!;
    expect(water.title).toBe('Water tomato and basil in the raised bed');
    expect(water.members).toHaveLength(2);
    expect(water.areaId).toBe('bed-1');
    // One job per area, kind and day.
    const keys = jobs.map(j => `${j.areaId}|${j.kind}|${j.date}`);
    expect(new Set(keys).size).toBe(keys.length);
  });
  it('gives every task a stable key that is a valid document id', () => {
    const tasks = tasksIn(garden, plantings, records, MELB, '2026-10-20', '2026-12-31');
    for (const t of tasks) {
      expect(taskKey(t)).toMatch(/^[a-z0-9-]{1,160}$/);
      expect(taskKey(t)).toBe(taskKey({ ...t }));
    }
  });
  it('only falls inside each planting\'s life, and stops when it is pulled out', () => {
    const tasks = tasksIn(garden, [{ ...tomato, removedOn: '2026-12-01' }], records, MELB, '2026-01-01', '2027-12-31');
    expect(tasks.length).toBeGreaterThan(0);
    tasks.forEach(t => {
      expect(t.date >= '2026-09-01').toBe(true); // punnet sowing comes a few weeks before planting
      expect(t.date < '2026-12-01').toBe(true);
    });
  });
});

describe('stored food (knowledge base R44)', () => {
  const onion = { ...placeAt(get('onion'), bed, { x: 0, y: 0 }, '2026-06-01', []), id: 'onion-1', planted: true };
  it('cures onions when the picking ends, then looks over the store every few weeks while they keep', () => {
    const tasks = tasksIn(garden, [onion], records, MELB, '2026-06-01', '2028-06-01');
    const cure = tasks.filter(t => t.kind === 'cure');
    const checks = tasks.filter(t => t.kind === 'check the store');
    const last = tasks.filter(t => t.kind === 'last pick' || t.kind === 'first pick').map(t => t.date).sort().pop()!;
    expect(cure.map(t => t.date)).toContain(last);
    expect(cure[0].howTo).toMatch(/14 days/);
    expect(checks.length).toBeGreaterThan(1);
    // Every three weeks after curing, never past how long onions keep (20 weeks at best).
    const fromCure = checks.filter(t => t.date > last).map(t => (Date.parse(t.date) - Date.parse(last)) / 86400000);
    expect(fromCure[0]).toBe(14 + 21);
    expect(Math.max(...fromCure)).toBeLessThan(20 * 7);
    expect(checks[0].howTo).toMatch(/onions and potatoes in different places/);
  });
  it('keeps the store jobs after the crop is pulled out, and names no bed', () => {
    const all = tasksIn(garden, [onion], records, MELB, '2026-06-01', '2028-06-01');
    const last = all.filter(t => t.kind === 'cure')[0].date;
    const pulled = tasksIn(garden, [{ ...onion, removedOn: last }], records, MELB, '2026-06-01', '2028-06-01');
    expect(pulled.some(t => t.kind === 'check the store')).toBe(true);
    expect(pulled.some(t => t.kind === 'water' && t.date >= last)).toBe(false);
    const job = jobsFor(garden, pulled, records, {}).find(j => j.kind === 'check the store')!;
    expect(job.title).toBe('Look over the stored onion');
  });
  it('gives no store jobs to food kept in the fridge or eaten fresh', () => {
    const tasks = tasksIn(garden, plantings, records, MELB, '2026-10-20', '2027-12-31');
    expect(tasks.some(t => t.kind === 'cure' || t.kind === 'check the store')).toBe(false);
  });
});

describe('the Today list', () => {
  const today = '2026-11-20';
  it('splits jobs into overdue, today, this week and later, with nothing older than 14 days', () => {
    const t = todayList({ garden, plantings, records, climate: MELB, docs: {}, today });
    expect(t.today.length + t.week.length + t.later.length).toBeGreaterThan(0);
    t.overdue.forEach(j => { expect(j.showOn < today).toBe(true); expect(j.showOn >= addDays(today, -14)).toBe(true); });
    t.today.forEach(j => expect(j.showOn).toBe(today));
    t.week.forEach(j => { expect(j.showOn > today).toBe(true); expect(j.showOn <= addDays(today, 7)).toBe(true); });
  });
  it('ticking a job moves it to done, and undo brings it back', () => {
    const t = todayList({ garden, plantings, records, climate: MELB, docs: {}, today });
    const job = [...t.overdue, ...t.today, ...t.week][0];
    const docs = docsOf(tick(job, today, {}));
    const after = todayList({ garden, plantings, records, climate: MELB, docs, today });
    expect([...after.overdue, ...after.today, ...after.week].some(j => j.key === job.key)).toBe(false);
    expect(after.doneToday.map(j => j.key)).toContain(job.key);
    expect(after.doneThisWeek).toBeGreaterThanOrEqual(1);
    const back = todayList({ garden, plantings, records, climate: MELB, docs: docsOf(untick(job, docs)), today });
    expect([...back.overdue, ...back.today, ...back.week].some(j => j.key === job.key)).toBe(true);
  });
  it('snoozing moves it to the day chosen', () => {
    const t = todayList({ garden, plantings, records, climate: MELB, docs: {}, today });
    const job = [...t.overdue, ...t.today][0] ?? t.week[0];
    const docs = docsOf(snooze(job, today, 'next week', {}));
    const after = todayList({ garden, plantings, records, climate: MELB, docs, today });
    const moved = [...after.week, ...after.later].find(j => j.key === job.key)!;
    expect(moved.showOn).toBe(addDays(today, 7));
  });
  it('skips optional jobs', () => {
    const job = { members: ['t-x--water--2026-11-20'] } as never;
    expect(skip(job, {})[0]).toMatchObject({ skipped: true, custom: false });
  });
  it('lists what is ready to pick', () => {
    const t = todayList({ garden, plantings, records, climate: MELB, docs: {}, today: '2027-01-20' });
    expect(t.ready.map(r => r.plantId)).toContain('basil');
  });
  it('copes with old ticks for tasks that no longer exist', () => {
    const docs = docsOf([{ custom: false, id: 't-gone-1--water--2026-11-19', doneOn: '2026-11-19' }]);
    expect(() => todayList({ garden, plantings, records, climate: MELB, docs, today })).not.toThrow();
  });
});

describe('your own jobs', () => {
  const today = '2026-11-20';
  const own: CustomJob = { custom: true, id: newJobId([]), title: 'Fix the tap', due: today, areaId: 'bed-1' };
  it('shows on its day, in its bed', () => {
    const t = todayList({ garden, plantings: [], records, climate: MELB, docs: docsOf([own]), today });
    expect(t.today[0]).toMatchObject({ title: 'Fix the tap', custom: true, areaName: 'Raised bed' });
  });
  it('a repeating job moves on to its next day when ticked', () => {
    const weekly = { ...own, repeat: 'weekly' as const, due: '2026-11-06' };
    const [next] = tick(todayList({ garden, plantings: [], records, climate: MELB, docs: docsOf([weekly]), today }).overdue[0], today, docsOf([weekly]));
    expect(next).toMatchObject({ due: '2026-11-27' });
  });
  it('validates the stored documents', () => {
    expect(TaskDocSchema.safeParse(own).success).toBe(true);
    expect(TaskDocSchema.safeParse({ ...own, title: '' }).success).toBe(false);
    expect(TaskDocSchema.safeParse({ custom: false, id: 'T X' }).success).toBe(false);
  });
  it('numbers new jobs', () => {
    expect(newJobId(['c-1', 'c-2'])).toBe('c-3');
  });
});

describe('tidying', () => {
  it('finds tick states older than 60 days, and keeps custom jobs', () => {
    const docs = docsOf([
      { custom: false, id: 't-a-1--water--2026-08-01', doneOn: '2026-08-01' },
      { custom: false, id: 't-a-1--water--2026-11-01', doneOn: '2026-11-01' },
      { custom: true, id: 'c-1', title: 'Old', due: '2026-01-01' },
    ]);
    expect(staleStates(docs, '2026-11-20')).toEqual(['t-a-1--water--2026-08-01']);
  });
});

describe('jobs only for what is in the garden, or a confirmed plan (ADR 0013)', () => {
  const planned: Planting = { ...tomato, id: 'tomato-9', planted: undefined };
  const kinds = (g: Garden, list: Planting[]) => new Set(tasksIn(g, list, records, MELB, '2026-08-01', '2027-03-31').map(t => t.kind));
  it('a planned planting gives no jobs until the plan is confirmed', () => {
    expect(kinds(garden, [planned]).size).toBe(0);
  });
  it('once confirmed, only its sowing and planting jobs', () => {
    const k = kinds({ ...garden, confirmedOn: '2026-08-01' }, [planned]);
    expect(k.has('plant out')).toBe(true);
    expect([...k].every(x => x === 'sow' || x === 'plant out')).toBe(true);
  });
  it('once ticked planted, its care and picking, and no more sowing or planting', () => {
    const k = kinds(garden, [{ ...planned, planted: true }]);
    expect(k.has('water')).toBe(true);
    expect(k.has('first pick')).toBe(true);
    expect(k.has('sow') || k.has('plant out')).toBe(false);
  });
  it('nothing planned is ready to pick', () => {
    const list = todayList({ garden, plantings: [planned], records, climate: MELB, docs: {}, today: '2027-02-15' });
    expect(list.ready).toEqual([]);
  });
});
