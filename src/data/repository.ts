import type { FeedbackLog } from '../domain/consumption';
import type { CostEntry } from '../domain/costs';
import type { GardenInput } from '../domain/garden';
import type { AnswersInput } from '../domain/answers';
import type { Garden } from '../domain/gardenMap';
import type { HarvestEntry } from '../domain/harvests';
import type { JournalEntry } from '../domain/journal';
import type { Planting } from '../domain/plantings';
import type { TaskDoc } from '../domain/today';
import type { CatalogueRecord, PlantRecord } from '../domain/schema';
import type { Prices } from '../domain/value';

/*
 * Everything the app stores, behind one interface (studio LEARNINGS L-F3). The UI and the domain never touch Firebase:
 * the Firestore adapter lives in src/data/firestore/, and FakePlantKeeperRepository (src/data/fakeRepository.ts) serves
 * tests and signed-out use.
 *
 * Paths in Firestore (project plantkeeper-67879, shared with the 2024 app; see docs/DEPLOY.md):
 *   plantCatalogue/{id}         the plant table (public read; written only by scripts/seed-firestore.ts)
 *   users/{uid}/plans/main      a person's saved plan, with their welcome answers and prices (owner only)
 *   users/{uid}/plants/{id}     their own plants, ids "own-…" (owner only)
 *   users/{uid}/gardens/{id}    their gardens, each with its areas as a map (owner only; M1, ADR 0003)
 * Never the 2024 app's `users` profile docs, `userGardens`, `userPlants` or `plants`.
 *
 * Files in Cloud Storage (same project, Blaze plan; ADR 0011), all under our own prefix so they never mix with the
 * 2024 app's files:
 *   plantkeeper-au/users/{uid}/gardens/{gardenId}/plan-{time}.jpg   a garden's plan image (owner only)
 */

/** Where a garden's files live in Cloud Storage (ADR 0011). */
export const planFolder = (uid: string, gardenId: string) => `plantkeeper-au/users/${uid}/gardens/${gardenId}`;
/** The picture types a plan image may be, and their file endings. */
export const PLAN_TYPES: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
export const PLAN_MAX_BYTES = 3 * 1024 * 1024;

/** A person's saved plan. One per person for now (`plans/main`); the path allows more later. */
export interface SavedPlan {
  name: string;
  postcode: string;
  garden: GardenInput;
  selected: string[];
  counts: Record<string, number>;
  /** What they usually pay, keyed by plant id (replaces our rough prices in their estimates). */
  prices?: Prices;
  /** The welcome questionnaire's answers (src/domain/answers.ts), edited later in Settings › About us. */
  answers?: AnswersInput;
  /** Plant several of a crop in batches a few weeks apart so harvests spread out (default on). */
  stagger?: boolean;
  /** The garden open now, and the area the plan lays plants out in (M1; plants move into areas in M2). */
  gardenId?: string;
  areaId?: string;
  /** The plan's plants have been placed in its area as plantings (M2's one-time move). */
  placed?: boolean;
  /** The Learn lessons they've read (M4), by id. */
  learned?: string[];
  /** Season-end answers (M6): food id → planting id → too much / about right / not enough. */
  feedback?: FeedbackLog;
  /** The Shed (U4): shopping-list items they already have, by key (src/domain/shed.ts). */
  shed?: string[];
  /** Savings and costs (U7): what they spent, on Shed items or on their own (src/domain/costs.ts). */
  costs?: CostEntry[];
}

export interface PlantKeeperRepository {
  /** The plant table from the server, or null when it isn't there (the bundled copy is used instead). */
  loadCatalogue(): Promise<PlantRecord[] | null>;
  loadPlan(uid: string): Promise<SavedPlan | null>;
  savePlan(uid: string, plan: SavedPlan): Promise<void>;
  /**
   * Their own plants (rare varieties and gaps), visible only to them: food plants (schema v2) and, since G4, garden
   * plants the catalogue doesn't have, cared for by their kind (ornamental, schema v4; ADR 0017).
   */
  listUserPlants(uid: string): Promise<CatalogueRecord[]>;
  saveUserPlant(uid: string, plant: CatalogueRecord): Promise<void>;
  deleteUserPlant(uid: string, id: string): Promise<void>;
  /** Their gardens, each with its areas. */
  listGardens(uid: string): Promise<Garden[]>;
  saveGarden(uid: string, garden: Garden): Promise<void>;
  /** Deletes the garden, its plantings, jobs, journal and harvests, and its plan image. */
  deleteGarden(uid: string, id: string): Promise<void>;
  /**
   * A garden's plan image (ADR 0011): stores a JPEG, PNG or WebP (at most 3 MB) and returns its storage path, which
   * goes in the garden's `plan`. Uploading a new one doesn't remove the old: call deletePlanImage for that.
   */
  savePlanImage(uid: string, gardenId: string, image: Blob): Promise<string>;
  /** A URL to show a stored plan image (null if it's gone). */
  planImageUrl(path: string): Promise<string | null>;
  deletePlanImage(path: string): Promise<void>;
  /** The plants in a garden's areas (M2). */
  listPlantings(uid: string, gardenId: string): Promise<Planting[]>;
  /** Writes the changed plantings and deletes the removed ones, together. */
  savePlantings(uid: string, gardenId: string, changed: Planting[], removed: string[]): Promise<void>;
  /** Ticks, snoozes and skips on a garden's jobs, and the person's own jobs (M3). */
  listTasks(uid: string, gardenId: string): Promise<TaskDoc[]>;
  saveTasks(uid: string, gardenId: string, changed: TaskDoc[], removed: string[]): Promise<void>;
  /** The garden journal (M3). */
  listJournal(uid: string, gardenId: string): Promise<JournalEntry[]>;
  saveJournalEntry(uid: string, gardenId: string, entry: JournalEntry): Promise<void>;
  deleteJournalEntry(uid: string, gardenId: string, id: string): Promise<void>;
  /** The harvest log (M5). */
  listHarvests(uid: string, gardenId: string): Promise<HarvestEntry[]>;
  saveHarvest(uid: string, gardenId: string, entry: HarvestEntry): Promise<void>;
  deleteHarvest(uid: string, gardenId: string, id: string): Promise<void>;
  /**
   * Account deletion: removes everything this app keeps for the person (their plans, own plants, and every garden
   * with its plantings, jobs, journal and harvests). Never touches the 2024 app's data or the users/{uid} document.
   */
  deleteAllData(uid: string): Promise<void>;
}
