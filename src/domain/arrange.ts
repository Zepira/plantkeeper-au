import { toEnginePlant } from './catalogue';
import { KEEP_APART_CM, harmed, inShadow, isTall } from './checkPlan';
import { type ISODate, dateOfWeek, toDay, weekOf, yearOf } from './dates';
import { type Area, type Pt, halfSize } from './gardenMap';
import { fitsArea, potOf } from './nextCrop';
import {
  type Footprint, type Planting, type Spot, defaultPatch, footprintInside, footprints, gapBetween, growsAsPatch,
  heightOf, inGround, insideArea, newPlantingId, northIn, overlapsInTime, patchHolds, spacingOf,
} from './plantings';
import type { PlantRecord } from './schema';
import { successionOf } from './succession';
import type { Climate } from './types';

/*
 * Auto-arrange (PLAN §5, §6a.3): fill an area's empty ground with the plants wanted, leaving pinned plants where they
 * are. Pure, and judged by the same rules as a hand-made plan: its result must have no errors from checkPlan.
 *
 * - Tall plants (and climbers) go first, on the south side of the area (true north from the garden and the area's
 *   turn), so they shade nothing; shorter plants fill in to their north. Then thirsty plants together, then the rest.
 * - A spot is taken only where the plant's spacing circle (or patch) is clear of everything in the ground at the same
 *   time, 30 cm clear of plants it should be kept apart from, and not in a taller plant's shadow.
 * - With staggering on, several of a crop go in as batches a few weeks apart (succession.ts), each its own planting.
 * - Small crops go in as patches (one per "planting" wanted); the rest as single plants.
 */

export interface Want {
  plantId: string;
  /** Plantings wanted: plants, or patches for small crops (as the plan's counts). */
  count: number;
}

/** The plan's chosen plants and amounts (D1/M1), as wants for auto-arrange. */
export const wantsFromPlan = (selected: string[], counts: Record<string, number>): Want[] =>
  selected.map(plantId => ({ plantId, count: Math.max(1, Math.round(counts[plantId] || 1)) }));

/** Two lists of wants as one: the larger count of each plant, in the first list's order, then the second's new plants. */
export function mergeWants(a: Want[], b: Want[]): Want[] {
  const more = new Map(b.map(w => [w.plantId, w.count]));
  const out = a.map(w => ({ plantId: w.plantId, count: Math.max(w.count, more.get(w.plantId) ?? 0) }));
  const have = new Set(a.map(w => w.plantId));
  return [...out, ...b.filter(w => !have.has(w.plantId))];
}

export interface ArrangeInput {
  area: Area;
  northDeg: number;
  wants: Want[];
  /** Every planting in the garden; this area's unpinned ones from `from` on are replaced. */
  plantings: Planting[];
  records: Record<string, PlantRecord>;
  climate: Climate;
  /** Plant from this day (each crop from its next planting week). */
  from: ISODate;
  stagger: boolean;
}

export interface ArrangeResult {
  plantings: Planting[];
  /** What didn't fit, or can't grow here. */
  unplaced: (Want & { why: 'no room' | 'climate' | 'container' | 'only trees' | 'unknown plant' })[];
}

const WATER_RANK = { high: 0, medium: 1, low: 2 } as const;
/** Plantings going in within this many days of `from` count as this round's, and are rearranged with it. */
export const REARRANGE_DAYS = 28;

/** The start of a batch, from its engine week (counted from 1 January of `from`'s year, running on past 52). */
function dayOfBatch(from: ISODate, outWeek: number): ISODate {
  const d = dateOfWeek(yearOf(from), Math.ceil(outWeek));
  return toDay(d) < toDay(from) ? from : d;
}

/** Candidate centres in the area's frame, southmost first, then west to east. */
function candidates(a: Area, north: Pt): Pt[] {
  const h = halfSize(a);
  const area = h.x * h.y * 4;
  const step = Math.max(5, Math.round(Math.sqrt(area / 2500) / 5) * 5);
  const south = { x: -north.x, y: -north.y }, east = { x: -north.y, y: north.x };
  const pts: Pt[] = [];
  for (let x = -Math.floor(h.x / step) * step; x <= h.x; x += step) {
    for (let y = -Math.floor(h.y / step) * step; y <= h.y; y += step) if (insideArea(a, { x, y })) pts.push({ x, y });
  }
  const key = (p: Pt) => ({ s: Math.round((p.x * south.x + p.y * south.y) / step), e: p.x * east.x + p.y * east.y });
  return pts.sort((p, q) => key(q).s - key(p).s || key(p).e - key(q).e);
}

/**
 * Neat rows: centres on a lattice at the crop's own spacing (or patch size), lined up from the area's edges, in the
 * same order as `candidates`. Tried first, so each crop sits in straight rows and columns; the finer candidates are
 * the fallback where the lattice has no room.
 */
