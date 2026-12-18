import type { Want } from './arrange';
import { toEnginePlant } from './catalogue';
import { type ISODate, dateOfWeek, toDay, weekOf, yearOf } from './dates';
import { type Area, GRID_CM, type Pt, halfSize, isPlanting } from './gardenMap';
import { fitsArea, potOf } from './nextCrop';
import { type Fit, type NoFit, type PlaceInput, bedFits, unitsOf } from './placing';
import {
  type Footprint, type Planting, defaultPatch, footprintInside, footprints, gapBetween, growsAsPatch, inGround, insideArea,
  newPlantingId, overlapsInTime, patchHolds, spacingOf,
} from './plantings';
import { potInZone } from './pots';
import type { PlantRecord } from './schema';
import { successionOf } from './succession';
import type { Climate } from './types';

/*
 * The planner on Grow (ADR 0013). Pure.
 *
 * - startDay: when a crop would go in, from a day: that day if it can go in then, otherwise its next planting time.
 * - cellOf: the ground one plant (or one patch) takes on the planner's grid: its spacing rounded up to 10 cm.
 * - dropInBed: a crop dropped on a bed. What's still needed goes in on the bed's 10 cm grid, one cell apart, nearest
 *   the drop first, clear of everything growing there at the same time, as many as fit.
 * - dropInPots: a crop dropped on a pot garden: one new pot per plant at its pot size, nearest the drop.
 * - setPlanted / stateOf: planned until ticked planted; overdue when its day has passed without a tick.
 * - planRows: for each plant in the plan (or suggested), how many are wanted, planned, planted and still to place.
 */

/** When a crop goes in from a day: that day if it can, otherwise its next planting time. Null if it can't grow here. */
export function startDay(r: PlantRecord, climate: Climate, from: ISODate): ISODate | null {
  const b = successionOf(toEnginePlant(r), climate, 1, weekOf(from), false)[0];
  if (!b) return null;
  const d = dateOfWeek(yearOf(from), Math.ceil(b.cycle.out));
  return toDay(d) < toDay(from) ? from : d;
}

const up = (v: number) => Math.max(GRID_CM, Math.ceil(v / GRID_CM) * GRID_CM);

/** The cell one plant (or one patch) takes on the grid, cm. */
export function cellOf(r: PlantRecord, a: Area): { w: number; h: number } {
  if (growsAsPatch(r)) { const p = defaultPatch(r, a); return { w: up(p.w), h: up(p.h) }; }
  const s = up(spacingOf(r));
  return { w: s, h: s };
}

/** A point snapped so a cell of this size sits on the bed's 10 cm grid, counted from its north-west corner. */
export function snapCell(a: Area, cell: { w: number; h: number }, p: Pt): Pt {
  const h = halfSize(a);
  const sx = (v: number, half: number, size: number) => -half + size / 2 + Math.round((v - (-half + size / 2)) / GRID_CM) * GRID_CM;
  return { x: sx(p.x, h.x, cell.w), y: sx(p.y, h.y, cell.h) };
}

export interface Dropped {
  plantings: Planting[];
  added: Planting[];
  /** Plants (or patches) put in. */
  units: number;
  /** When they go in. */
  plantedOn?: ISODate;
  why?: NoFit;
}

