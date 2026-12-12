import type { Garden } from '../domain/gardenMap';
import type { Planting } from '../domain/plantings';
import type { PlantRecord } from '../domain/schema';
import type { PlantKeeperRepository, SavedPlan } from './repository';

/** In-memory repository for tests (studio LEARNINGS L-F3). Copies on the way in and out, as a real store would. */
export class FakePlantKeeperRepository implements PlantKeeperRepository {
  private plans = new Map<string, SavedPlan>();
  private plants = new Map<string, Map<string, PlantRecord>>();
  private gardens = new Map<string, Map<string, Garden>>();
  private plantings = new Map<string, Map<string, Planting>>();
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
  async saveUserPlant(uid: string, plant: PlantRecord) {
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
}

const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
