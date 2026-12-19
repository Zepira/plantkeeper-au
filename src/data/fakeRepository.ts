import type { Garden } from '../domain/gardenMap';
import type { HarvestEntry } from '../domain/harvests';
import type { JournalEntry } from '../domain/journal';
import type { Planting } from '../domain/plantings';
import type { TaskDoc } from '../domain/today';
import type { CatalogueRecord, PlantRecord } from '../domain/schema';
import { type PlantKeeperRepository, type SavedPlan, PLAN_MAX_BYTES, PLAN_TYPES, planFolder } from './repository';

/** In-memory repository for tests (studio LEARNINGS L-F3). Copies on the way in and out, as a real store would. */
export class FakePlantKeeperRepository implements PlantKeeperRepository {
  private plans = new Map<string, SavedPlan>();
  private plants = new Map<string, Map<string, CatalogueRecord>>();
  private gardens = new Map<string, Map<string, Garden>>();
  private plantings = new Map<string, Map<string, Planting>>();
  private tasks = new Map<string, Map<string, TaskDoc>>();
  private journal = new Map<string, Map<string, JournalEntry>>();
  private harvests = new Map<string, Map<string, HarvestEntry>>();
  private files = new Map<string, Blob>();
  private stamp = 0;
  constructor(private catalogue: PlantRecord[] | null = null) {}

  async loadCatalogue() {
    return this.catalogue ? clone(this.catalogue) : null;
  }
  async loadPlan(uid: string) {
    const plan = this.plans.get(uid);
    return plan ? clone(plan) : null;
  }
  async savePlan(uid: string, plan: SavedPlan) {
    this.plans.set(uid, { ...(this.plans.get(uid) ?? {}), ...clone(plan) });
  }
  async listUserPlants(uid: string) {
    return [...(this.plants.get(uid)?.values() ?? [])].map(clone);
  }
  async saveUserPlant(uid: string, plant: CatalogueRecord) {
    if (!this.plants.has(uid)) this.plants.set(uid, new Map());
    this.plants.get(uid)!.set(plant.id, clone(plant));
  }
  async deleteUserPlant(uid: string, id: string) {
    this.plants.get(uid)?.delete(id);
  }
  async listGardens(uid: string) {
    return [...(this.gardens.get(uid)?.values() ?? [])].map(clone);
  }
  async saveGarden(uid: string, garden: Garden) {
    if (!this.gardens.has(uid)) this.gardens.set(uid, new Map());
    this.gardens.get(uid)!.set(garden.id, clone(garden));
  }
  async deleteGarden(uid: string, id: string) {
    this.gardens.get(uid)?.delete(id);
    this.plantings.delete(`${uid}/${id}`);
    this.tasks.delete(`${uid}/${id}`);
    this.journal.delete(`${uid}/${id}`);
    this.harvests.delete(`${uid}/${id}`);
    for (const path of [...this.files.keys()]) if (path.startsWith(`${planFolder(uid, id)}/`)) this.files.delete(path);
  }
  async savePlanImage(uid: string, gardenId: string, image: Blob) {
    const ext = PLAN_TYPES[image.type];
    if (!ext || image.size > PLAN_MAX_BYTES) throw new Error('A plan image must be a JPEG, PNG or WebP of at most 3 MB.');
    const path = `${planFolder(uid, gardenId)}/plan-${(this.stamp += 1)}.${ext}`;
    this.files.set(path, image);
    return path;
  }
  async planImageUrl(path: string) {
    return this.files.has(path) ? `fake://${path}` : null;
  }
  async deletePlanImage(path: string) {
    this.files.delete(path);
  }
  async listPlantings(uid: string, gardenId: string) {
    return [...(this.plantings.get(`${uid}/${gardenId}`)?.values() ?? [])].map(clone);
  }
  async savePlantings(uid: string, gardenId: string, changed: Planting[], removed: string[]) {
    const key = `${uid}/${gardenId}`;
    if (!this.plantings.has(key)) this.plantings.set(key, new Map());
    const m = this.plantings.get(key)!;
    changed.forEach(p => m.set(p.id, clone(p)));
    removed.forEach(id => m.delete(id));
  }
  async listTasks(uid: string, gardenId: string) {
    return [...(this.tasks.get(`${uid}/${gardenId}`)?.values() ?? [])].map(clone);
  }
  async saveTasks(uid: string, gardenId: string, changed: TaskDoc[], removed: string[]) {
    const key = `${uid}/${gardenId}`;
    if (!this.tasks.has(key)) this.tasks.set(key, new Map());
    const m = this.tasks.get(key)!;
    changed.forEach(d => m.set(d.id, clone(d)));
    removed.forEach(id => m.delete(id));
  }
  async listJournal(uid: string, gardenId: string) {
    return [...(this.journal.get(`${uid}/${gardenId}`)?.values() ?? [])].map(clone);
  }
  async saveJournalEntry(uid: string, gardenId: string, entry: JournalEntry) {
    const key = `${uid}/${gardenId}`;
    if (!this.journal.has(key)) this.journal.set(key, new Map());
    this.journal.get(key)!.set(entry.id, clone(entry));
  }
  async deleteJournalEntry(uid: string, gardenId: string, id: string) {
    this.journal.get(`${uid}/${gardenId}`)?.delete(id);
  }
  async listHarvests(uid: string, gardenId: string) {
    return [...(this.harvests.get(`${uid}/${gardenId}`)?.values() ?? [])].map(clone);
  }
  async saveHarvest(uid: string, gardenId: string, entry: HarvestEntry) {
    const key = `${uid}/${gardenId}`;
    if (!this.harvests.has(key)) this.harvests.set(key, new Map());
    this.harvests.get(key)!.set(entry.id, clone(entry));
  }
  async deleteHarvest(uid: string, gardenId: string, id: string) {
    this.harvests.get(`${uid}/${gardenId}`)?.delete(id);
  }
  async deleteAllData(uid: string) {
    for (const g of [...(this.gardens.get(uid)?.keys() ?? [])]) await this.deleteGarden(uid, g);
    this.gardens.delete(uid);
    this.plans.delete(uid);
    this.plants.delete(uid);
  }
}

const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
