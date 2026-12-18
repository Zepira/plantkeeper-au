/*
 * Soil drawn like a watercolour wash (the garden map and the bed editor), so the watercolour plant stickers sit on
 * something painted rather than a flat brown. Pure: the marks come from the area's id, so a bed looks the same every
 * time it's drawn and doesn't shimmer as you zoom. All sizes in cm, in the area's box (0..w across, 0..h down).
 */

export type Tone = 'dark' | 'light';
export interface Wash { x: number; y: number; rx: number; ry: number; tone: Tone }
export interface Clod { x: number; y: number; r: number; tone: Tone }
export interface SoilMarks { washes: Wash[]; clods: Clod[] }

/** Most clods drawn in one area (a big plot gets bigger, sparser clods instead of thousands). */
export const MAX_CLODS = 360;
/** About one clod per this many cm² of soil, on a bed-sized area. */
const CM2_PER_CLOD = 90;

/** A small deterministic random source (mulberry32), seeded from a string. */
export function seeded(key: string): () => number {
  let h = 1779033703 ^ key.length;
  for (let i = 0; i < key.length; i += 1) {
    h = Math.imul(h ^ key.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The marks for one area: a few big soft washes, then small clods scattered over it. */
export function soilMarks(id: string, wCm: number, hCm: number): SoilMarks {
  const rnd = seeded(id);
  const area = Math.max(1, wCm * hCm);
  const nWash = Math.max(3, Math.min(14, Math.round(area / 6000)));
  const washes: Wash[] = Array.from({ length: nWash }, (_, k) => ({
    x: rnd() * wCm, y: rnd() * hCm,
    rx: (0.18 + rnd() * 0.3) * Math.min(wCm, 200), ry: (0.12 + rnd() * 0.25) * Math.min(hCm, 200),
    tone: k % 3 === 0 ? 'light' : 'dark',
  }));
  const wanted = Math.round(area / CM2_PER_CLOD);
  const n = Math.min(MAX_CLODS, wanted);
  const grow = Math.sqrt(Math.max(1, wanted / Math.max(1, n))); // fewer, bigger clods on a big plot
  const clods: Clod[] = Array.from({ length: n }, () => ({
    x: rnd() * wCm, y: rnd() * hCm, r: (0.5 + rnd() * 1.3) * grow, tone: rnd() < 0.62 ? 'dark' : 'light',
  }));
  return { washes, clods };
}
