import { lifeOf, taskTitle } from './care';
import { type ISODate, addDays, toDay, yearOf } from './dates';
import { type Area, type Garden, type Pt, corners, outline } from './gardenMap';
import { type Planting, footprints } from './plantings';
import type { PlantRecord } from './schema';
import { type Casters, MIN_ELEVATION_DEG, bearingOnMap, inLeaf, obstaclesOf, sunPosition } from './shade';
import { tasksIn } from './today';
import type { Climate } from './types';

/*
 * The picture view (U5, UX-PLAN §5e): the garden drawn as it looks on a day, look only. Pure.
 *
 * - stageOn: where a planting is in its life on a day (not yet in, in punnets, seedling, growing, flowering, picking,
 *   finished) and how big it is, from planting (a quarter of full size) to full size at the first pick.
 * - monthLists: for a month, the jobs to do, what's ready to pick and what's in flower (flowers matter for pollinators).
 * - shadows: the shadow each house, fence, shed, tree and tall crop casts at an hour of a day, as map outlines, and
 *   whether the sun is up. The same sun and obstacles as the shade engine (shade.ts).
 */

export type Stage = 'not yet' | 'in punnets' | 'seedling' | 'growing' | 'flowering' | 'picking' | 'finished';
/** Flowers show this many days before the first pick (as the care engine's "flowering"). */
export const FLOWER_DAYS = 21;
/** Size at planting out, as a share of full size. */
export const START_SIZE = 0.25;

export interface StageOn { stage: Stage; /** 0–1 of full size (0 when not in the ground). */ size: number }

/** A planting's stage and size on a day. */
export function stageOn(p: Planting, r: PlantRecord, climate: Climate, day: ISODate): StageOn {
  const t = toDay(day);
  const life = lifeOf(p, r, climate, addDays(day, 1));
  const end = p.removedOn && (!life.end || toDay(p.removedOn) < toDay(life.end)) ? p.removedOn : life.end;
  if (life.sow && t >= toDay(life.sow) && t < toDay(p.plantedOn) && p.method === 'punnet seed') return { stage: 'in punnets', size: 0 };
  if (t < toDay(p.plantedOn)) return { stage: 'not yet', size: 0 };
  if (end && t > toDay(end)) return { stage: 'finished', size: 0 };
  // This year's picking (perennials pick every year).
  const pick = life.picks.find(k => t <= toDay(k.last) && t >= toDay(k.first) - r.harvest.daysToFirstPick) ?? life.picks[0];
  const first = pick ? toDay(pick.first) : toDay(p.plantedOn) + r.harvest.daysToFirstPick;
  if (pick && t >= first && t <= toDay(pick.last)) return { stage: 'picking', size: 1 };
  const grown = r.life.cycle === 'perennial' && t > toDay(p.plantedOn) + 365;
  const share = grown ? 1 : Math.min(1, START_SIZE + (1 - START_SIZE) * ((t - toDay(p.plantedOn)) / Math.max(1, first - toDay(p.plantedOn))));
  if (t >= first - FLOWER_DAYS && t < first) return { stage: 'flowering', size: share };
  return { stage: share < 0.5 ? 'seedling' : 'growing', size: share };
}

