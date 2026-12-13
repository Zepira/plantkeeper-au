import { type Household, type Issue, type IssueCode, type Severity, checkPlanting } from './checks';
import { type ISODate, addDays, fromDay, toDay, yearOf } from './dates';
import { type Area, type Garden, isPlanting } from './gardenMap';
import { nextCrops, potOf } from './nextCrop';
import {
  type Footprint, type Planting, footprintInside, footprints, gapBetween, heightOf, inGround, insideArea, northIn,
  overlapsInTime, patchHolds, sizeOf,
} from './plantings';
import type { PlantRecord } from './schema';
import type { Climate } from './types';

/*
 * checkPlan (PLAN §6a.2): every planting in a garden, checked where it sits and when it grows. Pure. The same rules
 * judge a hand-made plan and auto-arrange's (which must make no errors). Each issue says what's wrong, why, and what
 * to do, and points at the area and the planting.
 *
 * Space: spacing circles and patches that overlap; plants outside their area; patches sown too thickly.
 * Sun: an area's sun hours against the plant's needs; tall plants shading shorter ones on their south side (the sun
 *   is to the north in Australia), worked out from true north in each area's own frame.
 * Water: thirsty and dry-loving plants together in one area.
 * Neighbours: plants that should be kept apart, within 30 cm.
 * Timing, pots and safety: checkPlanting (checks.ts), for plantings not yet in the ground.
 * Gaps: ground left empty for 6+ weeks after a one-off harvest, when something could go in.
 * Rotation: the same vegetable family in the same spot within 3 years.
 */

export type PlanIssueCode = IssueCode
  | 'not-in-an-area' | 'outside-area' | 'over-the-edge' | 'crowded' | 'close' | 'patch-crowded' | 'patch-full'
  | 'too-little-sun' | 'shaded' | 'mixed-water' | 'keep-apart' | 'gap' | 'rotation';

export interface PlanIssue extends Omit<Issue, 'code'> {
  code: PlanIssueCode;
  areaId: string;
  plantingId: string;
  /** The other planting, for issues between two. */
  otherId?: string;
}

export interface PlanInput {
  garden: Garden;
  plantings: Planting[];
  /** Plant records by id (catalogue and the person's own). */
  records: Record<string, PlantRecord>;
  climate: Climate;
  household: Household;
  /** Today: plantings that finished before it only count for rotation; timing is checked for those not yet in. */
  today: ISODate;
  /** The plants to suggest for gaps (usually the catalogue). Without it, gaps aren't checked. */
  catalogue?: PlantRecord[];
  /** Sun hours worked out from the map (shade.ts areaSun), by area id: the sun check then uses the season each
   * planting grows in, unless the person typed their own sun hours for the area. */
  sun?: Record<string, SeasonSun>;
}

export interface SeasonSun { summer: number; spring: number; winter: number }
export type SunSeason = keyof SeasonSun;

/** The season a day of the year falls in for the sun check (southern hemisphere): summer from about day 335 to day
 * 59, winter from about day 152 to day 243, otherwise spring or autumn (the equinox figure). */
export function sunSeasonOf(doy: number): SunSeason {
  if (doy >= 335 || doy < 60) return 'summer';
  if (doy >= 152 && doy < 244) return 'winter';
  return 'spring';
}

const SEASON_WORD: Record<SunSeason, string> = { summer: 'in summer', winter: 'in winter', spring: 'in spring and autumn' };

/**
 * The sun hours to check a planting against, and when: the map's figure for the season in the middle of its time in
 * the ground, or the area's own sun hours when the person set them (a value equal to the map's equinox figure came
 * from "Use N h", so the map still decides).
 */
export function sunFor(a: Area, est: SeasonSun | undefined, from: ISODate, to: ISODate): { hours: number; when: string } | null {
  if (est && (a.sunHours == null || a.sunHours === est.spring)) {
    const mid = fromDay(Math.round((toDay(from) + toDay(to)) / 2));
    const doy = toDay(mid) - toDay(`${yearOf(mid)}-01-01`) + 1;
    const season = sunSeasonOf(doy);
    return { hours: est[season], when: SEASON_WORD[season] };
  }
  return a.sunHours != null ? { hours: a.sunHours, when: '' } : null;
}

