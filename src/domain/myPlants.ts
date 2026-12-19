import { type CareTask, type GlanceAnswer, NOW_DAYS, careTasksFor, establishedYears, glanceOf } from './care';
import { type ISODate, addDays, daysBetween, toDay } from './dates';
import { type Garden, KIND_WORD, type Place, isPlanting, newId } from './gardenMap';
import { GENERAL_MARK } from './generalCare';
import { potOf } from './nextCrop';
import { type Planting, newPlantingId } from './plantings';
import type { CatalogueRecord } from './schema';
import type { Climate } from './types';

/*
 * My plants (ADR 0017, G4): the plants someone already has, in the places they grow, with care at a glance and the
 * next job for each. Pure.
 *
 * A plant can go into a drawn area or into a place (a name, no drawing). Its age is rough: new this year, a young
 * plant, or established; plantedOn is set back that far, so the care engine treats an established shrub as three years
 * in and gives this year's pruning, deadheading and cuttings straight away, repeating each year.
 */

export type RoughAge = 'new' | 'young' | 'established';
export const AGE_WORDS: Record<RoughAge, string> = { new: 'New this year', young: '1 to 3 years old', established: 'Established' };

/** The ages worth asking about for a plant: an annual is always new; a short-lived perennial is new or established. */
export function agesFor(r: CatalogueRecord): RoughAge[] {
  if (r.life.cycle !== 'perennial') return ['new'];
  return establishedYears(r) >= 3 ? ['new', 'young', 'established'] : ['new', 'established'];
}

/** The plantedOn a rough age stands for. */
export function plantedOnFor(age: RoughAge, r: CatalogueRecord, today: ISODate): ISODate {
  if (age === 'new' || r.life.cycle !== 'perennial') return today;
  return addDays(today, -365 * (age === 'young' ? Math.min(2, establishedYears(r)) : establishedYears(r)));
}

/** Its age in words, from plantedOn. */
export function ageWords(p: Pick<Planting, 'plantedOn' | 'about'>, today: ISODate): string {
  const years = Math.floor(daysBetween(p.plantedOn, today) / 365);
  if (years < 1) return p.about ? 'New this year' : 'Planted this year';
  const n = years === 1 ? 'a year' : `${years} years`;
  return p.about ? `About ${n} old` : `Planted ${n} ago`;
}

/* ---------- Places ---------- */

export const newPlaceId = (garden: Garden) => newId('place', [...Object.keys(garden.places ?? {}), ...Object.keys(garden.areas)]);

/** A garden with a new place in it. */
export function addPlace(garden: Garden, name: string, extra: Omit<Place, 'id' | 'name'> = {}): { garden: Garden; place: Place } {
  const place: Place = { id: newPlaceId(garden), name: name.trim().slice(0, 40) || 'My garden', ...extra };
  return { garden: { ...garden, places: { ...(garden.places ?? {}), [place.id]: place } }, place };
}

/** Somewhere a plant can be: a drawn planting area or a place. */
export interface Where { id: string; name: string; drawn: boolean; pots: boolean }

export function placesOf(garden: Garden): Where[] {
  const drawn = Object.values(garden.areas).filter(isPlanting).map(a => ({ id: a.id, name: a.name || KIND_WORD[a.kind], drawn: true, pots: !!potOf(a) }));
  const places = Object.values(garden.places ?? {}).map(p => ({ id: p.id, name: p.name, drawn: false, pots: !!p.pots }));
  return [...places, ...drawn];
}

export const whereOf = (garden: Garden, id: string): Where | undefined => placesOf(garden).find(w => w.id === id);

/* ---------- Adding a plant ---------- */

export interface AddPlantInput {
  record: CatalogueRecord;
  /** A place or a drawn area. */
  whereId: string;
  age: RoughAge;
  count?: number;
  heightCm?: number;
  today: ISODate;
  /** Planting ids already in the garden. */
  taken: string[];
}

/** One planting for a plant they already have: already in the ground (planted), its age set back roughly. */
export function addPlant(input: AddPlantInput): Planting {
  const { record: r, age, today } = input;
  const count = Math.max(1, Math.min(200, Math.round(input.count ?? 1)));
  return {
    id: newPlantingId(r.id, input.taken),
    areaId: input.whereId,
    plantId: r.id,
    method: r.start.beginnerMethod,
    plantedOn: plantedOnFor(age, r, today),
    count,
    spots: Array.from({ length: count }, () => ({ x: 0, y: 0, pinned: false })),
    planted: true,
    ...(age !== 'new' && r.life.cycle === 'perennial' ? { about: true } : {}),
    ...(input.heightCm ? { heightCm: Math.round(input.heightCm) } : {}),
    addedOn: today,
  };
}

/* ---------- The list ---------- */

export interface MyPlant {
  planting: Planting;
  record: CatalogueRecord;
  name: string;
  age: string;
  /** Care at a glance: deadhead, cut back, prune, cuttings. */
  glance: GlanceAnswer[];
  /** The next job (not watering or feeding), within a year; one whose window opened in the last few weeks counts. */
  next: CareTask | null;
  /** Care is general for its kind, not for this plant (a plant the catalogue doesn't have). */
  general: boolean;
  verified: boolean;
}

export interface MyPlace { where: Where; plants: MyPlant[] }

export interface MyPlantsInput {
  garden: Garden;
  plantings: Planting[];
  records: Record<string, CatalogueRecord>;
  climate: Climate;
  today: ISODate;
}

const ROUTINE = new Set(['water', 'feed']);

/** Their plants by place (places first, then drawn areas), each place's plants by name. Only what's in the ground. */
export function myPlants(input: MyPlantsInput): MyPlace[] {
  const { garden, plantings, records, climate, today } = input;
  const out: MyPlace[] = [];
  for (const where of placesOf(garden)) {
    const plants: MyPlant[] = [];
    for (const p of plantings) {
      const r = records[p.plantId];
      if (p.areaId !== where.id || !r || !p.planted || (p.removedOn && toDay(p.removedOn) <= toDay(today))) continue;
      const cp = { id: p.id, plantId: p.plantId, method: p.method, plantedOn: p.plantedOn, sownOn: p.sownOn, heightCm: p.heightCm };
      // From a few weeks back, as care at a glance does: a window that opened lately (cuttings, say) is still now.
      const next = careTasksFor(cp, r, climate, addDays(today, -NOW_DAYS), addDays(today, 365)).find(t => !ROUTINE.has(t.kind)) ?? null;
      plants.push({
        planting: p, record: r, name: r.identity.names.au, age: ageWords(p, today),
        glance: glanceOf(r, climate, today, cp), next,
        general: !!r.provenance.notes?.includes(GENERAL_MARK), verified: r.provenance.verified,
      });
    }
    if (plants.length) out.push({ where, plants: plants.sort((a, b) => a.name.localeCompare(b.name)) });
  }
  return out;
}
