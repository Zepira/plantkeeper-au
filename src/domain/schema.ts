import { z } from 'zod';

/*
 * Plant record, schema v4 (docs/adr/0001-plant-data-model.md, docs/adr/0008-look-group-and-ornamentals.md,
 * docs/adr/0017-care-for-the-garden-you-have.md). One record per plant, in data/plants/<id>.json. v3 added the optional
 * `look` group and ornamental kinds; v4 adds care for the garden people already have: a "take cuttings" job, timing
 * tied to flowering each year, a size gate on a job, `glance` (care at a glance and "don't" advice), `bulb` as a start
 * method and `identity.lookAlike` (plants people mix up by name). v2 and v3
 * records still validate.
 *
 * The catalogue is shared with the garden bed planner. `PlantRecord` is a food-garden record (what PlantKeeper's
 * engine and screens use, with harvest, kitchen and value always present); `OrnamentalRecord` is a plant grown for its
 * look, where those food-only groups are optional. `CatalogueRecord` is either; `parseCatalogueRecord` picks by kind.
 * Pure: zod only. The engine's older, smaller `Plant` view is derived from this by toEnginePlant() (./catalogue.ts).
 *
 * Units are in the field names (cm, mm, °C, kg, days, weeks). Timing never names a month: months are worked out from
 * the postcode's climate.
 */

const id = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'ids are lowercase words joined by dashes');
const range = z.tuple([z.number(), z.number()]).refine(([a, b]) => a <= b, 'a range is [low, high]');
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'dates are YYYY-MM-DD');
const text = z.string().min(1);

/* ---------- Provenance ---------- */

/** The groups that sources, confidence and coverage are tracked by. */
export const GROUPS = [
  'identity', 'life', 'start', 'space', 'site', 'climate', 'care', 'harvest',
  'yield', 'permaculture', 'neighbours', 'kitchen', 'value', 'safety', 'beginner', 'tree', 'look', 'problems',
] as const;
export type Group = (typeof GROUPS)[number];
/** Groups every record must source before plants:check passes (ADR 0001). */
export const REQUIRED_GROUPS: Group[] = ['identity', 'life', 'start', 'space', 'site', 'climate', 'care', 'harvest', 'safety'];

export const Confidence = z.enum(['low', 'medium', 'high']);
export const SourceRef = z.object({
  /** An id in data/sources.json. */
  id,
  /** The page the fact came from. */
  url: z.url().optional(),
  /** When the page was read. */
  checked: date,
  note: z.string().optional(),
});
export type SourceRef = z.infer<typeof SourceRef>;

const groupMap = <T extends z.ZodType>(value: T) => z.partialRecord(z.enum(GROUPS), value);

export const Provenance = z.object({
  sources: groupMap(z.array(SourceRef).min(1)),
  confidence: groupMap(Confidence),
  /** A per-field override, keyed by a dotted path such as "space.rootDepthCm", where one value has its own source. */
  fieldSources: z.record(z.string(), z.array(SourceRef).min(1)).optional(),
  /** Only a person sets this, after checking the record against its sources. */
  verified: z.boolean(),
  verifiedBy: z.string().optional(),
  verifiedOn: date.optional(),
  notes: z.string().optional(),
}).refine(p => !p.verified || (p.verifiedBy && p.verifiedOn), 'a verified record says who verified it and when');

/* ---------- Identity and life ---------- */

/** Food-garden kinds: the plants PlantKeeper plans and its engine handles. */
export const Kind = z.enum(['vegetable', 'herb', 'fruit', 'fruit tree', 'flower', 'bush food', 'green manure']);
export type Kind = z.infer<typeof Kind>;
/** Kinds grown for their look (schema v3), for the garden bed planner. PlantKeeper's screens don't show them. */
export const OrnamentalKind = z.enum(['shrub', 'groundcover', 'grass', 'climber', 'succulent', 'tree', 'fern', 'bulb', 'perennial']);
export type OrnamentalKind = z.infer<typeof OrnamentalKind>;
export const ORNAMENTAL_KINDS: readonly string[] = OrnamentalKind.options;
export type AnyKind = Kind | OrnamentalKind;