/** A crop dropped on a bed (or a pot, box or bag) at a point in the area's own frame. */
export function dropInBed(input: PlaceInput, area: Area, plantId: string, count: number, at: Pt): Dropped {
  const none = (why: NoFit): Dropped => ({ plantings: input.plantings, added: [], units: 0, why });
  const r = input.records[plantId];
  if (!r) return none('unknown plant');
  if (area.kind === 'tree' && !fitsArea(r, area)) return none('only trees');
  if (!isPlanting(area) || (potOf(area) && !fitsArea(r, area))) return none('container');
  const plantedOn = startDay(r, input.climate, input.from);
  if (!plantedOn) return none('climate');

  const patch = growsAsPatch(r) ? defaultPatch(r, area) : null;
  const cell = cellOf(r, area);
  const probe: Planting = { id: 'probe', areaId: area.id, plantId, method: r.start.beginnerMethod, plantedOn, count: 1, spots: [{ x: 0, y: 0, pinned: false }] };
  const when = inGround(probe, r, input.climate);
  const busy: Footprint[] = input.plantings
    .filter(p => p.areaId === area.id && input.records[p.plantId] && overlapsInTime(when, inGround(p, input.records[p.plantId], input.climate)))
    .flatMap(p => footprints(p, input.records[p.plantId]));

  const h = halfSize(area);
  const snapped = snapCell(area, cell, at);
  const footOf = (p: Pt): Footprint => (patch ? { kind: 'rect', x: p.x, y: p.y, w: patch.w, h: patch.h } : { kind: 'circle', x: p.x, y: p.y, r: spacingOf(r) / 2 });
  const fits = (f: Footprint) => (f.kind === 'rect' ? footprintInside(area, f) : insideArea(area, f, Math.min(f.r, h.x, h.y)));
  const nx = Math.ceil((h.x * 2) / cell.w) + 1, ny = Math.ceil((h.y * 2) / cell.h) + 1;
  // Cells on a lattice through `origin`, nearest the drop first, skipping any that leave the bed or touch a plant.
  const pick = (origin: Pt): Pt[] => {
    const lattice: Pt[] = [];
    for (let j = -ny; j <= ny; j += 1) for (let i = -nx; i <= nx; i += 1) lattice.push({ x: origin.x + i * cell.w, y: origin.y + j * cell.h });
    lattice.sort((p, q) => Math.hypot(p.x - snapped.x, p.y - snapped.y) - Math.hypot(q.x - snapped.x, q.y - snapped.y) || p.y - q.y || p.x - q.x);
    const chosen: Pt[] = [];
    const taken: Footprint[] = [...busy];
    for (const p of lattice) {
      if (chosen.length >= Math.max(1, count)) break;
      const f = footOf(p);
      if (!fits(f) || taken.some(t => gapBetween(f, t) < -0.5)) continue;
      chosen.push(p);
      taken.push(f);
    }
    return chosen;
  };
  // A small pot holds one plant, in its middle. In a bed, every 10 cm alignment of the cells is tried and the one that
  // takes the most wins (on a tie, the one keeping them closest to the drop point), so how many go in doesn't depend
  // on where it was dropped, and the bed's label can say it beforehand (fitsOnGrid).
  let chosen: Pt[] = [];
  if (potOf(area)) chosen = pick({ x: 0, y: 0 });
  else {
    const steps = (size: number) => { const out: number[] = []; for (let d = 0; d < size; d += GRID_CM) out.push(d > size / 2 ? d - size : d); return out; };
    const spread = (ps: Pt[]) => ps.reduce((n, p) => n + Math.hypot(p.x - snapped.x, p.y - snapped.y), 0);
    let best = Infinity;
    for (const dy of steps(cell.h)) for (const dx of steps(cell.w)) {
      const got = pick({ x: snapped.x + dx, y: snapped.y + dy });
      const d = spread(got) + Math.hypot(dx, dy) / 1000;
      if (got.length > chosen.length || (got.length === chosen.length && d < best)) { chosen = got; best = d; }
    }
  }
  if (!chosen.length) return none('no room');

  const ids = input.plantings.map(p => p.id);
  const base = { areaId: area.id, plantId, method: r.start.beginnerMethod, plantedOn };
  const added: Planting[] = patch
    ? chosen.map(p => { const id = newPlantingId(plantId, ids); ids.push(id); return { ...base, id, patch: { x: p.x, y: p.y, w: patch.w, h: patch.h, pinned: true }, count: patchHolds(r, patch.w, patch.h) }; })
    : [{ ...base, id: newPlantingId(plantId, ids), spots: chosen.map(p => ({ x: p.x, y: p.y, pinned: true })), count: chosen.length }];
  return { plantings: [...input.plantings, ...added], added, units: chosen.length, plantedOn };
}

/**
 * How well each bed suits `count` more of a plant, counted the way a drop places them (on the bed's grid, nothing
 * already there moved), so the label under a bed matches what dropping on it puts in.
 */
export function fitsOnGrid(input: PlaceInput, plantId: string, count: number): Record<string, Fit> {
  return bedFits(input, plantId, count, (i, a, id, n) => dropInBed(i, a, id, n, { x: 0, y: 0 }));
}

export interface PotsDropped { plantings: Planting[]; pots: Area[]; units: number; why?: string }

/** A crop dropped on a pot garden (map point): one new pot per plant, at its pot size, nearest the drop. */
export function dropInPots(input: PlaceInput, zone: Area, plantId: string, count: number, at: Pt): PotsDropped {
  let state = input;
  const pots: Area[] = [];
  let why: string | undefined;
  for (let k = 0; k < Math.max(1, count); k += 1) {
    const res = potInZone(state, zone, plantId, at);
    if ('why' in res) { why = res.why; break; }
    pots.push(res.pot);
    state = { ...state, plantings: res.plantings, garden: { ...state.garden, areas: { ...state.garden.areas, [res.pot.id]: res.pot } } };
  }
  return { plantings: state.plantings, pots, units: pots.length, ...(why && !pots.length ? { why } : {}) };
}

/* ---------- Planned and planted ---------- */

export type PlantingState = 'planned' | 'planted' | 'overdue';

/** Planted once ticked; a planting whose day has passed without a tick is overdue. */
export const stateOf = (p: Planting, today: ISODate): PlantingState =>
  (p.planted ? 'planted' : toDay(p.plantedOn) < toDay(today) ? 'overdue' : 'planned');

/** Tick (or untick) a planting as planted. */
export function setPlanted(plantings: Planting[], id: string, planted: boolean): Planting[] {
  return plantings.map(p => {
    if (p.id !== id) return p;
    if (planted) return { ...p, planted: true };
    const { planted: _was, ...rest } = p;
    return rest;
  });
}

