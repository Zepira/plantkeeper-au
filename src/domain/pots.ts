import { type Want } from './arrange';
import { type ISODate, toDay } from './dates';
import { type Area, type Pt, areaM2, bounds, isPlanting, newId, overlaps, snap, toLocal, toMap } from './gardenMap';
import { type PlaceInput, addToArea, fillBeds, toPlace } from './placing';
import { growsAsPatch, heightOf, inGround, insideArea, potNeeds, spacingOf } from './plantings';
import type { Planting } from './plantings';
import type { PlantRecord } from './schema';
import type { Climate } from './types';

/*
 * Pot gardens (R3 of the dashboard redesign; UX-PLAN §5c). A pot garden is a zone the person draws (a balcony, a back
 * step, some paving). Fill my garden first fills the beds. Then, for whatever is still to plant, it adds pots to the
 * pot gardens, one plant to a pot, each the smallest standard size that meets the plant's minimum, and packs them in
 * rows with a gap to reach between them. Whatever still doesn't fit becomes the size of a new bed to offer.
 */

/** Standard nursery pot sizes (diameter, cm), and the gap left between pots to reach in and water. */
export const POT_SIZES = [25, 30, 35, 40, 45, 50, 60, 70] as const;
export const POT_GAP_CM = 10;

/**
 * The pot a plant needs: the smallest standard size at least as wide as it needs (potNeeds: its minimum, its mature
 * size for crops), as deep as its roots go. Null if it's no pot plant, or needs a pot bigger than we offer.
 */
export function potFor(r: PlantRecord): { diameterCm: number; depthCm: number } | null {
  const need = potNeeds(r);
  if (!need) return null;
  const d = POT_SIZES.find(s => s >= need.diameterCm) ?? null;
  return d == null ? null : { diameterCm: d, depthCm: Math.max(need.depthCm, Math.round(d * 0.8)) };
}

/**
 * Where a pot of this size fits in a pot garden: the first free spot scanning rows from its north-west corner, inside
 * the zone (kept a radius from its edge) and clear of every bed, pot and tree on the map by POT_GAP_CM. Null when full.
 */
export function freeSpot(zone: Area, diameterCm: number, others: Area[], near?: Pt): Pt | null {
  const r = diameterCm / 2;
  const h = { x: (zone.widthCm ?? 0) / 2, y: (zone.lengthCm ?? 0) / 2 };
  const blockers = others.filter(isPlanting);
  const step = 5;
  const spots: Pt[] = [];
  for (let y = -h.y + r; y <= h.y - r + 0.01; y += step) {
    for (let x = -h.x + r; x <= h.x - r + 0.01; x += step) if (insideArea(zone, { x, y }, r)) spots.push(toMap(zone, { x, y }));
  }
  // Rows from the north-west corner, or (dropped on the map) the free spot nearest where it was dropped.
  if (near) spots.sort((a, b) => Math.hypot(a.x - near.x, a.y - near.y) - Math.hypot(b.x - near.x, b.y - near.y));
  for (const at of spots) {
    const pot: Area = { id: 'probe', kind: 'pot', name: '', shape: 'circle', diameterCm: diameterCm + POT_GAP_CM * 2, x: at.x, y: at.y, rotation: 0 };
    if (blockers.some(b => overlaps(pot, b))) continue;
    return { x: Math.round(at.x), y: Math.round(at.y) };
  }
  return null;
}

/**
 * A plant dropped on a pot garden: a new pot of the right size at the free spot nearest the drop, with the plant in
 * it. Null with a reason when it's no pot plant, the zone is full, or it can't go in now.
 */
