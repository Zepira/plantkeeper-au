import { z } from 'zod';

/*
 * The welcome questionnaire's answers (D1 step 10). Every question can be skipped; skipping all of them gives the
 * defaults below and the "Easy first garden" picks. The same answers are edited later on Settings › About us.
 * Stored in the plan document under `answers` (maps keyed by id, studio LEARNINGS L-F2); kept in the browser when
 * signed out. Household details stay private to the person's account and are used only for the estimates.
 */

export const GOALS = ['learn', 'save money', 'feed the family', 'fresh herbs', 'kids', 'flowers for bees'] as const;
export const EXPERIENCE = ['none', 'some', 'experienced'] as const;
export const SPACE = ['pots', 'beds', 'backyard', 'big yard'] as const;
export const TIME = ['15 min', '1 hour', 'more'] as const;
/** Minutes a week each answer stands for; "more" is no limit. */
export const TIME_MINUTES: Record<(typeof TIME)[number], number | undefined> = { '15 min': 15, '1 hour': 60, more: undefined };
export const AMOUNT = ['a little', 'some', 'loads'] as const;
/** What the plan is chosen for when space is short (ADR 0016): the most saved at the shops, the most food, or a balance. */
export const PRIORITY = ['money', 'food', 'both'] as const;
export const AGE_BANDS = ['0-3', '4-8', '9-13', '14-18', 'adult', '70+'] as const;
export const APPETITE = ['small', 'average', 'big'] as const;
export const EATING = ['usual', 'bit more veg', 'guidelines'] as const;
export const AWAY = ['mostly home', 'about half', 'often out'] as const;
export const PETS = ['dogs', 'cats', 'horses', 'chickens'] as const;
export const PRESERVES = ['jam', 'chutney', 'passata', 'pickles', 'dried', 'frozen'] as const;
/** How we mostly eat (CONSUMPTION-MODEL step 3a). */
export const DIET = ['meat most days', 'meat sometimes', 'vegetarian', 'vegan'] as const;
/** Starches on the plate most weeks (step 3b), ranked: the first is the one eaten most. */
export const STARCHES = ['potatoes', 'rice', 'pasta', 'bread', 'sweet potato', 'pumpkin'] as const;
/** Does the estimate look right? (step 8a) */
export const LOOKS = ['less', 'about right', 'more'] as const;
/** How we keep food (PANTRY-MODEL.md): a cool dark spot, fridge room, freezer room, and how we put food by. */
export const COOL_SPOT = ['none', 'a shelf', 'plenty'] as const;
export const FRIDGE = ['a crisper', 'a spare fridge'] as const;
export const FREEZER = ['a drawer', 'half a freezer', 'a chest freezer'] as const;
export const PUT_BY = ['freeze', 'bottle', 'dry'] as const;
export const Keeping = z.object({
  coolSpot: z.enum(COOL_SPOT).default('a shelf'),
  fridge: z.enum(FRIDGE).default('a crisper'),
  freezer: z.enum(FREEZER).default('a drawer'),
  putBy: z.array(z.enum(PUT_BY)).default(['freeze']),
  /** We share or swap spare food (wording only). */
  share: z.boolean().default(true),
});
export type Keeping = z.infer<typeof Keeping>;

export type Goal = (typeof GOALS)[number];
export type Amount = (typeof AMOUNT)[number];
export type Priority = (typeof PRIORITY)[number];
export type AgeBand = (typeof AGE_BANDS)[number];
export type PreserveType = (typeof PRESERVES)[number];

export const Person = z.object({
  ageBand: z.enum(AGE_BANDS),
  /** Optional: only used to pick the dietary guidelines' serves. */
  sex: z.enum(['male', 'female']).optional(),
  appetite: z.enum(APPETITE).default('average'),
});
export type Person = z.infer<typeof Person>;

const id = z.string().regex(/^[a-z0-9-]{1,60}$/);

