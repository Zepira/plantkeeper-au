import type { Want } from './arrange';
import type { Household } from './checks';
import type { Estimate } from './consumption';
import { type ISODate, toDay } from './dates';
import { MAX_CROPS, cropsAYear, groundCapM2, kgPerUnit, nextStart, unitM2, usefulKg } from './family';
import type { Keeping } from './answers';
import type { Area, Garden } from './gardenMap';
import { type PlaceInput, addToArea, fillBeds } from './placing';
import { type Planting, inGround } from './plantings';
import { POT_GAP_CM, POT_SIZES, freeSpot, potFor, potsIn, roomFor } from './pots';
import type { PlantRecord } from './schema';
import type { Climate } from './types';

/*
 * Tell me what I need (U4b, UX-PLAN §5b): plants first. Pure.
 *
 * 1. The foods the family eats (the consumption estimate) and how much of them to grow: a taste, about half, or as
 *    much as we can. Each food's plantings come from its yield figure (kg a plant, or a 30 cm patch for small crops).
 * 2. Where: pots, beds, or a mix (a few plants of a kind go in pots, more go in a bed; crops that won't grow in a pot
 *    always go in a bed).
 * 3. What you need: pots by size and raised beds (1.2 m wide, up to 2.4 m long), each line with what goes in it.
 *    Given a space in m², the crops that give least for their room are halved, then dropped, until it fits (herbs
 *    last); each change is noted.
 * 4. makeGarden: a garden with the beds in a row and a pot garden south of them, the pots packed in it and every
 *    plant put in place (beds by fillBeds, which puts tall crops on the south side).
 */

export type Ambition = 'taste' | 'half' | 'most';
export const AMBITIONS: Ambition[] = ['taste', 'half', 'most'];
/** Share of what the family eats of each food to aim for. */
export const AMBITION_SHARE: Record<Ambition, number> = { taste: 0.15, half: 0.5, most: 0.9 };
export type Where = 'pots' | 'beds' | 'mix';
/** In a mix, a plant goes in pots when there are this many or fewer of it. */
export const MIX_POTS_UP_TO = 3;
/** Most of one crop proposed, m² of ground (as family.ts MAX_SUGGEST_M2). */
export const MAX_CROP_M2 = 10;
/** Plants proposed when a food has no yield figure yet: two of an annual, one of a perennial (a herb, a tree). */
export const NO_FIGURE_COUNT = 2;
const noFigureCount = (r: PlantRecord) => (r.life.cycle === 'perennial' ? 1 : NO_FIGURE_COUNT);
/** Raised beds proposed: 1.2 m wide, up to 2.4 m long. A path this wide is counted around each bed. */
export const BED_W = 120;
export const BED_MAX_L = 240;
export const PATH_CM = 60;
const SQUARE_CM2 = 900;

export interface NeedLine {
  plantId: string;
  /** Plantings in the ground at once: plants, or 30 cm patches for small crops (the plan's counts). */
  count: number;
  /** Rounds of it a year, one after another (quick crops); Plan my year adds the later rounds. */
  crops: number;
  patch: boolean;
  where: 'pot' | 'bed';
  /** Pots: the size, how many of the plantings go in each, and how many pots. */
  pot?: { diameterCm: number; depthCm: number; perPot: number; pots: number };
  /** Kg a year this many should give, typical; null without a yield figure. */
  kgYear: number | null;
  why: string;
}
export interface Proposal {
  lines: NeedLine[];
  pots: { diameterCm: number; depthCm: number; count: number }[];
  beds: { widthCm: number; lengthCm: number }[];
  /** Ground it takes with paths and gaps, m². */
  footprintM2: number;
  /** Foods left out, and why. */
  dropped: { plantId: string; why: string }[];
  /** What was cut to fit the space ("halved the tomatoes"). */
  trimmed: string[];
}

const isPatch = (r: PlantRecord) => (r.space.perSquare ?? 1) > 1;
const name = (r: PlantRecord) => r.identity.names.au.toLowerCase();
export { MAX_CROPS, cropsAYear, kgPerUnit };

