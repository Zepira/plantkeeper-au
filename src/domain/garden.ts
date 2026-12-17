import { hierarchy, treemap, treemapDice, treemapSquarify } from 'd3-hierarchy';
import type { GardenKind, Plant } from './types';
import { NO_POT_CM } from './catalogue';

/*
 * What it grows in: a windowsill box, pots, a raised bed or a plot. Metric throughout.
 * A bed or plot is measured in 30 cm squares (the square-foot method), so 1.2 × 2.4 m is 4 × 8 squares.
 */
export const SQ = 0.3; // metres per square
export const SILLS = [60, 90, 120, 150, 180]; // cm
export const POTS = [25, 30, 35, 40, 50, 60]; // cm across the top
export const SIZES: Record<'bed' | 'plot', [number, number][]> = {
  // [rows, cols] in squares
  bed: [[2, 4], [4, 4], [3, 6], [4, 8], [4, 12], [4, 16]],
  plot: [[8, 8], [8, 12], [10, 12], [10, 16], [12, 16], [12, 20], [15, 20], [16, 25], [20, 25]],
};
const SILL_SPACING = 20; // cm per plant on a windowsill

export interface GardenInput {
  kind: GardenKind; size: number; sill: number; pot: number; pots: number;
  /** Exact size in 30 cm squares (a real bed from the garden map), instead of the preset `size`. */
  rows?: number; cols?: number;
}
export const DEFAULT_GARDEN: GardenInput = { kind: 'bed', size: 3, sill: 90, pot: 30, pots: 3 };

export interface Garden extends GardenInput {
  capacity: number;
  unit: 'squares' | 'spots' | 'pots';
  label: string;
  rows: number;
  cols: number;
  costOf: (p: Plant) => number;
  misfit: (p: Plant) => string;
}

export const metres = (squares: number) => `${(squares * SQ).toFixed(1).replace(/\.0$/, '')} m`;

export function gardenOf(g: GardenInput): Garden {
  if (g.kind === 'sill') {
    const sill = SILLS.includes(g.sill) ? g.sill : 90;
    return {
      ...g, sill, capacity: Math.floor(sill / SILL_SPACING), unit: 'spots', rows: 1, cols: 1,
      label: `Windowsill box, ${sill} cm long`, costOf: () => 1,
      misfit: p => (p.sill ? '' : 'Too big for a windowsill box'),
    };
  }
  if (g.kind === 'pots') {
    const pot = POTS.includes(g.pot) ? g.pot : 30, pots = Math.max(1, Math.min(12, Math.round(g.pots) || 1));
    return {
      ...g, pot, pots, capacity: pots, unit: 'pots', rows: 1, cols: 1,
      label: `${pots} ${pots === 1 ? 'pot' : 'pots'}, ${pot} cm across`, costOf: () => 1,
      misfit: p => (p.minPotCm >= NO_POT_CM ? 'Doesn’t grow in a pot' : p.minPotCm > pot ? `Needs a pot at least ${p.minPotCm} cm across` : ''),
    };
  }
  const list = SIZES[g.kind], i = Math.max(0, Math.min(list.length - 1, g.size));
  const [rows, cols] = g.rows && g.cols ? [Math.max(1, Math.round(g.rows)), Math.max(1, Math.round(g.cols))] : list[i];
  return {
    ...g, size: i, capacity: rows * cols, unit: 'squares', rows, cols,
    label: `${g.kind === 'bed' ? 'Raised bed' : 'Garden plot'}, ${metres(rows)} by ${metres(cols)}`,
    costOf: p => p.squares, misfit: () => '',
  };
}

export const usedIn = (g: Garden, plants: Plant[], counts: Record<string, number>) =>
  plants.reduce((sum, p) => sum + g.costOf(p) * (counts[p.id] || 1), 0);

/* ---------- Companions ---------- */
export const helps = (a: Plant, b: Plant) => a.companions.find(c => c.id === b.id) || b.companions.find(c => c.id === a.id) || null;
export const harms = (a: Plant, b: Plant) => a.apart.find(c => c.id === b.id) || b.apart.find(c => c.id === a.id) || null;

/*
 * The order the plants are laid down in. As in the original: largest first, then each next plant is the one that
 * best suits the one before it (+2 if they help each other, −4 if they should be apart). Australian change:
 * plants a metre or taller go first, because the layout puts the first plants on the south edge, where they
 * don't shade the rest (the sun is to the north).
 */
export function arrange(plants: Plant[], areaOf: (p: Plant) => number): Plant[] {
  const tall = (p: Plant) => (p.heightCm >= 100 ? 1 : 0);
  const left = plants.slice().sort((a, b) => tall(b) - tall(a) || areaOf(b) - areaOf(a));
  const out: Plant[] = [];
  while (left.length) {
    const last = out[out.length - 1];
    let best = 0, bestScore = -Infinity;
    left.forEach((cand, i) => {
      const score = last
        ? tall(cand) * 10 + (helps(last, cand) ? 2 : 0) - (harms(last, cand) ? 4 : 0) - i * 0.01
        : -i;
      if (score > bestScore) { bestScore = score; best = i; }
    });
    out.push(left.splice(best, 1)[0]);
  }
  return out;
}

export interface Block { plant: Plant; x: number; y: number; w: number; h: number }
export interface Layout {
  blocks: Block[];
  over: number;
  together: [Plant, Plant, string][];
  apart: [Plant, Plant, string][];
}