export function lattice(a: Area, north: Pt, stepX: number, stepY: number): Pt[] {
  const h = halfSize(a);
  if (stepX <= 0 || stepY <= 0 || stepX > h.x * 2 + 0.01 || stepY > h.y * 2 + 0.01) return [];
  const across = Math.floor((h.x * 2 + 0.01) / stepX), down = Math.floor((h.y * 2 + 0.01) / stepY);
  // Centred in the leftover, so the rows sit evenly between the edges.
  const x0 = -((across - 1) * stepX) / 2, y0 = -((down - 1) * stepY) / 2;
  const pts: Pt[] = [];
  for (let i = 0; i < across; i += 1) for (let j = 0; j < down; j += 1) {
    const p = { x: Math.round((x0 + i * stepX) * 10) / 10, y: Math.round((y0 + j * stepY) * 10) / 10 };
    if (insideArea(a, p)) pts.push(p);
  }
  const south = { x: -north.x, y: -north.y }, east = { x: -north.y, y: north.x };
  const key = (p: Pt) => ({ s: Math.round((p.x * south.x + p.y * south.y) / Math.min(stepX, stepY)), e: p.x * east.x + p.y * east.y });
  return pts.sort((p, q) => key(q).s - key(p).s || key(p).e - key(q).e);
}

interface Placed { r: PlantRecord; f: Footprint[]; when: { from: ISODate; to: ISODate } }