function potLine(r: PlantRecord, count: number): NeedLine['pot'] | null {
  let size = potFor(r);
  if (!size) return null;
  if (isPatch(r)) {
    // A whole patch (as the yield figure counts it) in a round pot: wide enough for the square, only as deep as needed.
    const side = Math.sqrt(SQUARE_CM2 * r.space.squares);
    const d = POT_SIZES.find(s => s >= Math.max(size!.diameterCm, Math.ceil(side * Math.SQRT2) + 2));
    if (d) size = { diameterCm: d, depthCm: Math.max(r.space.pot!.minDepthCm, 20) };
  }
  // One plant, or one patch (the biggest square the pot holds), to a pot.
  return { ...size, perPot: 1, pots: count };
}

/** Squares a line takes in a bed. */
const squaresOf = (r: PlantRecord, count: number) => count * r.space.squares;

/** Beds 1.2 m wide for this many squares, up to 2.4 m long each (in 30 cm steps, at least 1.2 m). */
export function bedsFor(squares: number): { widthCm: number; lengthCm: number }[] {
  if (squares <= 0) return [];
  const lengthCm = Math.ceil((squares * SQUARE_CM2 * 1.15) / BED_W / 30) * 30; // a little room between plants
  const out: { widthCm: number; lengthCm: number }[] = [];
  for (let left = lengthCm; left > 0; left -= BED_MAX_L) out.push({ widthCm: BED_W, lengthCm: Math.max(BED_W, Math.min(BED_MAX_L, left)) });
  return out;
}

const potFoot = (d: number) => ((d + POT_GAP_CM * 2) ** 2) / 1e4;
const bedFoot = (b: { widthCm: number; lengthCm: number }) => ((b.widthCm + PATH_CM) * (b.lengthCm + PATH_CM)) / 1e4;

function summarise(lines: NeedLine[], records: Record<string, PlantRecord>): Pick<Proposal, 'pots' | 'beds' | 'footprintM2'> {
  const bySize = new Map<string, { diameterCm: number; depthCm: number; count: number }>();
  for (const l of lines) {
    if (!l.pot) continue;
    // One size of pot, as deep as the deepest plant in that size needs.
    const key = String(l.pot.diameterCm);
    const g = bySize.get(key);
    if (g) { g.count += l.pot.pots; g.depthCm = Math.max(g.depthCm, l.pot.depthCm); } else bySize.set(key, { diameterCm: l.pot.diameterCm, depthCm: l.pot.depthCm, count: l.pot.pots });
  }
  const pots = [...bySize.values()].sort((a, b) => b.diameterCm - a.diameterCm);
  const beds = bedsFor(lines.filter(l => l.where === 'bed').reduce((s, l) => s + squaresOf(records[l.plantId], l.count), 0));
  const footprintM2 = pots.reduce((s, p) => s + p.count * potFoot(p.diameterCm), 0) + beds.reduce((s, b) => s + bedFoot(b), 0);
  return { pots, beds, footprintM2: Math.round(footprintM2 * 10) / 10 };
}

/** The ground one line takes, m², for choosing what to cut. */
function lineFoot(l: NeedLine, r: PlantRecord): number {
  return l.pot ? l.pot.pots * potFoot(l.pot.diameterCm) : (squaresOf(r, l.count) * SQUARE_CM2 * 1.15 * 1.5) / 1e4;
}

function lineFor(r: PlantRecord, count: number, where: Where, kgYearEach: number | null, crops = 1): NeedLine | { why: string } {
  const patch = isPatch(r);
  const pot = potLine(r, count);
  const inPot = where === 'pots' || (where === 'mix' && pot && (count <= MIX_POTS_UP_TO || r.identity.kind === 'herb'));
  if (where === 'pots' && !pot) return { why: 'needs the ground, not a pot' };
  const kgYear = kgYearEach == null ? null : Math.round(kgYearEach * count * crops * 10) / 10;
  const unit = patch ? ['patch', 'patches'] : r.identity.kind === 'fruit tree' ? ['tree', 'trees'] : ['plant', 'plants'];
  const what = `${count} ${count === 1 ? unit[0] : unit[1]}${crops > 1 ? `, ${crops} rounds a year` : ''}`;
  const amount = kgYear == null ? `no yield figure yet, so ${count === 1 ? 'one' : 'a couple'} to start` : `about ${kgYear} kg a year`;
  if (inPot && pot) {
    return { plantId: r.id, count, crops, patch, where: 'pot', pot, kgYear, why: `${what} (${amount}), ${pot.perPot > 1 ? `${pot.perPot} to a` : 'one to a'} ${pot.diameterCm} cm pot` };
  }
  const reason = !pot ? 'too big for a pot' : where === 'mix' ? 'enough of them for a bed' : 'in a bed';
  return { plantId: r.id, count, crops, patch, where: 'bed', kgYear, why: `${what} (${amount}), ${reason}` };
}