/*
 * The bed, to scale. One block per plant, sized by its squares × plantings. The planted ground is a smaller copy of the
 * bed's shape, as large as the plants need, laid out with a squarified treemap (as the original does). Australian change:
 * plants a metre or taller get their own band along the south edge (the bottom of the drawing; north is up).
 * Blocks that share an edge are checked against the companion table.
 */
export function layoutBed(plants: Plant[], counts: Record<string, number>, rows: number, cols: number): Layout {
  const areaOf = (p: Plant) => p.squares * (counts[p.id] || 1);
  const order = arrange(plants, areaOf);
  if (!order.length) return { blocks: [], over: 0, together: [], apart: [] };
  const total = order.reduce((s, p) => s + areaOf(p), 0), room = rows * cols;
  const f = Math.min(1, Math.sqrt(total / room));
  const W = cols * f, H = rows * f, top = rows - H; // the planted ground sits in the bottom-left corner
  type Node = { plant?: Plant; value?: number; children?: Node[] };
  const tile = (list: Plant[], w: number, h: number, y0: number, kind: 'row' | 'square'): Block[] => {
    if (!list.length || w <= 0 || h <= 0) return [];
    const root = hierarchy<Node>({ children: list.map(plant => ({ plant, value: areaOf(plant) })) }).sum(d => d.value || 0);
    const t = treemap<Node>().tile(kind === 'row' ? treemapDice : treemapSquarify.ratio(1)).size([w, h]).round(false)(root);
    return t.leaves().map(l => ({ plant: l.data.plant as Plant, x: l.x0, y: y0 + l.y0, w: l.x1 - l.x0, h: l.y1 - l.y0 }));
  };
  // Tall plants (a metre or more) take a band along the south edge, side by side, so they never shade the rest.
  const tall = order.filter(p => p.heightCm >= 100), short = order.filter(p => p.heightCm < 100);
  const tallArea = tall.reduce((s, p) => s + areaOf(p), 0);
  let blocks: Block[];
  if (!tall.length || !short.length) {
    blocks = tile(order, W, H, top, 'square');
  } else {
    // The band is at least one square deep (or the whole ground, if that's shallower), and only as wide as it needs.
    const band = Math.min(H, Math.max(tallArea / W, 1 * f)), bandW = Math.min(W, tallArea / band);
    // Short plants fill the ground above the band, and the rest of the band's row to the east of the tall plants.
    const above = W * (H - band), shortSorted = short.slice().sort((a, b) => areaOf(b) - areaOf(a));
    const up: Plant[] = [], beside: Plant[] = [];
    let a = 0;
    shortSorted.forEach(p => { if (a + areaOf(p) <= above * 1.05 || !up.length) { up.push(p); a += areaOf(p); } else beside.push(p); });
    const keep = (list: Plant[]) => order.filter(p => list.includes(p)); // back to companion order
    blocks = [
      ...tile(keep(up), W, H - band, top, 'square'),
      ...tile(tall, bandW, band, top + H - band, 'row'),
      ...tile(keep(beside), W - bandW, band, top + H - band, 'square').map(b => ({ ...b, x: b.x + bandW })),
    ];
  }
  const near = (p: number, q: number) => Math.abs(p - q) < 1e-6;
  const touch = (a: Block, b: Block) =>
    ((near(a.x + a.w, b.x) || near(b.x + b.w, a.x)) && a.y < b.y + b.h - 1e-6 && b.y < a.y + a.h - 1e-6) ||
    ((near(a.y + a.h, b.y) || near(b.y + b.h, a.y)) && a.x < b.x + b.w - 1e-6 && b.x < a.x + a.w - 1e-6);
  const together: Layout['together'] = [], apart: Layout['apart'] = [];
  blocks.forEach((a, i) => blocks.slice(i + 1).forEach(b => {
    if (!touch(a, b)) return;
    const bad = harms(a.plant, b.plant), good = helps(a.plant, b.plant);
    if (bad) apart.push([a.plant, b.plant, bad.why]);
    else if (good) together.push([a.plant, b.plant, good.why]);
  }));
  return { blocks, over: Math.max(0, total - room), together, apart };
}

/** "Fill the bed": one planting at a time, always to the plant with the least ground so far, until nothing fits. */
export function fill(g: Garden, plants: Plant[]): Record<string, number> {
  const next: Record<string, number> = {};
  plants.forEach(p => { next[p.id] = 1; });
  let total = plants.reduce((s, p) => s + g.costOf(p), 0);
  for (let guard = 0; guard < 800; guard += 1) {
    const fits = plants.filter(p => !g.misfit(p) && total + g.costOf(p) <= g.capacity && next[p.id] < 60);
    if (!fits.length) break;
    fits.sort((a, b) => next[a.id] * g.costOf(a) - next[b.id] * g.costOf(b));
    next[fits[0].id] += 1;
    total += g.costOf(fits[0]);
  }
  return next;
}

/** Inside one block: lay n plantings out in a grid that suits the block's shape. */
export function gridIn(n: number, w: number, h: number) {
  const across = Math.max(1, Math.min(n, Math.round(Math.sqrt((n * w) / Math.max(h, 1e-6)))));
  const down = Math.ceil(n / across);
  return { across, down };
}
