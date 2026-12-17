import { describe, expect, it } from 'vitest';

import { MAX_BYTES, artFor, cleanSvg, parseArtName } from '../illustrations';

const ok = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><path d="M0 0h10v10z" fill="#3a7"/></svg>';

describe('plant illustrations', () => {
  it('reads file names', () => {
    expect(parseArtName('tomato.svg')).toEqual({ plantId: 'tomato', stage: 'full' });
    expect(parseArtName('snow-peas--seedling.svg')).toEqual({ plantId: 'snow-peas', stage: 'seedling' });
    expect(parseArtName('garlic-chives--growing.svg')).toEqual({ plantId: 'garlic-chives', stage: 'growing' });
    expect(parseArtName('Tomato.svg')).toBeNull();
    expect(parseArtName('tomato--ripe.svg')).toBeNull();
    expect(parseArtName('tomato.png')).toBeNull();
  });
  it('keeps a plain drawing, stripping the prolog, comments and metadata', () => {
    const r = cleanSvg(`\uFEFF<?xml version="1.0"?>\n<!-- made with a tool -->\n${ok.replace('><path', '><metadata>x</metadata>\n  <path')}`);
    expect(r).toEqual({ svg: ok });
    // Internal references (gradients) are fine.
    expect('svg' in cleanSvg(ok.replace('fill="#3a7"', 'fill="url(#g)"'))).toBe(true);
  });
  it('refuses anything that could run code or fetch from elsewhere', () => {
    const bad = (s: string) => ('why' in cleanSvg(s) ? (cleanSvg(s) as { why: string }).why : null);
    expect(bad('<div/>')).toMatch(/not an SVG/);
    expect(bad('<svg><path/></svg>')).toMatch(/viewBox/);
    expect(bad(ok.replace('</svg>', '<script>alert(1)</script></svg>'))).toMatch(/script/);
    expect(bad(ok.replace('<path', '<path onclick="x()"'))).toMatch(/event handler/);
    expect(bad(ok.replace('</svg>', '<use href="https://example.com/a.svg#x"/></svg>'))).toMatch(/outside/);
    expect(bad(ok.replace('fill="#3a7"', 'fill="url(https://e.com/p.png)"'))).toMatch(/outside/);
    expect(bad(ok.replace('</svg>', '<foreignObject></foreignObject></svg>'))).toMatch(/foreignObject/);
    expect(bad(ok.replace('</svg>', `<path d="${'M0 0'.repeat(MAX_BYTES / 4)}"/></svg>`))).toMatch(/KB/);
  });
  it('falls back to the grown plant', () => {
    expect(artFor({ full: 'a', seedling: 'b' }, 'seedling')).toBe('b');
    expect(artFor({ full: 'a' }, 'growing')).toBe('a');
    expect(artFor(undefined)).toBeNull();
  });
});
