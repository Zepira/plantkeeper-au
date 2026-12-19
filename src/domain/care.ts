import { toEnginePlant } from './catalogue';
import { type ISODate, addDays, dateOfWeek, daysBetween, toDay, weekOf, yearOf } from './dates';
import { type CareKind, type CareRule, type CatalogueRecord, GLANCE_KINDS, type Glance, type PlantRecord, type StartMethodId, type When, isFoodRecord } from './schema';
import { type Seasons, type SeasonId, partStart, partWeeks, seasonsOf } from './seasons';
import type { Climate } from './types';
import { growsAt } from './windows';

/*
 * The care-task engine (the core of "Today"): turns a plant's care rules and life cycle into dated tasks for one
 * planting, between two dates. Pure. Seasons and climate events come from the postcode's climate (seasons.ts), never
 * from months.
 *
 * A planting's life:
 *   sow (punnet seed: weeksToTransplant before planting out) → plant out → (flowering, about 3 weeks before the first
 *   pick) → first pick → last pick → pull out (annuals) — repeated each year from firstPickYear for perennials, with
 *   "renew" at the end of a perennial's usual lifespan.
 * Annual picking stops early when the season turns (too hot, cold, frosty or muggy for it), as in windows.ts.
 * Plants in pots get a repot every 2 years if their record has no repot rule of its own.
 *
 * Ornamentals (ADR 0017) have no picking: their life is planting → renew at the end of their usual lifespan, and
 * their flowering each year comes from look.flowers in this postcode's seasons.
 */

export interface Planting {
  id: string;
  plantId: string;
  method: StartMethodId;
  /** When it went into the ground or its pot (for direct seed, the sowing day). */
  plantedOn: ISODate;
  /** When seed went into punnets (punnet seed). Defaults to weeksToTransplant before plantedOn. */
  sownOn?: ISODate;
  /** Grown in a pot of this size. */
  pot?: { diameterCm: number; depthCm: number } | null;
  /** How tall it is now, when the person has said (v4 size gates: a job waits until the plant is tall enough). */
  heightCm?: number;
}

export type LifeKind = 'sow' | 'plant out' | 'first pick' | 'last pick' | 'pull out' | 'renew' | StoreKind;
/** Jobs for food kept in a cool, dry store (knowledge base R44): cure it, then look it over every few weeks. */
export type StoreKind = 'cure' | 'check the store';
export const STORE_KINDS: readonly StoreKind[] = ['cure', 'check the store'];
/** How often to look over stored food ("every few weeks", R44): an assumption, in DATA-GAPS. */
export const STORE_CHECK_DAYS = 21;
export type TaskKind = CareKind | LifeKind;

export interface CareTask {
  date: ISODate;
  kind: TaskKind;
  plantingId: string;
  plantId: string;
  title: string;
  howTo: string;
  why: string;
  skill: 'easy' | 'moderate';
  optional: boolean;
  /** 1 = the planting's first year (from plantedOn), 2 = the next year, … */
  year: number;
  /** Only once the plant is ready: how to tell (v4). */
  ready?: string;
  /** For "take cuttings": which kind (v4). */
  cutting?: CareRule['cutting'];
  /**
   * The last day it can still be done, for a job timed by season: the end of that part of the season ("early
   * summer"), or of the whole season. Home keeps it until then (G5).
   */
  until?: ISODate;
}

const FLOWERING_BEFORE_PICK_DAYS = 21;
const REPOT_YEARS = 2;
const PRE_FROST_DAYS = 14, POST_FROST_DAYS = 7, BEFORE_WET_WEEKS = 3;

const VERB: Record<TaskKind, string> = {
  water: 'Water', feed: 'Feed', mulch: 'Mulch', prune: 'Prune', deadhead: 'Deadhead', 'pinch out': 'Pinch out',
  thin: 'Thin', 'pot on': 'Pot on', repot: 'Repot', divide: 'Divide', 'stake or trellis': 'Stake', 'tie in': 'Tie in',
  net: 'Net', 'hand pollinate': 'Hand pollinate', 'side dress': 'Side-dress', 'chop-and-drop': 'Chop and drop',
  'cut back': 'Cut back', renew: 'Replace', 'protect from frost': 'Cover against frost', 'protect from heat': 'Shade from heat',
  'check for pests': 'Check for pests on', 'harvest regularly': 'Keep picking', sow: 'Sow', 'plant out': 'Plant out',
  'first pick': 'First pick of', 'last pick': 'Last pick of', 'pull out': 'Pull out', 'take cuttings': 'Take cuttings from',
  cure: 'Cure', 'check the store': 'Look over the stored',
};
export const taskTitle = (kind: TaskKind, name: string) => `${VERB[kind]} ${name.toLowerCase()}`;