export const KEEP_APART_CM = 30;
export const GAP_WEEKS = 6;
export const ROTATION_YEARS = 3;
/** Overlap worse than this share of the smaller footprint's size is crowding (an error), not just close. */
const CROWDED = 0.5;
const SHADE_DIFF_CM = 40;
const TIMING: PlanIssueCode[] = ['method-not-ok', 'method-hard-for-beginners', 'outside-window', 'frost-at-transplant', 'harvest-cut-short'];

const lower = (r: PlantRecord) => r.identity.names.au.toLowerCase();
const named = (r: PlantRecord) => r.identity.names.au;
const short = (d: ISODate) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-AU', { day: 'numeric', month: 'long', timeZone: 'UTC' });
export const harmed = (a: PlantRecord, b: PlantRecord) =>
  a.neighbours.apart.find(n => n.id === b.id) ?? b.neighbours.apart.find(n => n.id === a.id) ?? null;

function minGap(a: Footprint[], b: Footprint[]): { gap: number; size: number } {
  let gap = Infinity, size = Infinity;
  a.forEach(fa => b.forEach(fb => {
    const g = gapBetween(fa, fb), s = Math.min(sizeOf(fa), sizeOf(fb));
    if (g / s < gap / size || gap === Infinity) { gap = g; size = s; }
  }));
  return { gap, size };
}

/** Is any footprint of `s` in the shadow of a footprint of `t` (on its south side, within reach of its height)? */
export function inShadow(t: Footprint[], s: Footprint[], reach: number, north: { x: number; y: number }): boolean {
  const south = { x: -north.x, y: -north.y }, east = { x: -north.y, y: north.x };
  return t.some(ft => s.some(fs => {
    const v = { x: fs.x - ft.x, y: fs.y - ft.y };
    const along = v.x * south.x + v.y * south.y, across = Math.abs(v.x * east.x + v.y * east.y);
    return along > 0 && along <= reach + sizeOf(ft) && across < sizeOf(ft) + sizeOf(fs) * 0.5;
  }));
}

/** Is `t` tall enough to shade `s` (40 cm and half again taller)? */
export const isTall = (t: PlantRecord, s: PlantRecord) => {
  const ht = heightOf(t), hs = heightOf(s);
  return ht - hs >= SHADE_DIFF_CM && ht >= hs * 1.5;
};