export function potInZone(input: PlaceInput, zone: Area, plantId: string, near: Pt): { pot: Area; plantings: Planting[] } | { why: string } {
  const r = input.records[plantId];
  const size = r ? potFor(r) : null;
  if (!r || !size) return { why: 'it doesn’t grow in a pot' };
  const all = Object.values(input.garden.areas);
  const spot = freeSpot(zone, size.diameterCm, all, near);
  if (!spot) return { why: `no room left for a ${size.diameterCm} cm pot` };
  const pot: Area = { id: newId('pot', all.map(a => a.id)), kind: 'pot', name: '', shape: 'circle', diameterCm: size.diameterCm, depthCm: size.depthCm, x: spot.x, y: spot.y, rotation: 0 };
  const res = addToArea({ ...input, garden: { ...input.garden, areas: { ...input.garden.areas, [pot.id]: pot } } }, pot, plantId, 1);
  if (!res.units) return { why: res.why === 'climate' ? 'it can’t go in then' : 'it won’t grow in that pot' };
  return { pot, plantings: res.plantings };
}

export interface FillResult {
  plantings: Planting[];
  /** New pots added to pot gardens. */
  pots: Area[];
  placed: Record<string, number>;
  /** Still to plant: no room in any bed or pot garden. */
  left: Record<string, number>;
}

/** Ground each crop gets per round of Fill my garden, m² (at least one plant or patch). */
export const FILL_STEP_M2 = 0.5;
/** Most rounds (a backstop: a fill stops sooner, once a round puts nothing in). */
export const FILL_MAX_ROUNDS = 12;

/** Share of a planting area's ground that plants can use, for working out fair shares (paths between rows, edges). */
export const PACKING = 0.8;

/** Ground one planting takes in a bed, m², as autoArrange packs it: its patch, or a square of its spacing. */
const groundOf = (r: PlantRecord) => (growsAsPatch(r) ? (900 * r.space.squares) / 1e4 : (spacingOf(r) / 100) ** 2);

/** Ground free for new plants on `from`, m²: the planting areas, less what's growing in them then. */
function freeGround(input: PlaceInput): number {
  const day = toDay(input.from);
  let m2 = 0;
  for (const a of Object.values(input.garden.areas)) {
    if (a.kind === 'pot garden') { m2 += areaM2(a) * 0.5; continue; }
    if (!isPlanting(a)) continue;
    const used = input.plantings.filter(p => p.areaId === a.id && input.records[p.plantId]).reduce((t, p) => {
      const life = inGround(p, input.records[p.plantId], input.climate);
      return toDay(life.from) <= day && toDay(life.to) > day ? t + (p.patch ? (p.patch.w * p.patch.h) / 1e4 : p.count * groundOf(input.records[p.plantId])) : t;
    }, 0);
    m2 += Math.max(0, areaM2(a) * PACKING - used);
  }
  return m2;
}

/** Share `cap` between demands as evenly as it goes: none gets more than it asks, the rest split what's left. */
export function shareOut(items: { id: string; demand: number }[], cap: number): Record<string, number> {
  const out: Record<string, number> = {};
  let left = Math.max(0, cap);
  const rest = [...items].sort((x, y) => x.demand - y.demand);
  while (rest.length) {
    const even = left / rest.length;
    if (rest[0].demand <= even) { out[rest[0].id] = rest[0].demand; left -= rest[0].demand; rest.shift(); } else { for (const x of rest) out[x.id] = even; break; }
  }
  return out;
}

/**
 * Fill my garden: beds first, then new pots in the pot gardens for what's left. In blocks, shared fairly:
 * 1. Each crop's fair share of the free ground is worked out first (shareOut): when room is short, each crop gets an
 *    even share, none more than it needs. Tall crops (1 m or more, climbers) get all they need, and go first.
 * 2. Crop by crop, tall first, each goes in as one block of rows (autoArrange keeps a crop's rows together).
 * 3. Any room left over goes round the crops still short, a little at a time (FILL_STEP_M2), to use up the gaps.
 * Single plants of a crop put in one bed on one day end up as one planting, as if placed in one go.
 */
