import { describe, expect, it } from 'vitest';

import { ALL_RECORDS } from '../../data/catalogue';
import { addDays } from '../dates';
import { type Garden } from '../gardenMap';
import { addPlace, addPlant } from '../myPlants';
import { DEFAULT_PREFS, MAX_REMINDERS, hourWords, lastReminderDay, remindersFor } from '../reminders';
import { type Job, type Today, todayList } from '../today';
import { COOL } from './fixtures';

const TODAY = '2026-12-19';
const job = (showOn: string, title: string): Job => ({
  key: `${title}-${showOn}`, date: showOn, showOn, kind: 'deadhead', title, plantIds: [], plantingIds: [], members: [], howTo: [],
  why: '', skill: 'easy', optional: false, status: 'open', custom: false,
});
const list = (p: Partial<Today>): Today => ({ overdue: [], today: [], week: [], later: [], doneToday: [], doneThisWeek: 0, ready: [], ...p });
const on = { ...DEFAULT_PREFS, on: true };

describe('job reminders (G6)', () => {
  it('sends nothing while reminders are off', () => {
    expect(remindersFor(list({ today: [job(TODAY, 'Deadhead lilium')] }), DEFAULT_PREFS, TODAY, 6)).toEqual([]);
  });

  it('makes one reminder per day with jobs, soonest first, at the chosen hour', () => {
    const rs = remindersFor(list({
      today: [job(TODAY, 'Deadhead lilium')],
      week: [job('2026-12-24', 'Water hydrangea'), job('2026-12-21', 'Mulch roses'), job('2026-12-24', 'Prune lemon')],
    }), on, TODAY, 6);
    expect(rs.map(r => [r.day, r.hour, r.title])).toEqual([
      [TODAY, 8, 'A garden job today'], ['2026-12-21', 8, 'A garden job today'], ['2026-12-24', 8, '2 garden jobs today'],
    ]);
    expect(rs[2].body).toBe('Water hydrangea and Prune lemon.');
    expect(new Set(rs.map(r => r.id)).size).toBe(3);
  });

  it("skips today once the hour has passed, and counts what's still to do on today's", () => {
    const l = list({ overdue: [job('2026-12-10', 'Water')], today: [job(TODAY, 'Deadhead lilium')] });
    expect(remindersFor(l, on, TODAY, 9)).toEqual([]);
    expect(remindersFor(l, on, TODAY, 7)[0].body).toBe('Deadhead lilium. Still to do from earlier: 1.');
  });

  it('names three jobs and counts the rest', () => {
    const jobs = ['A', 'B', 'C', 'D', 'E'].map(t => job(TODAY, t));
    expect(remindersFor(list({ today: jobs }), on, TODAY, 0)[0].body).toBe('A, B, C and 2 more.');
  });

  it("stays under iOS's 64 pending notifications", () => {
    const later = Array.from({ length: 90 }, (_, i) => job(addDays(TODAY, i + 1), `Job ${i}`));
    const rs = remindersFor(list({ later }), on, TODAY, 0);
    expect(rs).toHaveLength(MAX_REMINDERS);
    expect(lastReminderDay(rs)).toBe(addDays(TODAY, MAX_REMINDERS));
  });

  it("works from a real garden's job list", () => {
    const h = ALL_RECORDS.find(r => r.id === 'hydrangea')!;
    const base: Garden = { id: 'g', name: 'Home', postcode: '3175', northDeg: 0, areas: {} };
    const { garden, place } = addPlace(base, 'Front bed');
    const p = addPlant({ record: h, whereId: place.id, age: 'young', count: 1, today: TODAY, taken: [] });
    const l = todayList({ garden, plantings: [p], records: { [h.id]: h }, climate: COOL, docs: {}, today: TODAY });
    const rs = remindersFor(l, on, TODAY, 6);
    expect(rs.length).toBeGreaterThan(0);
    expect(rs.every(r => r.day >= TODAY && r.body.length > 0)).toBe(true);
  });

  it('says hours plainly', () => {
    expect([0, 7, 12, 17].map(hourWords)).toEqual(['12 am', '7 am', '12 pm', '5 pm']);
  });
});
