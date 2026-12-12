import { type Kind, PlantRecord, type StartMethodId } from './schema';

/*
 * A person's own plants (D1 step 11b): rare varieties and gaps in the catalogue, visible only to them
 * (users/{uid}/plants/{id}). Two ways in:
 *   - a variety of a catalogue plant: inherits every field; they override what differs;
 *   - a new plant: the minimum fields (name, kind, life cycle, how to start, timing "same as…", spacing, height, sun,
 *     water). Everything else comes from defaults for its kind, listed as "estimated".
 * The result is a normal schema v2 record (id "own-…"), so the care engine, checks, recommendations and the family
 * tick list treat it like any other plant. Pure.
 *
 * Timing is "same as" a catalogue plant rather than sowing months: the app works months out from each postcode's
 * climate, so a list of months typed for one place would be wrong in another.
 */

export const OWN_PREFIX = 'own-';
export const isOwn = (id: string) => id.startsWith(OWN_PREFIX);

const slug = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'plant';
/** A new id for an own plant that doesn't clash with ones they already have. */
export function ownId(name: string, taken: string[]): string {
  const base = `${OWN_PREFIX}${slug(name)}`;
  let id = base, n = 2;
  while (taken.includes(id)) { id = `${base}-${n}`; n += 1; }
  return id;
}

export interface VarietyInput {
  name: string;
  /** Fields that differ from the parent (kept small on purpose). */
  daysToFirstPick?: number;
  heightCm?: [number, number];
  notes?: string;
}

export function makeVariety(parent: PlantRecord, input: VarietyInput, taken: string[]): PlantRecord {
  const name = input.name.trim();
  const r: PlantRecord = JSON.parse(JSON.stringify(parent));
  r.id = ownId(name, taken);
  r.identity.names = { au: name, aliases: [] };
  r.identity.variantOf = parent.id;
  if (input.daysToFirstPick) r.harvest.daysToFirstPick = input.daysToFirstPick;
  if (input.heightCm) r.space.heightCm = input.heightCm;
  r.neighbours = { companions: parent.neighbours.companions, apart: parent.neighbours.apart };
  r.provenance = {
    ...r.provenance,
    verified: false, verifiedBy: undefined, verifiedOn: undefined,
    notes: `Your plant: a variety of ${parent.identity.names.au} (${parent.id}). Everything else is ${parent.identity.names.au}'s.${input.notes ? ` ${input.notes}` : ''}`,
  };
  return PlantRecord.parse(stripUndefined(r));
}

export interface NewPlantInput {
  name: string;
  latin?: string;
  family?: string;
  kind: Kind;
  cycle: 'annual' | 'biennial' | 'perennial';
  method: StartMethodId;
  /** Catalogue plant whose timing (climate rules and days to harvest) this one follows; null = defaults for its kind. */
  sameAs: PlantRecord | null;
  spacingCm: number;
  heightCm: number;
  sun: 'full' | 'part' | 'shade-tolerant';
  water: 'low' | 'medium' | 'high';
  /** From the ALA name search: is it native to Australia? */
  native?: boolean;
}

/** Defaults by kind for a new plant's unknowns. All "estimated", shown as such. */
const KIND_DEFAULTS: Record<Kind, { sowMin: number; growMax: number; frostTender: boolean; days: number; pickWeeks: number; colour: string; group: PlantRecord['kitchen']['foodGroup'] }> = {
  vegetable: { sowMin: 12, growMax: 32, frostTender: true, days: 70, pickWeeks: 6, colour: '#6F9A55', group: 'cooking veg' },
  herb: { sowMin: 10, growMax: 34, frostTender: false, days: 60, pickWeeks: 16, colour: '#4F8048', group: 'herbs' },
  fruit: { sowMin: 13, growMax: 36, frostTender: true, days: 120, pickWeeks: 6, colour: '#C2452D', group: 'fruit' },
  'fruit tree': { sowMin: 12, growMax: 38, frostTender: false, days: 240, pickWeeks: 8, colour: '#B8923A', group: 'fruit' },
  flower: { sowMin: 14, growMax: 35, frostTender: true, days: 60, pickWeeks: 12, colour: '#D98CA9', group: null },
  'bush food': { sowMin: 12, growMax: 36, frostTender: false, days: 90, pickWeeks: 12, colour: '#5B9673', group: 'cooking veg' },
  'green manure': { sowMin: 8, growMax: 30, frostTender: false, days: 60, pickWeeks: 1, colour: '#7FA65A', group: null },
};

export const ESTIMATED_FIELDS = ['climate rules', 'days to harvest', 'care tasks', 'pot size', 'root depth', 'safety', 'yield', 'kitchen'];

