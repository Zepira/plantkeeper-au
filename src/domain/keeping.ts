import type { Keeping } from './answers';
import { type ISODate, weekOf } from './dates';
import { nextStart } from './family';
import { keepsWeeksHere } from './pantry';
import type { PlantRecord } from './schema';
import type { Climate } from './types';

/*
 * How a food keeps in this house, least work first (knowledge base Part F, rule R41): leave it in the ground, put
 * it on a cool shelf, in the fridge, dry it, freeze it, and only then pickle or bottle it. From the plant record's
 * own storage facts (drafts) and the household's answers. Pure.
 */

export const KEEP_ORDER = ['ground', 'shelf', 'fridge', 'dry', 'freeze', 'pickle', 'bottle'] as const;
export type KeepHow = (typeof KEEP_ORDER)[number];

export interface KeepWay {
  how: KeepHow;
  /** How long it keeps that way here, weeks, low to high. */
  weeks: [number, number];
  /** Days to cure first (onions, pumpkins), when the record says. */
  cureDays?: number;
  /** The household can do this with what it said it has (a cool spot, the ways it puts food by). */
  has: boolean;
  /** Only for cooking afterwards (frozen tomatoes), not for eating fresh. */
  cookingOnly: boolean;
}

/** A shelf life this long, weeks, means the food keeps as it is: no need to bottle or pickle it (R41). */
export const KEEPS_AS_IT_IS_WEEKS = 8;
const WEEKS_A_MONTH = 52 / 12;

/** The ways this food keeps here, least work first. Empty for a food that is only eaten fresh (lettuce). */
export function keepingWays(r: PlantRecord, keeping: Keeping, climate: Climate, today: ISODate): KeepWay[] {
  const out: KeepWay[] = [];
  const h = r.harvest;
  if (h.holdsWeeks) out.push({ how: 'ground', weeks: [h.holdsWeeks, h.holdsWeeks], has: true, cookingOnly: false });
  // Keeping time depends on how warm the house is in the weeks after it's picked.
  const start = nextStart(r, climate, today);
  const pickWeek = start ? Math.floor(weekOf(start) + h.daysToFirstPick / 7) % 52 : 0;
  for (const s of h.stores ?? []) {
    const weeks: [number, number] = [Math.round(keepsWeeksHere(s, climate, pickWeek, 'low')), Math.round(keepsWeeksHere(s, climate, pickWeek, 'high'))];
    out.push({ how: s.where === 'fridge' ? 'fridge' : 'shelf', weeks, cureDays: s.cureDays || undefined, has: s.where === 'fridge' || keeping.coolSpot !== 'none', cookingOnly: false });
  }
  const keepsAsItIs = out.some(w => w.how === 'shelf' && w.weeks[1] >= KEEPS_AS_IT_IS_WEEKS);
  for (const p of h.preserves ?? []) {
    // Don't suggest bottling or pickling what keeps on a shelf for months.
    if (keepsAsItIs && (p.how === 'bottle' || p.how === 'pickle')) continue;
    out.push({
      how: p.how, weeks: [Math.round(p.keepsMonths[0] * WEEKS_A_MONTH), Math.round(p.keepsMonths[1] * WEEKS_A_MONTH)],
      has: keeping.putBy.includes(p.how === 'pickle' ? 'bottle' : p.how), cookingOnly: p.goodFor === 'cooking',
    });
  }
  return out.sort((a, b) => KEEP_ORDER.indexOf(a.how) - KEEP_ORDER.indexOf(b.how));
}
