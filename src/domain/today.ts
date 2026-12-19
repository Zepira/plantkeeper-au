import { z } from 'zod';

import { type CareTask, STORE_KINDS, type TaskKind, careTasksFor, lifeOf, taskTitle } from './care';
import { type ISODate, addDays, isDate, toDay } from './dates';
import { type Area, type Garden, KIND_WORD } from './gardenMap';
import { potOf } from './nextCrop';
import type { Planting } from './plantings';
import type { CatalogueRecord } from './schema';
import type { Climate } from './types';

/*
 * Today (M3, PLAN §3): a garden's plantings turned into jobs. Pure.
 *
 * care.ts gives each planting its dated tasks (sow, plant out, pick, pull out, and the plant's care rules). Raw, a
 * bed would list "water tomato", "water basil", "water lettuce" every few days, so tasks are grouped into jobs:
 * one per area, kind and day ("Water the raised bed: tomato, basil and lettuce").
 *
 * Each task has a stable key (planting, kind, date), and a tick or snooze is stored against the keys, so a job keeps
 * its state even when the plants in the group change. Overdue jobs show for 14 days and then quietly drop off: the
 * list never piles up into guilt.
 */

export const OVERDUE_DAYS = 14;
/** The longest window a job can have is a season (about 13 weeks). */
const WINDOW_LOOKBACK_DAYS = 100;
export const AHEAD_DAYS = 28;
export const KEEP_STATE_DAYS = 60;

/* ---------- Stored state (users/{uid}/gardens/{gardenId}/tasks/{id}) ---------- */

const DATE = z.string().refine(isDate, 'a date');
const TASK_ID = /^[a-z0-9-]{1,160}$/;
export const Repeat = z.enum(['weekly', 'fortnightly']);
export const TaskDoc = z.discriminatedUnion('custom', [
  // A tick, snooze or skip on one generated task.
  z.object({
    custom: z.literal(false), id: z.string().regex(TASK_ID),
    doneOn: DATE.optional(), snoozedTo: DATE.optional(), skipped: z.boolean().optional(),
  }),
  // A job of the person's own: "Fix the tap".
  z.object({
    custom: z.literal(true), id: z.string().regex(TASK_ID),
    title: z.string().min(1).max(120), due: DATE, areaId: z.string().max(40).optional(), plantingId: z.string().max(60).optional(),
    repeat: Repeat.optional(), doneOn: DATE.optional(), snoozedTo: DATE.optional(),
  }),
]);
export type TaskDoc = z.infer<typeof TaskDoc>;
export type TaskState = Extract<TaskDoc, { custom: false }>;
export type CustomJob = Extract<TaskDoc, { custom: true }>;

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
/** A task's stable key, also its document id: t-<planting>--<kind>--<date>. */
export const taskKey = (t: Pick<CareTask, 'plantingId' | 'kind' | 'date'>) => `t-${t.plantingId}--${slug(t.kind)}--${t.date}`;
const dateOfKey = (key: string) => key.slice(-10);

/* ---------- Jobs ---------- */

export interface Job {
  /** The group's key (area, kind, day), or the custom job's id. */
  key: string;
  /** The day it falls (custom: its due day). */
  date: ISODate;
  /** The day it shows: the snoozed day if later. */
  showOn: ISODate;
  kind: TaskKind | 'own';
  title: string;
  areaId?: string;
  areaName?: string;
  /** Plants in the job, and their plantings. */
  plantIds: string[];
  plantingIds: string[];
  /** The task keys behind it (custom: its own id). */
  members: string[];
  /** How, per plant where they differ. */
  howTo: { plantId?: string; text: string }[];
  why: string;
  skill: 'easy' | 'moderate';
  optional: boolean;
  status: 'open' | 'done' | 'skipped';
  doneOn?: ISODate;
  /** The last day it can still be done, when it has a window (a part of a season): it stays on Home until then. */
  until?: ISODate;
  custom: boolean;
  repeat?: z.infer<typeof Repeat>;
}