export function makeNewPlant(input: NewPlantInput, taken: string[]): PlantRecord {
  const d = KIND_DEFAULTS[input.kind];
  const like = input.sameAs;
  const perennial = input.cycle === 'perennial';
  const tree = input.kind === 'fruit tree';
  const squares = Math.max(0.5, Math.round((input.spacingCm / 30) ** 2 * 2) / 2);
  const draft = {
    id: ownId(input.name, taken),
    schemaVersion: 2,
    identity: {
      names: { au: input.name.trim(), aliases: [] }, latin: input.latin?.trim() || 'Unknown', family: input.family?.trim() || like?.identity.family || 'Unknown',
      kind: input.kind, colour: like?.identity.colour ?? d.colour,
    },
    life: { cycle: input.cycle, lifespanYears: perennial ? [3, 10] : input.cycle === 'biennial' ? [2, 2] : [1, 1], firstPickYear: tree ? 3 : 1, selfSeeds: false, deciduous: false },
    start: { methods: [{ method: input.method, ok: true, beginnerFriendly: true, needs: [] }], beginnerMethod: input.method },
    space: {
      spacingCm: { inRow: input.spacingCm, betweenRows: input.spacingCm }, squares,
      heightCm: [Math.round(input.heightCm * 0.7), input.heightCm], spreadCm: [Math.round(input.spacingCm * 0.6), input.spacingCm],
      rootDepthCm: tree ? 60 : 30, pot: tree ? { minDiameterCm: 50, minDepthCm: 50 } : { minDiameterCm: Math.max(20, Math.round(input.spacingCm)), minDepthCm: 25 },
      climbs: false, sill: input.heightCm <= 30,
    },
    site: { sun: input.sun, sunHoursMin: input.sun === 'full' ? 6 : input.sun === 'part' ? 4 : 2, water: input.water, ph: [6, 7], frost: d.frostTender ? 'tender' : 'hardy', heat: 'medium', wind: 'medium', salt: 'low' },
    climate: like ? { ...like.climate } : { sowMin: d.sowMin, growMax: d.growMax, frostTender: d.frostTender },
    care: [
      { kind: 'water', when: { every: 1, unit: 'weeks', during: 'growing' }, howTo: 'Water deeply when the top few centimetres of soil are dry.', why: 'Deep, less frequent watering grows deeper roots.', skill: 'easy', optional: false },
      { kind: 'check for pests', when: { every: 2, unit: 'weeks', during: 'growing' }, howTo: 'Look under leaves and at new growth for pests and spots.', why: 'Problems are easier to fix early.', skill: 'easy', optional: false },
      ...(perennial ? [{ kind: 'feed', when: { season: 'spring', part: 'early' }, howTo: 'Feed with compost or a balanced fertiliser.', why: 'Perennials need topping up each year.', skill: 'easy', optional: false }] : []),
    ],
    harvest: {
      pick: 'continuous', daysToFirstPick: like?.harvest.daysToFirstPick ?? d.days, pickWeeks: like?.harvest.pickWeeks ?? d.pickWeeks,
      signs: 'Estimated: check a grower\'s guide for this plant.', how: 'Pick when ready.', storage: 'Estimated.', keepsDays: [2, 7],
    },
    yield: null,
    permaculture: { layer: tree ? 'sub-canopy' : 'herb', functions: [], zone: tree ? 2 : 1, guild: [], chopAndDrop: false },
    neighbours: { companions: [], apart: [] },
    kitchen: { eatParts: d.group ? ['edible parts'] : ['flowers'], uses: 'Your plant.', mealTags: [], kids: { snackable: false, sweet: false }, foodGroup: like?.kitchen.foodGroup ?? d.group },
    value: { band: 'medium', retailAud: null },
    safety: { toxicParts: [], pets: { dogs: 'unknown', cats: 'unknown', horses: 'unknown', chickens: 'unknown' } },
    beginner: { score: 3, reason: 'Your own plant: we don\'t know it yet.', mistakes: [], firstYear: 'Keep notes on how it goes.' },
    ...(tree ? { tree: { yearsToFirstFruit: [2, 5], pollination: 'self-fertile', dwarfOrPot: 'Unknown.' } } : {}),
    provenance: {
      sources: {}, confidence: {}, verified: false,
      notes: `Your plant${input.native ? ' (native to Australia, from the Atlas of Living Australia)' : ''}. Estimated from defaults for a ${input.kind}${like ? ` with timing like ${like.identity.names.au}` : ''}: ${ESTIMATED_FIELDS.join(', ')}.`,
    },
  };
  return PlantRecord.parse(draft);
}

function stripUndefined<T>(v: T): T {
  return JSON.parse(JSON.stringify(v));
}
