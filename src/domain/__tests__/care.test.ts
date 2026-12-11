import { describe, expect, it } from 'vitest';

import { type Planting, careTasksFor, lifeOf } from '../care';
import { dateOfWeek, toDay, weekOf } from '../dates';
import { PlantRecord } from '../schema';
import { inSpan, seasonAt, seasonsOf } from '../seasons';
import { ASPARAGUS, COOL, LEMON, TOMATO, TOMATO_IN, TROPIC } from './fixtures';

const kinds = (ts: { kind: string }[]) => ts.map(t => t.kind);
const monthOf = (d: string) => Number(d.slice(5, 7));

describe('seasons from the climate', () => {
  it('puts winter around the coldest weeks in the south', () => {
    const s = seasonsOf(COOL);
    expect(inSpan(s.winter!, weekOf('2026-07-15'))).toBe(true);
    expect(inSpan(s.summer!, weekOf('2026-01-20'))).toBe(true);
    expect(seasonAt(COOL, weekOf('2026-10-15'))).toBe('spring');
    expect(seasonAt(COOL, weekOf('2026-04-15'))).toBe('autumn');
    expect(s.wet).toBeUndefined(); // even rain: no wet season
  });
  it('finds the wet and the dry in the tropics', () => {
    const s = seasonsOf(TROPIC);
    expect(inSpan(s.wet!, weekOf('2026-01-15'))).toBe(true);
    expect(inSpan(s.dry!, weekOf('2026-07-15'))).toBe(true);
  });
});

describe('an annual (tomato) in a cool climate', () => {
  const planting: Planting = { id: 'p1', plantId: 'tomato', method: 'seedling', plantedOn: '2026-10-20' };
  const tasks = careTasksFor(planting, TOMATO, COOL, '2026-10-01', '2027-06-30');

  it('plants out, stakes on the day and pinches out three weeks later', () => {
    expect(tasks[0]).toMatchObject({ date: '2026-10-20', kind: 'plant out' });
    expect(tasks.find(t => t.kind === 'stake or trellis')!.date).toBe('2026-10-20');
    const pinch = tasks.find(t => t.kind === 'pinch out')!;
    expect(pinch.date).toBe('2026-11-10');
    expect(pinch.optional).toBe(true);
  });
  it('has a first pick after daysToFirstPick, feeds every two weeks while picking, then pulls out', () => {
    const first = tasks.find(t => t.kind === 'first pick')!, last = tasks.find(t => t.kind === 'last pick')!;
    expect(first.date).toBe('2027-01-03');
    const feeds = tasks.filter(t => t.kind === 'feed');
    expect(feeds[0].date).toBe(first.date);
    feeds.slice(1).forEach((f, i) => expect(toDay(f.date) - toDay(feeds[i].date)).toBe(14));
    feeds.forEach(f => expect(toDay(f.date)).toBeLessThanOrEqual(toDay(last.date)));
    expect(tasks[tasks.length - 1].kind).toBe('pull out');
  });
  it('titles tasks for beginners and says which year they fall in', () => {
    expect(tasks.find(t => t.kind === 'feed')!.title).toBe('Feed tomato');
    expect(new Set(tasks.map(t => t.year))).toEqual(new Set([1]));
  });
  it('only returns tasks inside the range', () => {
    const some = careTasksFor(planting, TOMATO, COOL, '2026-11-01', '2026-11-30');
    expect(kinds(some)).toEqual(['pinch out']);
  });
  it('starts punnet seed weeksToTransplant before planting out', () => {
    const p = careTasksFor({ ...planting, method: 'punnet seed' }, TOMATO, COOL, '2026-08-01', '2026-12-31');
    expect(p[0]).toMatchObject({ kind: 'sow', date: '2026-09-08' }); // 6 weeks before 20 Oct
  });
});

