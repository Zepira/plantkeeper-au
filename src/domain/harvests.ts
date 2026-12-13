import { z } from 'zod';

import { lifeOf } from './care';
import { type ISODate, addDays, daysBetween, isDate, toDay } from './dates';
import type { Planting } from './plantings';
import type { PlantRecord } from './schema';
import type { Climate } from './types';

/*
 * The harvest log and yield forecasts (M5, PLAN §6). Pure.
 *
 * Harvests live in their own collection, users/{uid}/gardens/{gardenId}/harvests/{id} (ADR 0005): numbers to add up,
 * not journal text. Each one belongs to a planting.
 *
 * A forecast is a range (low, typical, high grams) for one picking year of a planting, from the plant's yield block
 * (D1 schema): per plant per pick week, per plant, per m² per crop, or per tree per year, with perennials ramping up
 * over `rampYears`. Plants with no yield figure have no forecast: the app says so instead of guessing.
 *
 * Calibration: once a planting's picking is over, what was logged against what was expected gives a ratio. A plant's
 * multiplier shrinks those ratios toward 1 until there are a few of them (PLAN §6 "Bayesian-style shrinkage"), so one
 * odd season doesn't swing every future forecast.
 */

export const MAX_GRAMS = 100_000;
export const QUICK_GRAMS = [50, 100, 250, 500, 1000] as const;

export const HarvestEntry = z.object({
  id: z.string().regex(/^h-\d{4}-\d{2}-\d{2}-\d{1,4}$/),
  date: z.string().refine(isDate, 'a date'),
  plantingId: z.string().regex(/^[a-z0-9-]{1,60}$/),
  plantId: z.string().min(1).max(80),
  grams: z.number().int().min(1).max(MAX_GRAMS),
  note: z.string().trim().min(1).max(200).optional(),
});
export type HarvestEntry = z.infer<typeof HarvestEntry>;

/** A new harvest's id: the day and a number, so ids sort by date. */
export function newHarvestId(date: ISODate, taken: string[]): string {
  for (let n = 1; ; n += 1) {
    const id = `h-${date}-${n}`;
    if (!taken.includes(id)) return id;
  }
}

/** Reads "450", "450 g", "1.2 kg", "1,5kg" as grams; null if it isn't a weight we can use. */
export function parseGrams(s: string): number | null {
  const m = /^\s*(\d+(?:[.,]\d+)?)\s*(kg|g)?\s*$/i.exec(s);
  if (!m) return null;
  const n = Number(m[1].replace(',', '.'));
  const g = Math.round((m[2]?.toLowerCase() === 'kg' ? 1000 : 1) * n);
  return g >= 1 && g <= MAX_GRAMS ? g : null;
}

/** Make a harvest entry, or say what's wrong with it. */
export function makeHarvest(input: { date: ISODate; planting: Planting; grams: number; note?: string }, taken: string[]):
  { ok: true; entry: HarvestEntry } | { ok: false; error: string } {
  if (!Number.isFinite(input.grams) || input.grams < 1) return { ok: false, error: 'How much did you pick?' };
  if (input.grams > MAX_GRAMS) return { ok: false, error: 'That\'s more than 100 kg in one go. Log it in smaller amounts.' };
  if (toDay(input.date) < toDay(input.planting.plantedOn)) return { ok: false, error: 'That\'s before it was planted.' };
  const note = input.note?.trim();
  return {
    ok: true,
    entry: HarvestEntry.parse({
      id: newHarvestId(input.date, taken), date: input.date, plantingId: input.planting.id, plantId: input.planting.plantId,
      grams: Math.round(input.grams), ...(note ? { note } : {}),
    }),
  };
}

/** "450 g", "1.2 kg", "12 kg". */
export function weightWords(grams: number): string {
  if (grams < 1000) return `${Math.round(grams)} g`;
  const kg = grams / 1000;
  return `${kg < 10 ? Math.round(kg * 10) / 10 : Math.round(kg)} kg`;
}

