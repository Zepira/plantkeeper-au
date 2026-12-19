import { lifeOf } from './care';
import { type ISODate, addDays, dateOfWeek, toDay, weekOf, yearOf } from './dates';
import type { PlantRecord, StartMethodId } from './schema';
import type { Climate } from './types';
import { nextPlantingWeek, plantingWeeks } from './planting';
import { weekClimate } from './windows';

/*
 * Plant-level plan checks (PLAN §6a.2, the parts that need only the plant data and the climate). Pure.
 * Each issue has a severity, a plain reason and a suggested fix. Spatial checks (shade, spacing, water grouping) come
 * with the garden map (M1–M2).
 */

export type Severity = 'error' | 'warning' | 'tip';
export type IssueCode =
  | 'method-not-ok' | 'method-hard-for-beginners' | 'perennial-first-year' | 'outside-window' | 'not-suited'
  | 'frost-at-transplant' | 'harvest-cut-short' | 'not-enough-chill' | 'chill-unknown' | 'no-pot' | 'pot-too-small'
  | 'pet-toxic' | 'children' | 'winter-frost';

export interface Issue {
  code: IssueCode;
  severity: Severity;
  plantId: string;
  /** Plain English: what's wrong and why it matters. */
  reason: string;
  /** What to do about it. */
  fix: string;
}

export type Pet = 'dogs' | 'cats' | 'horses' | 'chickens';
export interface Household {
  experience: 'none' | 'some' | 'experienced';
  pets: Pet[];
  children: boolean;
}

export interface PlannedPlanting {
  plant: PlantRecord;
  method: StartMethodId;
  /** When it goes into the ground or its pot (for direct seed, the sowing day). */
  plantedOn: ISODate;
  pot?: { diameterCm: number; depthCm: number } | null;
  /** The plan expects a harvest in the first year (e.g. a "this season's food" pick). */
  expectsPickThisYear?: boolean;
}

const FROST_OK = 0.25; // frosty nights per week above which tender plants are at risk (as in windows.ts)
/** How much warmer an unheated greenhouse or polytunnel runs than outside, °C (a PlantKeeper assumption, DATA-GAPS). */
export const UNDER_COVER_C = 5;
/** The climate under cover: a few degrees warmer, and no frost. For "it would grow in a greenhouse". */
export function underCover(c: Climate): Climate {
  return { ...c, tmin: c.tmin.map(t => t + UNDER_COVER_C), tmax: c.tmax.map(t => t + UNDER_COVER_C), frostDays: c.frostDays.map(() => 0) };
}
const METHOD_WORDS: Record<StartMethodId, string> = {
  'direct seed': 'sown straight into the ground', 'punnet seed': 'sown in punnets', seedling: 'planted as a seedling',
  crown: 'planted as a crown', tuber: 'planted as a tuber', cutting: 'grown from a cutting', 'grafted tree': 'planted as a grafted tree',
  division: 'grown from a division', runner: 'grown from a runner', bulb: 'planted as a bulb',
};
const short = (d: ISODate) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-AU', { day: 'numeric', month: 'long', timeZone: 'UTC' });
const lower = (r: PlantRecord) => r.identity.names.au.toLowerCase();

