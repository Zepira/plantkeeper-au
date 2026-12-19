import type { Amount, Answers } from './answers';
import { type ISODate, dateOfWeek, weekOf, yearOf } from './dates';
import type { PlantRecord } from './schema';
import type { Climate } from './types';
import { nextPlantingWeek, plantingWeeks } from './planting';

/*
 * "Start here": a short list of what to plant first, from the welcome answers (D1 step 11). Pure.
 *
 * Ranking, most important first:
 *   1. Family likes. A food the family won't eat (a dislike) is left out, whatever else it has going for it. A food
 *      they eat scores by how much ("loads" most); a relative of a food they eat (same family and food group: lime
 *      for lemon) scores a little; other foods score nothing for likes but can still make the list. With no foods
 *      ticked (skipped), every food is neutral: the "Easy first garden".
 *   2. Suits the climate and the season now (trees and perennials: suits the climate; chill hours for fruit).
 *   3. Suits the space (pots, renting: nothing in the ground for good).
 *   4. Beginner score. 5. Value for money. 6. Perennial and low effort. 7. Permaculture functions.
 * Each result says why in plain words, family likes first.
 */

export type StartGroup = 'tree' | 'herbs' | 'season';
export interface Recommendation {
  plant: PlantRecord;
  group: StartGroup;
  score: number;
  /** "Lemon: citrus is on your list; trees take the longest, so plant this first." */
  why: string;
  /** When to plant it, if not now. */
  plantFrom?: ISODate;
}
export interface StartHere { tree: Recommendation[]; herbs: Recommendation[]; season: Recommendation[] }

const SOON_WEEKS = 4;
const AMOUNT_SCORE = { 'a little': 30, some: 45, loads: 60 } as const;
const LIMIT: Record<StartGroup, number> = { tree: 2, herbs: 3, season: 4 };
const isTree = (p: PlantRecord) => p.identity.kind === 'fruit tree' || p.permaculture.layer === 'canopy' || p.permaculture.layer === 'sub-canopy';
const GROUP_WORD: Record<string, string> = { Rutaceae: 'citrus', Lamiaceae: 'herbs like it', Cucurbitaceae: 'its relatives', Solanaceae: 'its relatives' };
const shortDate = (d: ISODate) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-AU', { day: 'numeric', month: 'long', timeZone: 'UTC' });

/** `taste` is how keen the family is on each food they named (`tastes` in the consumption model); by default, a plan's ticks. */
export function recommendStarters(
  answers: Answers, climate: Climate, catalogue: PlantRecord[], today: ISODate,
  taste: Record<string, Amount | 'none'> = { ...answers.foods, ...Object.fromEntries(Object.keys(answers.dislikes).map(k => [k, 'none' as const])) },
): StartHere {
  const liked = (foodId: string) => { const t = taste[foodId]; return t && t !== 'none' ? t : undefined; };
  const skipped = !Object.values(taste).some(t => t !== 'none');
  const week = Math.floor(weekOf(today)) % 52;
  const noGround = answers.renting || answers.space === 'pots';
  const results: Recommendation[] = [];

  for (const p of catalogue) {
    const name = p.identity.names.au;
    const reasons: { weight: number; text: string }[] = [];
    const say = (weight: number, text: string) => reasons.push({ weight, text });
    const food = p.kitchen.foodGroup != null;

    // 1. Family likes.
    if (taste[p.id] === 'none') continue; // they won't eat it: zero, left out
    let like = 0;
    const amount = liked(p.id);
    if (amount) { like = AMOUNT_SCORE[amount]; say(1000 + like, amount === 'loads' ? 'your family eats loads of it' : `${name.toLowerCase()} is on your list`); }
    else if (food && !skipped) {
      const relative = catalogue.find(o => o.id !== p.id && liked(o.id) && o.identity.family === p.identity.family && o.kitchen.foodGroup === p.kitchen.foodGroup);
      if (relative) { like = 15; say(1000 + 15, `${GROUP_WORD[p.identity.family] ?? relative.identity.names.au.toLowerCase()} is on your list`); }
      // Not ticked isn't "won't eat": it stays in, ranked after the foods they named.
    }
    if (!food) {
      // Flowers: only when they asked for flowers for bees, or for the kids.
      if (answers.goals.includes('flowers for bees') && p.permaculture.functions.includes('pollinator attractor')) say(25, 'brings bees to your garden');
      else if (answers.goals.includes('kids') && p.beginner.score >= 4) say(10, 'easy and quick for kids');
      else continue;
    }

    // 2. Climate and season.
    const ok = plantingWeeks(p, climate);
    if (!ok.some(Boolean)) continue;
    const [lowChill] = p.climate.chillHours ?? [0];
    if (climate.chillHours != null && climate.chillHours < lowChill) continue;
    const soon = Array.from({ length: SOON_WEEKS }, (_, k) => ok[(week + k) % 52]).some(Boolean);
    const tree = isTree(p);
    const herb = p.identity.kind === 'herb';
    let plantFrom: ISODate | undefined;
    if (!soon) {
      if (!tree && !herb) continue; // "this season's food" must suit now
      const next = nextPlantingWeek(p, climate, week)!;
      plantFrom = dateOfWeek(yearOf(today) + (next < week ? 1 : 0), next);
    } else if (!tree) say(10, 'now is a good time to plant it where you live');

    // 3. Space: renters and pots-only get nothing that goes in the ground for good (no trees), and only plants that
    // grow in pots.
    if (noGround && (tree || !p.space.pot)) continue;

    // 4–7. Beginner, value, perennial, permaculture, goals.
    let score = like + 10 + p.beginner.score * 6;
    if (p.beginner.score >= 4) say(p.beginner.score, 'easy for beginners');
    const valueWeight = answers.goals.includes('save money') ? 2 : 1;
    const value = { low: 0, medium: 5, high: 10 }[p.value.band] * valueWeight;
    score += value;
    if (p.value.band === 'high') say(value, herb ? 'costs a lot in shops' : 'good value to grow');
    if (p.life.cycle === 'perennial' && !p.care.some(c => c.skill === 'moderate' && !c.optional)) { score += 8; if (!tree) say(8, 'comes back every year with little work'); }
    if (answers.time === '15 min') score -= p.care.filter(c => !c.optional).length * 2;
    score += Math.min(6, p.permaculture.functions.length * 2);
    if (herb && answers.goals.includes('fresh herbs')) score += 10;
    if (answers.goals.includes('kids') && p.kitchen.kids.snackable) { score += 8; say(8, 'kids love picking it'); }
    if (tree) { score += 15; say(50, `trees take the longest${p.tree ? ` (${p.tree.yearsToFirstFruit[0]}–${p.tree.yearsToFirstFruit[1]} years to fruit)` : ''}, so plant this first`); }
    if (plantFrom) say(1, `plant it from about ${shortDate(plantFrom)}`);
    score += soon ? 10 : 0;
    if (!tree) score -= 10 * (p.life.firstPickYear - 1); // "this season's food" should crop soon

    const group: StartGroup = tree ? 'tree' : herb ? 'herbs' : 'season';
    const top = reasons.sort((a, b) => b.weight - a.weight).slice(0, 2).map(r => r.text);
    results.push({ plant: p, group, score, why: `${name}: ${top.join('; ')}.`, plantFrom });
  }

  const pick = (g: StartGroup) => results.filter(r => r.group === g).sort((a, b) => b.score - a.score || a.plant.id.localeCompare(b.plant.id)).slice(0, LIMIT[g]);
  return { tree: pick('tree'), herbs: pick('herbs'), season: pick('season') };
}