/** "1.2–4 kg", or one figure when low and high round the same. */
export function rangeWords(low: number, high: number): string {
  const a = weightWords(low), b = weightWords(high);
  if (a === b) return a;
  const [na, ua] = a.split(' '), [nb, ub] = b.split(' ');
  return ua === ub ? `${na}–${nb} ${ub}` : `${a}–${b}`;
}

/* ---------- Forecasts ---------- */

export interface Forecast {
  low: number;
  typical: number;
  high: number;
  /** The picking window this forecast covers. */
  from: ISODate;
  to: ISODate;
  /** Which year of the planting's life (perennials ramp up). */
  year: number;
}

/**
 * Ground a planting covers, m²: its patch, or its in-row by between-row spacing per plant (the same ground per plant
 * that per-m² yield figures assume, and that Feed my family's kg per m² uses).
 */
export function areaM2(p: Planting, r: PlantRecord): number {
  if (p.patch) return (p.patch.w * p.patch.h) / 10_000;
  return p.count * (r.space.spacingCm.inRow / 100) * (r.space.spacingCm.betweenRows / 100);
}

/**
 * The forecast for the picking year that's on or next after `on` (or the last one, once they're all past).
 * `multiplier` is the person's calibration for this plant (1 when there's no history).
 */
export function forecastPlanting(p: Planting, r: PlantRecord, climate: Climate, on: ISODate, multiplier = 1): Forecast | null {
  const y = r.yield;
  if (!y) return null;
  const life = lifeOf({ id: p.id, plantId: p.plantId, method: p.method, plantedOn: p.plantedOn, sownOn: p.sownOn }, r, climate, addDays(on, 400));
  if (!life.picks.length) return null;
  const pick = life.picks.find(k => toDay(k.last) >= toDay(on)) ?? life.picks[life.picks.length - 1];
  if (p.removedOn && toDay(p.removedOn) <= toDay(pick.first)) return null;
  const end = p.removedOn && toDay(p.removedOn) < toDay(pick.last) ? p.removedOn : pick.last;
  const weeks = Math.max(1, daysBetween(pick.first, end) / 7);
  const fullWeeks = Math.max(1, r.harvest.pickWeeks);
  let kg: (v: number) => number;
  switch (y.basis) {
    case 'per plant per pick week': kg = v => v * p.count * weeks; break;
    case 'per plant': kg = v => v * p.count * (r.harvest.pick === 'once' ? 1 : Math.min(1, weeks / fullWeeks)); break;
    case 'per m2 per crop': kg = v => v * areaM2(p, r) * (r.harvest.pick === 'once' ? 1 : Math.min(1, weeks / fullWeeks)); break;
    case 'per tree per year': kg = v => v * p.count; break;
  }
  const ramp = Math.min(1, pick.year / Math.max(1, y.rampYears));
  const g = (v: number) => Math.round(kg(v) * ramp * multiplier * 1000);
  return { low: g(y.low), typical: g(y.typical), high: g(y.high), from: pick.first, to: end, year: pick.year };
}

/* ---------- Calibration ---------- */

/** How many seasons' evidence it takes before a person's own record counts as much as the table. */
export const PRIOR_WEIGHT = 2;
const CLAMP: [number, number] = [0.25, 3];

export interface Calibration { multiplier: number; seasons: number }

/**
 * Per plant: logged ÷ typical forecast for each planting whose picking is over and that has at least one harvest
 * logged (a planting with none was probably just not logged), shrunk toward 1.
 */
