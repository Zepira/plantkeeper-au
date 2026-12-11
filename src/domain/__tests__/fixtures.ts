import { PlantRecord, type PlantRecordInput } from '../schema';
import type { Climate } from '../types';

/*
 * SYNTHETIC test records and climates. Shaped like real plants and places so the rules can be tested, but the numbers
 * are not data: the catalogue lives in data/plants/. Never shipped in the app.
 */

const sources = (groups: string[]) =>
  Object.fromEntries(groups.map(g => [g, [{ id: 'test-source', checked: '2026-12-12' }]]));
const ALL = ['identity', 'life', 'start', 'space', 'site', 'climate', 'care', 'harvest', 'safety'];

const base = {
  schemaVersion: 2 as const,
  neighbours: { companions: [], apart: [] },
  permaculture: { layer: 'herb' as const, functions: [], zone: 1 as const, guild: [], chopAndDrop: false },
  value: { band: 'medium' as const, retailAud: null },
  safety: { toxicParts: [], pets: { dogs: 'safe' as const, cats: 'safe' as const, horses: 'safe' as const, chickens: 'safe' as const } },
  yield: null,
  provenance: { sources: sources(ALL), confidence: { identity: 'high' as const }, verified: false },
};

export const TOMATO_IN: PlantRecordInput = {
  ...base,
  id: 'tomato',
  identity: { names: { au: 'Tomato', aliases: [] }, latin: 'Solanum lycopersicum', family: 'Solanaceae', kind: 'vegetable', colour: '#C2452D' },
  life: { cycle: 'annual', lifespanYears: [1, 1], firstPickYear: 1, selfSeeds: false, deciduous: false },
  start: {
    methods: [
      { method: 'punnet seed', ok: true, beginnerFriendly: false, weeksToTransplant: 6, sowDepthMm: 5, germTempC: [20, 30], germDays: [6, 14] },
      { method: 'seedling', ok: true, beginnerFriendly: true },
      { method: 'direct seed', ok: false, beginnerFriendly: false, notes: 'Too slow from direct sowing in most places.' },
    ],
    beginnerMethod: 'seedling',
  },
  space: { spacingCm: { inRow: 60, betweenRows: 90 }, squares: 4, heightCm: [100, 150], spreadCm: [50, 70], rootDepthCm: 60, pot: { minDiameterCm: 50, minDepthCm: 45 }, climbs: true, sill: false },
  site: { sun: 'full', sunHoursMin: 6, water: 'medium', ph: [6, 7], frost: 'tender', heat: 'medium', wind: 'low', salt: 'low' },
  climate: { sowMin: 14, growMax: 33, frostTender: true, nightMax: 22, humidTender: true },
  care: [
    { kind: 'stake or trellis', when: { after: 'transplant', weeks: 0 }, howTo: 'Put in a stake at planting.', why: 'Stops the stems snapping.', skill: 'easy' },
    { kind: 'feed', when: { every: 2, unit: 'weeks', during: 'picking' }, howTo: 'Feed with a liquid fertiliser.', why: 'Fruit uses a lot of food.', skill: 'easy' },
    { kind: 'pinch out', when: { after: 'transplant', weeks: 3 }, howTo: 'Pinch out side shoots.', why: 'Fewer, bigger fruit.', skill: 'moderate', optional: true },
  ],
  harvest: { pick: 'continuous', daysToFirstPick: 75, pickWeeks: 10, signs: 'Full colour.', how: 'Twist off.', storage: 'Bench, not fridge.', keepsDays: [3, 7] },
  kitchen: { eatParts: ['fruit'], uses: 'Salads and sauces.', mealTags: ['salad', 'sauce'], kids: { snackable: true, sweet: true }, foodGroup: 'salad' },
  safety: { toxicParts: ['leaves', 'stems'], pets: { dogs: 'mild', cats: 'mild', horses: 'toxic', chickens: 'mild' } },
  beginner: { score: 4, reason: 'Seedlings are easy.', mistakes: [], firstYear: 'Start with a cherry tomato.' },
  neighbours: { companions: [{ id: 'basil', why: 'Same needs.', evidence: 'practical' }], apart: [] },
};