const hex = z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'colours are #RRGGBB');

const identityShape = {
  names: z.object({ au: text, aliases: z.array(text).default([]) }),
  latin: text,
  family: text,
  /** The plant's tile colour in the app (data, not theme). */
  colour: hex,
  /** A person's own variety of a catalogue plant: the plant it's a variety of. */
  variantOf: id.optional(),
  /**
   * Plants people mix up by name (v4, ADR 0017): records with the same key ("lily": Lilium, calla lily, daylily) are
   * shown side by side, with photos, when someone adds one: "which one is yours?".
   */
  lookAlike: id.optional(),
};
export const Identity = z.object({ ...identityShape, kind: Kind });
export const OrnamentalIdentity = z.object({ ...identityShape, kind: OrnamentalKind });

export const Life = z.object({
  cycle: z.enum(['annual', 'biennial', 'perennial']),
  /** How many years a planting keeps producing, [typical low, high]. Annuals: [1, 1]. */
  lifespanYears: range,
  /** 1 = picked in the year it's planted; 2+ for asparagus, rhubarb, fruit trees. */
  firstPickYear: z.number().int().min(1),
  selfSeeds: z.boolean(),
  deciduous: z.boolean(),
});

/* ---------- Starting ---------- */

export const StartMethodId = z.enum(['direct seed', 'punnet seed', 'seedling', 'crown', 'tuber', 'cutting', 'grafted tree', 'division', 'runner', 'bulb']);
export type StartMethodId = z.infer<typeof StartMethodId>;

export const StartMethod = z.object({
  method: StartMethodId,
  ok: z.boolean(),
  beginnerFriendly: z.boolean(),
  /** Seed in punnets: weeks before planting out. */
  weeksToTransplant: z.number().optional(),
  sowDepthMm: z.number().optional(),
  germTempC: range.optional(),
  germDays: range.optional(),
  needs: z.array(z.enum(['stratify', 'soak', 'light to germinate', 'scarify', 'fresh seed'])).default([]),
  notes: z.string().optional(),
});
export type StartMethod = z.infer<typeof StartMethod>;

export const Start = z.object({
  methods: z.array(StartMethod).min(1),
  /** The method a beginner should use. Must be one of `methods` with ok: true. */
  beginnerMethod: StartMethodId,
}).refine(s => s.methods.some(m => m.method === s.beginnerMethod && m.ok), 'beginnerMethod must be an ok method');

/* ---------- Space and site ---------- */

export const Space = z.object({
  spacingCm: z.object({ inRow: z.number().positive(), betweenRows: z.number().positive() }),
  /** Plants per 30 cm square for small crops (radish 16, lettuce 4). */
  perSquare: z.number().positive().optional(),
  /** 30 cm squares one planting takes in the bed layout (the square-foot method in metric). */
  squares: z.number().positive(),
  heightCm: range,
  spreadCm: range,
  rootDepthCm: z.number().positive(),
  /** Smallest pot it does well in, or null if it shouldn't be grown in a pot. */
  pot: z.object({ minDiameterCm: z.number().positive(), minDepthCm: z.number().positive() }).nullable(),
  /** Needs a stake, trellis or frame. */
  climbs: z.boolean(),
  /** Suits a windowsill box. */
  sill: z.boolean(),
});

const tolerance = z.enum(['low', 'medium', 'high']);
export const Site = z.object({
  sun: z.enum(['full', 'part', 'shade-tolerant']),
  /** Fewest hours of direct sun a day for a decent crop. */
  sunHoursMin: z.number().min(0).max(12),
  water: z.enum(['low', 'medium', 'high']),
  ph: range,
  frost: z.enum(['tender', 'half-hardy', 'hardy']),
  heat: tolerance,
  wind: tolerance,
  salt: tolerance,
});

/* ---------- Climate rules (the engine's, see windows.ts) ---------- */

