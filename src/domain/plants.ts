import type { Plant } from './types';

/*
 * The plant table now lives in data/plants/<id>.json (schema v2, docs/adr/0001-plant-data-model.md), built into
 * src/data/catalogue.json by `npm run plants:build`. What stays here is presentation data that isn't about the plant.
 */

/** Starter sets for the picker, as in the original planner. */
export const SETS: [string, string[]][] = [
  ['Salsa', ['tomato', 'capsicum', 'coriander']],
  ['Salad', ['lettuce', 'radish', 'cucumber', 'tomato']],
  ['Cooking herbs', ['basil', 'parsley', 'chives', 'coriander']],
  ['Cut flowers', ['zinnia', 'cosmos', 'sunflower']],
  ['Easy herbs', ['rosemary', 'thyme', 'oregano', 'chives', 'mint']],
  ['Easy first garden', ['lettuce', 'radish', 'beans', 'basil', 'marigold']],
];

/** A plant's tile colour (from its record), with a neutral fallback for plants without one. */
export const FALLBACK_COLOUR = '#B8923A';
export const colourOf = (p: Pick<Plant, 'colour'>): string => p.colour ?? FALLBACK_COLOUR;