describe('an annual in the tropics', () => {
  it('stops picking when the muggy wet arrives', () => {
    // Planted out at the start of the dry; a 10-week picking season would run into the build-up.
    const late = { id: 'p', plantId: 'tomato', method: 'seedling' as const, plantedOn: '2026-08-01' };
    const life = lifeOf(late, TOMATO, TROPIC, '2027-03-01');
    const [pick] = life.picks;
    expect(toDay(pick.last) - toDay(pick.first)).toBeLessThan(10 * 7);
  });
  it('lands season rules in the climate\'s own seasons', () => {
    const rec = PlantRecord.parse({ ...TOMATO_IN, care: [{ kind: 'mulch', when: { season: 'dry', part: 'early' }, howTo: 'Mulch.', why: 'Holds water.', skill: 'easy' }] });
    const t = careTasksFor({ id: 'p', plantId: 'tomato', method: 'seedling', plantedOn: '2026-04-01' }, rec, TROPIC, '2026-04-01', '2026-12-31');
    const mulch = t.find(x => x.kind === 'mulch')!;
    expect(inSpan(seasonsOf(TROPIC).dry!, weekOf(mulch.date))).toBe(true);
  });
});

describe('a perennial over three years (asparagus crowns)', () => {
  const planting: Planting = { id: 'a1', plantId: 'asparagus', method: 'crown', plantedOn: '2026-07-15' };
  const tasks = careTasksFor(planting, ASPARAGUS, COOL, '2026-07-01', '2029-07-14');

  it('has no pick in its first two years, then picks every year from year 3', () => {
    const picks = tasks.filter(t => t.kind === 'first pick');
    expect(picks.map(p => p.year)).toEqual([3]);
    expect(tasks.some(t => t.kind === 'pull out')).toBe(false);
  });
  it('cuts back when dormant and mulches in late winter, every year', () => {
    const cut = tasks.filter(t => t.kind === 'cut back'), mulch = tasks.filter(t => t.kind === 'mulch');
    expect(cut.length).toBe(3);
    expect(mulch.length).toBe(3);
    cut.forEach(t => expect([5, 6, 7]).toContain(monthOf(t.date)));
    mulch.forEach(t => expect([7, 8, 9]).toContain(monthOf(t.date)));
  });
  it('never puts a task before it was planted', () => {
    tasks.forEach(t => expect(toDay(t.date)).toBeGreaterThanOrEqual(toDay('2026-07-15')));
  });
});

describe('a fruit tree in a pot (lemon)', () => {
  const planting: Planting = { id: 'l1', plantId: 'lemon', method: 'grafted tree', plantedOn: '2026-09-01', pot: { diameterCm: 50, depthCm: 50 } };
  const tasks = careTasksFor(planting, LEMON, COOL, '2026-09-01', '2030-08-31');

  it('feeds every spring, prunes from year 2 and repots every second spring', () => {
    expect(tasks.filter(t => t.kind === 'feed').length).toBe(4);
    const prunes = tasks.filter(t => t.kind === 'prune');
    expect(prunes.every(p => p.year >= 2)).toBe(true);
    expect(prunes.length).toBe(3);
    const repots = tasks.filter(t => t.kind === 'repot');
    expect(repots.map(r => r.year)).toEqual([3]); // two years after planting; the next is year 5, after the range
  });
  it('doesn\'t repot a tree in the ground', () => {
    const ground = careTasksFor({ ...planting, pot: null }, LEMON, COOL, '2026-09-01', '2030-08-31');
    expect(ground.some(t => t.kind === 'repot')).toBe(false);
  });
  it('adds a repot every 2 years for a potted perennial with no repot rule', () => {
    const t = careTasksFor({ id: 'a', plantId: 'asparagus', method: 'crown', plantedOn: '2026-07-15', pot: { diameterCm: 60, depthCm: 60 } }, ASPARAGUS, COOL, '2026-07-01', '2030-12-31');
    expect(t.filter(x => x.kind === 'repot').length).toBe(2);
  });
});

describe('climate events', () => {
  it('uses the postcode\'s own frost dates and skips frost tasks where frost is rare', () => {
    const rec = PlantRecord.parse({ ...TOMATO_IN, care: [{ kind: 'protect from frost', when: { climate: 'before first frost' }, howTo: 'Cover.', why: 'Frost.', skill: 'easy' }] });
    const p: Planting = { id: 'p', plantId: 'tomato', method: 'seedling', plantedOn: '2026-01-01' };
    const cool = careTasksFor(p, rec, COOL, '2026-01-01', '2026-12-31').filter(t => t.kind === 'protect from frost');
    expect(cool.map(t => t.date)).toEqual([dateOfWeek(2026, (COOL.firstFrost! - 1 - 14) / 7)]);
    expect(careTasksFor(p, rec, TROPIC, '2026-01-01', '2026-12-31').some(t => t.kind === 'protect from frost')).toBe(false);
  });
});