export interface NeedInput {
  estimate: Estimate;
  records: Record<string, PlantRecord>;
  climate: Climate;
  today: ISODate;
  ambition: Ambition;
  where: Where;
  /** Rough space, m² (null when not sure). */
  spaceM2: number | null;
  /** How the household keeps food: given, each food is sized by its job (no more than can be eaten or kept). */
  keeping?: Keeping;
}

/** What you need for the foods the family eats: plantings, pots and beds, trimmed to the space when given. */
export function whatYouNeed(input: NeedInput): Proposal {
  const { estimate, records, climate, today, ambition, where } = input;
  const share = AMBITION_SHARE[ambition];
  const dropped: Proposal['dropped'] = [];
  let lines: NeedLine[] = [];
  for (const f of estimate.foods) {
    const r = records[f.id];
    if (!r) continue;
    if (!nextStart(r, climate, today)) { dropped.push({ plantId: r.id, why: 'doesn’t grow in your climate' }); continue; }
    const each = kgPerUnit(r);
    const crops = cropsAYear(r, climate);
    const cap = Math.max(1, Math.floor(Math.min(MAX_CROP_M2, groundCapM2(r, climate)) / unitM2(r)));
    // Sized by job when we know how the house keeps food: a glut no one can store or preserve isn't worth growing.
    const target = Math.min(f.kgPerYear.typical * share, input.keeping ? usefulKg(r, f.kgPerYear.typical, input.keeping, climate, today) : Infinity);
    const count = each ? Math.min(cap, Math.max(1, Math.ceil(target / each / crops))) : noFigureCount(r);
    const line = lineFor(r, count, where, each, crops);
    if ('plantId' in line) lines.push(line); else dropped.push({ plantId: r.id, why: line.why });
  }

  // Fit the space: halve the crop that gives least for its room (kg a year per m²), then drop it, until it fits. Herbs
  // go last (a little goes a long way); crops without a yield figure count as giving least.
  const trimmed: string[] = [];
  const halved = new Set<string>();
  if (input.spaceM2 != null && input.spaceM2 > 0) {
    while (lines.length && summarise(lines, records).footprintM2 > input.spaceM2) {
      const herb = (l: NeedLine) => (records[l.plantId].identity.kind === 'herb' ? 1 : 0);
      const worth = (l: NeedLine) => (l.kgYear ?? 0) / lineFoot(l, records[l.plantId]);
      const big = [...lines].sort((a, b) => herb(a) - herb(b) || worth(a) - worth(b) || lineFoot(b, records[b.plantId]) - lineFoot(a, records[a.plantId]))[0];
      const r = records[big.plantId];
      if (big.count > 1 && !halved.has(big.plantId)) {
        halved.add(big.plantId);
        const n = Math.ceil(big.count / 2);
        const line = lineFor(r, n, where, kgPerUnit(r), big.crops) as NeedLine;
        lines = lines.map(l => (l === big ? line : l));
        trimmed.push(`halved the ${name(r)}`);
      } else {
        lines = lines.filter(l => l !== big);
        trimmed.push(`dropped the ${name(r)}`);
        dropped.push({ plantId: r.id, why: 'no room in that space' });
      }
    }
  }
  // "Halved, then dropped" reads as just dropped.
  const said = trimmed.filter(t => !(t.startsWith('halved the ') && trimmed.includes(t.replace('halved', 'dropped'))));
  lines.sort((a, b) => (a.where === b.where ? name(records[a.plantId]).localeCompare(name(records[b.plantId])) : a.where === 'bed' ? -1 : 1));
  return { lines, ...summarise(lines, records), dropped, trimmed: said };
}