export const ClimateRules = z.object({
  /** Lowest monthly mean temperature to sow or plant out, °C. */
  sowMin: z.number(),
  /** Highest mean daily maximum while it grows; above this it bolts or stalls, °C. */
  growMax: z.number(),
  frostTender: z.boolean(),
  /** Highest mean daily minimum it tolerates (tomatoes stop setting fruit on hot nights), °C. */
  nightMax: z.number().optional(),
  /** Fails in muggy weather: kept out of weeks with a mean dew point of 20 °C or more. */
  humidTender: z.boolean().optional(),
  /** Winter chill it needs to fruit well: hours at or below 7.2 °C, [low, high] across common varieties. */
  chillHours: range.optional(),
  /** Bulbing response to day length (onions, garlic). */
  dayLength: z.enum(['short-day', 'intermediate', 'long-day', 'neutral']).optional(),
  /** Started only while the days are getting shorter (from the longest day until about 8 weeks after the shortest),
   * worked out from the latitude: onions, which bulb as the days lengthen (ADR 0010). Or only while the weather is
   * cooling ('cooling': from the postcode's warmest week until about 8 weeks after the shortest day): garlic, which
   * needs a cool growing season before it bulbs. Starts only; growth isn't limited. */
  sowWhile: z.enum(['days-shortening', 'cooling']).optional(),
});

/* ---------- Care ---------- */

export const CareKind = z.enum([
  'water', 'feed', 'mulch', 'prune', 'deadhead', 'pinch out', 'thin', 'pot on', 'repot', 'divide', 'stake or trellis',
  'tie in', 'net', 'hand pollinate', 'side dress', 'chop-and-drop', 'cut back', 'renew', 'protect from frost',
  'protect from heat', 'check for pests', 'harvest regularly',
  // v4 (ADR 0017)
  'take cuttings',
]);
export type CareKind = z.infer<typeof CareKind>;

/** Points in a planting's life that care can hang off. */
export const StageEvent = z.enum(['sowing', 'transplant', 'flowering', 'first pick', 'last pick', 'planting']);
/** Spans a repeat can run through. */
export const StageSpan = z.enum(['growing', 'picking', 'whole life', 'flowering']);
export const Season = z.enum(['spring', 'summer', 'autumn', 'winter', 'wet', 'dry']);
export const ClimateEvent = z.enum(['dormant', 'before first frost', 'after last frost', 'hottest weeks', 'coolest weeks', 'before the wet']);

/**
 * When a care task falls. Never a month: seasons and climate events come from the postcode's climate (care.ts).
 *   { after: 'transplant', weeks: 2 }                 two weeks after planting out
 *   { every: 14, unit: 'days', during: 'picking' }     every two weeks while picking
 *   { season: 'winter', part: 'late' }                 late winter where you live
 *   { climate: 'before first frost' }
 *   { everyYears: 2, season: 'spring' }                every second spring (repotting)
 *   { flowers: 'end', weeks: 1 }                       a week after it finishes flowering, each year (v4)
 *   { every: 2, unit: 'weeks', during: 'flowering' }   every two weeks while it flowers (v4: deadheading)
 *
 * `flowers` comes from look.flowers (its seasons, listed in the order the plant flowers, and part) in this postcode's
 * seasons; a food plant without look.flowers flowers about three weeks before each first pick.
 */
export const When = z.union([
  z.object({ after: StageEvent, weeks: z.number().default(0) }).strict(),
  z.object({ every: z.number().positive(), unit: z.enum(['days', 'weeks']), during: StageSpan }).strict(),
  z.object({ season: Season, part: z.enum(['early', 'mid', 'late']).optional(), fromYear: z.number().int().min(1).optional() }).strict(),
  z.object({ climate: ClimateEvent, fromYear: z.number().int().min(1).optional() }).strict(),
  z.object({ everyYears: z.number().int().positive(), season: Season.optional(), fromYear: z.number().int().min(1).optional() }).strict(),
  z.object({ flowers: z.enum(['start', 'end']), weeks: z.number().int().min(0).default(0), fromYear: z.number().int().min(1).optional() }).strict(),
]);
export type When = z.infer<typeof When>;

