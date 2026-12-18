import { Keeping } from './answers';
import { type ISODate, addDays, toDay } from './dates';
import { type FamilyInput, type FamilyPicture, cropsAYear, feedMyFamily, foodOf, kgPerUnit, tooMuch, usefulKg, yearSummary } from './family';
import { isPlanting } from './gardenMap';
import { type PlaceInput, addToArea, unitsOf } from './placing';
import { type Planting, inGround, isPinned, picksOf } from './plantings';
import type { PlantRecord } from './schema';

/*
 * Even it out (PANTRY-MODEL "Planning with it", step 3). Pure.
 *
 * Tries a few changes to the garden's plan and keeps the ones that cover more weeks of the year, each scored by
 * running the whole pantry year again (feedMyFamily), so a change counts only if the food is actually eaten, fresh
 * or kept, not just grown:
 *
 * - spread: a glut crop's plantings that go in together are split, the later half going in one picking-season later;
 * - gap crop: a crop the family eats, timed to be picked in the hungry gap, put where there's room then;
 * - swap: part of a glut crop (the plantings plan health says are too many) taken out, and a gap crop grown instead;
 * - shift: when the glut crop is itself what the gap needs, fewer of it now and some going in for the gap.
 *
 * A gap crop the family already has too much of isn't offered on its own: shift does that without adding to the glut.
 *
 * Only planned plantings change: anything planted or pinned stays. A long-keeping variety would be a fourth kind,
 * but the catalogue has no variety keeping data yet (DATA-GAPS).
 */

export type IdeaKind = 'spread' | 'gap crop' | 'swap' | 'shift';

export interface Idea {
  kind: IdeaKind;
  /** The foods it changes (catalogue plant ids). */
  plantIds: string[];
  title: string;
  detail: string;
  /** The garden's plantings with the change made. */
  plantings: Planting[];
  /** Plants each changed food would have growing at once, for the plan's counts. */
  counts: Record<string, number>;
  /** The year with the change, for the before and after chart. */
  after: FamilyPicture;
  /** Weeks covered, before and after; kg eaten from the garden (fresh or kept) gained; spare kg cut (negative: more). */
  weeks: { before: number; after: number };
  kgGained: number;
  spareCut: number;
}

export interface EvenInput {
  /** The family's year, as Feed my family works it out (its plantings are replaced by place.plantings). */
  family: Omit<FamilyInput, 'plantings'>;
  /** The garden, for putting plants in (place.from is today). */
  place: PlaceInput;
}

/** Most ideas offered at once. */
export const MAX_IDEAS = 3;
/** Foods tried as gap crops (the ones the family eats most of in the gap). */
const GAP_CANDIDATES = 6;
/** The most plants (or patches) of a gap crop suggested in one idea. */
const MOST_GAP_UNITS = 24;
const MOST_GAP_PATCHES = 6;

const eatenFromGarden = (p: FamilyPicture) => p.foods.reduce((t, f) => t + (f.pantry
  ? f.pantry.fresh.reduce((a, b) => a + b, 0) + f.pantry.fromStore.reduce((a, b) => a + b, 0) + f.pantry.fromPreserves.reduce((a, b) => a + b, 0)
  : f.need.reduce((a, n, k) => a + Math.min(n, f.supply.typical[k]), 0)), 0);
const spareOf = (p: FamilyPicture) => yearSummary(p).spareKg;

/** A planting the ideas may change: only planned, not pinned, and still to come or growing after today. */
function changeable(p: Planting, records: Record<string, PlantRecord>, input: EvenInput): boolean {
  const r = records[p.plantId];
  return !!r && !p.planted && !isPinned(p) && toDay(inGround(p, r, input.place.climate).to) > toDay(input.place.from);
}