interface Life {
  sow: ISODate | null;
  plantOut: ISODate | null;
  /** Each year's picking, from firstPickYear. */
  picks: { year: number; first: ISODate; last: ISODate }[];
  end: ISODate | null;
}

/** Annual ornamentals with no harvest: about how long they last from planting (an assumption, ADR 0017). */
const ANNUAL_DISPLAY_DAYS = 180;
const hasHarvest = (r: CatalogueRecord): r is CatalogueRecord & { harvest: PlantRecord['harvest'] } => !!r.harvest;

/**
 * lifeOf is pure and costly (it steps the climate week by week), and the planners ask for the same planting's life
 * thousands of times while they place plants. Results are kept per plant record and climate (by identity) and per
 * planting's timing, so a repeat is a lookup. Callers must not change the result.
 */
const lifeCache = new WeakMap<CatalogueRecord, WeakMap<Climate, Map<string, Life>>>();
const LIFE_CACHE_MAX = 20000;

/** The planting's life events, up to `until`. */
export function lifeOf(planting: Planting, plant: CatalogueRecord, climate: Climate, until: ISODate): Life {
  let byClimate = lifeCache.get(plant);
  if (!byClimate) { byClimate = new WeakMap(); lifeCache.set(plant, byClimate); }
  let byKey = byClimate.get(climate);
  if (!byKey) { byKey = new Map(); byClimate.set(climate, byKey); }
  const key = `${planting.method}|${planting.plantedOn}|${planting.sownOn ?? ''}|${until}`;
  const hit = byKey.get(key);
  if (hit) return hit;
  const life = lifeOfUncached(planting, plant, climate, until);
  if (byKey.size >= LIFE_CACHE_MAX) byKey.clear();
  byKey.set(key, life);
  return life;
}

function lifeOfUncached(planting: Planting, plant: CatalogueRecord, climate: Climate, until: ISODate): Life {
  const method = plant.start.methods.find(m => m.method === planting.method);
  const sow = planting.method === 'punnet seed'
    ? planting.sownOn ?? addDays(planting.plantedOn, -7 * (method?.weeksToTransplant ?? 6))
    : planting.method === 'direct seed' ? planting.plantedOn : null;
  const plantOut = planting.method === 'direct seed' ? null : planting.plantedOn;
  if (!hasHarvest(plant)) {
    // Grown for its look: nothing to pick. A perennial someone already has runs to the longer end of its lifespan
    // (a tulip that lasts 1 to 4 years isn't pulled out after the first).
    const end = plant.life.cycle === 'perennial'
      ? addDays(planting.plantedOn, 365 * plant.life.lifespanYears[1])
      : addDays(planting.plantedOn, plant.life.cycle === 'biennial' ? 2 * 365 : ANNUAL_DISPLAY_DAYS);
    return { sow, plantOut, picks: [], end };
  }
  const engine = isFoodRecord(plant) ? toEnginePlant(plant) : null;
  const picks: Life['picks'] = [];
  const annual = plant.life.cycle !== 'perennial';
  const years = annual ? plant.life.cycle === 'biennial' ? 2 : 1 : Math.max(1, Math.ceil(daysBetween(planting.plantedOn, until) / 365) + 1);
  for (let year = plant.life.firstPickYear; year <= years; year += 1) {
    const first = addDays(planting.plantedOn, plant.harvest.daysToFirstPick + 365 * (year - 1));
    let last = addDays(first, plant.harvest.pickWeeks * 7);
    if (annual) {
      // Picking stops early when the season turns.
      for (let d = 7; d < plant.harvest.pickWeeks * 7; d += 7) {
        const day = addDays(first, d);
        if (engine && !growsAt(engine, climate, weekOf(day))) { last = addDays(first, Math.max(7, d)); break; }
      }
    }
    picks.push({ year, first, last });
    if (annual) break;
  }
  const end = annual
    ? picks.length ? addDays(picks[picks.length - 1].last, 7) : addDays(planting.plantedOn, plant.harvest.daysToFirstPick + plant.harvest.pickWeeks * 7)
    : addDays(planting.plantedOn, 365 * plant.life.lifespanYears[0]);
  return { sow, plantOut, picks, end };
}

