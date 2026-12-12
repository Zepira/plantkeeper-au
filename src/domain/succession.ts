import type { Climate, Cycle, Plant } from './types';
import { type Job, cycleOf, jobsFor, startWeeks } from './windows';

/*
 * Succession planting: instead of putting every plant of a crop in at once (and having every tomato ripe in the same
 * fortnight), the plants go in as batches a few weeks apart, so picking overlaps and runs longer. Pure.
 *
 * - Batches are `interval` weeks apart. By default the interval is about 60% of the crop's picking weeks (so each
 *   batch starts cropping before the last one finishes), between 2 and 6 weeks; a record can set its own
 *   (`harvest.successionWeeks`, e.g. radish every 2 weeks, tomato every 4).
 * - A batch is only added while its start week is still inside the postcode's planting window (startWeeks), so the
 *   last batch still has time to crop.
 * - The plants are shared out across the batches, earlier batches getting any extra. A crop with one planting, a
 *   perennial or a tree is a single batch: it stays put and crops every year anyway.
 * - At most MAX_BATCHES batches.
 */

export const MAX_BATCHES = 4;
export const MIN_INTERVAL = 2, MAX_INTERVAL = 6;

export interface Batch {
  /** 1, 2, 3… */
  n: number;
  /** How many of the plantings go in with this batch. */
  plantings: number;
  cycle: Cycle;
}

export function successionInterval(p: Plant): number {
  if (p.successionWeeks) return p.successionWeeks;
  return Math.min(MAX_INTERVAL, Math.max(MIN_INTERVAL, Math.round(p.pickWeeks * 0.6)));
}

/** The batches for `count` plantings of a plant, from week `from` (0–51). Empty when the climate never suits it. */
export function successionOf(p: Plant, c: Climate, count: number, from: number, stagger = true): Batch[] {
  const first = cycleOf(p, c, from);
  if (!first) return [];
  const n = Math.max(1, Math.round(count));
  if (!stagger || n === 1 || p.perennial) return [{ n: 1, plantings: n, cycle: first }];

  const ok = startWeeks(p, c);
  const interval = successionInterval(p);
  const starts = [first.out];
  while (starts.length < Math.min(n, MAX_BATCHES)) {
    const next = starts[starts.length - 1] + interval;
    if (!ok[Math.floor(next) % 52]) break;
    starts.push(next);
  }
  const base = Math.floor(n / starts.length), extra = n % starts.length;
  return starts.map((out, i) => {
    const cycle = i === 0 ? first : cycleOf(p, c, out)!;
    return { n: i + 1, plantings: base + (i < extra ? 1 : 0), cycle };
  });
}

/**
 * How bunched the first harvests are: the largest share of plantings whose first pick falls in the same fortnight.
 * 1 = everything comes ready at once; with staggering, each batch comes ready on its own.
 */
export function readyAtOnce(batches: Batch[]): number {
  const total = batches.reduce((s, b) => s + b.plantings, 0);
  if (!total) return 0;
  return Math.max(...batches.map(a =>
    batches.filter(b => b.cycle.pickStart >= a.cycle.pickStart && b.cycle.pickStart < a.cycle.pickStart + 2).reduce((s, b) => s + b.plantings, 0))) / total;
}

/** First and last picking week across all batches. */
export function pickingSpan(batches: Batch[]): [number, number] | null {
  if (!batches.length) return null;
  return [Math.min(...batches.map(b => b.cycle.pickStart)), Math.max(...batches.map(b => b.cycle.pickEnd))];
}

/** Dated jobs for every batch, sorted from 1 January (as jobsFor in windows.ts, with batch labels). */
export function jobsForBatches(plants: Plant[], batches: Record<string, Batch[]>): Job[] {
  const one: Record<string, Cycle | null> = {};
  const jobs: Job[] = [];
  for (const p of plants) {
    const list = batches[p.id] ?? [];
    list.forEach(b => {
      one[p.id] = b.cycle;
      const label = list.length > 1 ? ` (batch ${b.n} of ${list.length}: ${b.plantings} planting${b.plantings === 1 ? '' : 's'})` : '';
      jobsFor([p], one).forEach(j => jobs.push({ ...j, text: j.kind === 'punnets' || j.kind === 'out' ? `${j.text}${label}` : j.text + (list.length > 1 ? ` (batch ${b.n})` : '') }));
    });
  }
  return jobs.sort((a, b) => a.week - b.week);
}