/** The plan's wants from a proposal (selected plants and counts). */
export const wantsOf = (p: Proposal): Want[] => p.lines.map(l => ({ plantId: l.plantId, count: l.count }));

/**
 * Make my garden: a new garden with the proposal's beds in a row (west to east, a path between) and a pot garden south
 * of them with the pots packed in it, every plant put in place from `from`. Plants that can't go in yet are left for
 * the plan (they're in its counts).
 */
export function makeGarden(p: Proposal, base: { id: string; name: string; postcode: string }, ctx: {
  records: Record<string, PlantRecord>; climate: Climate; household: Household; from: ISODate; stagger: boolean;
}): { garden: Garden; plantings: Planting[] } {
  const areas: Record<string, Area> = {};
  let x = 0;
  const longest = Math.max(0, ...p.beds.map(b => b.lengthCm));
  p.beds.forEach((b, k) => {
    const id = `bed-${k + 1}`;
    // Lined up along the north edge.
    areas[id] = { id, kind: 'bed', name: `Bed ${k + 1}`, shape: 'rect', widthCm: b.widthCm, lengthCm: b.lengthCm, depthCm: 30, x: x + b.widthCm / 2, y: b.lengthCm / 2, rotation: 0 };
    x += b.widthCm + PATH_CM;
  });
  const potCount = p.pots.reduce((s, q) => s + q.count, 0);
  let zone: Area | null = null;
  if (potCount) {
    const cell = Math.max(...p.pots.map(q => q.diameterCm)) + POT_GAP_CM * 2;
    const cols = Math.max(1, Math.ceil(Math.sqrt(potCount * 1.6)));
    const rows = Math.ceil(potCount / cols) + 1; // a spare row, as pots of mixed sizes don't pack perfectly
    const w = cols * cell + POT_GAP_CM * 2, l = rows * cell + POT_GAP_CM * 2;
    zone = { id: 'pot-garden-1', kind: 'pot garden', name: 'Pots', shape: 'rect', widthCm: w, lengthCm: l, x: w / 2, y: (longest ? longest + PATH_CM : 0) + l / 2, rotation: 0 };
    areas[zone.id] = zone;
  }
  let input: PlaceInput = { garden: { ...base, northDeg: 0, areas }, plantings: [], records: ctx.records, climate: ctx.climate, household: ctx.household, from: ctx.from, stagger: ctx.stagger };

  // Beds: everything meant for them, shared out best bed first.
  const bedWants = p.lines.filter(l => l.where === 'bed').map(l => ({ plantId: l.plantId, count: l.count }));
  if (bedWants.length && p.beds.length) input = { ...input, plantings: fillBeds(input, bedWants).plantings };

  // Pots: the biggest first, packed from the zone's north-west corner, each with its plantings.
  if (zone) {
    let n = 0;
    const potLines = p.lines.filter(l => l.pot && l.where === 'pot').sort((a, b) => b.pot!.diameterCm - a.pot!.diameterCm);
    for (const l of potLines) {
      let left = l.count;
      for (let k = 0; k < l.pot!.pots && left > 0; k += 1) {
        const all = Object.values(input.garden.areas);
        const spot = freeSpot(zone, l.pot!.diameterCm, all);
        if (!spot) break;
        n += 1;
        const pot: Area = { id: `pot-${n}`, kind: 'pot', name: '', shape: 'circle', diameterCm: l.pot!.diameterCm, depthCm: l.pot!.depthCm, x: spot.x, y: spot.y, rotation: 0 };
        const garden = { ...input.garden, areas: { ...input.garden.areas, [pot.id]: pot } };
        const res = addToArea({ ...input, garden }, pot, l.plantId, Math.min(left, l.pot!.perPot));
        // An empty pot still belongs to the garden: its plant goes in later (it can't go in from `from`).
        input = { ...input, garden, plantings: res.units ? res.plantings : input.plantings };
        left -= res.units || l.pot!.perPot;
      }
    }
    // Shrink the zone to the pots packed in it (it was sized for the biggest pot), keeping a gap around them.
    const pots = Object.values(input.garden.areas).filter(a => a.kind === 'pot');
    if (pots.length) {
      const g = POT_GAP_CM;
      const x0 = Math.min(...pots.map(a => a.x - a.diameterCm! / 2)) - g, x1 = Math.max(...pots.map(a => a.x + a.diameterCm! / 2)) + g;
      const y0 = Math.min(...pots.map(a => a.y - a.diameterCm! / 2)) - g, y1 = Math.max(...pots.map(a => a.y + a.diameterCm! / 2)) + g;
      const fitted: Area = { ...zone, x: (x0 + x1) / 2, y: (y0 + y1) / 2, widthCm: Math.ceil(x1 - x0), lengthCm: Math.ceil(y1 - y0) };
      input = { ...input, garden: { ...input.garden, areas: { ...input.garden.areas, [zone.id]: fitted } } };
    }
  }
  return { garden: input.garden, plantings: input.plantings };
}