export function checkPlanting(plan: PlannedPlanting, climate: Climate, household: Household): Issue[] {
  const { plant: r } = plan;
  const name = r.identity.names.au;
  const issues: Issue[] = [];
  const add = (code: IssueCode, severity: Severity, reason: string, fix: string) => issues.push({ code, severity, plantId: r.id, reason, fix });
  const best = r.start.methods.find(m => m.method === r.start.beginnerMethod)!;

  // 1. Start method.
  const method = r.start.methods.find(m => m.method === plan.method);
  if (!method || !method.ok) {
    add('method-not-ok', 'error', `${name} isn't usually ${METHOD_WORDS[plan.method]}.${method?.notes ? ` ${method.notes}` : ''}`,
      `Start it ${METHOD_WORDS[best.method]} instead.`);
  } else if (!method.beginnerFriendly && household.experience !== 'experienced') {
    const needs = method.needs.length ? ` It needs ${method.needs.join(' and ')}.` : '';
    add('method-hard-for-beginners', 'warning', `${name} ${METHOD_WORDS[plan.method]} is hard for a beginner.${needs}${method.notes ? ` ${method.notes}` : ''}`,
      `Start it ${METHOD_WORDS[best.method]}: it's much more reliable.`);
  }

  // 2. Perennials that take years to crop.
  if (r.life.firstPickYear > 1) {
    const firstYear = yearOf(plan.plantedOn) + r.life.firstPickYear - 1;
    const reason = `${name} won't give a harvest until its year ${r.life.firstPickYear} (about ${firstYear}).${r.life.cycle === 'perennial' ? ' Picking earlier weakens the plant.' : ''}`;
    add('perennial-first-year', plan.expectsPickThisYear ? 'error' : 'tip', reason,
      plan.expectsPickThisYear ? `Don't count on it this year: plant something quick alongside (a herb or salad) for this season.` : `Plant it now and be patient; it crops for years once it starts.`);
  }

  // 3. Timing against the postcode's planting window.
  const ok = plantingWeeks(r, climate);
  const week = Math.floor(weekOf(plan.plantedOn)) % 52;
  if (!ok.some(Boolean)) {
    // Would it grow under cover? Then say so, rather than just "no".
    const covered = plantingWeeks(r, underCover(climate));
    if (covered.some(Boolean)) {
      // The start of its season under cover: the first week that follows one it can't go in (wrapping round the year).
      const from = Math.max(0, covered.findIndex((v, w) => v && !covered[(w + 51) % 52]));
      add('not-suited', 'warning', `${name} doesn't suit your garden outdoors by our rules (too cold or frosty for long enough), but it would grow under cover.`,
        `Grow it in a greenhouse or polytunnel${r.space.pot ? ', or in a pot you keep there,' : ''} planted from about ${short(dateOfWeek(yearOf(plan.plantedOn), from))}.`);
    } else {
      add('not-suited', 'error', `${name} doesn't suit this climate at any time of year by our rules (too hot, cold, frosty or humid for long enough).`,
        `Pick something that suits your area.`);
    }
  } else if (!ok[week]) {
    const next = nextPlantingWeek(r, climate, week)!;
    const year = yearOf(plan.plantedOn) + (next < week ? 1 : 0);
    add('outside-window', 'warning', `${short(plan.plantedOn)} is outside the window for planting ${lower(r)} where you are.`,
      `Plant it from about ${short(dateOfWeek(year, next))}.`);
  }

  // 4. Frost when a tender plant goes in.
  if (r.climate.frostTender) {
    const frosty = weekClimate(climate, weekOf(plan.plantedOn)).frostPerWeek >= FROST_OK;
    const doy = weekOf(plan.plantedOn) * 7 + 1;
    const beforeLast = climate.lastFrost != null && climate.firstFrost != null && doy >= climate.firstFrost && doy < climate.lastFrost;
    if (frosty || beforeLast) {
      const after = climate.lastFrost != null ? ` (your median last frost is around ${short(addDays(`${yearOf(plan.plantedOn)}-01-01`, climate.lastFrost - 1))})` : '';
      add('frost-at-transplant', 'error', `Frost is still likely when ${lower(r)} goes in, and it's killed or set back by frost.`,
        `Wait until after the last frost${after}, or keep it covered on cold nights.`);
    }
  }

  // 5. Harvest running past the season (annuals): picking stops early when it gets too hot, cold or muggy.
  if (r.life.cycle !== 'perennial' && ok[week]) {
    const life = lifeOf({ id: 'check', plantId: r.id, method: plan.method, plantedOn: plan.plantedOn }, r, climate, addDays(plan.plantedOn, 400));
    const pick = life.picks[0];
    if (pick) {
      const weeks = (toDay(pick.last) - toDay(pick.first)) / 7;
      if (weeks < r.harvest.pickWeeks * 0.75) {
        add('harvest-cut-short', 'warning', `Planted on ${short(plan.plantedOn)}, picking will likely stop around ${short(pick.last)} when the weather turns: about ${Math.round(weeks)} of its usual ${r.harvest.pickWeeks} weeks.`,
          `Plant earlier in the window to get the full season.`);
      }
    }
  }

  // 6. Winter chill for fruit that needs it.
  if (r.climate.chillHours) {
    const [low] = r.climate.chillHours;
    if (climate.chillHours == null) {
      add('chill-unknown', 'tip', `${name} needs winter chill (about ${low}+ hours below 7 °C), and we don't have a chill figure for your postcode.`, `Ask a local nursery which varieties fruit well near you.`);
    } else if (climate.chillHours < 50) {
      add('not-enough-chill', 'error', `Your area gets almost no winter chill; ${lower(r)} needs ${r.climate.chillHours[0]}–${r.climate.chillHours[1]} hours below 7 °C to flower and fruit.`,
        `Grow a fruit that doesn't need chill. A greenhouse won't help: it needs the cold.`);
    } else if (climate.chillHours < low) {
      add('not-enough-chill', climate.chillHours < low * 0.5 ? 'error' : 'warning',
        `Your area gets about ${Math.round(climate.chillHours)} chill hours a winter${climate.chillPortions != null ? ` (${Math.round(climate.chillPortions)} chill portions)` : ''}; ${lower(r)} varieties need ${r.climate.chillHours[0]}–${r.climate.chillHours[1]}. Without enough chill it flowers poorly and crops little.`,
        `Choose a low-chill variety rated for ${Math.round(climate.chillHours)} hours or fewer, or grow something else. A greenhouse won't help: it needs the cold.`);
    }
  }

  // 6b. Frost-tender trees and perennials where winters bring frost: planting in the warm months is fine, the first
  // frosty winter kills them.
  if (r.life.cycle !== 'annual' && r.site.frost === 'tender') {
    const frostyWeeks = Array.from({ length: 52 }, (_, w) => weekClimate(climate, w).frostPerWeek).filter(f => f >= FROST_OK).length;
    if (frostyWeeks > 0) {
      add('winter-frost', frostyWeeks >= 12 ? 'error' : 'warning',
        `${name} is killed or badly set back by frost, and your area gets frosty nights for about ${frostyWeeks} week${frostyWeeks === 1 ? '' : 's'} of winter.`,
        r.space.pot
          ? `Grow it in a big pot you can move into a greenhouse, a covered verandah or against a sunny wall for winter; or plant it in your warmest, most sheltered spot and cover it on frosty nights.`
          : `Plant it in your warmest, most sheltered spot (against a sunny wall), and cover it on frosty nights; a greenhouse suits small plants.`);
    }
  }

  // 7. Pots.
  if (plan.pot) {
    if (!r.space.pot) add('no-pot', 'error', `${name} doesn't do well in a pot.`, `Grow it in the ground or a large raised bed.`);
    else if (plan.pot.diameterCm < r.space.pot.minDiameterCm || plan.pot.depthCm < r.space.pot.minDepthCm) {
      add('pot-too-small', 'warning', `A ${plan.pot.diameterCm} cm wide, ${plan.pot.depthCm} cm deep pot is too small for ${lower(r)}: it needs at least ${r.space.pot.minDiameterCm} cm across and ${r.space.pot.minDepthCm} cm deep.`,
        `Use a pot at least ${r.space.pot.minDiameterCm} cm across and ${r.space.pot.minDepthCm} cm deep.`);
    }
  }

  // 8. Safety, only when the household has pets or small children.
  const toxicFor = household.pets.filter(p => r.safety.pets[p] === 'toxic');
  const mildFor = household.pets.filter(p => r.safety.pets[p] === 'mild');
  if (toxicFor.length) {
    add('pet-toxic', 'warning', `${name} is toxic to ${toxicFor.join(' and ')}${r.safety.toxicParts.length ? ` (${r.safety.toxicParts.join(', ')})` : ''}.`,
      `Grow it where your ${toxicFor.join(' and ')} can't reach it, or choose something else.`);
  } else if (mildFor.length) {
    add('pet-toxic', 'tip', `${name} can upset ${mildFor.join(' and ')} if eaten${r.safety.toxicParts.length ? ` (${r.safety.toxicParts.join(', ')})` : ''}.`,
      `Keep them from chewing it.`);
  }
  if (household.children && (r.safety.children || r.safety.toxicParts.length)) {
    add('children', 'tip', r.safety.children ?? `Parts of ${lower(r)} aren't safe to eat: ${r.safety.toxicParts.join(', ')}.`, `Show children which parts are food.`);
  }

  const order: Record<Severity, number> = { error: 0, warning: 1, tip: 2 };
  return issues.sort((a, b) => order[a.severity] - order[b.severity]);
}