export const CareRule = z.object({
  kind: CareKind,
  when: When,
  /** Short, in our own words. */
  howTo: text,
  /** One line for beginners. */
  why: text,
  skill: z.enum(['easy', 'moderate']),
  optional: z.boolean().default(false),
  /** Only for plants in pots (repotting). */
  potsOnly: z.boolean().optional(),
  /** For "take cuttings": the kind of cutting (v4). */
  cutting: z.enum(['softwood', 'semi-hardwood', 'hardwood', 'tip', 'root', 'leaf']).optional(),
  /**
   * Only once the plant is ready (v4): a size it should reach first, and how to tell in words ("once it has several
   * shoots without flowers"). Jobs carry the note; a planting whose height is known skips the job until it's tall enough.
   */
  ready: z.object({ minHeightCm: z.number().positive().optional(), note: text }).strict().optional(),
}).refine(r => (r.kind === 'take cuttings') === (r.cutting !== undefined), { message: 'a "take cuttings" job says which cutting, and only it does', path: ['cutting'] });
export type CareRule = z.infer<typeof CareRule>;

/**
 * Care at a glance (v4, ADR 0017): the questions people ask, each answered yes, no or optional with a reason. Sourced
 * with the care group. Timing isn't repeated here: a yes or optional has a matching care rule (deadhead, cut back,
 * prune, take cuttings) that gives the when, and a no has none (plants:check).
 */
const Answer = z.enum(['yes', 'no', 'optional']);
const GlanceItem = z.object({ answer: Answer, why: text }).strict();
export const Glance = z.object({
  deadhead: GlanceItem.optional(),
  /** How far, when it's cut back. */
  cutBack: GlanceItem.extend({ howFar: z.enum(['tidy up', 'by a third', 'by half', 'to the ground']).optional() }).strict().optional(),
  prune: GlanceItem.optional(),
  cuttings: GlanceItem.optional(),
  /** Common mistakes, said plainly: "Don't cut the stems down while they're green". */
  dont: z.array(z.object({ what: text, why: text }).strict()).max(6).optional(),
}).strict();
export type Glance = z.infer<typeof Glance>;
/** Each glance question and the care kind that holds its timing. */
export const GLANCE_KINDS = { deadhead: 'deadhead', cutBack: 'cut back', prune: 'prune', cuttings: 'take cuttings' } as const satisfies Record<string, CareKind>;

/* ---------- Harvest and yield ---------- */

export const Harvest = z.object({
  pick: z.enum(['once', 'continuous', 'cut-and-come-again']),
  /** Days from sowing (or planting out, for seedlings and crowns) to the first pick, in a year it can be picked. */
  daysToFirstPick: z.number().positive(),
  /** Weeks of picking after the first pick, each year. */
  pickWeeks: z.number().positive(),
  /** Weeks between succession sowings so harvests overlap instead of all coming at once (default: about 60% of pickWeeks). */
  successionWeeks: z.number().int().min(1).max(12).optional(),
  signs: text,
  how: text,
  storage: text,
  /** How long it keeps once picked, days [low, high]. */
  keepsDays: range,
  /** Pantry model: weeks it can wait in the ground or on the plant once ready (leeks, citrus); absent = pick when ready. */
  holdsWeeks: z.number().min(0).max(52).optional(),
  /** Pantry model: where it keeps for weeks after picking (a cool dry spot, the fridge), at its ideal there. */
  stores: z.array(z.object({
    where: z.enum(['cool-dry', 'fridge']),
    /** Ideal store temperature, °C. */
    idealC: z.number().min(-2).max(30),
    /** Weeks it keeps at that ideal, [low, high]. */
    keepsWeeks: range,
    /** Days curing before it's stored (garlic, sweet potato), if any. */
    cureDays: z.number().int().min(0).max(60).optional(),
  })).optional(),
  /** Pantry model: how it can be put by (freezer, jars, drying), and how long that keeps. */
  preserves: z.array(z.object({
    how: z.enum(['freeze', 'bottle', 'dry', 'pickle']),
    keepsMonths: range,
    /** Fresh kg that fill one unit (a litre of freezer, a 500 ml jar, 100 g dried). */
    kgFreshPerUnit: z.number().positive().max(20),
    unit: z.enum(['L freezer', '500 ml jar', '100 g dried']),
    /** Frozen tomatoes go soft: good for cooking only, so they replace only the cooked share of fresh use. */
    goodFor: z.enum(['cooking', 'any']),
  })).optional(),
});