const yearIndex = (planting: Planting, d: ISODate) => Math.floor(daysBetween(planting.plantedOn, d) / 365) + 1;

/** Every date a `when` falls on, between `from` and `to` (inclusive), for this planting. */
/** How many days a job timed by season stays doable: that part of the season, or all of it. Other timings: one day. */
function windowDays(when: When, seasons: Seasons): number {
  if (!('season' in when) || !when.season) return 1;
  const span = seasons[when.season];
  if (!span) return 1;
  return partWeeks(span, 'part' in when ? when.part : undefined) * 7;
}

function datesFor(when: When, planting: Planting, record: CatalogueRecord, life: Life, seasons: Seasons, climate: Climate, from: ISODate, to: ISODate): ISODate[] {
  const out: ISODate[] = [];
  const start = life.sow ?? planting.plantedOn;
  const fromYear = 'fromYear' in when && when.fromYear ? when.fromYear : 1;
  const inLife = (d: ISODate) => toDay(d) >= toDay(planting.plantedOn) && (!life.end || toDay(d) <= toDay(life.end));
  // Each calendar year that overlaps the range, for yearly things.
  const calendarYears: number[] = [];
  for (let y = yearOf(from) - 1; y <= yearOf(to); y += 1) calendarYears.push(y);
  const yearly = (week: number) => calendarYears.map(y => dateOfWeek(y, week)).filter(d => inLife(d) && yearIndex(planting, d) >= fromYear);

  if ('after' in when) {
    const offset = when.weeks * 7;
    const at = (d: ISODate | null) => (d ? [addDays(d, offset)] : []);
    switch (when.after) {
      case 'sowing': out.push(...at(start)); break;
      case 'planting': out.push(...at(planting.plantedOn)); break;
      case 'transplant': out.push(...at(life.plantOut ?? planting.plantedOn)); break;
      case 'flowering':
        if (life.picks.length) life.picks.forEach(p => out.push(...at(addDays(p.first, -FLOWERING_BEFORE_PICK_DAYS))));
        else { const w = floweringWeek(record, seasons, 'start'); if (w != null) out.push(...yearly(w).map(d => addDays(d, offset))); }
        break;
      case 'first pick': life.picks.forEach(p => out.push(...at(p.first))); break;
      case 'last pick': life.picks.forEach(p => out.push(...at(p.last))); break;
    }
  } else if ('every' in when) {
    const step = when.every * (when.unit === 'weeks' ? 7 : 1);
    const spans: [ISODate, ISODate][] = when.during === 'picking'
      ? life.picks.map(p => [p.first, p.last])
      : when.during === 'flowering'
        ? floweringSpans(record, life, seasons, calendarYears, planting, inLife)
      : when.during === 'growing'
        ? life.picks.length
          // Each year's growth runs from about daysToFirstPick before its first pick (never before planting).
          ? life.picks.map(p => {
            const grow = addDays(p.first, -(record.harvest?.daysToFirstPick ?? 0));
            return [toDay(grow) < toDay(planting.plantedOn) ? planting.plantedOn : grow, p.last] as [ISODate, ISODate];
          })
          : !record.harvest && seasons.spring && seasons.autumn
            // Grown for its look: it grows from spring to the end of autumn each year, and rests in winter.
            ? calendarYears.map(y => {
              const a = dateOfWeek(y, seasons.spring!.start);
              const b = dateOfWeek(seasons.autumn!.end < seasons.spring!.start ? y + 1 : y, seasons.autumn!.end);
              return [toDay(a) < toDay(planting.plantedOn) ? planting.plantedOn : a, life.end && toDay(b) > toDay(life.end) ? life.end : b] as [ISODate, ISODate];
            }).filter(([a, b]) => toDay(a) <= toDay(b))
            : [[planting.plantedOn, life.end ?? to]]
        : [[planting.plantedOn, life.end ?? to]];
    for (const [a, b] of spans) for (let d = a; toDay(d) <= toDay(b); d = addDays(d, step)) out.push(d);
  } else if ('season' in when && !('everyYears' in when)) {
    const span = seasons[when.season];
    if (span) out.push(...yearly(partStart(span, when.part)));
  } else if ('climate' in when) {
    const frostWeek = (doy: number | null, shift: number) => (doy == null ? null : (doy - 1 + shift) / 7);
    let week: number | null = null;
    switch (when.climate) {
      case 'dormant': week = seasons.winter ? partStart(seasons.winter, 'early') : null; break;
      case 'before first frost': week = frostWeek(climate.firstFrost, -PRE_FROST_DAYS); break;
      case 'after last frost': week = frostWeek(climate.lastFrost, POST_FROST_DAYS); break;
      case 'hottest weeks': week = seasons.summer ? partStart(seasons.summer, 'mid') : null; break;
      case 'coolest weeks': week = seasons.winter ? partStart(seasons.winter, 'mid') : null; break;
      case 'before the wet': week = seasons.wet ? seasons.wet.start - BEFORE_WET_WEEKS : null; break;
    }
    if (week != null) out.push(...yearly(((week % 52) + 52) % 52));
  } else if ('flowers' in when) {
    const offset = when.weeks * 7;
    if (life.picks.length && !record.look?.flowers) {
      // A food plant: flowers about three weeks before each first pick, and is over by the pick.
      for (const p of life.picks) {
        const d = when.flowers === 'start' ? addDays(p.first, -FLOWERING_BEFORE_PICK_DAYS) : p.first;
        if (yearIndex(planting, d) >= fromYear) out.push(addDays(d, offset));
      }
    } else {
      const w = floweringWeek(record, seasons, when.flowers);
      if (w != null) {
        for (const y of calendarYears) {
          const d = addDays(dateOfWeek(y, w), offset);
          if (inLife(d) && yearIndex(planting, d) >= fromYear) out.push(d);
        }
      }
    }
  } else if ('everyYears' in when) {
    for (let k = Math.max(1, fromYear - 1); k <= 100; k += 1) {
      const yearStart = addDays(planting.plantedOn, 365 * when.everyYears * k);
      if (toDay(yearStart) > toDay(to) + 366) break;
      if (!inLife(yearStart)) continue;
      if (when.season && seasons[when.season]) {
        // The chosen season in that year of the planting's life.
        const w = partStart(seasons[when.season]!, 'early');
        const d = [yearOf(yearStart), yearOf(yearStart) + 1].map(y => dateOfWeek(y, w)).find(x => toDay(x) >= toDay(yearStart));
        if (d && inLife(d)) out.push(d);
      } else out.push(yearStart);
    }
  }
  return out.filter(d => toDay(d) >= toDay(from) && toDay(d) <= toDay(to));
}