const andList = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
const areaWord = (a: Area) => (a.name ? a.name : `the ${KIND_WORD[a.kind].toLowerCase()}`);
/** Where a planting is: a drawn area, or a place with no drawing (G4). */
type Spot = { id: string; word: string; name: string; pot: ReturnType<typeof potOf> };
function spotOf(garden: Garden, id: string): Spot | undefined {
  const a = garden.areas[id];
  if (a) return { id, word: areaWord(a), name: a.name || KIND_WORD[a.kind], pot: potOf(a) };
  const p = garden.places?.[id];
  return p ? { id, word: p.name, name: p.name, pot: null } : undefined;
}

/** Each planting's tasks from `from` to `to`, for the care engine, as tasks with their area. */
/** The jobs that get a plant into the garden. */
export const START_KINDS: readonly TaskKind[] = ['sow', 'plant out'];

/**
 * Which of a planting's jobs to show (ADR 0013): once it's ticked planted, everything after it went in; while it's
 * only planned, just its sowing and planting jobs, and only once the plan is confirmed; before that, nothing.
 */
export function showsJob(p: Planting, kind: TaskKind, confirmed: boolean): boolean {
  if (p.planted) return !START_KINDS.includes(kind);
  return confirmed && START_KINDS.includes(kind);
}

export function tasksIn(garden: Garden, plantings: Planting[], records: Record<string, CatalogueRecord>, climate: Climate, from: ISODate, to: ISODate): (CareTask & { areaId: string })[] {
  const out: (CareTask & { areaId: string })[] = [];
  const confirmed = !!garden.confirmedOn;
  for (const p of plantings) {
    const r = records[p.plantId], a = spotOf(garden, p.areaId);
    if (!r || !a || (!p.planted && !confirmed)) continue;
    const tasks = careTasksFor({ id: p.id, plantId: p.plantId, method: p.method, plantedOn: p.plantedOn, sownOn: p.sownOn, pot: a.pot, heightCm: p.heightCm }, r, climate, from, to);
    // Pulled out early: nothing after that day, except looking after what's in the store.
    for (const t of tasks) {
      const stored = (STORE_KINDS as readonly string[]).includes(t.kind);
      if (showsJob(p, t.kind, confirmed) && (stored || !p.removedOn || toDay(t.date) < toDay(p.removedOn))) out.push({ ...t, areaId: a.id });
    }
  }
  return out;
}

/** Group a garden's tasks into jobs (area, kind, day) and apply their stored state. */
export function jobsFor(garden: Garden, tasks: (CareTask & { areaId: string })[], records: Record<string, CatalogueRecord>, states: Record<string, TaskState>): Job[] {
  const groups = new Map<string, (CareTask & { areaId: string })[]>();
  for (const t of tasks) {
    const k = `g-${t.areaId}--${slug(t.kind)}--${t.date}`;
    groups.set(k, [...(groups.get(k) ?? []), t]);
  }
  const jobs: Job[] = [];
  for (const [key, list] of groups) {
    const a = spotOf(garden, list[0].areaId);
    const plantIds = [...new Set(list.map(t => t.plantId))];
    const names = plantIds.map(id => records[id]?.identity.names.au.toLowerCase() ?? id);
    const members = list.map(taskKey);
    const st = members.map(m => states[m]).filter(Boolean) as TaskState[];
    const done = st.length === members.length && st.every(s => s.doneOn || s.skipped);
    const skipped = done && st.every(s => s.skipped);
    const snoozed = st.map(s => s.snoozedTo).filter(Boolean).sort().pop();
    const howTo = [...new Map(list.map(t => [t.howTo, { plantId: plantIds.length > 1 ? t.plantId : undefined, text: t.howTo }])).values()];
    const until = list.map(t => t.until).filter((u): u is ISODate => !!u).sort().pop();
    jobs.push({
      ...(until ? { until } : {}),
      key, date: list[0].date, showOn: snoozed && snoozed > list[0].date ? snoozed : list[0].date, kind: list[0].kind,
      // Stored food isn't in a bed any more: no "in the raised bed".
      title: taskTitle(list[0].kind, andList(names)) + (a && !(STORE_KINDS as readonly string[]).includes(list[0].kind) ? ` in ${a.word}` : ''),
      areaId: a?.id, areaName: a?.name, plantIds, plantingIds: [...new Set(list.map(t => t.plantingId))], members, howTo,
      why: list[0].why, skill: list.some(t => t.skill === 'moderate') ? 'moderate' : 'easy', optional: list.every(t => t.optional),
      status: skipped ? 'skipped' : done ? 'done' : 'open', doneOn: st.map(s => s.doneOn).filter(Boolean).sort().pop(), custom: false,
    });
  }
  return jobs.sort((x, y) => toDay(x.showOn) - toDay(y.showOn) || x.title.localeCompare(y.title));
}