export function calibrate(entries: HarvestEntry[], plantings: Planting[], records: Record<string, PlantRecord>, climate: Climate, today: ISODate):
  Record<string, Calibration> {
  const ratios: Record<string, number[]> = {};
  for (const p of plantings) {
    const r = records[p.plantId];
    if (!r) continue;
    const logged = entries.filter(e => e.plantingId === p.id).reduce((n, e) => n + e.grams, 0);
    if (!logged) continue;
    const f = forecastPlanting(p, r, climate, p.plantedOn);
    if (!f || !f.typical || toDay(f.to) >= toDay(today)) continue;
    (ratios[p.plantId] ??= []).push(logged / f.typical);
  }
  const out: Record<string, Calibration> = {};
  for (const [id, list] of Object.entries(ratios)) {
    const m = (list.reduce((a, b) => a + b, 0) + PRIOR_WEIGHT) / (list.length + PRIOR_WEIGHT);
    out[id] = { multiplier: Math.min(CLAMP[1], Math.max(CLAMP[0], m)), seasons: list.length };
  }
  return out;
}

/* ---------- The harvest summary ---------- */

export interface CropSummary {
  plantId: string;
  /** Logged in the period, grams. */
  logged: number;
  /** The forecast for plantings picking in the period, summed; null when the plant has no yield figure. */
  forecast: { low: number; typical: number; high: number } | null;
  plantings: number;
  calibration?: Calibration;
}

export interface HarvestSummary {
  from: ISODate;
  to: ISODate;
  total: number;
  crops: CropSummary[];
  /** The most recent entries, newest first. */
  recent: HarvestEntry[];
}

/**
 * The last 12 months to the end of the current picking windows: what was picked and what was expected, by crop,
 * with each forecast adjusted by the person's calibration.
 */
export function harvestSummary(entries: HarvestEntry[], plantings: Planting[], records: Record<string, PlantRecord>, climate: Climate, today: ISODate): HarvestSummary {
  const from = addDays(today, -365);
  const cal = calibrate(entries, plantings, records, climate, today);
  const inPeriod = entries.filter(e => toDay(e.date) >= toDay(from) && toDay(e.date) <= toDay(today));
  const crops = new Map<string, CropSummary>();
  const crop = (id: string) => {
    if (!crops.has(id)) crops.set(id, { plantId: id, logged: 0, forecast: null, plantings: 0, ...(cal[id] ? { calibration: cal[id] } : {}) });
    return crops.get(id)!;
  };
  let to = today;
  for (const p of plantings) {
    const r = records[p.plantId];
    if (!r) continue;
    const f = forecastPlanting(p, r, climate, from, cal[p.plantId]?.multiplier ?? 1);
    const life = lifeOf({ id: p.id, plantId: p.plantId, method: p.method, plantedOn: p.plantedOn, sownOn: p.sownOn }, r, climate, addDays(today, 400));
    // Plantings picking in the period: some window overlaps [from, today + the rest of that window].
    const picking = life.picks.filter(k => toDay(k.last) >= toDay(from) && toDay(k.first) <= toDay(addDays(today, 7 * r.harvest.pickWeeks)));
    if (!picking.length || (p.removedOn && toDay(p.removedOn) < toDay(from))) continue;
    const c = crop(p.plantId);
    c.plantings += 1;
    if (f) {
      c.forecast ??= { low: 0, typical: 0, high: 0 };
      c.forecast.low += f.low; c.forecast.typical += f.typical; c.forecast.high += f.high;
      if (toDay(f.to) > toDay(to)) to = f.to;
    }
  }
  for (const e of inPeriod) crop(e.plantId).logged += e.grams;
  const list = [...crops.values()].sort((a, b) => b.logged - a.logged || (b.forecast?.typical ?? 0) - (a.forecast?.typical ?? 0) || a.plantId.localeCompare(b.plantId));
  return {
    from, to, total: inPeriod.reduce((n, e) => n + e.grams, 0), crops: list,
    recent: [...inPeriod].sort((a, b) => toDay(b.date) - toDay(a.date) || b.id.localeCompare(a.id, undefined, { numeric: true })).slice(0, 20),
  };
}

/** Grams logged for one planting. */
export const loggedFor = (entries: HarvestEntry[], plantingId: string) =>
  entries.filter(e => e.plantingId === plantingId).reduce((n, e) => n + e.grams, 0);
