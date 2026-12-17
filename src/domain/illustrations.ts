/*
 * Plant illustrations (docs/ILLUSTRATIONS.md, ADR 0014). Pure.
 *
 * Each is a watercolour sticker: a square WebP with transparency in assets/illustrations/, named `{plantId}.webp`
 * (the grown plant), `{plantId}--seedling.webp` or `{plantId}--growing.webp`. scripts/sticker.py makes them from the
 * tool's originals; `npm run illustrations:build` checks each one (checkArt) and writes src/data/illustrations.ts.
 */

export const STAGES = ['full', 'seedling', 'growing'] as const;
export type ArtStage = (typeof STAGES)[number];
/** The art for each stage. T is whatever the app draws from: a bundled image's module id in the app. */
export type ArtSet<T = number> = Partial<Record<ArtStage, T>>;

/** Every sticker is this many pixels square. */
export const ART_PX = 512;
/** Largest file kept: about 60 plants (and later 3 stages each) ride in the app download. */
export const MAX_BYTES = 60_000;

/** The style line (docs/ILLUSTRATIONS.md, ADR 0014): every prompt is this with the plant's subject in it. */
export const STYLE_LINE =
  'Neat watercolour illustration of {subject}, close-up so it fills most of the frame. Confident, clean fine ink outline ' +
  'drawn by hand, a few delicate interior detail lines. Watercolour fills the whole shape evenly with soft gradients from ' +
  'light to shade, colour staying mostly inside the lines with only a slight soft edge, small white highlight. Three or ' +
  'four tiny paint dots nearby at most. Plain pure white background, no text, no labels, no border, centred, square.';

/** The full prompt for one plant's subject. */
export const artPrompt = (subject: string) => STYLE_LINE.replace('{subject}', subject);

/** "tomato.webp" → full; "tomato--seedling.webp" → seedling. Null for anything else. */
export function parseArtName(file: string): { plantId: string; stage: ArtStage } | null {
  const m = /^([a-z0-9]+(?:-[a-z0-9]+)*)(?:--(seedling|growing))?\.webp$/.exec(file);
  return m ? { plantId: m[1], stage: (m[2] as ArtStage | undefined) ?? 'full' } : null;
}

const ascii = (b: Uint8Array, at: number, n: number) => String.fromCharCode(...b.subarray(at, at + n));
const u24 = (b: Uint8Array, at: number) => b[at] | (b[at + 1] << 8) | (b[at + 2] << 16);

/** Size and transparency from a WebP's header; null when it isn't a WebP. */
export function webpInfo(b: Uint8Array): { width: number; height: number; alpha: boolean } | null {
  if (b.length < 30 || ascii(b, 0, 4) !== 'RIFF' || ascii(b, 8, 4) !== 'WEBP') return null;
  const chunk = ascii(b, 12, 4);
  if (chunk === 'VP8X') return { alpha: (b[20] & 0x10) !== 0, width: u24(b, 24) + 1, height: u24(b, 27) + 1 };
  if (chunk === 'VP8L' && b[20] === 0x2f) {
    const bits = b[21] | (b[22] << 8) | (b[23] << 16) | (b[24] << 24);
    return { width: (bits & 0x3fff) + 1, height: ((bits >>> 14) & 0x3fff) + 1, alpha: ((bits >>> 28) & 1) === 1 };
  }
  if (chunk === 'VP8 ') return { width: (b[26] | (b[27] << 8)) & 0x3fff, height: (b[28] | (b[29] << 8)) & 0x3fff, alpha: false };
  return null;
}

/** Why a sticker can't be used, or null when it's fine. */
export function checkArt(b: Uint8Array): string | null {
  const info = webpInfo(b);
  if (!info) return 'not a WebP image';
  if (info.width !== ART_PX || info.height !== ART_PX) return `${info.width} × ${info.height} px; make it ${ART_PX} × ${ART_PX} with scripts/sticker.py`;
  if (!info.alpha) return 'no transparency; cut it out with scripts/sticker.py';
  if (b.length > MAX_BYTES) return `${Math.round(b.length / 1000)} KB, over ${MAX_BYTES / 1000} KB; lower the quality in scripts/sticker.py`;
  return null;
}

/** The art for a stage, falling back to the grown plant. */
export const artFor = <T>(set: ArtSet<T> | undefined, stage: ArtStage = 'full'): T | null => set?.[stage] ?? set?.full ?? null;
