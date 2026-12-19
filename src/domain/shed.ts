import { type ISODate, addDays, toDay } from './dates';
import { type Area, KIND_WORD, isPlanting } from './gardenMap';
import { type Planting, inGround } from './plantings';
import type { PlantRecord } from './schema';
import type { Climate } from './types';

/*
 * The Shed (U4, UX-PLAN §4): what to get for the garden as planned, worked out from it. Pure.
 *
 * - Plants: what's still to go in over the next year, by plant, how it starts and the month it goes in: seedlings to
 *   buy, a packet of seed, seed potatoes, cloves, crowns, trees. "Get by" is the day it goes in (or into punnets).
 * - Containers: the pots, grow bags and window boxes drawn on the map, by size, and the potting mix to fill them;
 *   the soil to fill the raised beds (if they're new).
 * - Supports: stakes or a trellis for crops that need one, and netting or fruit-fly bags.
 *
 * Each item has a stable key, so a tick ("got it") survives the list being worked out again.
 */

export type ShedGroup = 'plants' | 'containers' | 'supports';
export interface ShedItem { key: string; group: ShedGroup; title: string; detail?: string; getBy?: ISODate; plantId?: string }

const MONTH = (d: ISODate) => d.slice(0, 7);
const lower = (r: PlantRecord) => r.identity.names.au.toLowerCase();
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
/** Potting mix is sold in bags of about this many litres. */
export const MIX_BAG_L = 25;

/** How many plants a planting is (a patch counts its plants). */
const plantsIn = (p: Planting) => p.count;

function plantTitle(r: PlantRecord, method: Planting['method'], n: number): string {
  const name = lower(r);
  switch (method) {
    case 'seedling': return `${plural(n, `${name} seedling`)}`;
    case 'direct seed':
    case 'punnet seed': return `${r.identity.names.au} seed (a packet does ${plural(n, 'plant')})`;
    case 'tuber': return `${r.identity.names.au} to plant: ${plural(n, 'seed tuber')}`;
    case 'crown': return plural(n, `${name} crown`);
    case 'runner': return plural(n, `${name} runner`);
    case 'bulb': return plural(n, `${name} bulb`);
    case 'grafted tree': return plural(n, `${name} tree`);
    case 'cutting': return `${r.identity.names.au}: ${plural(n, 'cutting')} (a nursery plant or a friend's)`;
    case 'division': return `${r.identity.names.au}: ${plural(n, 'clove or division', 'cloves or divisions')} to plant`;
  }
  return `${r.identity.names.au} for ${plural(n, 'plant')}`;
}

