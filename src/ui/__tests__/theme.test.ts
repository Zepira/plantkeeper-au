import { describe, expect, it } from 'vitest';
import { T, goText, quietText, text } from '../theme';

/* Studio LEARNINGS L-T2 (every type style has a lineHeight) and L-TH3 (WCAG AA is tested, not eyeballed). */

const channel = (c: number) => { const v = c / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
};
export const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

describe('type tokens', () => {
  const styles = { ...text, goText, quietText };
  it.each(Object.entries(styles))('%s has a lineHeight at least 1.15 × its size', (_name, style) => {
    expect(style.lineHeight).toBeDefined();
    expect(style.lineHeight!).toBeGreaterThanOrEqual(1.15 * (style.fontSize ?? 0));
  });
});

describe('contrast (WCAG AA)', () => {
  // Text: 4.5:1. Each pair is a text colour on a background it is used on.
  const textPairs: [string, string, string][] = [
    ['ink on paper', T.ink, T.paper], ['ink on card', T.ink, T.card], ['ink on sage', T.ink, T.sage],
    ['ink2 on paper', T.ink2, T.paper], ['ink2 on card', T.ink2, T.card],
    ['green on paper', T.green, T.paper], ['green on card', T.green, T.card],
    ['white on green', T.white, T.green], ['red on card', T.red, T.card], ['sage2 on sage', T.sage2, T.sage],
  ];
  it.each(textPairs)('%s is at least 4.5:1', (_name, fg, bg) => {
    expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5);
  });
  // Graphics (lines, icons, chart marks): 3:1.
  const graphicPairs: [string, string, string][] = [
    ['grow on card', T.grow, T.card], ['frost on card', T.frost, T.card], ['heat on card', T.heat, T.card],
    ['humid on card', T.humid, T.card], ['pick on card', T.pick, T.card],
  ];
  it.each(graphicPairs)('%s is at least 3:1', (_name, fg, bg) => {
    expect(contrast(fg, bg)).toBeGreaterThanOrEqual(3);
  });
});
