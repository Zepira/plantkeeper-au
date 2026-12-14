import { type ISODate, addDays, fromDay, toDay } from './dates';
import type { Area } from './gardenMap';
import { type NextCrop, nextCrops, startWithin } from './nextCrop';
import { type Planting, footprints, gapBetween, inGround, overlapsInTime } from './plantings';
import type { PlantRecord } from './schema';
import type { Climate } from './types';

/*
 * The garden's year (Y2): each bed's plantings across a window of time, as bars, and the stretches when the bed is
 * empty, as gaps to fill. Pure. A bed is "empty" when nothing is in the ground at all; part-filled beds aren't gaps
 * here (the bed editor shows free ground within a bed).
 */

/**
 * One crop going in on one day: plantings of the same plant in the same bed on the same day are one bar (a bed of
 * garlic is many patches). `count` is plants, or patches for patch crops.
 */
export interface Bar { key: string; plantings: Planting[]; record: PlantRecord; count: number; start: ISODate; end: ISODate; lane: number; cutStart: boolean; cutEnd: boolean }
export interface Gap { start: ISODate; end: ISODate; days: number }

/** Gaps shorter than this (days) aren't worth offering: a couple of weeks between crops is normal turnaround. */
export const MIN_GAP_DAYS = 28;

/** A bed's plantings within [from, to), each on a lane so ones overlapping in time sit one above the other. */
export function bedYear(area: Area, plantings: Planting[], records: Record<string, PlantRecord>, climate: Climate, from: ISODate, to: ISODate): { bars: Bar[]; gaps: Gap[] } {
  const f = toDay(from), t = toDay(to);
  const groups = new Map<string, { ps: Planting[]; r: PlantRecord; s: number; e: number }>();
  for (const p of plantings) {
    const r = records[p.plantId];
    if (p.areaId !== area.id || !r) continue;
    const g = inGround(p, r, climate), key = `${p.plantId}|${p.plantedOn}`;
    const had = groups.get(key);
    if (had) { had.ps.push(p); had.e = Math.max(had.e, toDay(g.to)); } else groups.set(key, { ps: [p], r, s: toDay(g.from), e: toDay(g.to) });
  }
  const spans = [...groups.entries()].map(([key, x]) => ({ key, ...x }))
    .filter(x => x.e > f && x.s < t)
    .sort((a, b) => a.s - b.s || a.e - b.e);
  const laneEnds: number[] = [];
  const bars: Bar[] = spans.map(x => {
    let lane = laneEnds.findIndex(end => end <= x.s);
    if (lane < 0) { lane = laneEnds.length; laneEnds.push(0); }
    laneEnds[lane] = x.e;
    const count = x.ps.reduce((n, p) => n + (p.patch ? 1 : p.count), 0);
    return { key: `${area.id}|${x.key}`, plantings: x.ps, record: x.r, count, start: fromDay(Math.max(x.s, f)), end: fromDay(Math.min(x.e, t)), lane, cutStart: x.s < f, cutEnd: x.e > t };
  });
  // Empty stretches: walk the merged in-ground time.
  const gaps: Gap[] = [];
  let cursor = f;
  for (const x of spans) {
    if (x.s > cursor && x.s - cursor >= MIN_GAP_DAYS) gaps.push({ start: fromDay(cursor), end: fromDay(x.s), days: x.s - cursor });
    cursor = Math.max(cursor, x.e);
  }
  if (t - cursor >= MIN_GAP_DAYS) gaps.push({ start: fromDay(cursor), end: fromDay(t), days: t - cursor });
  return { bars, gaps };
}

/**
 * Crops for an empty stretch: ones that can go in early in the gap and give a first pick before it ends, from a
 * different family to the crop before (rotation). The plan's own plants come first.
 */