export const Answers = z.object({
  goals: z.array(z.enum(GOALS)).default([]),
  experience: z.enum(EXPERIENCE).default('none'),
  space: z.enum(SPACE).default('beds'),
  renting: z.boolean().default(false),
  time: z.enum(TIME).default('1 hour'),
  /** What matters most when space is short. Absent until they choose: then it's read from their goals (priorityOf). */
  priority: z.enum(PRIORITY).optional(),
  /**
   * Before amounts replaced ticks (ADR 0016): foods the family ticked, with how much. While any are here, only
   * ticked foods count. The foods question clears it the first time it's changed, writing the ticks into `amounts`.
   */
  foods: z.record(id, z.enum(AMOUNT)).default({}),
  /** Before ADR 0016: foods nobody will eat. Cleared with `foods`; a 0 in `amounts` says the same. */
  dislikes: z.record(id, z.literal(true)).default({}),
  /** People, keyed by a local id. Empty = we assume two average adults and say so. */
  household: z.record(id, Person).default({}),
  pets: z.array(z.enum(PETS)).default([]),
  children: z.boolean().default(false),
  eating: z.enum(EATING).default('bit more veg'),
  away: z.enum(AWAY).default('mostly home'),
  diet: z.enum(DIET).default('meat most days'),
  /** Starches on the plate most weeks, most eaten first. Empty = not said (no change to the estimate). */
  starches: z.array(z.enum(STARCHES)).max(STARCHES.length).default([]),
  /** Their answer to "does this look right?" on the estimate (absent until they answer). */
  looks: z.enum(LOOKS).optional(),
  /** How we keep food, for the pantry (defaults: a shelf, a crisper, a freezer drawer, freezing only). */
  keeping: Keeping.default(Keeping.parse({})),
  /**
   * How much the household eats of a food, kg a year, where they've said: it replaces our estimate (0 = we don't
   * eat it). Asked a week or a month in the food's own unit (ADR 0016); a food not here is eaten at our estimate.
   */
  amounts: z.record(id, z.number().min(0).max(2000)).default({}),
  /**
   * Their say over what the plan grows (the growing summary's "Grow it anyway" and "Not this"): plant id → always or
   * never. It doesn't change what they eat; "never" is for a food they'd rather buy.
   */
  grow: z.record(id, z.enum(['always', 'never'])).default({}),
  /** Size the whole plan from the family's needs on each save (beginners, first years). */
  autoPlan: z.boolean().default(false),
  /** Preserves they make: food id → type → units a year (jars, litres or bags). */
  preserves: z.record(id, z.partialRecord(z.enum(PRESERVES), z.number().min(0).max(500))).default({}),
  /** Set when the welcome flow was finished or skipped. */
  done: z.enum(['finished', 'skipped']).optional(),
});
export type Answers = z.infer<typeof Answers>;
export type AnswersInput = z.input<typeof Answers>;

/** What skipping everything gives. */
export const DEFAULT_ANSWERS: Answers = Answers.parse({});

/** Reads stored answers, keeping what's valid and dropping the rest (old or hand-edited data never crashes the app). */
export function readAnswers(raw: unknown): Answers {
  const parsed = Answers.safeParse(raw);
  if (parsed.success) return parsed.data;
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const keep: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    const one = Answers.safeParse({ [k]: v });
    if (one.success) keep[k] = v;
  }
  return Answers.parse(keep);
}

/** The household the estimates use: theirs, or two average adults when they haven't said. */
export function householdFor(a: Answers): { people: Person[]; assumed: boolean } {
  const people = Object.values(a.household);
  return people.length
    ? { people, assumed: false }
    : { people: [{ ageBand: 'adult', appetite: 'average' }, { ageBand: 'adult', appetite: 'average' }], assumed: true };
}

/**
 * Does the household eat this food? Yes unless they said 0. On a plan still answered with ticks (before ADR 0016):
 * only the foods they ticked.
 */
export function eatsIt(a: Answers, foodId: string): boolean {
  if (a.amounts[foodId] === 0 || a.dislikes[foodId]) return false;
  return Object.keys(a.foods).length ? !!a.foods[foodId] : true;
}

/**
 * What the plan is chosen for: their own choice, or, until they make one, what their goals say ("save money" alone
 * is money, "feed the family" alone is food), else a balance.
 */
export function priorityOf(a: Answers): Priority {
  if (a.priority) return a.priority;
  const money = a.goals.includes('save money'), food = a.goals.includes('feed the family');
  return money && !food ? 'money' : food && !money ? 'food' : 'both';
}
