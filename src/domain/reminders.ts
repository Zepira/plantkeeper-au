import type { ISODate } from './dates';
import type { Job, Today } from './today';

/*
 * Job reminders on the phone (G6, ADR 0018): local notifications the phone schedules from its own job list, refreshed
 * each time the app opens or the jobs change. No server. One reminder on each day that has jobs, at the hour the person
 * picked, soonest first. Pure: the native scheduler (src/ui/notify.native.ts) turns these into notifications.
 */

/** iOS keeps 64 pending local notifications per app (studio LEARNINGS L-N6); leave room. */
export const MAX_REMINDERS = 60;

export interface ReminderPrefs {
  on: boolean;
  /** Hour of the day, 0 to 23, local time. */
  hour: number;
}
export const DEFAULT_PREFS: ReminderPrefs = { on: false, hour: 8 };
export const REMINDER_HOURS = [7, 8, 9, 12, 17, 19];

export interface Reminder {
  /** Stable per day, so a refresh replaces rather than adds. */
  id: string;
  day: ISODate;
  hour: number;
  title: string;
  body: string;
}

/** "7 am", "12 pm", "5 pm". */
export function hourWords(h: number): string {
  const n = h % 12 === 0 ? 12 : h % 12;
  return `${n} ${h < 12 ? 'am' : 'pm'}`;
}

const MAX_NAMED = 3;
/** The jobs, by title, the first few named: "Deadhead lilium in Front bed, Water the herbs and 2 more." */
function list(jobs: Job[]): string {
  const named = jobs.slice(0, MAX_NAMED).map(j => j.title);
  const more = jobs.length - named.length;
  if (more > 0) return `${named.join(', ')} and ${more} more.`;
  if (named.length < 2) return `${named.join('')}.`;
  return `${named.slice(0, -1).join(', ')} and ${named[named.length - 1]}.`;
}

/**
 * The reminders to schedule from a job list: one per day with open jobs, from today (if the hour hasn't passed) to the
 * end of the list. Today's also counts what's still to do from earlier days.
 */
export function remindersFor(jobList: Today, prefs: ReminderPrefs, today: ISODate, hourNow: number): Reminder[] {
  if (!prefs.on) return [];
  const byDay = new Map<ISODate, Job[]>();
  for (const j of [...jobList.today, ...jobList.week, ...jobList.later]) {
    if (j.showOn < today) continue;
    byDay.set(j.showOn, [...(byDay.get(j.showOn) ?? []), j]);
  }
  const out: Reminder[] = [];
  for (const day of [...byDay.keys()].sort()) {
    if (day === today && hourNow >= prefs.hour) continue;
    const jobs = byDay.get(day)!;
    const behind = day === today ? jobList.overdue.length : 0;
    const n = jobs.length;
    out.push({
      id: `jobs-${day}`, day, hour: prefs.hour,
      title: n === 1 ? 'A garden job today' : `${n} garden jobs today`,
      body: list(jobs) + (behind ? ` Still to do from earlier: ${behind}.` : ''),
    });
    if (out.length >= MAX_REMINDERS) break;
  }
  return out;
}

/** The last day the reminders reach, to say so in Settings ("Reminders are set up to 16 January"). */
export const lastReminderDay = (rs: Reminder[]): ISODate | undefined => rs[rs.length - 1]?.day;
