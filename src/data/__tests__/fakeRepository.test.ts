import { describe, expect, it } from 'vitest';

import { DEFAULT_GARDEN } from '../../domain/garden';
import { makeGeneralPlant } from '../../domain/generalCare';
import { addPlace, addPlant } from '../../domain/myPlants';
import { ALL_RECORDS, RECORDS as PLANTS } from '../catalogue';
import { FakePlantKeeperRepository } from '../fakeRepository';
import { GENERAL_CARE } from '../generalCare';

const plan = { name: 'My garden', postcode: '3175', garden: DEFAULT_GARDEN, selected: ['tomato'], counts: { tomato: 2 } };

describe('FakePlantKeeperRepository', () => {
  it('has no catalogue unless given one, so the bundled table is used', async () => {
    expect(await new FakePlantKeeperRepository().loadCatalogue()).toBeNull();
    expect(await new FakePlantKeeperRepository(PLANTS).loadCatalogue()).toHaveLength(PLANTS.length);
  });
  it('keeps each person\'s plan apart, and copies it', async () => {
    const repo = new FakePlantKeeperRepository();
    await repo.savePlan('ann', plan);
    const back = await repo.loadPlan('ann');
    expect(back).toEqual(plan);
    back!.selected.push('basil');
    expect((await repo.loadPlan('ann'))!.selected).toEqual(['tomato']);
    expect(await repo.loadPlan('bob')).toBeNull();
  });
  it('merges a save into what is there, as Firestore does with merge', async () => {
    const repo = new FakePlantKeeperRepository();
    await repo.savePlan('ann', plan);
    await repo.savePlan('ann', { ...plan, name: 'Back yard' });
    expect((await repo.loadPlan('ann'))!.name).toBe('Back yard');
  });
  it('keeps each person\'s gardens apart, and deletes them', async () => {
    const repo = new FakePlantKeeperRepository();
    const g = { id: 'garden-1', name: 'Home', postcode: '3175', northDeg: 0, areas: {} };
    await repo.saveGarden('ann', g);
    expect(await repo.listGardens('ann')).toEqual([g]);
    expect(await repo.listGardens('bob')).toEqual([]);
    await repo.deleteGarden('ann', 'garden-1');
    expect(await repo.listGardens('ann')).toEqual([]);
  });
  it('deletes everything of one person\'s, and nobody else\'s', async () => {
    const repo = new FakePlantKeeperRepository();
    const g = { id: 'garden-1', name: 'Home', postcode: '3175', northDeg: 0, areas: {} };
    for (const uid of ['ann', 'bob']) {
      await repo.savePlan(uid, plan);
      await repo.saveGarden(uid, g);
      await repo.saveJournalEntry(uid, 'garden-1', { id: 'j-2026-12-01-1', date: '2026-12-01', text: 'Note', kind: 'note' });
      await repo.saveHarvest(uid, 'garden-1', { id: 'h-2026-12-01-1', date: '2026-12-01', plantingId: 'tomato-1', plantId: 'tomato', grams: 100 });
      await repo.saveUserPlant(uid, { ...PLANTS[0], id: 'own-x' });
    }
    await repo.deleteAllData('ann');
    expect(await repo.loadPlan('ann')).toBeNull();
    expect(await repo.listGardens('ann')).toEqual([]);
    expect(await repo.listJournal('ann', 'garden-1')).toEqual([]);
    expect(await repo.listHarvests('ann', 'garden-1')).toEqual([]);
    expect(await repo.listUserPlants('ann')).toEqual([]);
    expect(await repo.loadPlan('bob')).not.toBeNull();
    expect(await repo.listHarvests('bob', 'garden-1')).toHaveLength(1);
  });

  it('stores a garden’s plan image in the owner’s folder, and deletes it with the garden', async () => {
    const repo = new FakePlantKeeperRepository();
    const path = await repo.savePlanImage('ann', 'garden-1', new Blob([new Uint8Array(10)], { type: 'image/jpeg' }));
    expect(path).toMatch(/^plantkeeper-au\/users\/ann\/gardens\/garden-1\/plan-\d+\.jpg$/);
    expect(await repo.planImageUrl(path)).not.toBeNull();
    await expect(repo.savePlanImage('ann', 'garden-1', new Blob(['x'], { type: 'application/pdf' }))).rejects.toThrow(/JPEG, PNG or WebP/);
    await repo.deleteGarden('ann', 'garden-1');
    expect(await repo.planImageUrl(path)).toBeNull();
  });
  it('keeps a garden\'s places, the plants in them and own garden plants (G4)', async () => {
    const repo = new FakePlantKeeperRepository();
    const { garden, place } = addPlace({ id: 'garden-1', name: 'Home', postcode: '3175', northDeg: 0, areas: {} }, 'Front bed');
    await repo.saveGarden('ann', garden);
    const hydrangea = ALL_RECORDS.find(r => r.id === 'hydrangea')!;
    const p = addPlant({ record: hydrangea, whereId: place.id, age: 'established', heightCm: 30, today: '2026-12-19', taken: [] });
    await repo.savePlantings('ann', 'garden-1', [p], []);
    const own = makeGeneralPlant({ name: 'Mystery shrub', kind: 'shrub' }, GENERAL_CARE.find(g => g.kind === 'shrub')!, [], '2026-12-19');
    await repo.saveUserPlant('ann', own);
    expect((await repo.listGardens('ann'))[0].places?.[place.id].name).toBe('Front bed');
    expect(await repo.listPlantings('ann', 'garden-1')).toEqual([p]);
    expect((await repo.listUserPlants('ann')).map(r => r.identity.kind)).toEqual(['shrub']);
  });
});