export interface PlanRow {
  plantId: string;
  /** How many the plan (or the suggestion) asks for. */
  wanted: number;
  /** In the garden on or after the day, ticked planted or not. */
  planned: number;
  planted: number;
  left: number;
}

/* ---------- Suggestions ---------- */

/** A suggestion still worth showing: `more` to add to the `have` already wanted, for `total` in all. */
export interface StillSuggested { plantId: string; total: number; have: number; more: number }

/**
 * What's suggested beyond what the plan already wants: a plant not in the plan in full, and one already in it for the
 * difference when the suggestion is bigger (the amount was raised). Nothing for a plant wanted as much or more.
 */
export function stillSuggested(suggested: Want[], wants: Want[]): StillSuggested[] {
  return suggested.flatMap(s => {
    const have = wants.find(w => w.plantId === s.plantId)?.count ?? 0;
    return s.count > have ? [{ plantId: s.plantId, total: s.count, have, more: s.count - have }] : [];
  });
}

/** Wanted, planned, planted and left for each plant, counting plantings still in the ground on or after `from`. */
export function planRows(wants: Want[], plantings: Planting[], records: Record<string, PlantRecord>, climate: Climate, from: ISODate): PlanRow[] {
  const planned: Record<string, number> = {}, planted: Record<string, number> = {};
  for (const p of plantings) {
    const r = records[p.plantId];
    if (!r || toDay(inGround(p, r, climate).to) <= toDay(from)) continue;
    planned[p.plantId] = (planned[p.plantId] ?? 0) + unitsOf(p);
    if (p.planted) planted[p.plantId] = (planted[p.plantId] ?? 0) + unitsOf(p);
  }
  const rows = wants.filter(w => records[w.plantId]).map(w => ({
    plantId: w.plantId, wanted: w.count, planned: planned[w.plantId] ?? 0, planted: planted[w.plantId] ?? 0,
    left: Math.max(0, w.count - (planned[w.plantId] ?? 0)),
  }));
  // Plants in the garden that the plan doesn't list (added by hand earlier): shown too, with nothing left to place.
  for (const id of Object.keys(planned)) {
    if (!rows.some(x => x.plantId === id)) rows.push({ plantId: id, wanted: planned[id], planned: planned[id], planted: planted[id] ?? 0, left: 0 });
  }
  return rows;
}

/**
 * Ticking a job that puts plants in the ground (planting out, or sowing straight into the bed) ticks those plantings
 * planted, and unticking it takes that back (ADR 0013). Sowing into punnets doesn't: they aren't in the garden yet.
 */
export function plantedByJob(plantings: Planting[], job: { kind: string; plantingIds: string[] }, on: boolean): Planting[] | null {
  const ids = new Set(job.plantingIds);
  const hits = plantings.filter(p => ids.has(p.id) && (job.kind === 'plant out' || (job.kind === 'sow' && p.method === 'direct seed')));
  if (!hits.length || hits.every(p => !!p.planted === on)) return null;
  return hits.reduce((list, p) => setPlanted(list, p.id, on), plantings);
}

/**
 * Grow less of a crop (plan health's "Plan 6"): keep about `keep` of every `have` planned plantings of it, spread
 * over its sowing days (so the year's spread stays), taking out the last of each day first.
 * Single-plant plantings lose plants; patches go whole. Only planted ones stay: asking for fewer means fewer, plants
 * placed by hand (pinned) included. `plantIds`: the crop and its varieties.
 */
export function trimTo(plantings: Planting[], plantIds: string[], have: number, keep: number): Planting[] {
  if (have <= 0 || keep >= have) return plantings;
  const share = Math.max(0, keep) / have;
  const mine = plantings.filter(p => plantIds.includes(p.plantId) && !p.planted);
  const byDay = new Map<string, Planting[]>();
  for (const p of mine) byDay.set(p.plantedOn, [...(byDay.get(p.plantedOn) ?? []), p]);
  const change = new Map<string, Planting | null>();
  // The share kept is carried from one sowing day to the next (in date order), so many small sowings don't each keep
  // one: across the year about `share` of them stay, spread over the same days.
  let seen = 0, kept = 0;
  for (const day of [...byDay.entries()].sort(([a], [b]) => toDay(a) - toDay(b)).map(([, list]) => list)) {
    const units = day.reduce((n, p) => n + unitsOf(p), 0);
    seen += units;
    const keepHere = Math.max(0, Math.min(units, Math.round(seen * share) - kept));
    kept += keepHere;
    let drop = units - keepHere;
    for (const p of [...day].reverse()) {
      if (drop <= 0) break;
      if (p.spots && p.count > 1 && p.count > drop) {
        change.set(p.id, { ...p, count: p.count - drop, spots: p.spots.slice(0, p.count - drop) });
        drop = 0;
      } else {
        change.set(p.id, null);
        drop -= unitsOf(p);
      }
    }
  }
  return plantings.flatMap(p => (change.has(p.id) ? (change.get(p.id) ? [change.get(p.id)!] : []) : [p]));
}
