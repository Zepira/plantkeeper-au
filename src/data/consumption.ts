import { AGE_BANDS, type AgeBand, PRESERVES } from '../domain/answers';
import type { Baselines, ModelData, Preserves, Range, Serves } from '../domain/consumption';
import baselines from '../../data/consumption/baselines.json';
import preserves from '../../data/consumption/preserves.json';
import serves from '../../data/consumption/serves.json';

/*
 * The consumption model's data (data/consumption/*.json, sourced, docs/CONSUMPTION-MODEL.md) in the shape
 * src/domain/consumption.ts takes.
 */
type Sexes = { male: number; female: number; unknown: number };
const bands = serves.bands as unknown as Record<AgeBand, { vegetables: Sexes; fruit: Sexes }>;
const table = (k: 'vegetables' | 'fruit') => Object.fromEntries(AGE_BANDS.map(b => [b, bands[b][k]])) as Serves['veg'];

export const MODEL_DATA: ModelData = {
  baselines: baselines as unknown as Baselines,
  serves: { serveG: { veg: serves.serveSizeG.vegetables, fruit: serves.serveSizeG.fruit }, veg: table('vegetables'), fruit: table('fruit') },
  preserves: Object.fromEntries(
    PRESERVES.map(p => [p, (preserves.preserves as Record<string, { freshKg: Range }>)[p]?.freshKg]).filter(([, r]) => r),
  ) as Preserves,
};
