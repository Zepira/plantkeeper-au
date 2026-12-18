import { type Want, autoArrange } from './arrange';
import { type PlanIssue, type PlanIssueCode, type SeasonSun, checkPlan, sunFor } from './checkPlan';
import type { Household } from './checks';
import { type ISODate, toDay } from './dates';
import { type Area, type Garden, isPlanting } from './gardenMap';
import { startWithin } from './nextCrop';
import { type Planting, inGround, overlapsInTime } from './plantings';
import type { PlantRecord } from './schema';
import type { Climate } from './types';

/*
 * Plant your beds: putting the plan's plants into the garden's beds from the map, garden-wide. Pure.
 *
 * - toPlace: how many of each wanted plant are already in some bed (in the ground on or after a day), and how many are
 *   left to place.
 * - addToArea: put a crop into one bed without moving what's already there (auto-arrange with this bed's plants held
 *   in place), as many as fit up to the count asked.
 * - bedFits: for a crop picked up from the tray, how well each bed suits it: 'good', 'ok' (it fits, with a warning or
 *   only partly) or 'no' (no room, wrong container, can't grow then), with a short reason for the map.
 * - fillBeds: share everything left to place across the beds, best bed first.
 *
 * "Good" uses the same rules as the bed editor's plan health (checkPlan), with the map's sun estimate by season.
 */

export interface PlaceInput {
  garden: Garden;
  plantings: Planting[];
  records: Record<string, PlantRecord>;
  climate: Climate;
  household: Household;
  /** Plant from this day: each crop goes in on its next planting week from here. */
  from: ISODate;
  stagger: boolean;
  /** The map's sun estimate per area (shade.ts areaSun), when the garden has a postcode. */
  sun?: Record<string, SeasonSun>;
}

/** A planting's size in the plan's units: plants, or one per patch. */
export const unitsOf = (p: Planting) => (p.patch ? 1 : p.count);

/**
 * Plantings of each plant growing at the same time as one more would, if it went in at its next planting day from
 * `from`: the plan's counts mean "this many growing at once", so next season's batches, or the crop that follows this
 * one, don't count against now. (Counting everything in the ground from `from` on made a year's successions read as
 * all at once, and Fill my garden kept adding to them.)
 */
export function growingAlongside(plantings: Planting[], records: Record<string, PlantRecord>, climate: Climate, from: ISODate): Record<string, number> {
  const out: Record<string, number> = {};
  const life = new Map<string, { from: ISODate; to: ISODate }>();
  const window = (r: PlantRecord) => {
    if (!life.has(r.id)) {
      const on = startWithin(r, climate, from, 52) ?? from;
      life.set(r.id, inGround({ id: 'probe', areaId: 'probe', plantId: r.id, method: r.start.beginnerMethod, plantedOn: on, count: 1, spots: [{ x: 0, y: 0, pinned: false }] }, r, climate));
    }
    return life.get(r.id)!;
  };
  for (const p of plantings) {
    const r = records[p.plantId];
    if (!r || toDay(inGround(p, r, climate).to) <= toDay(from)) continue;
    if (!overlapsInTime(window(r), inGround(p, r, climate))) continue;
    out[p.plantId] = (out[p.plantId] ?? 0) + unitsOf(p);
  }
  return out;
}

/** Wanted, placed and left for each plant in the plan, counting plantings growing alongside a new one (above). */
export function toPlace(wants: Want[], plantings: Planting[], records: Record<string, PlantRecord>, climate: Climate, from: ISODate) {
  const placed = growingAlongside(plantings, records, climate, from);
  return wants.filter(w => records[w.plantId]).map(w => ({ plantId: w.plantId, wanted: w.count, placed: placed[w.plantId] ?? 0, left: Math.max(0, w.count - (placed[w.plantId] ?? 0)) }));
}

const pinAll = (p: Planting): Planting => (p.patch ? { ...p, patch: { ...p.patch, pinned: true } } : { ...p, spots: (p.spots ?? []).map(s => ({ ...s, pinned: true })) });

export type NoFit = 'no room' | 'climate' | 'container' | 'only trees' | 'unknown plant';

