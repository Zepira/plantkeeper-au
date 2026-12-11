import type { GardenInput } from '../domain/garden';
import type { PlantRecord } from '../domain/schema';
import type { Prices } from '../domain/value';

/*
 * Everything the app stores, behind one interface (studio LEARNINGS L-F3). The UI and the domain never touch Firebase:
 * the Firestore adapter lives in src/data/firestore/, and FakePlantKeeperRepository (src/data/fakeRepository.ts) serves
 * tests and signed-out use.
 *
 * Paths in Firestore (project plantkeeper-67879, shared with the 2024 app; see docs/DEPLOY.md):
 *   plantCatalogue/{id}         the plant table (public read; written only by scripts/seed-firestore.ts)
 *   users/{uid}/plans/main      a person's saved plan (owner only)
 * Never the 2024 app's `users` profile docs, `userGardens`, `userPlants` or `plants`.
 */

/** A person's saved plan. One per person for now (`plans/main`); the path allows more later. */
export interface SavedPlan {
  name: string;
  postcode: string;
  garden: GardenInput;
  selected: string[];
  counts: Record<string, number>;
  /** What they usually pay, keyed by plant id (replaces our rough prices in their estimates). */
  prices?: Prices;
}

export interface PlantKeeperRepository {
  /** The plant table from the server, or null when it isn't there (the bundled copy is used instead). */
  loadCatalogue(): Promise<PlantRecord[] | null>;
  loadPlan(uid: string): Promise<SavedPlan | null>;
  savePlan(uid: string, plan: SavedPlan): Promise<void>;
}