export function checkPlan(input: PlanInput): PlanIssue[] {
  const { garden, plantings, records, climate, household, today } = input;
  const issues: PlanIssue[] = [];
  const add = (p: Planting, code: PlanIssueCode, severity: Severity, reason: string, fix: string, otherId?: string) =>
    issues.push({ code, severity, plantId: p.plantId, areaId: p.areaId, plantingId: p.id, reason, fix, ...(otherId ? { otherId } : {}) });

  type Live = { p: Planting; r: PlantRecord; a: Area; f: Footprint[]; when: { from: ISODate; to: ISODate } };
  const all: Live[] = [];
  for (const p of plantings) {
    const r = records[p.plantId];
    if (!r) continue;
    const a = garden.areas[p.areaId];
    if (!a || !isPlanting(a)) {
      add(p, 'not-in-an-area', 'error', `${named(r)} isn't in a bed, plot or pot${a ? ` (it's on the ${a.kind})` : ''}.`, `Move it into a bed, plot or pot.`);
      continue;
    }
    all.push({ p, r, a, f: footprints(p, r), when: inGround(p, r, climate) });
  }
  const t = toDay(today);
  const live = all.filter(x => toDay(x.when.to) > t);

  // One planting at a time.
  for (const { p, r, a, f, when } of live) {
    // Timing, pots and safety (checks.ts).
    const pot = potOf(a);
    const planted = toDay(p.plantedOn) < t;
    for (const i of checkPlanting({ plant: r, method: p.method, plantedOn: p.plantedOn, pot }, climate, household)) {
      if (planted && TIMING.includes(i.code)) continue;
      add(p, i.code, i.severity, i.reason, i.fix);
    }
    // In the area.
    if (f.some(fp => !insideArea(a, fp))) {
      add(p, 'outside-area', 'error', `${named(r)} is outside the ${a.name || a.kind}.`, `Drag it back inside.`);
    } else if (p.patch && !footprintInside(a, f[0])) {
      add(p, 'over-the-edge', 'warning', `The ${lower(r)} patch runs over the edge of the ${a.name || a.kind}.`, `Make the patch smaller or move it in.`);
    }
    // Patches sown too thickly.
    if (p.patch) {
      const holds = patchHolds(r, p.patch.w, p.patch.h);
      if (p.count > holds * 1.25) {
        add(p, 'patch-crowded', 'error', `${p.count} ${lower(r)} plants won't grow in a ${p.patch.w} × ${p.patch.h} cm patch: it holds about ${holds}.`, `Thin them to ${holds}, or make the patch bigger.`);
      } else if (p.count > holds) {
        add(p, 'patch-full', 'warning', `${p.count} ${lower(r)} plants is a little thick for a ${p.patch.w} × ${p.patch.h} cm patch (about ${holds} fit).`, `Thin them to ${holds} once they're up.`);
      }
    }
    // Sun hours.
    const sun = sunFor(a, input.sun?.[a.id], when.from, when.to);
    if (sun && r.site.sun !== 'shade-tolerant' && sun.hours < r.site.sunHoursMin) {
      add(p, 'too-little-sun', 'warning', `${named(r)} needs at least ${r.site.sunHoursMin} hours of sun a day; this spot gets about ${sun.hours}${sun.when ? ` ${sun.when}, when it grows` : ''}.`, `Grow it in a sunnier spot, or choose a plant for part shade.`);
    }
  }

  // Pairs in the same area, in the ground at the same time.
  for (let i = 0; i < live.length; i += 1) {
    const A = live[i];
    // Plants of one planting, against each other.
    if (A.f.length > 1) {
      const { gap, size } = A.f.reduce((worst, fa, k) => A.f.slice(k + 1).reduce((w, fb) => {
        const g = gapBetween(fa, fb), s = sizeOf(fa);
        return g / s < w.gap / w.size ? { gap: g, size: s } : w;
      }, worst), { gap: Infinity, size: 1 });
      if (gap < -CROWDED * size) add(A.p, 'crowded', 'error', `The ${lower(A.r)} plants are too close together: they need about ${A.r.space.spacingCm.inRow} cm between them.`, `Spread them out or plant fewer.`);
      else if (gap < -Math.max(2, 0.1 * size)) add(A.p, 'close', 'warning', `The ${lower(A.r)} plants are a little close (${A.r.space.spacingCm.inRow} cm apart is best).`, `Space them out a little.`);
    }
    for (let j = i + 1; j < live.length; j += 1) {
      const B = live[j];
      if (A.a.id !== B.a.id || !overlapsInTime(A.when, B.when)) continue;
      const { gap, size } = minGap(A.f, B.f);
      if (gap < -CROWDED * size) {
        add(B.p, 'crowded', 'error', `${named(B.r)} is planted on top of ${lower(A.r)}.`, `Move one of them: they each need their own space.`, A.p.id);
      } else if (gap < -Math.max(2, 0.1 * size)) {
        add(B.p, 'close', 'warning', `${named(B.r)} is a little close to ${lower(A.r)}.`, `Give them a little more room.`, A.p.id);
      }
      const bad = harmed(A.r, B.r);
      if (bad && gap < KEEP_APART_CM) {
        add(B.p, 'keep-apart', 'warning', `${named(B.r)} and ${lower(A.r)} grow badly together: ${bad.why}`, `Keep them at least ${KEEP_APART_CM} cm apart, or in different beds.`, A.p.id);
      }
      // Shade: the taller one's south side (the sun is to the north).
      const north = northIn(A.a, garden.northDeg);
      for (const [T, S] of [[A, B], [B, A]] as const) {
        if (!isTall(T.r, S.r) || S.r.site.sun === 'shade-tolerant') continue;
        if (!inShadow(T.f, S.f, heightOf(T.r) - heightOf(S.r), north)) continue;
        add(S.p, 'shaded', S.r.site.sun === 'full' ? 'warning' : 'tip',
          `${named(S.r)} is on the south side of the taller ${lower(T.r)}, which will shade it (the sun is to the north).`,
          `Move ${lower(S.r)} to the north of it, or the tall plant to the south edge.`, T.p.id);
      }
    }
  }

  // Water: thirsty and dry-loving plants in one area at the same time (once per area).
  const byArea = new Map<string, Live[]>();
  live.forEach(x => byArea.set(x.a.id, [...(byArea.get(x.a.id) ?? []), x]));
  for (const list of byArea.values()) {
    const dry = list.filter(x => x.r.site.water === 'low'), wet = list.filter(x => x.r.site.water === 'high');
    const pair = dry.flatMap(d => wet.filter(w => overlapsInTime(d.when, w.when)).map(w => [d, w] as const))[0];
    if (pair) {
      const [d, w] = pair;
      add(d.p, 'mixed-water', 'warning', `${named(d.r)} likes it dry and ${lower(w.r)} likes a lot of water: in one ${d.a.name || d.a.kind}, one of them will suffer.`,
        `Grow plants with the same water needs together.`, w.p.id);
    }
  }

  // Gaps after one-off harvests, while the season is still good.
  if (input.catalogue) {
    for (const x of live) {
      if (x.r.harvest.pick !== 'once' || x.r.life.cycle === 'perennial') continue;
      const end = x.when.to, until = addDays(end, GAP_WEEKS * 7);
      const filled = all.some(y => y !== x && y.a.id === x.a.id && overlapsInTime({ from: end, to: until }, y.when) && toDay(y.when.from) >= toDay(x.when.from)
        && minGap(x.f, y.f).gap < 0);
      if (filled) continue;
      const next = nextCrops(input.catalogue, x.a, climate, end, { afterFamily: x.r.identity.family, withinWeeks: 2 });
      if (!next.length) continue;
      const names = next.map(n => n.record.identity.names.au.toLowerCase());
      add(x.p, 'gap', 'tip', `The ${lower(x.r)} comes out around ${short(end)}, and its spot then sits empty while the season is still good.`,
        `Follow it with ${names.length > 1 ? `${names.slice(0, -1).join(', ')} or ${names[names.length - 1]}` : names[0]} from about ${short(next[0].plantOn)}.`);
    }
  }

  // Rotation: the same vegetable family in the same spot within 3 years.
  for (const x of live) {
    if (x.r.identity.kind !== 'vegetable' || x.r.life.cycle === 'perennial') continue;
    const before = all.find(y => y !== x && y.a.id === x.a.id && y.r.identity.kind === 'vegetable' && y.r.identity.family === x.r.identity.family
      && toDay(y.when.to) <= toDay(x.when.from) && toDay(x.when.from) - toDay(y.when.from) < ROTATION_YEARS * 365 && minGap(x.f, y.f).gap < 0);
    if (before) {
      add(x.p, 'rotation', 'warning', `${named(x.r)} follows ${lower(before.r)} in the same spot. They're the same family (${x.r.identity.family}), so pests and diseases build up in the soil.`,
        `Plant it somewhere that hasn't grown this family for ${ROTATION_YEARS} years.`, before.p.id);
    }
  }

  const order: Record<Severity, number> = { error: 0, warning: 1, tip: 2 };
  return issues.sort((a, b) => order[a.severity] - order[b.severity]);
}

/** The worst severity per planting (for colouring plants on the map). */
export function worstByPlanting(issues: PlanIssue[]): Record<string, Severity> {
  const order: Record<Severity, number> = { error: 0, warning: 1, tip: 2 };
  const out: Record<string, Severity> = {};
  for (const i of issues) {
    // Both plants are at fault when they crowd or harm each other; the tall one isn't at fault for shading.
    const both = i.code === 'crowded' || i.code === 'close' || i.code === 'keep-apart';
    for (const id of both ? [i.plantingId, i.otherId] : [i.plantingId]) {
      if (id && (!out[id] || order[i.severity] < order[out[id]])) out[id] = i.severity;
    }
  }
  return out;
}