/**
 * The week flowering starts or ends each year, from look.flowers in this postcode's seasons: start = the first listed
 * season at its part (early if none), end = the last day of the last listed season. Null without flowers.
 */
function floweringWeek(record: CatalogueRecord, seasons: Seasons, at: 'start' | 'end'): number | null {
  const f = record.look?.flowers;
  if (!f) return null;
  const spans = f.seasons.map(id => seasons[id as SeasonId]).filter(s => !!s);
  if (!spans.length) return null;
  return at === 'start' ? partStart(spans[0], f.part) : (spans[spans.length - 1].end + 1) % 52;
}

/** Each year's flowering, from look.flowers (or about three weeks before each first pick for a food plant without it). */
function floweringSpans(record: CatalogueRecord, life: Life, seasons: Seasons, years: number[], planting: Planting, inLife: (d: ISODate) => boolean): [ISODate, ISODate][] {
  if (life.picks.length && !record.look?.flowers) return life.picks.map(p => [addDays(p.first, -FLOWERING_BEFORE_PICK_DAYS), p.first]);
  const a = floweringWeek(record, seasons, 'start'), b = floweringWeek(record, seasons, 'end');
  if (a == null || b == null) return [];
  return years.map(y => {
    // b <= a: it flowers across the new year, or all year round (end week = start week).
    const from = dateOfWeek(y, a), to = addDays(dateOfWeek(b <= a ? y + 1 : y, b), -1);
    return [toDay(from) < toDay(planting.plantedOn) ? planting.plantedOn : from, to] as [ISODate, ISODate];
  }).filter(([x, y]) => toDay(x) <= toDay(y) && (inLife(x) || inLife(y)));
}

