import type { PlantRecord } from '../domain/schema';
import type { PlantKeeperRepository, SavedPlan } from './repository';

/** In-memory repository for tests (studio LEARNINGS L-F3). Copies on the way in and out, as a real store would. */
export class FakePlantKeeperRepository implements PlantKeeperRepository {
  private plans = new Map<string, SavedPlan>();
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
}

const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
