import { describe, expect, it } from 'vitest';

import { ART_PX, MAX_BYTES, artFor, artPrompt, checkArt, parseArtName, webpInfo } from '../illustrations';

/** A WebP header of the extended kind (VP8X), as Pillow writes one with transparency. */
function vp8x(width: number, height: number, alpha: boolean, size = 64) {
  const b = new Uint8Array(size);
  b.set([...'RIFF'].map(c => c.charCodeAt(0)), 0);
  b.set([...'WEBPVP8X'].map(c => c.charCodeAt(0)), 8);
  b[20] = alpha ? 0x10 : 0;
  const w = width - 1, h = height - 1;
  b.set([w & 255, (w >> 8) & 255, (w >> 16) & 255, h & 255, (h >> 8) & 255, (h >> 16) & 255], 24);
  return b;
}

describe('plant illustrations', () => {
  it('reads file names', () => {
    expect(parseArtName('tomato.webp')).toEqual({ plantId: 'tomato', stage: 'full' });
    expect(parseArtName('snow-peas--seedling.webp')).toEqual({ plantId: 'snow-peas', stage: 'seedling' });
    expect(parseArtName('garlic-chives--growing.webp')).toEqual({ plantId: 'garlic-chives', stage: 'growing' });
    expect(parseArtName('Tomato.webp')).toBeNull();
    expect(parseArtName('tomato--ripe.webp')).toBeNull();
    expect(parseArtName('tomato.svg')).toBeNull();
  });
  it('reads a WebP header', () => {
    expect(webpInfo(vp8x(512, 512, true))).toEqual({ width: 512, height: 512, alpha: true });
    expect(webpInfo(new TextEncoder().encode('<svg viewBox="0 0 1 1"></svg>              '))).toBeNull();
    // A lossless WebP (VP8L): 512 × 512 with alpha.
    const l = vp8x(1, 1, false); l.set([...'VP8L'].map(c => c.charCodeAt(0)), 12); l[20] = 0x2f;
    const bits = 511 | (511 << 14) | (1 << 28);
    l.set([bits & 255, (bits >>> 8) & 255, (bits >>> 16) & 255, (bits >>> 24) & 255], 21);
    expect(webpInfo(l)).toEqual({ width: 512, height: 512, alpha: true });
  });
  it('keeps only square, cut-out stickers under the size limit', () => {
    expect(checkArt(vp8x(ART_PX, ART_PX, true))).toBeNull();
    expect(checkArt(new Uint8Array(40))).toMatch(/not a WebP/);
    expect(checkArt(vp8x(1024, 1024, true))).toMatch(/512 × 512/);
    expect(checkArt(vp8x(ART_PX, ART_PX, false))).toMatch(/transparency/);
    expect(checkArt(vp8x(ART_PX, ART_PX, true, MAX_BYTES + 1))).toMatch(/KB/);
  });
  it('puts the subject into the style line', () => {
    const p = artPrompt('a single ripe red tomato');
    expect(p).toMatch(/^Neat watercolour illustration of a single ripe red tomato, close-up/);
    expect(p).toMatch(/Plain pure white background/);
    expect(p).not.toMatch(/\{subject\}/);
  });
  it('falls back to the grown plant', () => {
    expect(artFor({ full: 1, seedling: 2 }, 'seedling')).toBe(2);
    expect(artFor({ full: 1 }, 'growing')).toBe(1);
    expect(artFor(undefined)).toBeNull();
  });
});
