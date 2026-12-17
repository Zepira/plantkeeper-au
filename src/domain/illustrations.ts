/*
 * Plant illustrations (docs/ILLUSTRATIONS.md). Pure.
 *
 * Files live in assets/illustrations/ as `{plantId}.svg` (the grown plant), `{plantId}--seedling.svg` and
 * `{plantId}--growing.svg`. `npm run illustrations:build` checks each one (cleanSvg) and bundles them into
 * src/data/illustrations.json, drawn with react-native-svg's SvgXml, so no new dependency is needed.
 *
 * cleanSvg keeps only a plain drawing: it strips the XML prolog, comments, doctype and metadata, and refuses scripts,
 * event handlers, foreignObject, external links and anything over MAX_BYTES, so a generated file can't run code or
 * fetch from elsewhere in the app.
 */

export const STAGES = ['full', 'seedling', 'growing'] as const;
export type ArtStage = (typeof STAGES)[number];
export type ArtSet = Partial<Record<ArtStage, string>>;
/** Largest SVG kept, bytes after cleaning: about 60 plants × 3 stages ride in the app bundle. */
export const MAX_BYTES = 120_000;

/** "tomato.svg" → full; "tomato--seedling.svg" → seedling. Null for anything else. */
export function parseArtName(file: string): { plantId: string; stage: ArtStage } | null {
  const m = /^([a-z0-9]+(?:-[a-z0-9]+)*)(?:--(seedling|growing))?\.svg$/.exec(file);
  return m ? { plantId: m[1], stage: (m[2] as ArtStage | undefined) ?? 'full' } : null;
}

export function cleanSvg(xml: string): { svg: string } | { why: string } {
  const s = xml
    .replace(/^\uFEFF/, '')
    .replace(/<\?xml[\s\S]*?\?>/g, '')
    .replace(/<!DOCTYPE[\s\S]*?>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<metadata[\s\S]*?<\/metadata>/gi, '')
    .replace(/>\s+</g, '><')
    .trim();
  if (!/^<svg[\s>]/i.test(s)) return { why: 'not an SVG drawing' };
  if (!/\bviewBox\s*=/.test(s.slice(0, s.indexOf('>') + 1))) return { why: 'no viewBox, so it cannot be scaled' };
  if (/<script\b/i.test(s)) return { why: 'contains a script' };
  if (/<foreignObject\b/i.test(s)) return { why: 'contains foreignObject' };
  if (/\son[a-z]+\s*=/i.test(s)) return { why: 'contains an event handler' };
  if (/(?:xlink:)?href\s*=\s*["'](?!#)/i.test(s)) return { why: 'links to something outside the drawing' };
  if (/url\(\s*["']?(?!#)/i.test(s)) return { why: 'refers to something outside the drawing' };
  if (/<image\b/i.test(s)) return { why: 'contains an embedded picture, not vectors' };
  if (new TextEncoder().encode(s).length > MAX_BYTES) return { why: `over ${Math.round(MAX_BYTES / 1000)} KB; simplify it or export with fewer paths` };
  return { svg: s };
}

/** The art for a stage, falling back to the grown plant. */
export const artFor = (set: ArtSet | undefined, stage: ArtStage = 'full') => set?.[stage] ?? set?.full ?? null;