/** Dated tasks for one planting from `from` to `to` (inclusive), sorted by date. Food and ornamental records alike. */
export function careTasksFor(planting: Planting, record: CatalogueRecord, climate: Climate, from: ISODate, to: ISODate): CareTask[] {
  const life = lifeOf(planting, record, climate, to);
  const seasons = seasonsOf(climate);
  const name = record.identity.names.au;
  const tasks: CareTask[] = [];
  const within = (d: ISODate) => toDay(d) >= toDay(from) && toDay(d) <= toDay(to);
  const add = (date: ISODate, kind: TaskKind, howTo: string, why: string, skill: 'easy' | 'moderate' = 'easy', optional = false, extra: Pick<CareTask, 'ready' | 'cutting' | 'until'> = {}) => {
    if (within(date)) tasks.push({ date, kind, plantingId: planting.id, plantId: record.id, title: taskTitle(kind, name), howTo, why, skill, optional, year: yearIndex(planting, date), ...extra });
  };

  // Life events.
  const method = record.start.methods.find(m => m.method === planting.method);
  if (life.sow) add(life.sow, 'sow', method?.notes ?? `Sow ${name.toLowerCase()} ${planting.method === 'punnet seed' ? 'in punnets' : 'where it is to grow'}.`, 'Starts the planting.');
  if (life.plantOut) add(life.plantOut, 'plant out', `Plant out at ${record.space.spacingCm.inRow} cm apart.`, 'Gives it room to grow.');
  if (record.harvest) {
    const h = record.harvest;
    for (const p of life.picks) {
      add(p.first, 'first pick', h.how, h.signs);
      if (p.last !== p.first) add(p.last, 'last pick', h.storage, 'The end of this season\'s picking.');
      // Kept in a cool, dry store (onions, garlic, pumpkins, potatoes): cure it, then look it over every few weeks for
      // as long as it keeps (R44).
      const store = h.stores?.find(s => s.where === 'cool-dry');
      if (store) {
        const low = name.toLowerCase();
        const cure = store.cureDays ?? 0;
        if (cure) add(p.last, 'cure', `Leave the ${low} harvest somewhere dry, airy and out of the sun for about ${cure} days, until the skins are dry, before you store it. Put damaged ones aside to eat first.`, 'Cured, it keeps for months; uncured, it rots in the store.');
        const apart = record.id === 'potato' || record.id === 'onion' ? ' Keep onions and potatoes in different places: together, both spoil sooner.' : '';
        const sprouts = record.id === 'potato' ? ' Rub off any sprouts.' : '';
        for (let d = cure + STORE_CHECK_DAYS; d < store.keepsWeeks[1] * 7; d += STORE_CHECK_DAYS) {
          add(addDays(p.last, d), 'check the store', `Look over the ${low} in the store. Eat the small, marked or soft ones first and throw out any that have started to rot.${sprouts}${apart}`, 'One bad one spoils the ones touching it.');
        }
      }
    }
  }
  if (life.end) {
    if (!record.harvest && record.life.cycle !== 'perennial') add(life.end, 'pull out', 'Pull it out once it has finished and compost it (unless diseased).', 'Makes room for the next planting.');
    else if (record.life.cycle === 'perennial') add(life.end, 'renew', 'Plan a replacement: it is near the end of its usual productive life.', 'Old plants crop less.', 'moderate', true);
    else add(life.end, 'pull out', 'Pull it out (compost the leaves unless diseased) and plan what goes in next.', 'Frees the space for the next crop.');
  }

  // Care rules.
  const rules: CareRule[] = [...record.care];
  if (planting.pot && record.life.cycle === 'perennial' && !rules.some(r => r.kind === 'repot')) {
    rules.push({ kind: 'repot', when: { everyYears: REPOT_YEARS, season: 'spring' }, howTo: 'Lift it out, trim circling roots and replant in fresh potting mix, or move it up a pot size.', why: 'Potting mix wears out and roots fill the pot.', skill: 'moderate', optional: false, potsOnly: true });
  }
  for (const r of rules) {
    if (r.potsOnly && !planting.pot) continue;
    // A size gate: skip while the plant is known to be too small; otherwise the job carries how to tell.
    if (r.ready?.minHeightCm && planting.heightCm != null && planting.heightCm < r.ready.minHeightCm) continue;
    const extra = { ...(r.ready ? { ready: r.ready.note } : {}), ...(r.cutting ? { cutting: r.cutting } : {}) };
    // A pest check is a look, not a window to catch: it keeps its day.
    const days = r.kind === 'check for pests' ? 1 : windowDays(r.when, seasons);
    for (const d of datesFor(r.when, planting, record, life, seasons, climate, from, to)) {
      add(d, r.kind, r.howTo, r.why, r.skill, r.optional, { ...extra, ...(days > 1 ? { until: addDays(d, days - 1) } : {}) });
    }
  }

  const seen = new Set<string>();
  return tasks
    .filter(t => { const k = `${t.date}|${t.kind}|${t.howTo}`; if (seen.has(k)) return false; seen.add(k); return true; })
    .sort((a, b) => toDay(a.date) - toDay(b.date) || a.kind.localeCompare(b.kind));
}

