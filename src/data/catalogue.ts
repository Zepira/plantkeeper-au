import { toEnginePlant } from '../domain/catalogue';
import type { PlantRecord } from '../domain/schema';
import type { Plant } from '../domain/types';
import catalogue from './catalogue.json';

/*
 * The bundled plant catalogue: src/data/catalogue.json, built and validated by `npm run plants:build` from
 * data/plants/*.json. Used until (and whenever) Firestore's plantCatalogue can't be read.
 */
export const RECORDS = catalogue as unknown as PlantRecord[];
export const PLANTS: Plant[] = RECORDS.map(toEnginePlant);
export const recordById = (id: string, records: PlantRecord[] = RECORDS) => records.find(r => r.id === id);
