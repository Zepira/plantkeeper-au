import { toEnginePlant } from '../domain/catalogue';
import { type CatalogueRecord, isFoodRecord, type PlantRecord } from '../domain/schema';
import type { Plant } from '../domain/types';
import catalogue from './catalogue.json';

/*
 * The bundled plant catalogue: src/data/catalogue.json, built and validated by `npm run plants:build` from
 * data/plants/*.json. Used until (and whenever) Firestore's plantCatalogue can't be read.
 *
 * The file is shared with the garden bed planner, so it also holds ornamentals (ADR 0008). PlantKeeper uses only the
 * food-garden records: RECORDS. ALL_RECORDS is everything, for checks and tests.
 */
export const ALL_RECORDS = catalogue as unknown as CatalogueRecord[];
export const RECORDS: PlantRecord[] = ALL_RECORDS.filter(isFoodRecord);
export const PLANTS: Plant[] = RECORDS.map(toEnginePlant);
export const recordById = (id: string, records: PlantRecord[] = RECORDS) => records.find(r => r.id === id);
