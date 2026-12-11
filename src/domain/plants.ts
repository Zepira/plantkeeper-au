import type { Plant } from './types';

/*
 * The starting plant table: the same 19 plants as the Garden Planner artifact, rewritten for Australia.
 *
 * - Timing is temperature rules, not "weeks after last frost": see windows.ts.
 * - Space is in 30 cm squares (the square-foot method in metric). The square counts match the original's sq ft values.
 * - Care tips name Australian pests and use metric units.
 * - Companion pairs keep the original's pairings; the reasons are reworded and some ids (fennel, onion, corn, cabbage)
 *   point at plants that aren't in the table yet. They start working as those plants are added.
 *
 * NOT VERIFIED. Every number here is general horticultural knowledge drafted for this prototype. Each record says
 * verified: false until someone checks it against published Australian sources (docs/PLANT-DATA.md says how).
 */
export const PLANTS: Plant[] = [
  {
    id: 'tomato', name: 'Tomato', latin: 'Solanum lycopersicum', family: 'Solanaceae', category: 'vegetables',
    start: 'seedling', weeksInPunnets: 6, days: 75, pickWeeks: 10, squares: 4, heightCm: 150,
    sun: 'full', water: 'regular', difficulty: 'easy', minPotCm: 50, sill: false,
    temp: { sowMin: 14, growMax: 33, frostTender: true, nightMax: 22, humidTender: true },
    care: [
      'Stake or cage at planting time; tall varieties reach 1.5 m',
      'Water deeply at the base two or three times a week, more in heatwaves',
      'Pick at first colour and ripen indoors if fruit fly is about',
      'Mulch well, and keep the soil evenly moist to avoid blossom end rot',
    ],
    companions: [
      { id: 'basil', why: 'Basil is said to deter aphids and whitefly, and the two like the same conditions' },
      { id: 'carrot', why: 'Carrots use the soil under the tomato without competing for light' },
      { id: 'marigold', why: 'French marigolds are used against root-knot nematodes' },
    ],
    apart: [
      { id: 'fennel', why: 'Fennel is reported to slow the growth of most vegetables near it' },
      { id: 'cabbage', why: 'Both are hungry feeders and compete for nutrients' },
    ],
    verified: false,
  },
  {
    id: 'capsicum', name: 'Capsicum', latin: 'Capsicum annuum', family: 'Solanaceae', category: 'vegetables',
    start: 'seedling', weeksInPunnets: 8, days: 70, pickWeeks: 8, squares: 2, heightCm: 70,
    sun: 'full', water: 'regular', difficulty: 'easy', minPotCm: 40, sill: false,
    temp: { sowMin: 16, growMax: 34, frostTender: true, humidTender: true },
    care: [
      'Needs warm soil: plant out once nights stay above about 12 °C',
      'Green capsicums are unripe; leave them on for red, yellow or orange',
      'Even watering prevents blossom end rot',
      'Net or bag fruit where Queensland fruit fly is a problem',
    ],
    companions: [
      { id: 'tomato', why: 'Same needs and timing, so they share a bed easily' },
      { id: 'basil', why: 'Basil is said to deter aphids' },
      { id: 'carrot', why: 'Carrots loosen the soil and do not compete' },
    ],
    apart: [{ id: 'fennel', why: 'Fennel is reported to slow capsicum growth' }],
    verified: false,
  },
  {
    id: 'lettuce', name: 'Lettuce', latin: 'Lactuca sativa', family: 'Asteraceae', category: 'vegetables',
    start: 'either', weeksInPunnets: 4, days: 45, pickWeeks: 5, squares: 1, perSquare: 4, heightCm: 25,
    sun: 'partial', water: 'regular', difficulty: 'easy', minPotCm: 25, sill: true,
    temp: { sowMin: 8, growMax: 31.5, frostTender: false, humidTender: true },
    care: [
      'A cool-season crop: bolts quickly in hot weather',
      'Pick outer leaves and the plant keeps growing',
      'Give afternoon shade in summer, or grow it in the cooler months',
      'Sow a little every two or three weeks for a steady supply',
    ],
    companions: [
      { id: 'carrot', why: 'Different root depths, so they do not compete' },
      { id: 'radish', why: 'Radishes are up and out before the lettuce needs the room' },
    ],
    apart: [],
    verified: false,
  },
  {
    id: 'carrot', name: 'Carrot', latin: 'Daucus carota', family: 'Apiaceae', category: 'vegetables',
    start: 'sow', days: 75, pickWeeks: 8, squares: 1, perSquare: 16, heightCm: 30,
    sun: 'full', water: 'moderate', difficulty: 'moderate', minPotCm: 30, sill: false,
    temp: { sowMin: 10, growMax: 30, frostTender: false, humidTender: true },
    care: [
      'Sow direct; carrots do not transplant',
      'Keep the seed bed damp until seedlings show, about 2 weeks',
      'Thin to 5 cm apart; rocks and fresh manure make forked roots',
      'Hill soil over the shoulders so they do not turn green',
    ],
    companions: [
      { id: 'tomato', why: 'Carrots use the soil under the tomato without competing for light' },
      { id: 'lettuce', why: 'Different root depths, so they make good neighbours' },
      { id: 'onion', why: 'Onion scent is said to confuse carrot pests' },
    ],
    apart: [],
    verified: false,
  },
  {
    id: 'cucumber', name: 'Cucumber', latin: 'Cucumis sativus', family: 'Cucurbitaceae', category: 'vegetables',
    start: 'either', weeksInPunnets: 3, days: 55, pickWeeks: 8, squares: 4, heightCm: 150,
    sun: 'full', water: 'high', difficulty: 'easy', minPotCm: 35, sill: false,
    temp: { sowMin: 16, growMax: 34, frostTender: true, humidTender: true },
    care: [
      'Grow up a trellis to save space and keep fruit clean',
      'Pick small and often; big cucumbers turn bitter and slow the plant',
      'Water deeply and mulch heavily through summer',
      'Watch for powdery mildew late in the season; water the soil, not the leaves',
    ],
    companions: [
      { id: 'beans', why: 'Beans add nitrogen that cucumbers use' },
      { id: 'corn', why: 'Corn gives shade and shelter from wind' },
    ],
    apart: [{ id: 'melon', why: 'Close relatives that share pests and diseases' }],
    verified: false,
  },
  {
    id: 'beans', name: 'Bush beans', latin: 'Phaseolus vulgaris', family: 'Fabaceae', category: 'vegetables',
    start: 'sow', days: 55, pickWeeks: 6, squares: 2, perSquare: 9, heightCm: 50,
    sun: 'full', water: 'moderate', difficulty: 'easy', minPotCm: 25, sill: false,
    temp: { sowMin: 16, growMax: 32, frostTender: true, humidTender: true },
    care: [
      'Sow direct into warm soil; seed rots in cold, wet ground',
      'Pick every two or three days to keep the plants producing',
      'Water the soil, not the leaves, to avoid rust and mildew',
      'Dig the plants back in when finished; the roots add nitrogen',
    ],
    companions: [
      { id: 'corn', why: 'The classic three-sisters pairing' },
      { id: 'cucumber', why: 'Beans add nitrogen that cucumbers use' },
    ],
    apart: [{ id: 'onion', why: 'Onions and their relatives are said to stunt beans' }],
    verified: false,
  },
  {
    id: 'zucchini', name: 'Zucchini', latin: 'Cucurbita pepo', family: 'Cucurbitaceae', category: 'vegetables',
    start: 'either', weeksInPunnets: 3, days: 50, pickWeeks: 10, squares: 6, heightCm: 70,
    sun: 'full', water: 'regular', difficulty: 'easy', minPotCm: 35, sill: false,
    temp: { sowMin: 16, growMax: 34, frostTender: true, humidTender: true },
    care: [
      'Pick at 15 to 20 cm; check every day, they grow fast',
      'Hand-pollinate with a soft brush if fruit shrivels while small',
      'Give it room: one plant spreads over a metre',
      'Remove mildewed lower leaves to let air through',
    ],
    companions: [
      { id: 'corn', why: 'Zucchini shades the soil, corn gives structure' },
      { id: 'beans', why: 'Part of the three-sisters pairing' },
    ],
    apart: [],
    verified: false,
  },
  {
    id: 'radish', name: 'Radish', latin: 'Raphanus sativus', family: 'Brassicaceae', category: 'vegetables',
    start: 'sow', days: 28, pickWeeks: 2, squares: 0.5, perSquare: 16, heightCm: 15,
    sun: 'partial', water: 'moderate', difficulty: 'easy', minPotCm: 25, sill: true,
    temp: { sowMin: 8, growMax: 32, frostTender: false },
    care: [
      'Fastest crop in the garden: ready in about four weeks',
      'Sow a short row every week or two',
      'Pull promptly; left too long they go woody and hot',
      'Sow among slow crops to mark the rows',
    ],
    companions: [
      { id: 'lettuce', why: 'Radishes are up and out before the lettuce needs the room' },
      { id: 'carrot', why: 'Radishes mark the row and are pulled before the carrots need space' },
    ],
    apart: [],
    verified: false,
  },
  {
    id: 'basil', name: 'Basil', latin: 'Ocimum basilicum', family: 'Lamiaceae', category: 'herbs',
    start: 'either', weeksInPunnets: 6, days: 40, pickWeeks: 14, squares: 1, heightCm: 45,
    sun: 'full', water: 'regular', difficulty: 'easy', minPotCm: 25, sill: true,
    temp: { sowMin: 16, growMax: 35, frostTender: true },
    care: [
      'Pinch out flower spikes to keep the leaves coming',
      'Pick from the top so the plant branches',
      'Water in the morning; it sulks in cold, wet soil',
      'Dies with the first cold nights; take cuttings to keep on a sunny sill',
    ],
    companions: [
      { id: 'tomato', why: 'Basil is said to deter aphids and whitefly' },
      { id: 'capsicum', why: 'Basil is said to deter aphids' },
    ],
    apart: [{ id: 'sage', why: 'Sage likes it much drier than basil does' }],
    verified: false,
  },
  {
    id: 'coriander', name: 'Coriander', latin: 'Coriandrum sativum', family: 'Apiaceae', category: 'herbs',
    start: 'sow', days: 40, pickWeeks: 5, squares: 1, heightCm: 40,
    sun: 'partial', water: 'moderate', difficulty: 'easy', minPotCm: 25, sill: true,
    temp: { sowMin: 8, growMax: 31, frostTender: false, humidTender: true },
    care: [
      'A cool-season herb: sow in autumn and early spring in most of Australia',
      'Bolts to seed in heat; sow every few weeks',
      'Sow direct, it resents transplanting',
      'Let a few plants seed for coriander seed and next year\'s crop',
    ],
    companions: [],
    apart: [{ id: 'fennel', why: 'Close relatives; they can cross and fennel slows growth' }],
    verified: false,
  },
  {
    id: 'mint', name: 'Mint', latin: 'Mentha spp.', family: 'Lamiaceae', category: 'herbs',
    start: 'seedling', days: 30, pickWeeks: 30, squares: 2, heightCm: 40,
    sun: 'partial', water: 'high', difficulty: 'easy', minPotCm: 35, sill: false,
    temp: { sowMin: 10, growMax: 35, frostTender: false },
    care: [
      'Always grow it in a pot: it runs and takes over a bed',
      'Pick often to keep it bushy',
      'Cut back hard in late summer for fresh growth',
      'Strikes easily from cuttings in a glass of water',
    ],
    companions: [{ id: 'cabbage', why: 'Mint is said to deter cabbage white butterflies' }],
    apart: [],
    verified: false,
  },
  {
    id: 'parsley', name: 'Parsley', latin: 'Petroselinum crispum', family: 'Apiaceae', category: 'herbs',
    start: 'either', weeksInPunnets: 8, days: 75, pickWeeks: 20, squares: 1, heightCm: 35,
    sun: 'partial', water: 'regular', difficulty: 'moderate', minPotCm: 25, sill: true,
    temp: { sowMin: 10, growMax: 30, frostTender: false, humidTender: true },
    care: [
      'Slow to come up: soak seed overnight and keep the bed damp for three weeks',
      'Pick outer stems and leave the centre to grow',
      'Lives two years, then flowers and dies; sow again each year',
      'Flowers bring in hoverflies and other helpful insects',
    ],
    companions: [
      { id: 'tomato', why: 'Its flowers bring in helpful insects' },
      { id: 'carrot', why: 'Same family, similar needs' },
    ],
    apart: [],
    verified: false,
  },
  {
    id: 'chives', name: 'Chives', latin: 'Allium schoenoprasum', family: 'Amaryllidaceae', category: 'herbs',
    start: 'either', weeksInPunnets: 8, days: 60, pickWeeks: 20, squares: 0.5, heightCm: 30,
    sun: 'full', water: 'moderate', difficulty: 'easy', minPotCm: 25, sill: true,
    temp: { sowMin: 10, growMax: 32, frostTender: false },
    care: [
      'Cut to about 5 cm above the soil and it regrows',
      'Divide the clump every three or four years',
      'The flowers are edible and bees love them',
      'One of the few onion relatives that copes with part shade',
    ],
    companions: [
      { id: 'carrot', why: 'Onion scent is said to confuse carrot pests' },
      { id: 'tomato', why: 'Said to deter aphids' },
    ],
    apart: [{ id: 'beans', why: 'Onions and their relatives are said to stunt beans' }],
    verified: false,
  },
  {
    id: 'marigold', name: 'Marigold', latin: 'Tagetes patula', family: 'Asteraceae', category: 'flowers',
    start: 'either', weeksInPunnets: 6, days: 55, pickWeeks: 14, squares: 1, heightCm: 40,
    sun: 'full', water: 'low', difficulty: 'easy', minPotCm: 25, sill: true,
    temp: { sowMin: 15, growMax: 35, frostTender: true },
    care: [
      'Deadhead to keep it flowering',
      'Dot through the vegetable beds to bring in helpful insects',
      'Copes with dry spells once established',
      'Save the seed heads for next year',
    ],
    companions: [
      { id: 'tomato', why: 'French marigolds are used against root-knot nematodes' },
      { id: 'cucumber', why: 'Said to bring in predators of cucumber pests' },
    ],
    apart: [],
    verified: false,
  },
  {
    id: 'zinnia', name: 'Zinnia', latin: 'Zinnia elegans', family: 'Asteraceae', category: 'flowers',
    start: 'sow', days: 60, pickWeeks: 12, squares: 1, heightCm: 70,
    sun: 'full', water: 'moderate', difficulty: 'easy', minPotCm: 30, sill: false,
    temp: { sowMin: 16, growMax: 37, frostTender: true },
    care: [
      'Sow direct into warm soil',
      'The more you cut, the more it flowers',
      'Give it space; crowded plants get powdery mildew',
      'Brings in butterflies and native bees',
    ],
    companions: [],
    apart: [],
    verified: false,
  },
  {
    id: 'sunflower', name: 'Sunflower', latin: 'Helianthus annuus', family: 'Asteraceae', category: 'flowers',
    start: 'sow', days: 80, pickWeeks: 4, squares: 2, heightCm: 200,
    sun: 'full', water: 'moderate', difficulty: 'easy', minPotCm: 35, sill: false,
    temp: { sowMin: 16, growMax: 38, frostTender: true },
    care: [
      'Sow direct; the taproot dislikes being moved',
      'Stake tall kinds before summer winds',
      'Plant on the south side of the bed so it does not shade the rest',
      'Leave seed heads for the birds, or net them to keep the seed',
    ],
    companions: [
      { id: 'cucumber', why: 'Gives shade and shelter from wind' },
      { id: 'corn', why: 'Same needs and timing' },
    ],
    apart: [{ id: 'beans', why: 'Sunflowers are reported to slow bean growth' }],
    verified: false,
  },
  {
    id: 'nasturtium', name: 'Nasturtium', latin: 'Tropaeolum majus', family: 'Tropaeolaceae', category: 'flowers',
    start: 'sow', days: 45, pickWeeks: 16, squares: 2, heightCm: 30,
    sun: 'full', water: 'low', difficulty: 'easy', minPotCm: 25, sill: true,
    temp: { sowMin: 12, growMax: 30, frostTender: true },
    care: [
      'Poor soil gives more flowers; rich soil gives leaves',
      'Leaves, flowers and seeds are all edible',
      'Works as a trap crop: aphids go to it first',
      'Self-seeds and can spread in warm, wet areas',
    ],
    companions: [
      { id: 'tomato', why: 'A trap crop for aphids' },
      { id: 'cucumber', why: 'Draws pests away from the cucumbers' },
      { id: 'cabbage', why: 'A trap crop for caterpillars' },
    ],
    apart: [],
    verified: false,
  },
  {
    id: 'cosmos', name: 'Cosmos', latin: 'Cosmos bipinnatus', family: 'Asteraceae', category: 'flowers',
    start: 'sow', days: 60, pickWeeks: 14, squares: 2, heightCm: 120,
    sun: 'full', water: 'low', difficulty: 'easy', minPotCm: 30, sill: false,
    temp: { sowMin: 15, growMax: 36, frostTender: true },
    care: [
      'Thrives on neglect; fertiliser gives leaves, not flowers',
      'Pinch young plants for more branches',
      'Lasts about a week in a vase',
      'Self-seeds freely',
    ],
    companions: [],
    apart: [],
    verified: false,
  },
  {
    id: 'lavender', name: 'Lavender', latin: 'Lavandula angustifolia', family: 'Lamiaceae', category: 'flowers',
    start: 'seedling', days: 90, pickWeeks: 8, squares: 2, heightCm: 60,
    sun: 'full', water: 'low', difficulty: 'moderate', minPotCm: 35, sill: false,
    temp: { sowMin: 10, growMax: 38, frostTender: false, humidTender: true },
    care: [
      'Needs sharp drainage; add grit to heavy clay',
      'Cut stems when half the buds are open',
      'Trim after flowering, but never into bare old wood',
      'English lavender sulks in humid summers; try French or Spanish in the subtropics',
    ],
    companions: [],
    apart: [],
    verified: false,
  },
];