export function fillGarden(input: PlaceInput, wants: Want[]): FillResult {
  const tallFirst = (id: string) => { const r = input.records[id]; return r ? (r.space.climbs ? 1000 : 0) + heightOf(r) : 0; };
  const isTall = (id: string) => { const r = input.records[id]; return !!r && (r.space.climbs || heightOf(r) >= 100); };
  const start = toPlace(wants, input.plantings, input.records, input.climate, input.from).filter(r => input.records[r.plantId])
    .sort((x, y) => tallFirst(y.plantId) - tallFirst(x.plantId));
  const unit = (id: string) => groundOf(input.records[id]);
  const before = new Set(input.plantings.map(p => p.id));
  let state = input;
  const pots: Area[] = [], placed: Record<string, number> = {};
  const run = (list: Want[]) => {
    const res = fillOnce(state, list);
    state = { ...state, plantings: res.plantings, garden: { ...state.garden, areas: { ...state.garden.areas, ...Object.fromEntries(res.pots.map(p => [p.id, p])) } } };
    pots.push(...res.pots);
    for (const [id, n] of Object.entries(res.placed)) placed[id] = (placed[id] ?? 0) + n;
    return res;
  };

  // 1–2. Fair shares, then each crop as one block.
  const tallNeed = start.filter(r => isTall(r.plantId)).reduce((t, r) => t + r.left * unit(r.plantId), 0);
  const shares = shareOut(start.filter(r => !isTall(r.plantId) && r.left > 0).map(r => ({ id: r.plantId, demand: r.left * unit(r.plantId) })), freeGround(input) - tallNeed);
  const first = start.filter(r => r.left > 0).map(r => ({
    plantId: r.plantId,
    count: r.placed + (isTall(r.plantId) ? r.left : Math.min(r.left, Math.max(1, Math.floor((shares[r.plantId] ?? 0) / unit(r.plantId))))),
  }));
  if (first.length) run(first);

  // 3. Room left over: a little more at a time to the crops still short.
  const target: Record<string, number> = Object.fromEntries(start.map(r => [r.plantId, r.placed + (placed[r.plantId] ?? 0)]));
  const step = Object.fromEntries(start.map(r => [r.plantId, Math.max(1, Math.round(FILL_STEP_M2 / unit(r.plantId)))]));
  const stuck = new Set<string>();
  for (let k = 0; k < FILL_MAX_ROUNDS; k += 1) {
    const open = start.filter(r => !stuck.has(r.plantId) && target[r.plantId] < r.wanted);
    if (!open.length) break;
    for (const r of open) target[r.plantId] = Math.min(r.wanted, target[r.plantId] + step[r.plantId]);
    const res = run(open.map(r => ({ plantId: r.plantId, count: target[r.plantId] })));
    // A crop that couldn't take all of this round's share has no more room: it stops, and the others carry on.
    for (const id of Object.keys(res.left)) stuck.add(id);
  }
  const left: Record<string, number> = {};
  for (const r of start) {
    const n = r.left - (placed[r.plantId] ?? 0);
    if (n > 0) left[r.plantId] = n;
  }
  return { plantings: joinNew(state.plantings, before), pots, placed, left };
}

/** New single-plant plantings of one crop, in one area, on one day, as one planting (the rounds make several). */
function joinNew(list: Planting[], before: Set<string>): Planting[] {
  const out: Planting[] = [], into = new Map<string, number>();
  for (const p of list) {
    if (before.has(p.id) || p.patch || !p.spots) { out.push(p); continue; }
    const key = `${p.areaId}|${p.plantId}|${p.plantedOn}|${p.method}|${p.sownOn ?? ''}`;
    const at = into.get(key);
    if (at == null) { into.set(key, out.length); out.push(p); continue; }
    const had = out[at];
    out[at] = { ...had, spots: [...had.spots!, ...p.spots], count: had.count + p.count };
  }
  return out;
}