export const Yield = z.object({
  basis: z.enum(['per plant per pick week', 'per plant', 'per m2 per crop', 'per tree per year']),
  low: z.number().nonnegative(),
  typical: z.number().nonnegative(),
  high: z.number().nonnegative(),
  /** Years until full yield (trees, asparagus); 1 for annuals. */
  rampYears: z.number().int().min(1).default(1),
}).refine(y => y.low <= y.typical && y.typical <= y.high, 'yield is low ≤ typical ≤ high');

/* ---------- Permaculture and neighbours ---------- */

export const Permaculture = z.object({
  layer: z.enum(['canopy', 'sub-canopy', 'shrub', 'herb', 'groundcover', 'vine', 'root']),
  functions: z.array(z.enum([
    'nitrogen fixer', 'pollinator attractor', 'beneficial-insect habitat', 'pest confuser', 'mulch or biomass',
    'ground cover', 'windbreak', 'living trellis', 'soil breaker', 'food for wildlife or poultry', 'dynamic accumulator',
  ])).default([]),
  /** 0 kitchen bench or window, 1 by the back door, 2 orchard and further out. */
  zone: z.union([z.literal(0), z.literal(1), z.literal(2)]),
  /** Plant ids that make a good guild with it. */
  guild: z.array(id).default([]),
  chopAndDrop: z.boolean(),
});

export const Evidence = z.enum(['research', 'practical', 'traditional']);
export type Evidence = z.infer<typeof Evidence>;
export const Neighbour = z.object({ id, why: text, evidence: Evidence });
export type Neighbour = z.infer<typeof Neighbour>;

/* ---------- Kitchen, value, safety, beginner ---------- */

export const FoodGroup = z.enum(['salad', 'cooking veg', 'roots and storage', 'fruit', 'herbs']);
export type FoodGroup = z.infer<typeof FoodGroup>;
export const MealTag = z.enum(['salad', 'stir-fry', 'roast', 'sauce', 'snack', 'herb', 'preserve', 'lunchbox', 'soup', 'baking', 'drink']);

export const Kitchen = z.object({
  eatParts: z.array(text).min(1),
  /** How families commonly use it, one short line. */
  uses: text,
  mealTags: z.array(MealTag).default([]),
  kids: z.object({ snackable: z.boolean(), sweet: z.boolean() }),
  /** Where it sits in the family tick list; null for plants grown for flowers, not food. */
  foodGroup: FoodGroup.nullable(),
  /** Pantry model: share of the family's use that is cooked (tomato about half, lettuce none, pumpkin all). */
  cookedShare: z.number().min(0).max(1).optional(),
  /** Pantry model: its job in feeding a family (research §3): picked daily, a staple to store, a glut to preserve, or one that stands in the ground. */
  job: z.enum(['daily', 'staple', 'glut', 'standing']).optional(),
});

export const PriceUnit = z.enum(['kg', 'bunch', 'punnet', 'each']);
export type PriceUnit = z.infer<typeof PriceUnit>;
export const Value = z.object({
  band: z.enum(['low', 'medium', 'high']),
  /** A rough shop price. The app says "roughly" and never quotes it as current. */
  retailAud: z.object({
    low: z.number().nonnegative(), high: z.number().nonnegative(), per: PriceUnit,
    /** Grams in one bunch, punnet or each, to compare with kg. */
    gramsPerUnit: z.number().positive().optional(),
    estimatedOn: date,
    basis: text,
  }).nullable(),
});