export const byId = (id: string): Plant | undefined => PLANTS.find(p => p.id === id);
export const inCategory = (category: Plant['category']) => PLANTS.filter(p => p.category === category);

/** Ready-made sets, as in the original. */
export const SETS: [string, string[]][] = [
  ['Salsa', ['tomato', 'capsicum', 'coriander']],
  ['Salad', ['lettuce', 'radish', 'cucumber', 'tomato']],
  ['Cooking herbs', ['basil', 'parsley', 'chives', 'coriander']],
  ['Cut flowers', ['zinnia', 'cosmos', 'sunflower']],
  ['Easy first garden', ['lettuce', 'radish', 'beans', 'basil', 'marigold']],
];

/** One colour per plant, used in the year, the bed and the list. */
export const COLOUR: Record<string, string> = {
  tomato: '#C2452D', capsicum: '#A63A2B', lettuce: '#A9C46C', carrot: '#D07A2A', cucumber: '#5F9150', beans: '#6F9A55',
  zucchini: '#DDAE36', radish: '#B8405F', basil: '#4F8048', coriander: '#C6D75E', mint: '#5B9673', parsley: '#4A7A36',
  chives: '#7A5AA0', marigold: '#DE8E2A', zinnia: '#B8456A', sunflower: '#E0AE2E', nasturtium: '#D8642A', cosmos: '#D98CA9',
  lavender: '#6C5CA3',
};