/** A custom job as a Job. */
export function customJob(c: CustomJob, garden: Garden): Job {
  const a = c.areaId ? garden.areas[c.areaId] : undefined;
  return {
    key: c.id, date: c.due, showOn: c.snoozedTo && c.snoozedTo > c.due ? c.snoozedTo : c.due, kind: 'own', title: c.title,
    areaId: a?.id, areaName: a ? (a.name || KIND_WORD[a.kind]) : undefined, plantIds: [], plantingIds: c.plantingId ? [c.plantingId] : [], members: [c.id],
    howTo: [], why: '', skill: 'easy', optional: false, status: c.doneOn ? 'done' : 'open', doneOn: c.doneOn, custom: true, repeat: c.repeat,
  };
}

/* ---------- Ticking, snoozing, skipping ---------- */

/** The state docs to write when a job is ticked (a repeating custom job moves to its next due day instead). */
export function tick(job: Job, today: ISODate, docs: Record<string, TaskDoc>): TaskDoc[] {
  if (job.custom) {
    const c = docs[job.key] as CustomJob;
    if (c.repeat) {
      const step = c.repeat === 'weekly' ? 7 : 14;
      let due = addDays(c.due, step);
      while (toDay(due) <= toDay(today)) due = addDays(due, step);
      const { snoozedTo: _s, ...rest } = c;
      return [{ ...rest, due }];
    }
    return [{ ...c, doneOn: today }];
  }
  return job.members.map(id => ({ custom: false as const, id, doneOn: today }));
}

/** Undo a tick: back to open (a repeating custom job keeps its new due day). */
export function untick(job: Job, docs: Record<string, TaskDoc>): TaskDoc[] {
  if (job.custom) {
    const { doneOn: _d, ...rest } = docs[job.key] as CustomJob;
    return [rest];
  }
  return job.members.map(id => ({ custom: false as const, id }));
}

export type SnoozeFor = 'tomorrow' | '3 days' | 'next week';
export function snooze(job: Job, today: ISODate, how: SnoozeFor, docs: Record<string, TaskDoc>): TaskDoc[] {
  const to = addDays(today, how === 'tomorrow' ? 1 : how === '3 days' ? 3 : 7);
  if (job.custom) return [{ ...(docs[job.key] as CustomJob), snoozedTo: to }];
  return job.members.map(id => ({ ...((docs[id] as TaskState | undefined) ?? { custom: false as const, id }), snoozedTo: to }));
}

/** Skip an optional job. */
export function skip(job: Job, docs: Record<string, TaskDoc>): TaskDoc[] {
  return job.members.map(id => ({ ...((docs[id] as TaskState | undefined) ?? { custom: false as const, id }), skipped: true }));
}