const petRisk = z.enum(['safe', 'mild', 'toxic', 'unknown']);
export const AuState = z.enum(['WA', 'SA', 'VIC', 'NSW', 'TAS', 'QLD', 'NT', 'ACT']);
export type AuState = z.infer<typeof AuState>;
export const Safety = z.object({
  toxicParts: z.array(text).default([]),
  pets: z.object({ dogs: petRisk, cats: petRisk, horses: petRisk, chickens: petRisk }),
  children: z.string().optional(),
  /**
   * Weed status (v4, ADR 0017), sourced with the safety group: states where it's a declared weed (planting, sale or
   * moving it is restricted by law) and where it's listed as an environmental weed. The app doesn't suggest a declared
   * weed in those states, and warns about the rest.
   */
  weed: z.object({ declared: z.array(AuState).default([]), environmental: z.array(AuState).default([]), note: text }).strict().optional(),
});

export const Beginner = z.object({
  score: z.number().int().min(1).max(5),
  reason: text,
  mistakes: z.array(text).default([]),
  firstYear: text,
});

/* ---------- Fruit trees ---------- */

export const Variety = z.object({
  name: text,
  chillHours: range.optional(),
  rootstock: z.string().optional(),
  sizeM: range.optional(),
  pollinationGroup: z.string().optional(),
  partners: z.array(z.string()).default([]),
  ripens: z.enum(['early', 'mid', 'late']).optional(),
  notes: z.string().optional(),
});
export const Tree = z.object({
  yearsToFirstFruit: range,
  pollination: z.enum(['self-fertile', 'partial', 'partner needed']),
  /** Dwarf rootstocks or varieties, and whether it suits a large pot. */
  dwarfOrPot: text,
  varieties: z.array(Variety).optional(),
});

/* ---------- Problems: pests, diseases and disorders (ADR 0009) ---------- */

/**
 * The few problems a beginner is most likely to meet with this plant in Australia, most common first. Optional;
 * sourced like any group. Fixes put the gentlest step first (pick off, net, water better) before any spray.
 */
export const Problem = z.object({
  name: text,
  kind: z.enum(['pest', 'disease', 'disorder']),
  /** What you see. */
  signs: text,
  /** What to do about it now. */
  fix: text,
  /** How to stop it happening (optional). */
  prevent: z.string().min(1).optional(),
});
export type Problem = z.infer<typeof Problem>;

/* ---------- Look (schema v3, for the garden bed planner) ---------- */

/**
 * How the plant looks through the year. Optional for every kind. Seasons, never months: the planner works months out
 * from the bed's climate, as PlantKeeper does for timing. Sizes at maturity are `space.heightCm` and `space.spreadCm`.
 */