export const ASPARAGUS_IN: PlantRecordInput = {
  ...base,
  id: 'asparagus',
  identity: { names: { au: 'Asparagus', aliases: [] }, latin: 'Asparagus officinalis', family: 'Asparagaceae', kind: 'vegetable', colour: '#5F9150' },
  life: { cycle: 'perennial', lifespanYears: [15, 20], firstPickYear: 3, selfSeeds: false, deciduous: true },
  start: {
    methods: [
      { method: 'crown', ok: true, beginnerFriendly: true },
      { method: 'punnet seed', ok: true, beginnerFriendly: false, weeksToTransplant: 12, notes: 'Adds a year.' },
    ],
    beginnerMethod: 'crown',
  },
  space: { spacingCm: { inRow: 40, betweenRows: 90 }, squares: 2, heightCm: [100, 150], spreadCm: [60, 90], rootDepthCm: 120, pot: null, climbs: false, sill: false },
  site: { sun: 'full', sunHoursMin: 6, water: 'medium', ph: [6.5, 7.5], frost: 'hardy', heat: 'medium', wind: 'medium', salt: 'medium' },
  climate: { sowMin: 10, growMax: 35, frostTender: false },
  care: [
    { kind: 'cut back', when: { climate: 'dormant' }, howTo: 'Cut the yellow ferns to the ground.', why: 'Clears the bed for spring.', skill: 'easy' },
    { kind: 'mulch', when: { season: 'winter', part: 'late' }, howTo: 'Spread compost over the bed.', why: 'Feeds next spring\'s spears.', skill: 'easy' },
  ],
  harvest: { pick: 'continuous', daysToFirstPick: 14, pickWeeks: 8, signs: 'Spears 15–20 cm.', how: 'Snap at the soil.', storage: 'Fridge, upright in water.', keepsDays: [2, 5] },
  kitchen: { eatParts: ['young shoots'], uses: 'Steamed.', mealTags: ['roast'], kids: { snackable: false, sweet: false }, foodGroup: 'cooking veg' },
  beginner: { score: 3, reason: 'Slow to start.', mistakes: ['Picking in the first years.'], firstYear: 'Don\'t pick.' },
};

export const LEMON_IN: PlantRecordInput = {
  ...base,
  id: 'lemon',
  identity: { names: { au: 'Lemon', aliases: [] }, latin: 'Citrus limon', family: 'Rutaceae', kind: 'fruit tree', colour: '#E0C53A' },
  life: { cycle: 'perennial', lifespanYears: [30, 50], firstPickYear: 2, selfSeeds: false, deciduous: false },
  start: { methods: [{ method: 'grafted tree', ok: true, beginnerFriendly: true }], beginnerMethod: 'grafted tree' },
  space: { spacingCm: { inRow: 400, betweenRows: 400 }, squares: 16, heightCm: [200, 500], spreadCm: [200, 400], rootDepthCm: 60, pot: { minDiameterCm: 50, minDepthCm: 50 }, climbs: false, sill: false },
  site: { sun: 'full', sunHoursMin: 6, water: 'medium', ph: [6, 7], frost: 'half-hardy', heat: 'high', wind: 'low', salt: 'low' },
  climate: { sowMin: 13, growMax: 40, frostTender: true },
  care: [
    { kind: 'feed', when: { season: 'spring', part: 'early' }, howTo: 'Feed with citrus food.', why: 'Hungry trees.', skill: 'easy' },
    { kind: 'prune', when: { season: 'spring', fromYear: 2 }, howTo: 'Prune lightly after fruiting.', why: 'Keeps it open.', skill: 'moderate' },
    { kind: 'repot', when: { everyYears: 2, season: 'spring' }, howTo: 'Lift and refresh the mix.', why: 'Pots run out of food.', skill: 'moderate', potsOnly: true },
  ],
  harvest: { pick: 'continuous', daysToFirstPick: 240, pickWeeks: 16, signs: 'Fully yellow.', how: 'Clip with a short stalk.', storage: 'Bench or fridge.', keepsDays: [14, 28] },
  kitchen: { eatParts: ['fruit', 'zest'], uses: 'Drinks and cooking.', mealTags: ['drink', 'baking'], kids: { snackable: false, sweet: false }, foodGroup: 'fruit' },
  safety: { toxicParts: ['peel oils'], pets: { dogs: 'mild', cats: 'mild', horses: 'unknown', chickens: 'safe' } },
  beginner: { score: 4, reason: 'Buy a grafted tree.', mistakes: [], firstYear: 'Pick off the first fruit.' },
  permaculture: { layer: 'sub-canopy', functions: ['pollinator attractor'], zone: 1, guild: [], chopAndDrop: false },
  tree: { yearsToFirstFruit: [2, 3], pollination: 'self-fertile', dwarfOrPot: 'Dwarf trees suit a large pot.' },
};

export const TOMATO = PlantRecord.parse(TOMATO_IN);
export const ASPARAGUS = PlantRecord.parse(ASPARAGUS_IN);
export const LEMON = PlantRecord.parse(LEMON_IN);

const climateBase = { postcode: '0000', place: 'Test', state: 'X', lat: -30, lon: 145, rain: Array(12).fill(50), lastFrost: null, firstFrost: null, period: 'synthetic', source: 'test' };
/** Shaped like a cool southern city. */
export const COOL: Climate = {
  ...climateBase,
  tmin: [14, 14, 12, 9, 7, 5, 4, 5, 6, 8, 10, 12],
  tmax: [26, 26, 24, 20, 17, 14, 13, 15, 17, 20, 22, 24],
  frostDays: [0, 0, 0, 1, 4, 8, 10, 8, 4, 1, 0, 0],
  lastFrost: 260, firstFrost: 120,
};
/** Shaped like a tropical northern city, with a wet season. */
export const TROPIC: Climate = {
  ...climateBase, lat: -12,
  tmin: [25, 25, 24, 24, 22, 20, 19, 21, 23, 25, 25, 25],
  tmax: [32, 32, 32, 33, 32, 31, 30.5, 31, 32, 33, 33, 33],
  frostDays: Array(12).fill(0),
  rain: [400, 350, 300, 100, 20, 0, 0, 5, 15, 70, 140, 250],
};
