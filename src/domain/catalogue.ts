import type { CatalogueRecord, PlantRecord } from './schema';
import type { Category, Plant, Water } from './types';

/*
 * From a schema v2 record to the engine's Plant (windows.ts, garden.ts), so the planting-window rules keep working
 * unchanged. New engine code (care.ts, checks.ts, recommend.ts) reads records directly.
 */

const CATEGORY: Record<PlantRecord['identity']['kind'], Category> = {
  vegetable: 'vegetables', 'bush food': 'vegetables', 'green manure': 'vegetables',
  herb: 'herbs', fruit: 'fruit', 'fruit tree': 'fruit', flower: 'flowers',
};
const WATER: Record<PlantRecord['site']['water'], Water> = { low: 'low', medium: 'moderate', high: 'high' };
/** No pot suits it: bigger than any pot the app offers. */
export const NO_POT_CM = 999;

const SEEDLING_METHODS = ['punnet seed', 'seedling', 'crown', 'tuber', 'cutting', 'grafted tree', 'division', 'runner', 'bulb'];

export function toEnginePlant(r: PlantRecord): Plant {
  const ok = r.start.methods.filter(m => m.ok);
  const direct = ok.some(m => m.method === 'direct seed');
  const raised = ok.some(m => SEEDLING_METHODS.includes(m.method));
  const punnet = ok.find(m => m.method === 'punnet seed');
  return {
    id: r.id,
    name: r.identity.names.au,
    latin: r.identity.latin,
    family: r.identity.family,
    category: CATEGORY[r.identity.kind],
    start: direct && raised ? 'either' : direct ? 'sow' : 'seedling',
    weeksInPunnets: punnet?.weeksToTransplant,
    days: r.harvest.daysToFirstPick,
    pickWeeks: r.harvest.pickWeeks,
    successionWeeks: r.harvest.successionWeeks,
    squares: r.space.squares,
    perSquare: r.space.perSquare,
    heightCm: r.space.heightCm[1],
    sun: r.site.sun === 'full' ? 'full' : 'partial',
    water: WATER[r.site.water],
    difficulty: r.beginner.score >= 4 ? 'easy' : 'moderate',
    minPotCm: r.space.pot?.minDiameterCm ?? NO_POT_CM,
    sill: r.space.sill,
    temp: {
      sowMin: r.climate.sowMin, growMax: r.climate.growMax, frostTender: r.climate.frostTender,
      nightMax: r.climate.nightMax, humidTender: r.climate.humidTender, sowWhile: r.climate.sowWhile,
    },
    care: r.care.filter(c => !c.optional).map(c => c.howTo),
    companions: r.neighbours.companions.map(({ id, why, evidence }) => ({ id, why, evidence })),
    apart: r.neighbours.apart.map(({ id, why, evidence }) => ({ id, why, evidence })),
    verified: r.provenance.verified && r.provenance.verifiedBy && r.provenance.verifiedOn
      ? { by: r.provenance.verifiedBy, on: r.provenance.verifiedOn, sources: allSourceIds(r) }
      : false,
    colour: r.identity.colour,
    variantOf: r.identity.variantOf,
    perennial: r.life.cycle === 'perennial' ? { frost: r.site.frost, chillLow: r.climate.chillHours?.[0] } : undefined,
  };
}

/** Every source id a record cites, once each. */
export function allSourceIds(r: PlantRecord): string[] {
  const refs = [...Object.values(r.provenance.sources).flat(), ...Object.values(r.provenance.fieldSources ?? {}).flat()];
  return [...new Set(refs.filter(Boolean).map(s => s!.id))];
}

/**
 * The plants people mix up with this one by name (identity.lookAlike, ADR 0017), this one first, for a "which one is
 * yours?" choice when adding a plant. Just this one when it has no look-alikes.
 */
export function lookAlikesOf<R extends CatalogueRecord>(record: R, all: readonly R[]): R[] {
  const key = record.identity.lookAlike;
  if (!key) return [record];
  return [record, ...all.filter(r => r.id !== record.id && r.identity.lookAlike === key)];
}

/**
 * The state or territory a postcode is in, from Australia Post's postcode ranges (general knowledge; a few border
 * postcodes cross a state line). Null for an empty or unknown postcode.
 */
export function stateOfPostcode(postcode: string | null | undefined): string | null {
  if (!postcode || !/^\d{4}$/.test(postcode)) return null;
  const n = Number(postcode);
  if ((n >= 200 && n <= 299) || (n >= 2600 && n <= 2618) || (n >= 2900 && n <= 2920)) return 'ACT';
  if (n >= 800 && n <= 999) return 'NT';
  if (n >= 1000 && n <= 2999) return 'NSW';
  if ((n >= 3000 && n <= 3999) || (n >= 8000 && n <= 8999)) return 'VIC';
  if ((n >= 4000 && n <= 4999) || (n >= 9000 && n <= 9999)) return 'QLD';
  if (n >= 5000 && n <= 5999) return 'SA';
  if (n >= 6000 && n <= 6999) return 'WA';
  if (n >= 7000 && n <= 7999) return 'TAS';
  return null;
}

/** Is it a weed in this state: declared (planting or selling it is restricted) or environmental (it spreads into bush)? */
export function weedIn(record: CatalogueRecord, state: string | null | undefined): 'declared' | 'environmental' | null {
  const w = record.safety.weed;
  if (!w || !state) return null;
  const s = state.toUpperCase() as never;
  return w.declared.includes(s) ? 'declared' : w.environmental.includes(s) ? 'environmental' : null;
}

/** Is this plant a declared weed in this state (planting or selling it is restricted)? ADR 0017. */
export const declaredWeedIn = (record: CatalogueRecord, state: string | null | undefined): boolean =>
  !!state && !!record.safety.weed?.declared.includes(state.toUpperCase() as never);