function fillOnce(input: PlaceInput, wants: Want[]): FillResult {
  const beds = fillBeds(input, wants);
  let state: PlaceInput = { ...input, plantings: beds.plantings };
  const placed = { ...beds.placed }, left: Record<string, number> = {};
  const pots: Area[] = [];
  const zones = Object.values(input.garden.areas).filter(a => a.kind === 'pot garden');
  for (const [plantId, n] of Object.entries(beds.left)) {
    const r = input.records[plantId], size = r ? potFor(r) : null;
    let need = n;
    while (need > 0 && size && zones.length) {
      const all = [...Object.values(state.garden.areas)];
      let spot: Pt | null = null, zone: Area | null = null;
      for (const z of zones) { spot = freeSpot(z, size.diameterCm, all); if (spot) { zone = z; break; } }
      if (!spot || !zone) break;
      const pot: Area = { id: newId('pot', all.map(a => a.id)), kind: 'pot', name: '', shape: 'circle', diameterCm: size.diameterCm, depthCm: size.depthCm, x: spot.x, y: spot.y, rotation: 0 };
      const garden = { ...state.garden, areas: { ...state.garden.areas, [pot.id]: pot } };
      state = { ...state, garden };
      const res = addToArea(state, pot, plantId, need);
      if (!res.units) {
        // It won't grow in this pot after all (out of season here, or too big): take the pot back.
        const { [pot.id]: _gone, ...rest } = garden.areas;
        state = { ...state, garden: { ...garden, areas: rest } };
        break;
      }
      pots.push(pot);
      state = { ...state, plantings: res.plantings };
      placed[plantId] = (placed[plantId] ?? 0) + res.units;
      need -= res.units;
    }
    if (need > 0) left[plantId] = need;
  }
  return { plantings: state.plantings, pots, placed, left };
}

/**
 * A bed big enough for what's left: 1.2 m wide (reachable from both sides), long enough for the plants' squares
 * (30 cm each), in 30 cm steps from 1.2 m to 6 m. Null when nothing is left.
 */
export function bedForLeftovers(left: Record<string, number>, records: Record<string, PlantRecord>): { widthCm: number; lengthCm: number } | null {
  const squares = Object.entries(left).reduce((s, [id, n]) => {
    const r = records[id];
    if (!r) return s;
    // Patches hold several per square; single plants take their own squares.
    const per = r.space.perSquare && r.space.perSquare > 1 ? 1 / r.space.perSquare : r.space.squares;
    return s + n * per;
  }, 0);
  if (squares <= 0) return null;
  const areaCm2 = squares * 900 * 1.15; // a little room for paths between plants
  const length = Math.min(600, Math.max(120, snap(Math.ceil(areaCm2 / 120 / 30) * 30, 30)));
  return { widthCm: 120, lengthCm: length };
}

/** How many of the wants are still to plant from a day (for the prompt after filling). */
export const stillLeft = (input: PlaceInput, wants: Want[]) => toPlace(wants, input.plantings, input.records, input.climate, input.from).filter(r => r.left > 0);

/* ---------- Pot gardens (U3): what's in one, adding pots, resizing and emptying ---------- */

/** The pots (and grow bags) standing in a pot garden: those whose centre is inside it. */
export function potsIn(zone: Area, areas: Area[]): Area[] {
  return areas.filter(a => (a.kind === 'pot' || a.kind === 'bag') && a.id !== zone.id && insideArea(zone, toLocal(zone, { x: a.x, y: a.y })));
}

/** How many more pots of a size would fit, packed from the north-west corner (stops counting at `most`). */
export function roomFor(zone: Area, areas: Area[], diameterCm: number, most = 50): number {
  let all = [...areas], n = 0;
  while (n < most) {
    const at = freeSpot(zone, diameterCm, all);
    if (!at) break;
    all = [...all, { id: `probe-${n}`, kind: 'pot', name: '', shape: 'circle', diameterCm, x: at.x, y: at.y, rotation: 0 }];
    n += 1;
  }
  return n;
}

export interface ZoneSummary { pots: number; planted: number; room: number; roomSize: number }

