import { addDays, type ISODate } from './dates';
import { type GeneralCare, type OrnamentalKind, OrnamentalRecord } from './schema';
import { ownId } from './userPlants';

/*
 * General care (ADR 0017, G3): a plant the catalogue doesn't have still gets care, from what applies to most plants of
 * its kind (data/general-care/<kind>.json). The result is a person's own plant ("own-…"), an OrnamentalRecord like any
 * other, so the care engine and care at a glance work on it; everything in it is labelled general and unverified.
 * Pure.
 */

/** In a plant's provenance notes when its care is general for its kind. */
export const GENERAL_MARK = 'not for this plant.';
export const GENERAL_NOTE = (g: GeneralCare) => `General care for ${g.name.toLowerCase()}, ${GENERAL_MARK} Check a label, a nursery or a book for its own needs.`;

export interface GeneralPlantInput {
  name: string;
  kind: OrnamentalKind;
  latin?: string;
}

/** The general care for a kind, if there is one. */
export const generalCareFor = (kind: string, all: readonly GeneralCare[]) => all.find(g => g.kind === kind);

/** A person's own ornamental, cared for by its kind's general care. */
export function makeGeneralPlant(input: GeneralPlantInput, general: GeneralCare, taken: string[], today: ISODate): OrnamentalRecord {
  const d = general.defaults;
  const note = GENERAL_NOTE(general);
  const source = general.provenance.sources.care;
  return OrnamentalRecord.parse({
    id: ownId(input.name, taken),
    schemaVersion: 4,
    identity: { names: { au: input.name.trim(), aliases: [] }, latin: input.latin?.trim() || 'Unknown', family: 'Unknown', kind: input.kind, colour: '#8AA37B' },
    life: { cycle: d.cycle, lifespanYears: d.lifespanYears, firstPickYear: 1, selfSeeds: false, deciduous: d.deciduous },
    start: { methods: [{ method: d.start, ok: true, beginnerFriendly: true, needs: [] }], beginnerMethod: d.start },
    space: {
      spacingCm: { inRow: d.spacingCm, betweenRows: d.spacingCm }, squares: Math.max(0.25, (d.spacingCm / 30) ** 2),
      heightCm: d.heightCm, spreadCm: d.spreadCm, rootDepthCm: d.rootDepthCm, pot: null, climbs: input.kind === 'climber', sill: false,
    },
    site: { sun: d.sun, sunHoursMin: d.sun === 'full' ? 6 : d.sun === 'part' ? 3 : 1, water: d.water, ph: [6, 7.5], frost: d.frost, heat: 'medium', wind: 'medium', salt: 'low' },
    climate: { sowMin: 8, growMax: 34, frostTender: d.frost === 'tender' },
    care: general.care,
    glance: general.glance,
    yield: null,
    permaculture: { layer: input.kind === 'tree' ? 'sub-canopy' : input.kind === 'climber' ? 'vine' : input.kind === 'groundcover' ? 'groundcover' : 'shrub', functions: [], zone: 1, guild: [], chopAndDrop: false },
    neighbours: { companions: [], apart: [] },
    safety: { toxicParts: [], pets: { dogs: 'unknown', cats: 'unknown', horses: 'unknown', chickens: 'unknown' } },
    beginner: { score: 3, reason: note, mistakes: (general.glance.dont ?? []).map(x => x.what), firstYear: note },
    provenance: {
      sources: { care: source, identity: source, life: source, start: source, space: source, site: source, climate: source, safety: source },
      confidence: { care: 'low', identity: 'low', life: 'low', start: 'low', space: 'low', site: 'low', climate: 'low', safety: 'low' },
      verified: false,
      notes: `${note} Added ${addDays(today, 0)}. Size, site, climate and safety are guesses for a ${input.kind}; pet safety is unknown.`,
    },
  });
}