export const Form = z.enum(['clump', 'mound', 'upright', 'spreading', 'rosette', 'mat', 'climbing', 'tree', 'palm-like', 'vase', 'columnar']);
/** 'seed' for crops sown where they grow (carrots, beans); the rest are nursery sizes. */
export const NurserySize = z.enum(['seed', 'tube', '140mm', '200mm', '300mm', 'seedling punnet', 'advanced', 'bulb']);
export const Look = z.object({
  form: Form,
  foliage: z.object({
    /** Main leaf colours, most visible first. */
    colour: z.array(hex).min(1).max(3),
    texture: z.enum(['fine', 'medium', 'bold']),
    variegated: z.boolean(),
    autumnColour: hex.optional(),
  }),
  /** null when the flowers aren't part of the look (or it doesn't flower in gardens). */
  flowers: z.object({
    colours: z.array(hex).min(1),
    seasons: z.array(Season).min(1),
    part: z.enum(['early', 'mid', 'late']).optional(),
    showy: z.boolean(),
  }).nullable(),
  fruitDisplay: z.object({ colour: hex, seasons: z.array(Season).min(1) }).optional(),
  /** Takes regular clipping into a formal hedge or topiary shape (the planner offers round or square). Sourced. */
  clippable: z.boolean().optional(),
  /** Years from planting at `plantingSize` to the mature height and spread in `space`. Annuals use fractions of a year. */
  yearsToMature: range,
  growthRate: z.enum(['slow', 'medium', 'fast']),
  /** The usual nursery size people plant. */
  plantingSize: z.object({ pot: NurserySize }),
  /** The planner's 3D asset. Not a fact about the plant, so it needs no source. */
  model: z.object({
    id,
    stages: z.array(z.enum(['young', 'half', 'mature'])).optional(),
    /** Clipped shapes that have their own model files; any other shape draws the default model. */
    shapes: z.array(z.enum(['round', 'square'])).optional(),
  }).optional(),
  /**
   * A reference photo of the plant growing, for the planner, from Wikimedia Commons under a licence that allows
   * commercial use (CC BY, CC BY-SA, CC0 or public domain). Not a fact about the plant, so it needs no source; the
   * credit shows with the photo.
   */
  photo: z.object({
    /** The Commons file page, e.g. https://commons.wikimedia.org/wiki/File:Buxus_sempervirens.jpg */
    page: z.string().regex(/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/),
    /** The image itself: the 500 px thumbnail on upload.wikimedia.org (Commons serves only standard thumbnail widths, so 640 px fails). */
    image: z.string().regex(/^https:\/\/upload\.wikimedia\.org\//),
    author: z.string().min(1),
    licence: z.enum(['CC0', 'Public domain', 'CC BY 2.0', 'CC BY 3.0', 'CC BY 4.0', 'CC BY-SA 2.0', 'CC BY-SA 3.0', 'CC BY-SA 4.0']),
  }).optional(),
});
export type Look = z.infer<typeof Look>;

/* ---------- The record ---------- */

const recordShape = {
  id,
  schemaVersion: z.union([z.literal(2), z.literal(3), z.literal(4)]),
  life: Life,
  start: Start,
  space: Space,
  site: Site,
  climate: ClimateRules,
  care: z.array(CareRule),
  glance: Glance.optional(),
  yield: Yield.nullable(),
  permaculture: Permaculture,
  neighbours: z.object({ companions: z.array(Neighbour).default([]), apart: z.array(Neighbour).default([]) }),
  safety: Safety,
  beginner: Beginner,
  tree: Tree.optional(),
  look: Look.optional(),
  problems: z.array(Problem).max(8).optional(),
  provenance: Provenance,
};

type Checked = {
  schemaVersion: 2 | 3 | 4; life: { cycle: string; firstPickYear: number }; tree?: unknown; look?: unknown;
  care: CareRule[]; glance?: Glance; identity: { kind: string; lookAlike?: string }; start: { methods: { method: string }[] };
  safety: { weed?: unknown };
};
/** Does the record use anything new in v4? */
const usesV4 = (p: Checked) => !!p.glance || !!p.identity.lookAlike || !!p.safety.weed || p.start.methods.some(m => m.method === 'bulb')
  || (p.look as { plantingSize?: { pot?: string } } | undefined)?.plantingSize?.pot === 'bulb'
  || p.care.some(r => r.kind === 'take cuttings' || r.ready || 'flowers' in r.when || ('during' in r.when && r.when.during === 'flowering'));
const commonChecks = (p: Checked, ctx: z.RefinementCtx) => {
  if (p.identity.kind === 'fruit tree' && !p.tree) ctx.addIssue({ code: 'custom', path: ['tree'], message: 'fruit trees need a tree block' });
  if (p.life.cycle === 'annual' && p.life.firstPickYear !== 1) ctx.addIssue({ code: 'custom', path: ['life', 'firstPickYear'], message: 'annuals are picked in year 1' });
  if (p.look && p.schemaVersion < 3) ctx.addIssue({ code: 'custom', path: ['schemaVersion'], message: 'a record with look is schema v3' });
  if (usesV4(p) && p.schemaVersion < 4) ctx.addIssue({ code: 'custom', path: ['schemaVersion'], message: 'a record with glance, cuttings, flowering timing, a size gate, a look-alike group, a bulb or a weed status is schema v4' });
};

/** A food-garden record: what PlantKeeper's engine and screens use. */
export const PlantRecord = z.object({
  ...recordShape,
  identity: Identity,
  harvest: Harvest,
  kitchen: Kitchen,
  value: Value,
}).superRefine(commonChecks);
export type PlantRecord = z.infer<typeof PlantRecord>;
export type PlantRecordInput = z.input<typeof PlantRecord>;

/**
 * A plant grown for its look (schema v3). Harvest, yield, kitchen and value only suit food plants, so they are
 * optional here rather than invented (ADR 0008); fill them when the plant is also eaten (prostrate rosemary).
 * `life.firstPickYear` is kept for the shared shape: for an ornamental it is the first year it flowers.
 */
export const OrnamentalRecord = z.object({
  ...recordShape,
  schemaVersion: z.union([z.literal(3), z.literal(4)]),
  identity: OrnamentalIdentity,
  harvest: Harvest.optional(),
  yield: Yield.nullable().optional(),
  kitchen: Kitchen.optional(),
  value: Value.optional(),
}).superRefine(commonChecks);
export type OrnamentalRecord = z.infer<typeof OrnamentalRecord>;
export type OrnamentalRecordInput = z.input<typeof OrnamentalRecord>;

/**
 * General care for a kind of plant (ADR 0017, G3): what applies to most shrubs, bulbs, grasses and so on, for a plant
 * the catalogue doesn't have. One file per ornamental kind in data/general-care/<kind>.json, built into
 * src/data/generalCare.json. Shown as "general care for <kind>s, not for this plant". `defaults` are safe guesses for
 * a plant of this kind (all estimates), used only until the person says otherwise.
 */
export const GeneralCare = z.object({
  kind: OrnamentalKind,
  /** Plural, for "general care for shrubs". */
  name: text,
  care: z.array(CareRule).min(1),
  glance: Glance,
  defaults: z.object({
    cycle: z.enum(['annual', 'biennial', 'perennial']),
    lifespanYears: range,
    deciduous: z.boolean(),
    heightCm: range,
    spreadCm: range,
    spacingCm: z.number().positive(),
    rootDepthCm: z.number().positive(),
    sun: z.enum(['full', 'part', 'shade-tolerant']),
    water: z.enum(['low', 'medium', 'high']),
    frost: z.enum(['tender', 'half-hardy', 'hardy']),
    start: StartMethodId,
  }).strict(),
  provenance: z.object({
    sources: z.object({ care: z.array(SourceRef).min(1) }).strict(),
    confidence: z.object({ care: Confidence }).strict(),
    verified: z.boolean(),
    verifiedBy: z.string().optional(),
    verifiedOn: date.optional(),
    notes: z.string().optional(),
  }).refine(p => !p.verified || (p.verifiedBy && p.verifiedOn), 'a verified record says who verified it and when'),
}).strict();
export type GeneralCare = z.infer<typeof GeneralCare>;

/** Any record in the shared catalogue (src/data/catalogue.json holds both). */
export type CatalogueRecord = PlantRecord | OrnamentalRecord;

export const isOrnamentalKind = (kind: string): kind is OrnamentalKind => ORNAMENTAL_KINDS.includes(kind);
/** The schema a raw record is checked against, by its kind: ornamental kinds use OrnamentalRecord. */
export function schemaFor(json: unknown): typeof PlantRecord | typeof OrnamentalRecord {
  const kind = (json as { identity?: { kind?: unknown } } | null)?.identity?.kind;
  return typeof kind === 'string' && isOrnamentalKind(kind) ? OrnamentalRecord : PlantRecord;
}
export const parseCatalogueRecord = (json: unknown) => schemaFor(json).safeParse(json) as z.ZodSafeParseResult<CatalogueRecord>;
/** A food-garden record PlantKeeper can plan with. Ornamentals are for the garden bed planner. */
export const isFoodRecord = (r: CatalogueRecord): r is PlantRecord => !isOrnamentalKind(r.identity.kind);