/* ---------- Care at a glance (v4, ADR 0017) ---------- */

export type GlanceQuestion = keyof typeof GLANCE_KINDS;
export interface GlanceAnswer {
  question: GlanceQuestion;
  answer: 'yes' | 'no' | 'optional';
  why: string;
  howFar?: NonNullable<Glance['cutBack']>['howFar'];
  /** The next time it's due for an established plant here, from the matching care rule (none for a no). */
  next?: ISODate;
  /** It fell due in the last few weeks, so now is a good time (next is then that recent date). */
  now?: boolean;
  howTo?: string;
  ready?: string;
  cutting?: CareRule['cutting'];
}

/** An established plant: three years in, or younger for a short-lived one, so it's still within its lifespan. */
/** A job that fell due this many days ago still counts as "now" in care at a glance. */
export const NOW_DAYS = 28;
/** How old an established plant is taken to be: three years, or younger when its lifespan is short. */
export const establishedYears = (r: CatalogueRecord) => Math.max(1, Math.min(3, r.life.lifespanYears[0] - 1));

/**
 * Care at a glance for a plant in this postcode: each question the record answers, with the next date it falls due
 * for an established plant (or for this planting, when given), from the care rule of the matching kind.
 * When several rules match (softwood and hardwood cuttings), the soonest is given; one that fell due in the last four
 * weeks counts as now.
 */
export function glanceOf(record: CatalogueRecord, climate: Climate, today: ISODate, planting?: Planting): GlanceAnswer[] {
  const g = record.glance;
  if (!g) return [];
  const p: Planting = planting ?? {
    id: 'glance', plantId: record.id, method: record.start.beginnerMethod, plantedOn: addDays(today, -365 * establishedYears(record)),
  };
  const tasks = careTasksFor(p, record, climate, addDays(today, -NOW_DAYS), addDays(today, 365));
  const out: GlanceAnswer[] = [];
  for (const question of Object.keys(GLANCE_KINDS) as GlanceQuestion[]) {
    const item = g[question];
    if (!item) continue;
    const t = item.answer === 'no' ? undefined : tasks.find(x => x.kind === GLANCE_KINDS[question]);
    out.push({
      question, answer: item.answer, why: item.why,
      ...('howFar' in item && item.howFar ? { howFar: item.howFar } : {}),
      ...(t ? { next: t.date, ...(toDay(t.date) < toDay(today) ? { now: true } : {}), howTo: t.howTo, ...(t.ready ? { ready: t.ready } : {}), ...(t.cutting ? { cutting: t.cutting } : {}) } : {}),
    });
  }
  return out;
}
