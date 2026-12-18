import { describe, expect, it } from 'vitest';

import { RECORDS } from '../../data/catalogue';
import { autoArrange } from '../arrange';
import type { Area } from '../gardenMap';
import { checkPlanting } from '../checks';
import { fitsArea } from '../nextCrop';
import { clearPlanned } from '../planYear';
import { POT_DEPTH_MAX, placeAt, potNeeds, togglePin } from '../plantings';
import { potFor } from '../pots';
import { monthsShort } from '../seasonPlan';
import { climateOf } from './climates';

const MELB = climateOf('3000');
const records = Object.fromEntries(RECORDS.map(r => [r.id, r]));
const bed: Area = { id: 'bed-1', kind: 'bed', name: '', shape: 'rect', widthCm: 120, lengthCm: 240, x: 0, y: 0, rotation: 0 };

describe('pots fit the plant', () => {
  it('is as deep as the roots go (up to the deepest pot we ask for) and, for crops, as wide as the plant grows', () => {
    const cabbage = records.cabbage;
    const need = potNeeds(cabbage)!;
    expect(need.diameterCm).toBe(Math.max(cabbage.space.pot!.minDiameterCm, Math.min(cabbage.space.spacingCm.inRow, cabbage.space.spreadCm[0])));
    expect(potFor(cabbage)!.diameterCm).toBeGreaterThanOrEqual(need.diameterCm);
    const beans = records.beans;
    expect(potNeeds(beans)!.depthCm).toBe(Math.max(beans.space.pot!.minDepthCm, Math.min(POT_DEPTH_MAX, beans.space.rootDepthCm)));
    // A tree keeps its own pot minimum: its in-ground spacing would ask for a 3 m pot.
    expect(potNeeds(records.lemon)!.diameterCm).toBe(records.lemon.space.pot!.minDiameterCm);
  });
  it('turns a pot away when it is shallower than the plant needs', () => {
    const shallow: Area = { id: 'pot-1', kind: 'pot', name: '', shape: 'circle', diameterCm: 60, depthCm: 20, x: 0, y: 0, rotation: 0 };
    expect(fitsArea(records.beans, shallow)).toBe(false);
    expect(fitsArea(records.beans, { ...shallow, depthCm: 50 })).toBe(true);
  });
});

describe('fruit tree spots', () => {
  const spot: Area = { id: 'tree-1', kind: 'tree', name: '', shape: 'circle', diameterCm: 300, x: 0, y: 0, rotation: 0 };
  it('take a fruit tree and nothing else', () => {
    expect(fitsArea(records.lemon, spot)).toBe(true);
    expect(fitsArea(records.basil, spot)).toBe(false);
    const res = autoArrange({ area: spot, northDeg: 0, plantings: [], records, climate: MELB, from: '2026-10-20', stagger: false, wants: [{ plantId: 'basil', count: 4 }] });
    expect(res.plantings).toEqual([]);
    expect(res.unplaced[0].why).toBe('only trees');
  });
});

describe('Plan my year starts afresh', () => {
  it('takes out what is only planned, and keeps what is in the ground, marked planted or pinned', () => {
    const today = '2026-12-18';
    const inGround = placeAt(records.tomato, bed, { x: 0, y: 0 }, '2026-11-01', []);
    const later = placeAt(records.lettuce, bed, { x: 0, y: 60 }, '2027-03-01', [inGround.id]);
    const pinned = togglePin(placeAt(records.carrot, bed, { x: 0, y: -60 }, '2027-04-01', [inGround.id, later.id]));
    const marked = { ...placeAt(records.basil, bed, { x: 30, y: 0 }, '2027-01-10', [inGround.id, later.id, pinned.id]), planted: true };
    const { kept, cleared } = clearPlanned([inGround, later, pinned, marked], today);
    expect(kept.map(p => p.id)).toEqual([inGround.id, pinned.id, marked.id]);
    expect(cleared).toBe(1);
  });
});

describe('months not fully planned', () => {
  it('counts what each month still needs, and nothing once it is all in', () => {
    const starts = ['2026-10-20', '2026-11-01', '2026-12-01'];
    const wants = [{ plantId: 'lettuce', count: 2 }];
    const short = monthsShort(wants, [], records, MELB, starts);
    expect(short.some(n => n > 0)).toBe(true);
    const all = [0, 1].map(i => placeAt(records.lettuce, bed, { x: i * 40, y: 0 }, '2026-10-20', []));
    const two = { ...all[0], id: 'l2' };
    expect(monthsShort(wants, [all[0], two], records, MELB, starts)[0]).toBe(0);
  });
});

describe('counting what is growing at once', () => {
  it("counts this crop's plants, not next season's batch, so a year's plan doesn't read as all at once", async () => {
    const { toPlace } = await import('../placing');
    const now = '2026-10-20';
    const thisCrop = { ...placeAt(records.lettuce, bed, { x: 0, y: 0 }, now, []), id: 'l1' };
    const later = { ...placeAt(records.lettuce, bed, { x: 0, y: 60 }, '2027-05-01', []), id: 'l2' };
    const row = toPlace([{ plantId: 'lettuce', count: 1 }], [thisCrop, later], records, MELB, now)[0];
    expect(row.placed).toBe(1);
    expect(row.left).toBe(0);
  });
});

describe('where a plant will and won’t grow', () => {
  const hh = { experience: 'none' as const, pets: [], children: false };
  const codes = (id: string, pc: string) => checkPlanting({ plant: records[id], method: records[id].start.beginnerMethod, plantedOn: '2026-11-01' }, climateOf(pc), hh);
  it('warns that a frost-tender tree won’t survive a frosty winter, and suggests a pot under cover', () => {
    const mango = codes('mango', '3000').find(i => i.code === 'winter-frost')!;
    expect(mango).toBeDefined();
    expect(mango.fix).toMatch(/greenhouse|verandah/);
    expect(codes('lemon', '3000').some(i => i.code === 'winter-frost')).toBe(false); // lemons take light frost
  });
  it('suggests a greenhouse when a crop would grow under cover but not outdoors', () => {
    const melon = codes('watermelon', '7000').find(i => i.code === 'not-suited')!;
    expect(melon.severity).toBe('warning');
    expect(melon.fix).toMatch(/greenhouse/);
  });
  it('says a greenhouse won’t help a fruit that needs winter chill', () => {
    const peach = codes('peach', '0800').find(i => i.code === 'not-enough-chill')!;
    expect(peach.fix).toMatch(/greenhouse won.t help/);
  });
});

describe('your property', () => {
  it('is the ground under everything: a tap on a bed inside it picks the bed, and it never counts as overlapping', async () => {
    const { areaAt, overlapping } = await import('../gardenMap');
    const land: Area = { id: 'property-1', kind: 'property', name: '', shape: 'rect', widthCm: 2000, lengthCm: 3000, x: 0, y: 0, rotation: 0 };
    expect(areaAt([land, bed], { x: 0, y: 0 }, land.id)?.id).toBe(bed.id);
    expect(areaAt([land, bed], { x: 900, y: 0 })?.id).toBe(land.id);
    expect(overlapping([land, bed])).toEqual([]);
  });
});