/** Put up to `count` of a plant into one area, leaving everything already there where it is. */
export function addToArea(input: PlaceInput, area: Area, plantId: string, count: number): { plantings: Planting[]; added: Planting[]; units: number; why?: NoFit } {
  const before = new Map(input.plantings.map(p => [p.id, p]));
  const current = (p: Planting) => p.areaId === area.id && input.records[p.plantId] && toDay(inGround(p, input.records[p.plantId], input.climate).to) > toDay(input.from);
  const here = input.plantings.filter(p => p.plantId === plantId && current(p)).reduce((n, p) => n + unitsOf(p), 0);
  const res = autoArrange({
    area, northDeg: input.garden.northDeg, wants: [{ plantId, count: here + count }],
    plantings: input.plantings.map(p => (p.areaId === area.id ? pinAll(p) : p)),
    records: input.records, climate: input.climate, from: input.from, stagger: input.stagger,
  });
  const added = res.plantings.filter(p => !before.has(p.id));
  const units = added.reduce((n, p) => n + unitsOf(p), 0);
  const why = res.unplaced.find(u => u.plantId === plantId)?.why;
  return { plantings: [...input.plantings, ...added], added, units, ...(units < count && why ? { why } : {}) };
}

/** `startsOn`: when the crop would go in, if that's more than three weeks after the day asked (its next planting time). */
export type Fit = { level: 'good' | 'ok' | 'no'; reason: string; room: number; startsOn?: ISODate };
const LATER_DAYS = 21;

/** Issues about where a crop is, not about the crop itself (pets, children and beginner notes don't change the bed). */
const FIT: Partial<Record<PlanIssueCode, (i: PlanIssue) => string>> = {
  'too-little-sun': i => `Too shady${/ in (summer|winter|spring and autumn)/.exec(i.reason)?.[0] ?? ''}`,
  shaded: () => 'Shaded by taller plants',
  'mixed-water': () => 'Neighbours need different watering',
  'keep-apart': () => 'Next to a plant it dislikes',
  rotation: () => 'Same family grew here recently',
  'outside-window': () => 'Not the time to plant it',
  'not-suited': () => "Doesn't suit your climate",
  'frost-at-transplant': () => 'Frost risk when it goes in',
  'harvest-cut-short': () => 'Season too short here',
  'not-enough-chill': () => 'Not enough winter chill',
  'pot-too-small': () => 'Pot too small',
  'no-pot': () => 'Needs a pot',
  crowded: () => 'Too crowded',
  close: () => 'A bit tight',
};
const NO_FIT: Record<NoFit, string> = { 'no room': 'Full', climate: "Can't grow here then", container: 'Pot too small', 'only trees': 'Trees only', 'unknown plant': 'Unknown plant' };

/** How a plant is tried in an area: auto-arranged (addToArea), or on the bed's grid in the planner (fitsOnGrid). */
export type TryIn = (input: PlaceInput, area: Area, plantId: string, count: number) => { plantings: Planting[]; added: Planting[]; units: number; why?: NoFit };

/** How well one area suits putting `count` more of a plant in. */
export function fitOf(input: PlaceInput, area: Area, plantId: string, count: number, tryIn: TryIn = addToArea): Fit {
  if (!isPlanting(area)) return { level: 'no', reason: '', room: 0 };
  const tried = tryIn(input, area, plantId, Math.max(1, count));
  if (!tried.units) return { level: 'no', reason: NO_FIT[tried.why ?? 'no room'], room: 0 };
  const ids = new Set(tried.added.map(p => p.id));
  const issues = checkPlan({ garden: input.garden, plantings: tried.plantings, records: input.records, climate: input.climate, household: input.household, today: input.from, sun: input.sun })
    .filter(i => ids.has(i.plantingId) && FIT[i.code]);
  const worst = issues.find(i => i.severity === 'error') ?? issues.find(i => i.severity === 'warning') ?? issues[0];
  const first = tried.added[0];
  const later = first && toDay(first.plantedOn) - toDay(input.from) > LATER_DAYS ? { startsOn: first.plantedOn } : {};
  if (worst?.severity === 'error') return { level: 'no', reason: FIT[worst.code]!(worst), room: tried.units, ...later };
  const room = tried.units;
  const roomWords = `room for ${room}`;
  if (worst && worst.severity !== 'tip') return { level: 'ok', reason: FIT[worst.code]!(worst), room, ...later };
  const sun = first ? sunFor(area, input.sun?.[area.id], first.plantedOn, inGround(first, input.records[plantId], input.climate).to) : null;
  const sunWords = sun ? `${sun.hours} h sun, ` : '';
  if (room < count) return { level: 'ok', reason: `${sunWords}${roomWords} of ${count}`.replace(/^./, c => c.toUpperCase()), room, ...later };
  return { level: 'good', reason: `${sunWords}${roomWords}`.replace(/^./, c => c.toUpperCase()), room, ...later };
}