/** "14 pots, 9 planted, room for 3 more": pots with something growing in them on or after `day` count as planted. */
export function zoneSummary(zone: Area, areas: Area[], plantings: Planting[], records: Record<string, PlantRecord>, climate: Climate, day: ISODate, roomSize = 30): ZoneSummary {
  const pots = potsIn(zone, areas);
  const planted = pots.filter(p => plantings.some(q => q.areaId === p.id && records[q.plantId] && toDay(inGround(q, records[q.plantId], climate).to) > toDay(day))).length;
  return { pots: pots.length, planted, room: roomFor(zone, areas, roomSize), roomSize };
}

/** Quick start (ADR 0016): the most pots a pot garden is made for in one go. */
export const QUICK_POTS_MAX = 24;

/**
 * A pot garden with room for about `count` pots of a size, for someone who'd rather say "six 40 cm pots" than draw
 * the space. It goes south of everything already in the garden. The pots themselves come with the plan, each sized
 * for its plant, so the space is what matters here.
 */
export function quickPotGarden(count: number, diameterCm: number, existing: Area[]): Area {
  const n = Math.max(1, Math.min(QUICK_POTS_MAX, Math.floor(count)));
  // Pots sit a gap apart and a gap in from the edge; a little wider than deep, like a step or a strip of paving.
  const cell = diameterCm + POT_GAP_CM;
  const cols = Math.max(1, Math.ceil(Math.sqrt(n * 1.5)));
  const rows = Math.ceil(n / cols);
  const w = snap(cols * cell + POT_GAP_CM * 2), l = snap(rows * cell + POT_GAP_CM * 2);
  const there = existing.filter(a => isPlanting(a) || a.kind === 'pot garden').map(bounds);
  const left = there.length ? snap(Math.min(...there.map(b => b.minX))) : 0;
  const top = there.length ? snap(Math.max(...there.map(b => b.maxY)) + 60) : 0;
  return { id: newId('pot-garden', existing.map(a => a.id)), kind: 'pot garden', name: 'Pots', shape: 'rect', widthCm: w, lengthCm: l, x: left + w / 2, y: top + l / 2, rotation: 0 };
}

/** Add `count` empty pots of a size to a pot garden, packed from its north-west corner; fewer when it fills up. */
export function addPots(zone: Area, areas: Area[], count: number, diameterCm: number): Area[] {
  const added: Area[] = [];
  const depthCm = Math.round(diameterCm * 0.8);
  for (let k = 0; k < count; k += 1) {
    const all = [...areas, ...added];
    const at = freeSpot(zone, diameterCm, all);
    if (!at) break;
    added.push({ id: newId('pot', all.map(a => a.id)), kind: 'pot', name: '', shape: 'circle', diameterCm, depthCm, x: at.x, y: at.y, rotation: 0 });
  }
  return added;
}

/** The next standard pot size up (+1) or down (-1), deeper or shallower in step; null at either end. */
export function resizePot(pot: Area, step: 1 | -1): Area | null {
  const d = pot.diameterCm ?? 0;
  const next = step > 0 ? POT_SIZES.find(s => s > d) : [...POT_SIZES].reverse().find(s => s < d);
  if (next == null) return null;
  const depth = pot.depthCm ? Math.round(pot.depthCm * (next / Math.max(1, d))) : Math.round(next * 0.8);
  return { ...pot, diameterCm: next, depthCm: depth };
}

/** Empty a pot from a day: plantings not yet in go; ones growing are pulled out that day (kept for the harvest log). */
export function emptyPot(potId: string, plantings: Planting[], day: ISODate): Planting[] {
  return plantings.flatMap(p => {
    if (p.areaId !== potId) return [p];
    if (toDay(p.plantedOn) >= toDay(day)) return [];
    return [{ ...p, removedOn: p.removedOn && toDay(p.removedOn) < toDay(day) ? p.removedOn : day }];
  });
}