/** Put `count` of a plant into the garden from a day, area by area (its own areas first), as many as fit. */
function putIn(place: PlaceInput, plantings: Planting[], plantId: string, count: number, from: ISODate, prefer: string[] = []): { plantings: Planting[]; units: number } {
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

const weeksWord = (n: number) => `${n} week${n === 1 ? '' : 's'}`;

export function evenItOut(input: EvenInput, max = MAX_IDEAS): Idea[] {
  const { place, family } = input;
  const { records, climate } = place;
  const today = place.from;
  const picture = (plantings: Planting[]) => feedMyFamily({ ...family, plantings });
  const before = picture(place.plantings);
  const summary = yearSummary(before);
  const baseEaten = eatenFromGarden(before), baseSpare = spareOf(before);
  const foods = new Set(family.estimate.foods.map(f => f.id));
  const name = (id: string) => records[id]?.identity.names.au.toLowerCase() ?? id;
  const ofFood = (p: Planting, food: string) => { const r = records[p.plantId]; return !!r && foodOf(r, foods) === food; };

  const candidates: Omit<Idea, 'after' | 'weeks' | 'kgGained' | 'spareCut'>[] = [];

  // Gap crops: what the family eats in the hungry gap, timed to be picked then.
  const gap = summary.hungryGap;
  const gapCrops: { plantId: string; count: number; from: ISODate; holds: number }[] = [];
  const keeping = family.keeping ?? Keeping.parse({});
  if (gap) {
    const gapStart = addDays(before.start, gap.from * 7);
    const ranked = before.foods
      .map(f => ({ f, kg: f.need.slice(gap.from, gap.to + 1).reduce((a, b) => a + b, 0) - f.supply.typical.slice(gap.from, gap.to + 1).reduce((a, b) => a + b, 0) }))
      .filter(x => x.kg > 0.5 && records[x.f.id] && kgPerUnit(records[x.f.id]))
      .sort((a, b) => b.kg - a.kg).slice(0, GAP_CANDIDATES);
    for (const { f, kg } of ranked) {
      const r = records[f.id];
      const per = kgPerUnit(r)!;
      const sow = addDays(gapStart, -r.harvest.daysToFirstPick);
      const from = toDay(sow) < toDay(today) ? today : sow;
      // One sowing feeds only its own picking weeks (and what keeps from them): size it to that, not the whole gap.
      const oneCrop = usefulKg(r, f.needKg, keeping, climate, from) / Math.max(1, cropsAYear(r, climate));
      const most = r.space.perSquare && r.space.perSquare >= 4 ? MOST_GAP_PATCHES : MOST_GAP_UNITS;
      gapCrops.push({ plantId: r.id, count: Math.max(1, Math.min(most, Math.ceil(Math.min(kg, oneCrop) / per))), from, holds: r.harvest.holdsWeeks ?? 0 });
    }
  }
  /** When the plantings added in an idea are picked, in words. */
  const pickedWords = (added: Planting[]) => {
    const picks = added.map(p => records[p.plantId] && picksOf(p, records[p.plantId], climate)).filter((x): x is { first: ISODate; last: ISODate } => !!x);
    if (!picks.length) return '';
    const first = picks.reduce((a, b) => (toDay(b.first) < toDay(a.first) ? b : a)).first;
    const last = picks.reduce((a, b) => (toDay(b.last) > toDay(a.last) ? b : a)).last;
    return spanWords(first, last);
  };
  const units = (plantId: string, n: number) => (records[plantId]?.space.perSquare && records[plantId].space.perSquare! >= 4 ? `${n} ${n === 1 ? 'patch' : 'patches'}` : `${n} ${n === 1 ? 'plant' : 'plants'}`);

  const gluts = tooMuch(before, place.plantings, records, climate, today, family.keeping);
  for (const g of gapCrops) {
    if (gluts.some(t => t.plantId === g.plantId)) continue;
    const res = putIn(place, place.plantings, g.plantId, g.count, g.from);
    if (!res.units) continue;
    const added = res.plantings.slice(place.plantings.length);
    const stands = g.holds >= 4 ? ` It can stand in the ground for about ${weeksWord(g.holds)}, so you pick it as you need it.` : '';
    candidates.push({
      kind: 'gap crop', plantIds: [g.plantId], plantings: res.plantings, counts: { [g.plantId]: res.units },
      title: `Grow ${name(g.plantId)} for when the garden runs short`,
      detail: `${units(g.plantId, res.units)}, picked ${pickedWords(added)}, when the garden gives you little.${stands}`,
    });
  }

  // Too much of one food: spread its plantings, or swap some for a gap crop.
  for (const t of gluts) {
    const r = records[t.plantId];
    if (!r) continue;
    const mine = place.plantings.filter(p => ofFood(p, t.plantId) && changeable(p, records, input))
      .sort((a, b) => toDay(a.plantedOn) - toDay(b.plantedOn));
    if (!mine.length) continue;

    // Spread: the plantings going in within three weeks of the first; the later half moves a picking season on.
    // One planting of several single plants splits the same way: the first half of its plants stay.
    const first = toDay(mine[0].plantedOn);
    const together = mine.filter(p => toDay(p.plantedOn) - first <= 21);
    const total = together.reduce((n, p) => n + unitsOf(p), 0);
    const split = together.length === 1 && together[0].spots && together[0].count >= 2 ? together[0] : null;
    if (together.length >= 2 || split) {
      const moving = split ? [] : together.slice(Math.ceil(together.length / 2));
      const units = split ? Math.floor(split.count / 2) : moving.reduce((n, p) => n + unitsOf(p), 0);
      const shift = Math.max(3, r.harvest.pickWeeks) * 7;
      const later = addDays(mine[0].plantedOn, shift);
      const gone = new Set(moving.map(p => p.id));
      const left = split
        ? place.plantings.map(p => (p.id === split.id ? { ...p, count: p.count - units, spots: p.spots!.slice(0, p.count - units) } : p))
        : place.plantings.filter(p => !gone.has(p.id));
      const res = putIn(place, left, r.id, units, later, (split ? [split] : moving).map(p => p.areaId));
      if (res.units >= units) {
        candidates.push({
          kind: 'spread', plantIds: [r.id], plantings: res.plantings, counts: {},
          title: `Spread the ${name(r.id)} out`,
          detail: `Put ${units} of ${total} in about ${weeksWord(Math.round(shift / 7))} later, so they're picked one after the other instead of all at once.`,
        });
      }
    }

    // Swap: take out what's past enough (latest first) and grow the best gap crop in the room.
    if (gapCrops.length) {
      const cut: Planting[] = [];
      let cutUnits = 0;
      for (const p of [...mine].reverse()) {
        if (cutUnits >= t.have - t.enough) break;
        cut.push(p);
        cutUnits += unitsOf(p);
      }
      if (cut.length) {
        const gone = new Set(cut.map(p => p.id));
        const kept = place.plantings.filter(p => !gone.has(p.id));
        const own = gapCrops.find(x => x.plantId === r.id);
        if (own) {
          const res = putIn(place, kept, r.id, own.count, own.from, cut.map(p => p.areaId));
          const added = res.plantings.slice(kept.length);
          if (res.units) {
            candidates.push({
              kind: 'shift', plantIds: [r.id], plantings: res.plantings, counts: {},
              title: `Grow less ${name(r.id)} now and some for later`,
              detail: `${units(r.id, cutUnits)} fewer now (about ${Math.round(t.spareKg)} kg is spare), and ${units(r.id, res.units)} going in later, picked ${pickedWords(added)}, when the garden gives you little.`,
            });
          }
        }
        for (const g of gapCrops.filter(x => x.plantId !== r.id)) {
          const res = putIn(place, kept, g.plantId, g.count, g.from, cut.map(p => p.areaId));
          if (!res.units) continue;
          const added = res.plantings.slice(kept.length);
          candidates.push({
            kind: 'swap', plantIds: [r.id, g.plantId], plantings: res.plantings,
            counts: { [r.id]: Math.max(1, t.have - cutUnits), [g.plantId]: res.units },
            title: `Swap some ${name(r.id)} for ${name(g.plantId)}`,
            detail: `${units(r.id, cutUnits)} fewer of the ${name(r.id)} (about ${Math.round(t.spareKg)} kg is spare now), and ${units(g.plantId, res.units)} of ${name(g.plantId)}, picked ${pickedWords(added)}, when the garden gives you little.`,
          });
          break;
        }
      }
    }
  }

  // Score each by the whole pantry year again; keep what covers more weeks, or eats more from the garden.
  const ideas: Idea[] = [];
  for (const c of candidates) {
    const after = picture(c.plantings);
    const s = yearSummary(after);
    const kgGained = eatenFromGarden(after) - baseEaten;
    const idea: Idea = { ...c, after, weeks: { before: summary.coveredWeeks, after: s.coveredWeeks }, kgGained, spareCut: baseSpare - spareOf(after) };
    const better = s.coveredWeeks > summary.coveredWeeks || (s.coveredWeeks === summary.coveredWeeks && kgGained >= 1);
    // Not if it grows more to throw away than it adds to the table.
    if (better && -idea.spareCut <= Math.max(kgGained, 0)) ideas.push(idea);
  }
  const gain = (i: Idea) => i.weeks.after - i.weeks.before;
  ideas.sort((a, b) => gain(b) - gain(a) || b.kgGained - a.kgGained || b.spareCut - a.spareCut);
  // One idea per food, so the list isn't three versions of the same change.
  const seen = new Set<string>();
  return ideas.filter(i => {
    const key = i.plantIds[i.plantIds.length - 1];
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).slice(0, max);
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** "June to August", or "June", for two dates. */
export function spanWords(from: ISODate, to: ISODate): string {
  const a = MONTHS[Number(from.slice(5, 7)) - 1], b = MONTHS[Number(to.slice(5, 7)) - 1];
  return a === b ? a : `${a} to ${b}`;
}