/** How well every planting area suits a crop, by area id. */
export function bedFits(input: PlaceInput, plantId: string, count: number, tryIn: TryIn = addToArea): Record<string, Fit> {
  return Object.fromEntries(Object.values(input.garden.areas).filter(isPlanting).map(a => [a.id, fitOf(input, a, plantId, count, tryIn)]));
}

const RANK = { good: 2, ok: 1, no: 0 } as const;

/**
 * Share everything left to place across the beds: for each plant in the plan's order, the best bed (good before ok,
 * then most room) takes as many as fit, then the next best, until none are left or no bed takes it.
 */
export function fillBeds(input: PlaceInput, wants: Want[]): { plantings: Planting[]; placed: Record<string, number>; left: Record<string, number> } {
  let state = input;
  const placed: Record<string, number> = {}, left: Record<string, number> = {};
  for (const w of toPlace(wants, input.plantings, input.records, input.climate, input.from)) {
    let need = w.left;
    const tried = new Set<string>();
    while (need > 0) {
      const fits = bedFits(state, w.plantId, need);
      // Keep a crop together: a bed it's already growing in comes before one with more room.
      const has = (id: string) => (state.plantings.some(p => p.areaId === id && p.plantId === w.plantId && state.records[p.plantId]
        && toDay(inGround(p, state.records[p.plantId], state.climate).to) > toDay(state.from)) ? 1 : 0);
      const best = Object.entries(fits).filter(([id, f]) => f.level !== 'no' && !tried.has(id))
        .sort(([a, f], [b, g]) => RANK[g.level] - RANK[f.level] || has(b) - has(a) || g.room - f.room)[0];
      if (!best) break;
      tried.add(best[0]);
      const res = addToArea(state, state.garden.areas[best[0]], w.plantId, need);
      if (!res.units) continue;
      state = { ...state, plantings: res.plantings };
      need -= res.units;
      placed[w.plantId] = (placed[w.plantId] ?? 0) + res.units;
    }
    if (need > 0) left[w.plantId] = need;
  }
  return { plantings: state.plantings, placed, left };
}

/* ---------- Moving plants between beds, and taking them out (drag and drop on the map) ---------- */

/**
 * Take one plant (one spot of a planting) or a whole patch out of a bed: the planting loses that spot, or goes when it
 * was the last. Null when there's no such planting.
 */
export function takeOut(plantings: Planting[], id: string, spot: number): { plantings: Planting[]; plantId: string; units: number } | null {
  const p = plantings.find(x => x.id === id);
  if (!p) return null;
  if (p.patch || (p.spots ?? []).length <= 1) return { plantings: plantings.filter(x => x.id !== id), plantId: p.plantId, units: unitsOf(p) };
  const spots = p.spots!.filter((_, i) => i !== spot);
  return { plantings: plantings.map(x => (x.id === id ? { ...x, spots, count: spots.length } : x)), plantId: p.plantId, units: 1 };
}

/** Move one plant (or a patch) into another bed, placed by the same rules as putting it in. Unchanged with a reason when it won't go. */
export function moveTo(input: PlaceInput, id: string, spot: number, to: Area): { plantings: Planting[]; units: number; why?: NoFit } {
  const out = takeOut(input.plantings, id, spot);
  if (!out) return { plantings: input.plantings, units: 0, why: 'unknown plant' };
  const res = addToArea({ ...input, plantings: out.plantings }, to, out.plantId, out.units);
  return res.units ? { plantings: res.plantings, units: res.units } : { plantings: input.plantings, units: 0, why: res.why ?? 'no room' };
}

/** Put `count` of a plant into the garden from a day, area by area (the `prefer` areas first), as many as fit. */
export function putInGarden(place: PlaceInput, plantings: Planting[], plantId: string, count: number, from: ISODate, prefer: string[] = []): { plantings: Planting[]; units: number } {
  const areas = Object.values(place.garden.areas).filter(isPlanting)
    .sort((a, b) => Number(prefer.includes(b.id)) - Number(prefer.includes(a.id)));
  let list = plantings, units = 0;
  for (const a of areas) {
    if (units >= count) break;
    const res = addToArea({ ...place, plantings: list, from }, a, plantId, count - units);
    list = res.plantings;
    units += res.units;
  }
  return { plantings: list, units };
}