/* ---------- In reverse (UX-PLAN §5b): what the room left in a garden's pot gardens would add ---------- */

export interface SparePick { plantId: string; pots: number; kgYear: number | null }
export interface SpareRoom {
  /** Room for this many more 30 cm pots across the pot gardens, plus empty pots already there. */
  room: number;
  empty: number;
  picks: SparePick[];
}

/**
 * The room left in a garden's pot gardens, and what it could grow: the foods with the biggest gaps (kg a year the
 * family eats that the garden doesn't cover) that grow in pots here, a pot each, bigger pots taking more of the room.
 */
export function spareRoom(garden: Garden, plantings: Planting[], records: Record<string, PlantRecord>, climate: Climate, day: ISODate,
  gaps: { plantId: string; gapKg: number }[], most = 4): SpareRoom {
  const areas = Object.values(garden.areas);
  const zones = areas.filter(a => a.kind === 'pot garden');
  const potsAll = zones.flatMap(z => potsIn(z, areas));
  const growing = (id: string) => plantings.some(p => p.areaId === id && records[p.plantId] && toDay(inGround(p, records[p.plantId], climate).to) > toDay(day));
  const empty = potsAll.filter(p => !growing(p.id)).length;
  const room = zones.reduce((n, z) => n + roomFor(z, areas, 30), 0);
  let left = room + empty;
  const picks: SparePick[] = [];
  for (const g of [...gaps].sort((a, b) => b.gapKg - a.gapKg)) {
    const r = records[g.plantId];
    const size = r ? potFor(r) : null;
    if (!r || !size || !nextStart(r, climate, day) || left <= 0) continue;
    const share = Math.max(1, Math.round((size.diameterCm / 30) ** 2));
    const each = kgPerUnit(r), crops = cropsAYear(r, climate);
    const want = each ? Math.min(Math.ceil(g.gapKg / (each * crops)), Math.max(1, Math.floor(groundCapM2(r, climate) / unitM2(r)))) : 1;
    const pots = Math.min(most, want, Math.floor(left / share));
    if (pots < 1) continue;
    picks.push({ plantId: r.id, pots, kgYear: each ? Math.round(each * crops * pots * 10) / 10 : null });
    left -= pots * share;
  }
  return { room, empty, picks };
}

/* ---------- Auto-calculate everything (Settings › About us) ---------- */

/**
 * The whole plan from the family's needs, for "auto-calculate everything": every food they eat that grows here, sized
 * by its job (as much of the year as the house can eat while it crops, store or preserve: usefulKg), aiming at as much
 * as we can. Plants in the plan that aren't foods (flowers, herbs with no figure) stay as they were.
 */
export function autoPlan(input: Omit<NeedInput, 'ambition' | 'spaceM2'>, current: { selected: string[]; counts: Record<string, number> }): { selected: string[]; counts: Record<string, number> } {
  const p = whatYouNeed({ ...input, ambition: 'most', spaceM2: null });
  const foods = new Set(input.estimate.foods.map(f => f.id));
  const keep = current.selected.filter(id => !foods.has(id));
  const counts: Record<string, number> = Object.fromEntries(keep.filter(id => current.counts[id] != null).map(id => [id, current.counts[id]]));
  for (const l of p.lines) counts[l.plantId] = l.count;
  return { selected: [...keep, ...p.lines.map(l => l.plantId)], counts };
}