/** The shopping list for a garden as planned, from `today` over the next year. */
export function shoppingList(areas: Area[], plantings: Planting[], records: Record<string, PlantRecord>, climate: Climate, today: ISODate): ShedItem[] {
  const out: ShedItem[] = [];
  const t = toDay(today), end = t + 365;

  // Plants still to go in, grouped by plant, how it starts and the month.
  const groups = new Map<string, { r: PlantRecord; method: Planting['method']; n: number; getBy: ISODate }>();
  for (const p of plantings) {
    const r = records[p.plantId];
    if (!r) continue;
    // Punnet seed is bought before it's sown, weeks before it goes in the ground.
    const start = p.method === 'punnet seed'
      ? p.sownOn ?? addDays(p.plantedOn, -7 * (r.start.methods.find(m => m.method === 'punnet seed')?.weeksToTransplant ?? 6))
      : p.plantedOn;
    if (toDay(start) < t || toDay(start) > end) continue;
    const key = `plant:${p.plantId}:${p.method}:${MONTH(start)}`;
    const g = groups.get(key);
    if (g) { g.n += plantsIn(p); if (toDay(start) < toDay(g.getBy)) g.getBy = start; } else groups.set(key, { r, method: p.method, n: plantsIn(p), getBy: start });
  }
  for (const [key, g] of [...groups.entries()].sort((a, b) => toDay(a[1].getBy) - toDay(b[1].getBy))) {
    out.push({ key, group: 'plants', title: plantTitle(g.r, g.method, g.n), getBy: g.getBy, plantId: g.r.id });
  }

  // Containers by kind and size, and the mix to fill them.
  const pots = areas.filter(a => a.kind === 'pot' || a.kind === 'bag' || a.kind === 'box');
  const bySize = new Map<string, { a: Area; n: number }>();
  let potLitres = 0;
  for (const a of pots) {
    const across = a.shape === 'circle' ? a.diameterCm ?? 0 : a.widthCm ?? 0;
    const key = a.kind === 'box' ? `box:${a.widthCm}x${a.lengthCm}` : `${a.kind}:${across}`;
    const g = bySize.get(key);
    if (g) g.n += 1; else bySize.set(key, { a, n: 1 });
    const depth = a.depthCm ?? Math.round(across * 0.8);
    potLitres += a.shape === 'circle' ? (Math.PI * (across / 2) ** 2 * depth) / 1000 : ((a.widthCm ?? 0) * (a.lengthCm ?? 0) * depth) / 1000;
  }
  for (const [key, g] of bySize) {
    const a = g.a;
    const title = a.kind === 'box' ? `${plural(g.n, 'window box', 'window boxes')}, ${a.widthCm} × ${a.lengthCm} cm`
      : a.kind === 'bag' ? `${plural(g.n, 'grow bag')}, ${a.diameterCm} cm across`
        : `${plural(g.n, 'pot')}, ${a.diameterCm} cm across${a.depthCm ? ` and ${a.depthCm} cm deep` : ''}`;
    out.push({ key: `container:${key}`, group: 'containers', title });
  }
  if (potLitres > 0) {
    const litres = Math.ceil(potLitres / 5) * 5;
    out.push({ key: 'mix:pots', group: 'containers', title: `Potting mix: about ${litres} L`, detail: `${plural(Math.ceil(litres / MIX_BAG_L), `${MIX_BAG_L} L bag`)} for the pots, grow bags and boxes` });
  }
  const beds = areas.filter(a => a.kind === 'bed');
  const bedLitres = beds.reduce((s, a) => s + (((a.widthCm ?? 0) * (a.lengthCm ?? 0) * (a.depthCm ?? 30)) / 1000), 0);
  if (bedLitres > 0) {
    const m3 = Math.round((bedLitres / 1000) * 10) / 10;
    out.push({ key: 'mix:beds', group: 'containers', title: `Garden mix for the raised beds: about ${m3 < 0.1 ? `${Math.round(bedLitres)} L` : `${m3} m³`}`, detail: `Only if they're new or need topping up (${plural(beds.length, KIND_WORD.bed.toLowerCase())})` });
  }

  // Supports: stakes or a trellis, and netting, for crops in the ground or going in this year.
  const growing = plantings.filter(p => {
    const r = records[p.plantId], area = areas.find(a => a.id === p.areaId);
    if (!r || !area || !isPlanting(area)) return false;
    const g = inGround(p, r, climate);
    return toDay(g.to) > t && toDay(g.from) <= end;
  });
  const stakes = new Map<string, { n: number; patches: boolean }>(), nets = new Set<string>();
  for (const p of growing) {
    const r = records[p.plantId];
    if (r.care.some(c => c.kind === 'stake or trellis')) {
      const had = stakes.get(p.plantId) ?? { n: 0, patches: !!p.patch };
      stakes.set(p.plantId, { n: had.n + (p.patch ? 1 : plantsIn(p)), patches: had.patches && !!p.patch });
    }
    if (r.care.some(c => c.kind === 'net')) nets.add(p.plantId);
  }
  for (const [id, { n, patches }] of stakes) {
    const r = records[id];
    out.push({ key: `support:stake:${id}`, group: 'supports', title: `Stakes or a trellis for ${plural(n, `${lower(r)} ${patches ? 'patch' : 'plant'}`, `${lower(r)} ${patches ? 'patches' : 'plants'}`)}`, plantId: id });
  }
  if (nets.size) {
    const names = [...nets].map(id => lower(records[id]));
    out.push({ key: 'support:net', group: 'supports', title: 'Netting or fruit-fly bags', detail: `For the ${names.join(', ')}` });
  }
  return out;
}

/** The list as plain text, to copy or send (what's ticked is left off). */
export function shedText(items: ShedItem[], got: Set<string>): string {
  const short = (d: ISODate) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  const head: Record<ShedGroup, string> = { plants: 'Plants and seed', containers: 'Pots and mix', supports: 'Supports' };
  return (['plants', 'containers', 'supports'] as const).map(g => {
    const rows = items.filter(i => i.group === g && !got.has(i.key));
    return rows.length ? `${head[g]}\n${rows.map(i => `- ${i.title}${i.getBy ? ` (by ${short(i.getBy)})` : ''}${i.detail ? `: ${i.detail}` : ''}`).join('\n')}` : '';
  }).filter(Boolean).join('\n\n');
}
