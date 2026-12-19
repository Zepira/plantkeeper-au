import type { Climate } from './types';
import { atWeek, weekClimate } from './windows';

/*
 * Seasons from a postcode's own climate, never from the calendar. The same rule ("feed in early spring") lands in
 * different weeks in Hobart and Darwin, and nothing in the plant data names a month.
 *
 *   winter  13 weeks centred on the coldest week of the year
 *   summer  13 weeks centred on the warmest week
 *   spring  from the end of winter to the start of summer
 *   autumn  from the end of summer to the start of winter
 *   wet/dry only where rain is strongly seasonal (the tropics and north): the wet is the run of weeks with more than
 *           the year's average rain, if the wettest month has at least four times the driest month's rain and the year
 *           has 500 mm or more.
 *
 * Weeks are 0–51 from 1 January; a span may wrap past New Year (start > end).
 */

export type SeasonId = 'spring' | 'summer' | 'autumn' | 'winter' | 'wet' | 'dry';
export interface Span { start: number; end: number }
export type Seasons = Partial<Record<SeasonId, Span>>;

const W = 52;
const wrap = (w: number) => ((Math.round(w) % W) + W) % W;
const len = (s: Span) => ((s.end - s.start + W) % W) + 1;

export function seasonsOf(c: Climate): Seasons {
  const mean = Array.from({ length: W }, (_, w) => weekClimate(c, w + 0.5).mean);
  const coldest = mean.indexOf(Math.min(...mean)), warmest = mean.indexOf(Math.max(...mean));
  const winter = { start: wrap(coldest - 6), end: wrap(coldest + 6) };
  const summer = { start: wrap(warmest - 6), end: wrap(warmest + 6) };
  const out: Seasons = {
    winter, summer,
    spring: { start: wrap(winter.end + 1), end: wrap(summer.start - 1) },
    autumn: { start: wrap(summer.end + 1), end: wrap(winter.start - 1) },
  };
  if (c.rain.length === 12) {
    const total = c.rain.reduce((a, b) => a + b, 0), wettest = Math.max(...c.rain), driest = Math.min(...c.rain);
    if (total >= 500 && wettest >= 4 * Math.max(driest, 1)) {
      const avg = total / 12;
      const wet = Array.from({ length: W }, (_, w) => atWeek(c.rain, w + 0.5) > avg);
      const first = wet.findIndex((v, w) => v && !wet[wrap(w - 1)]);
      if (first >= 0) {
        let end = first;
        while (wet[wrap(end + 1)] && wrap(end + 1) !== first) end = wrap(end + 1);
        out.wet = { start: first, end };
        out.dry = { start: wrap(end + 1), end: wrap(first - 1) };
      }
    }
  }
  return out;
}

/** How many weeks a part of a season lasts (the whole season when no part is given): late takes what's left. */
export function partWeeks(s: Span, part?: 'early' | 'mid' | 'late'): number {
  const third = Math.floor(len(s) / 3);
  return !part ? len(s) : part === 'late' ? len(s) - 2 * third : third;
}

/** The week a part of a season starts: early = its start, mid = a third in, late = two thirds in. */
export function partStart(s: Span, part?: 'early' | 'mid' | 'late'): number {
  const third = Math.floor(len(s) / 3);
  return wrap(s.start + (part === 'mid' ? third : part === 'late' ? 2 * third : 0));
}

/** Is week w inside the span? */
export function inSpan(s: Span, w: number): boolean {
  const x = wrap(w);
  return s.start <= s.end ? x >= s.start && x <= s.end : x >= s.start || x <= s.end;
}

/** The season a week falls in (spring, summer, autumn or winter). */
export function seasonAt(c: Climate, w: number, seasons = seasonsOf(c)): 'spring' | 'summer' | 'autumn' | 'winter' {
  return (['winter', 'summer', 'spring', 'autumn'] as const).find(id => inSpan(seasons[id]!, w)) ?? 'spring';
}