export function gapCrops(catalogue: PlantRecord[], area: Area, climate: Climate, gap: Gap, opts: { afterFamily?: string; planned?: string[]; max?: number } = {}): NextCrop[] {
  const weeks = Math.max(1, Math.min(8, Math.floor(gap.days / 7) - 4));
  const all = nextCrops(catalogue, area, climate, gap.start, { afterFamily: opts.afterFamily, withinWeeks: weeks, max: 40 })
    .filter(c => toDay(addDays(c.plantOn, c.record.harvest.daysToFirstPick)) <= toDay(gap.end));
  const planned = new Set(opts.planned ?? []);
  return all.sort((a, b) => Number(planned.has(b.record.id)) - Number(planned.has(a.record.id))).slice(0, opts.max ?? 6);
}

/** The family of the last crop out of the bed before a day (for rotation), if any. */
export function familyBefore(area: Area, plantings: Planting[], records: Record<string, PlantRecord>, climate: Climate, day: ISODate): string | undefined {
  const d = toDay(day);
  const before = plantings
    .filter(p => p.areaId === area.id && records[p.plantId])
    .map(p => ({ r: records[p.plantId], e: toDay(inGround(p, records[p.plantId], climate).to) }))
    .filter(x => x.e <= d)
    .sort((a, b) => b.e - a.e)[0];
  return before?.r.identity.family;
}

/**
 * Move a planting earlier or later by whole weeks: allowed only when the crop can still start in the new week
 * (its planting window for the postcode). Its sowing day moves with it. Null when it can't.
 */
export function shiftPlanting(p: Planting, r: PlantRecord, c: Climate, weeks: number): Planting | null {
  const plantedOn = addDays(p.plantedOn, weeks * 7);
  if (!startWithin(r, c, plantedOn, 0)) return null;
  return { ...p, plantedOn, ...(p.sownOn ? { sownOn: addDays(p.sownOn, weeks * 7) } : {}) };
}

/** Move every planting of a bar by whole weeks (all or none). */
export function shiftBar(ps: Planting[], r: PlantRecord, c: Climate, weeks: number): Planting[] | null {
  const out = ps.map(p => shiftPlanting(p, r, c, weeks));
  return out.every(Boolean) ? (out as Planting[]) : null;
}

/* ---------- Plan my year (Y4) ---------- */

/**
 * Move a bar's plantings by whole weeks and carry what comes after it in the same ground: any planting in the same bed
 * that didn't overlap the moved ones before (in time and space) but would now is moved by the same weeks, and so on
 * down the chain. All or nothing: null when any of them can't start in its new week.
 */
export function shiftWithFollowers(all: Planting[], ids: string[], records: Record<string, PlantRecord>, c: Climate, weeks: number): Planting[] | null {
  const byId = new Map(all.map(p => [p.id, p]));
  const moved = new Map<string, Planting>();
  const queue = [...ids];
  while (queue.length) {
    const id = queue.shift()!;
    if (moved.has(id)) continue;
    const p = byId.get(id), r = p && records[p.plantId];
    if (!p || !r) continue;
    const q = shiftPlanting(p, r, c, weeks);
    if (!q) return null;
    moved.set(id, q);
    if (weeks <= 0) continue; // moving earlier never runs into a later crop
    const after = inGround(q, r, c);
    const was = inGround(p, r, c);
    for (const o of all) {
      if (moved.has(o.id) || o.areaId !== p.areaId || ids.includes(o.id)) continue;
      const or = records[o.plantId];
      if (!or) continue;
      const og = inGround(o, or, c);
      const nowClash = overlapsInTime(after, og) && sharesGround(q, r, o, or);
      const before = overlapsInTime(was, og) && sharesGround(p, r, o, or);
      if (nowClash && !before && toDay(og.from) >= toDay(was.from)) queue.push(o.id);
    }
  }
  return all.map(p => moved.get(p.id) ?? p);
}

/** Do two plantings in a bed use any of the same ground? */
function sharesGround(a: Planting, ar: PlantRecord, b: Planting, br: PlantRecord): boolean {
  return footprints(a, ar).some(fa => footprints(b, br).some(fb => gapBetween(fa, fb) < 0));
}