export function autoArrange(input: ArrangeInput): ArrangeResult {
  const { area: a, records, climate, from } = input;
  const north = northIn(a, input.northDeg);
  const unplaced: ArrangeResult['unplaced'] = [];
  const fromDay = toDay(from);

  // Keep: other areas, this area's past, and this area's pinned plants.
  const kept: Planting[] = [];
  const pinnedCount: Record<string, number> = {};
  for (const p of input.plantings) {
    const r = records[p.plantId];
    // Only what's in the ground now, or going in within REARRANGE_DAYS, is rearranged: plantings due later (the next
    // season's, from Plan my year) stay where the plan put them, and what's placed now must fit around them.
    const current = p.areaId === a.id && (!r || (toDay(inGround(p, r, climate).to) > fromDay && toDay(inGround(p, r, climate).from) <= fromDay + REARRANGE_DAYS));
    if (!current) { kept.push(p); continue; }
    if (p.patch) {
      if (p.patch.pinned) { kept.push(p); pinnedCount[p.plantId] = (pinnedCount[p.plantId] ?? 0) + 1; }
    } else {
      const spots = (p.spots ?? []).filter(s => s.pinned);
      if (spots.length) { kept.push({ ...p, spots, count: spots.length }); pinnedCount[p.plantId] = (pinnedCount[p.plantId] ?? 0) + spots.length; }
    }
  }
  const taken = kept.map(p => p.id);
  const placed: Placed[] = kept.filter(p => p.areaId === a.id && records[p.plantId])
    .map(p => ({ r: records[p.plantId], f: footprints(p, records[p.plantId]), when: inGround(p, records[p.plantId], climate) }));

  // What to place: one unit per plant (or patch), with its batch date.
  type Unit = { r: PlantRecord; plantedOn: ISODate; batch: number; patch: boolean };
  const units: Unit[] = [];
  const asked: Record<string, number> = {};
  for (const w of input.wants) {
    const r = records[w.plantId];
    const count = Math.max(0, Math.round(w.count) - (pinnedCount[w.plantId] ?? 0));
    if (count <= 0) continue;
    if (!r) { unplaced.push({ ...w, count, why: 'unknown plant' }); continue; }
    if ((potOf(a) || a.kind === 'tree') && !fitsArea(r, a)) { unplaced.push({ ...w, count, why: a.kind === 'tree' ? 'only trees' : 'container' }); continue; }
    const batches = successionOf(toEnginePlant(r), climate, count, weekOf(from), input.stagger);
    if (!batches.length) { unplaced.push({ ...w, count, why: 'climate' }); continue; }
    asked[r.id] = count;
    batches.forEach(b => {
      const plantedOn = dayOfBatch(from, b.cycle.out);
      for (let k = 0; k < b.plantings; k += 1) units.push({ r, plantedOn, batch: b.n, patch: growsAsPatch(r) });
    });
  }
  const tall = (r: PlantRecord) => (heightOf(r) >= 100 || r.space.climbs ? 1 : 0);
  units.sort((u, v) => tall(v.r) - tall(u.r) || WATER_RANK[u.r.site.water] - WATER_RANK[v.r.site.water]
    || heightOf(v.r) - heightOf(u.r) || u.r.id.localeCompare(v.r.id) || u.batch - v.batch);

  const spots = candidates(a, north);
  // Rows run along the area's axis nearest east–west. S: how far south (bigger is further south); E: how far east.
  const alongX = Math.abs(north.y) >= Math.abs(north.x);
  const hh = halfSize(a);
  const hS = alongX ? hh.y : hh.x, hE = alongX ? hh.x : hh.y;
  const sSign = (alongX ? Math.sign(-north.y) : Math.sign(-north.x)) || 1;
  const eSign = (alongX ? Math.sign(-north.y) : Math.sign(north.x)) || 1;
  const S = (p: Pt) => sSign * (alongX ? p.y : p.x);
  const toPt = (sv: number, ev: number): Pt => (alongX ? { x: eSign * ev, y: sSign * sv } : { x: sSign * sv, y: eSign * ev });
  const extentS = (f: Footprint) => (f.kind === 'circle' ? f.r : (alongX ? f.h : f.w) / 2);
  /** Points along one row (its centre `sv`), west to east, at `dE` apart from the west edge. */
  const along = (sv: number, dE: number): Pt[] => {
    const out: Pt[] = [];
    for (let ev = -hE + dE / 2; ev <= hE - dE / 2 + 0.01; ev += dE) {
      const pt = toPt(sv, ev);
      const p = { x: Math.round(pt.x * 10) / 10, y: Math.round(pt.y * 10) / 10 };
      if (insideArea(a, p)) out.push(p);
    }
    return out;
  };
  /** Is the band of rows `sv` ± dS/2 clear of other crops growing at the same time? */
  const bandFree = (plantId: string, when: Placed['when'], sv: number, dS: number) => !placed.some(q => q.r.id !== plantId && overlapsInTime(when, q.when)
    && q.f.some(f => Math.abs(S(f) - sv) < dS / 2 + extentS(f) - 1));
  const rowCandidates = (plantId: string, when: Placed['when'], dE: number, dS: number): Pt[] => {
    const own = placed.filter(q => q.r.id === plantId && overlapsInTime(when, q.when)).flatMap(q => q.f);
    const rows: number[] = [];
    // Its own rows, south first.
    const ownRows = [...new Set(own.map(f => Math.round(S(f) * 10) / 10))].sort((x, y) => y - x);
    rows.push(...ownRows);
    // The rows either side of its block, when free.
    if (ownRows.length) {
      const north = Math.min(...ownRows) - dS, south = Math.max(...ownRows) + dS;
      for (const sv of [south, north]) if (Math.abs(sv) <= hS - dS / 2 + 0.01 && bandFree(plantId, when, sv, dS)) rows.push(sv);
    }
    // The southmost free row.
    for (let sv = hS - dS / 2; sv >= -hS + dS / 2 - 0.01; sv -= 5) {
      if (bandFree(plantId, when, sv, dS)) { rows.push(sv); break; }
    }
    return rows.flatMap(sv => along(sv, dE));
  };
  const rows = new Map<string, Pt[]>();
  const rowsFor = (stepX: number, stepY: number) => {
    const k = `${stepX}x${stepY}`;
    if (!rows.has(k)) rows.set(k, lattice(a, north, stepX, stepY));
    return rows.get(k)!;
  };
  const isPot = !!potOf(a);
  const fits = (r: PlantRecord, f: Footprint, when: Placed['when']) => {
    // Keep spacing circles inside the area (in an area narrower than the circle, on its centre line).
    if (f.kind === 'rect' ? !footprintInside(a, f) : !insideArea(a, f, Math.min(f.r, Math.min(halfSize(a).x, halfSize(a).y)))) return false;
    for (const q of placed) {
      if (!overlapsInTime(when, q.when)) continue;
      const apart = harmed(r, q.r) ? KEEP_APART_CM : 0;
      if (q.f.some(g => gapBetween(f, g) < apart)) return false;
      if (isTall(q.r, r) && r.site.sun !== 'shade-tolerant' && inShadow(q.f, [f], heightOf(q.r) - heightOf(r), north)) return false;
      if (isTall(r, q.r) && q.r.site.sun !== 'shade-tolerant' && inShadow([f], q.f, heightOf(r) - heightOf(q.r), north)) return false;
    }
    return true;
  };

  // Place each unit at the first spot that fits; group single plants of one crop and batch into one planting.
  const made = new Map<string, Planting>();
  const placedCount: Record<string, number> = {};
  for (const u of units) {
    const probe = { id: 'probe', areaId: a.id, plantId: u.r.id, method: u.r.start.beginnerMethod, plantedOn: u.plantedOn };
    const size = u.patch ? defaultPatch(u.r, a) : null;
    const base: Planting = size
      ? { ...probe, patch: { x: 0, y: 0, w: size.w, h: size.h, pinned: false }, count: patchHolds(u.r, size.w, size.h) }
      : { ...probe, spots: [{ x: 0, y: 0, pinned: false }], count: 1 };
    const when = inGround(base, u.r, climate);
    const emptyPot = isPot && !u.patch && !placed.some(q => overlapsInTime(when, q.when));
    let at: Pt | null = emptyPot ? { x: 0, y: 0 } : null;
    if (!at) {
      // Grouped, in rows running east–west, packed from the south edge (tall crops come first, so they take the
      // south rows and shade nothing): along this crop's own rows first, then the free row next to its block, then
      // the southmost row free of other crops, then anywhere on its row grid, then anywhere it fits.
      const dims = u.patch ? { x: size!.w, y: size!.h } : { x: spacingOf(u.r), y: spacingOf(u.r) };
      const grid = rowsFor(dims.x, dims.y);
      const rowCands = rowCandidates(u.r.id, when, alongX ? dims.x : dims.y, alongX ? dims.y : dims.x);
      for (const c of [...rowCands, ...grid, ...spots]) {
        const f: Footprint = u.patch ? { kind: 'rect', x: c.x, y: c.y, w: size!.w, h: size!.h } : { kind: 'circle', x: c.x, y: c.y, r: spacingOf(u.r) / 2 };
        if (fits(u.r, f, when)) { at = c; break; }
      }
    }
    if (!at) continue;
    const f: Footprint = u.patch ? { kind: 'rect', x: at.x, y: at.y, w: size!.w, h: size!.h } : { kind: 'circle', x: at.x, y: at.y, r: spacingOf(u.r) / 2 };
    placed.push({ r: u.r, f: [f], when });
    placedCount[u.r.id] = (placedCount[u.r.id] ?? 0) + 1;
    if (u.patch) {
      const id = newPlantingId(u.r.id, taken);
      taken.push(id);
      made.set(id, { ...base, id, patch: { ...base.patch!, x: at.x, y: at.y } });
    } else {
      const key = `${u.r.id}|${u.plantedOn}`;
      const spot: Spot = { x: at.x, y: at.y, pinned: false };
      const had = made.get(key);
      if (had) made.set(key, { ...had, spots: [...had.spots!, spot], count: had.count + 1 });
      else {
        const id = newPlantingId(u.r.id, taken);
        taken.push(id);
        made.set(key, { ...probe, id, spots: [spot], count: 1 });
      }
    }
  }
  for (const [id, n] of Object.entries(asked)) {
    const left = n - (placedCount[id] ?? 0);
    if (left > 0) unplaced.push({ plantId: id, count: left, why: 'no room' });
  }
  return { plantings: [...kept, ...made.values()], unplaced };
}

