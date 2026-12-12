import { describe, expect, it } from 'vitest';

import { DEFAULT_GARDEN } from '../../domain/garden';
import { RECORDS as PLANTS } from '../catalogue';
import { FakePlantKeeperRepository } from '../fakeRepository';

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
});