/** The first day of the month a day is in, and the last. */
export function monthOf(day: ISODate): { from: ISODate; to: ISODate } {
  const from = `${day.slice(0, 7)}-01`;
  const [y, m] = [yearOf(day), Number(day.slice(5, 7))];
  const next = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`;
  return { from, to: addDays(next, -1) };
}

export interface MonthLists {
  /** The month's jobs by kind: "Check for pests on basil, cucumber", from its first day, and how many times. */
  toDo: { title: string; date: ISODate; times: number }[];
  /** Plant ids ready to pick, and in flower, some day in the month. */
  toPick: string[];
  inFlower: string[];
}

/** To do, to pick and in flower in the month a day is in (from `today` when it's this month). */
export function monthLists(garden: Garden, plantings: Planting[], records: Record<string, PlantRecord>, climate: Climate, day: ISODate, today: ISODate): MonthLists {
  const m = monthOf(day);
  const from = toDay(m.from) < toDay(today) ? today : m.from;
  const byKind = new Map<string, { date: ISODate; plants: string[]; times: Set<string> }>();
  for (const t of tasksIn(garden, plantings, records, climate, from, m.to)) {
    if (toDay(t.date) < toDay(from) || toDay(t.date) > toDay(m.to)) continue;
    const g = byKind.get(t.kind) ?? { date: t.date, plants: [], times: new Set<string>() };
    if (toDay(t.date) < toDay(g.date)) g.date = t.date;
    if (!g.plants.includes(t.plantId)) g.plants.push(t.plantId);
    g.times.add(t.date);
    byKind.set(t.kind, g);
  }
  const names = (ids: string[]) => {
    const ns = ids.map(id => records[id]?.identity.names.au.toLowerCase() ?? id).sort();
    return ns.length <= 1 ? ns.join('') : `${ns.slice(0, -1).join(', ')} and ${ns[ns.length - 1]}`;
  };
  const toDo = [...byKind.entries()].map(([kind, g]) => ({ title: taskTitle(kind as Parameters<typeof taskTitle>[0], names(g.plants)), date: g.date, times: g.times.size }))
    .sort((a, b) => toDay(a.date) - toDay(b.date));
  const pick = new Set<string>(), flower = new Set<string>();
  for (const p of plantings) {
    const r = records[p.plantId];
    if (!r || !garden.areas[p.areaId]) continue;
    for (let d = from; toDay(d) <= toDay(m.to); d = addDays(d, 7)) {
      const s = stageOn(p, r, climate, d).stage;
      if (s === 'picking') pick.add(p.plantId);
      if (s === 'flowering') flower.add(p.plantId);
    }
    const last = stageOn(p, r, climate, m.to).stage;
    if (last === 'picking') pick.add(p.plantId);
    if (last === 'flowering') flower.add(p.plantId);
  }
  const byName = (a: string, b: string) => records[a].identity.names.au.localeCompare(records[b].identity.names.au);
  return { toDo, toPick: [...pick].sort(byName), inFlower: [...flower].sort(byName) };
}

/** A shape's outline on the map: drawn points, a rectangle's corners, or a circle as 16 points. */
function shapeOf(a: Area): Pt[] {
  const o = outline(a);
  if (o) return o;
  if (a.shape === 'circle') {
    const r = a.diameterCm! / 2;
    return Array.from({ length: 16 }, (_, k) => ({ x: a.x + r * Math.cos((k * Math.PI) / 8), y: a.y + r * Math.sin((k * Math.PI) / 8) }));
  }
  return corners(a);
}

/** The convex hull of points (monotone chain). */
export function hull(points: Pt[]): Pt[] {
  const ps = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
  if (ps.length < 3) return ps;
  const cross = (o: Pt, a: Pt, b: Pt) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const lower: Pt[] = [], upper: Pt[] = [];
  for (const p of ps) { while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop(); lower.push(p); }
  for (const p of [...ps].reverse()) { while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop(); upper.push(p); }
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}

/** Day of the year (1–366). */
export const dayOfYear = (d: ISODate) => toDay(d) - toDay(`${yearOf(d)}-01-01`) + 1;

/**
 * The shadows at a solar hour on a day: each obstacle's outline swept away from the sun by its height over the tangent
 * of the sun's elevation (a fence, as a line, sweeps into a band). Empty while the sun is below MIN_ELEVATION_DEG.
 */
export function shadows(garden: Garden, casters: Casters, lat: number, day: ISODate, hour: number): { up: boolean; polygons: { areaId: string; points: Pt[] }[] } {
  const doy = dayOfYear(day);
  const s = sunPosition(lat, doy, hour);
  if (s.elevation < MIN_ELEVATION_DEG) return { up: false, polygons: [] };
  const dir = bearingOnMap(s.azimuth, garden.northDeg); // towards the sun
  const tanE = Math.tan((s.elevation * Math.PI) / 180);
  const polygons = inLeaf(obstaclesOf(garden, casters), doy).map(o => {
    const reach = o.heightCm / tanE;
    const base = shapeOf(o.area);
    const cast = base.map(p => ({ x: p.x - dir.x * reach, y: p.y - dir.y * reach }));
    return { areaId: o.area.id, points: hull([...base, ...cast]) };
  });
  return { up: true, polygons };
}

/** What a planting looks like on the map on a day: its footprints scaled to its size. */
export function drawnOn(p: Planting, r: PlantRecord, climate: Climate, day: ISODate, potCm?: number) {
  const st = stageOn(p, r, climate, day);
  if (!st.size) return { ...st, shapes: [] };
  // In a pot, a plant is drawn no wider than a little past the pot's rim (its spacing circle would swamp the picture).
  const most = potCm ? potCm * 0.6 : Infinity;
  const shapes = footprints(p, r).map(f => (f.kind === 'circle' ? { ...f, r: Math.max(3, Math.min(most, f.r) * st.size) } : { ...f, w: f.w * Math.max(0.5, st.size), h: f.h * Math.max(0.5, st.size) }));
  return { ...st, shapes };
}