/**
 * Succession in one spot: a new planting of `next` where `prev` was, from `plantOn`. Small crops become a patch over
 * the old ground; others are spaced on a grid across it (at least one plant).
 */
export function followOn(prev: Planting, prevRecord: PlantRecord, next: PlantRecord, a: Area, plantOn: ISODate, taken: string[]): Planting {
  const fs = footprints(prev, prevRecord);
  const box = fs.reduce((b, f) => {
    const hw = f.kind === 'circle' ? f.r : f.w / 2, hh = f.kind === 'circle' ? f.r : f.h / 2;
    return { minX: Math.min(b.minX, f.x - hw), maxX: Math.max(b.maxX, f.x + hw), minY: Math.min(b.minY, f.y - hh), maxY: Math.max(b.maxY, f.y + hh) };
  }, { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity });
  const h = halfSize(a);
  const clampBox = { minX: Math.max(box.minX, -h.x), maxX: Math.min(box.maxX, h.x), minY: Math.max(box.minY, -h.y), maxY: Math.min(box.maxY, h.y) };
  const w = Math.max(10, Math.round((clampBox.maxX - clampBox.minX) / 5) * 5), hh = Math.max(10, Math.round((clampBox.maxY - clampBox.minY) / 5) * 5);
  const cx = (clampBox.minX + clampBox.maxX) / 2, cy = (clampBox.minY + clampBox.maxY) / 2;
  const id = newPlantingId(next.id, taken);
  const base = { id, areaId: a.id, plantId: next.id, method: next.start.beginnerMethod, plantedOn: plantOn };
  if (growsAsPatch(next)) return { ...base, patch: { x: cx, y: cy, w, h: hh, pinned: false }, count: patchHolds(next, w, hh) };
  const s = spacingOf(next);
  const across = Math.max(1, Math.floor(w / s)), down = Math.max(1, Math.floor(hh / s));
  const spots: Spot[] = [];
  for (let i = 0; i < across; i += 1) for (let j = 0; j < down; j += 1) {
    spots.push({ x: Math.round(cx - ((across - 1) * s) / 2 + i * s), y: Math.round(cy - ((down - 1) * s) / 2 + j * s), pinned: false });
  }
  return { ...base, spots, count: spots.length };
}