/** State docs for tasks more than 60 days old (to delete). Custom jobs are kept until they're deleted. */
export function staleStates(docs: Record<string, TaskDoc>, today: ISODate): string[] {
  const cutoff = toDay(today) - KEEP_STATE_DAYS;
  return Object.values(docs).filter(d => !d.custom && isDate(dateOfKey(d.id)) && toDay(dateOfKey(d.id)) < cutoff).map(d => d.id);
}

/* ---------- The Today list ---------- */

export interface ReadyToPick { plantingId: string; plantId: string; areaId: string; until: ISODate }

export interface Today {
  overdue: Job[];
  today: Job[];
  week: Job[];
  later: Job[];
  /** Ticked today, shown greyed with an undo. */
  doneToday: Job[];
  /** Jobs ticked in the 7 days to today. */
  doneThisWeek: number;
  ready: ReadyToPick[];
}

export interface TodayInput {
  garden: Garden;
  plantings: Planting[];
  records: Record<string, CatalogueRecord>;
  climate: Climate;
  docs: Record<string, TaskDoc>;
  today: ISODate;
}

export function todayList(input: TodayInput): Today {
  const { garden, plantings, records, climate, docs, today } = input;
  const from = addDays(today, -OVERDUE_DAYS), to = addDays(today, AHEAD_DAYS);
  // Jobs with a window (a part of a season) stay until it closes, so look back far enough for a whole season.
  const t0 = toDay(today), f0 = toDay(from);
  const stillOpen = (date: ISODate, until?: ISODate) => toDay(date) >= f0 || (!!until && toDay(until) >= t0);
  const tasks = tasksIn(garden, plantings, records, climate, addDays(today, -WINDOW_LOOKBACK_DAYS), to).filter(x => stillOpen(x.date, x.until));
  const added = Object.fromEntries(plantings.filter(p => p.addedOn).map(p => [p.id, toDay(p.addedOn!)]));
  const states = Object.fromEntries(Object.values(docs).filter((d): d is TaskState => !d.custom).map(d => [d.id, d]));
  const jobs = [
    ...jobsFor(garden, tasks, records, states),
    ...Object.values(docs).filter((d): d is CustomJob => d.custom).map(c => customJob(c, garden)),
  ].sort((x, y) => toDay(x.showOn) - toDay(y.showOn) || x.title.localeCompare(y.title));
  const t = toDay(today);
  const open = jobs.filter(j => j.status === 'open');
  const day = (j: Job) => toDay(j.showOn);
  const ready: ReadyToPick[] = [];
  for (const p of plantings) {
    const r = records[p.plantId];
    // Only what's actually in the ground can be ready to pick.
    if (!r || !p.planted || (p.removedOn && toDay(p.removedOn) <= t)) continue;
    const life = lifeOf({ id: p.id, plantId: p.plantId, method: p.method, plantedOn: p.plantedOn, sownOn: p.sownOn }, r, climate, to);
    const now = life.picks.find(k => toDay(k.first) <= t && t <= toDay(k.last));
    if (now) ready.push({ plantingId: p.id, plantId: p.plantId, areaId: p.areaId, until: now.last });
  }
  return {
    // A job whose window closed before a plant was added isn't one they missed.
    overdue: open.filter(j => day(j) < t && stillOpen(j.showOn, j.until)
      && !(j.plantingIds.length && j.plantingIds.every(id => added[id] !== undefined && toDay(j.until ?? j.showOn) < added[id]))),
    today: open.filter(j => day(j) === t),
    week: open.filter(j => day(j) > t && day(j) <= t + 7),
    later: open.filter(j => day(j) > t + 7 && day(j) <= toDay(to)),
    doneToday: jobs.filter(j => j.status === 'done' && j.doneOn === today),
    doneThisWeek: jobs.filter(j => j.status === 'done' && j.doneOn && toDay(j.doneOn) > t - 7).length,
    ready,
  };
}

/** A new custom job's id. */
export function newJobId(taken: string[]): string {
  for (let n = 1; ; n += 1) if (!taken.includes(`c-${n}`)) return `c-${n}`;
}
