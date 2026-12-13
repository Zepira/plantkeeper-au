import { describe, expect, it } from 'vitest';

import { type RegistrySource, checkCatalogue, coverage } from '../catalogueCheck';
import { PlantRecord } from '../schema';
import { TOMATO_IN } from './fixtures';

/* The problems group (pests, diseases, disorders; docs/adr/0009-problems.md). Synthetic data. */

const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));
const registry: RegistrySource[] = [{ id: 'test-source', use: 'source' }];
const PROBLEMS = [
  { name: 'Aphids', kind: 'pest', signs: 'Clusters of small soft insects on new growth.', fix: 'Squash them or hose them off.', prevent: 'Check new growth weekly.' },
  { name: 'Blossom end rot', kind: 'disorder', signs: 'A dark sunken patch at the base of the fruit.', fix: 'Water deeply and evenly.' },
];
const withProblems = (over: Record<string, unknown> = {}) => {
  const r = clone(TOMATO_IN) as Record<string, any>;
  r.problems = PROBLEMS;
  Object.assign(r, over);
  return r;
};

describe('problems', () => {
  it('validates pests, diseases and disorders', () => {
    expect(PlantRecord.safeParse(withProblems()).success).toBe(true);
    expect(PlantRecord.safeParse(withProblems({ problems: [{ ...PROBLEMS[0], kind: 'weed' }] })).success).toBe(false);
    expect(PlantRecord.safeParse(withProblems({ problems: [{ ...PROBLEMS[0], fix: '' }] })).success).toBe(false);
  });
  it('needs problems sourced and given a confidence when present', () => {
    const r = withProblems();
    const { problems } = checkCatalogue([{ file: 'tomato.json', json: r }], registry);
    expect(problems.join('\n')).toMatch(/no source for problems/);
    expect(problems.join('\n')).toMatch(/problems need a confidence/);
    r.provenance.sources.problems = [{ id: 'test-source', checked: '2026-12-13' }];
    r.provenance.confidence.problems = 'low';
    expect(checkCatalogue([{ file: 'tomato.json', json: r }], registry).problems.filter(p => /problems/.test(p))).toEqual([]);
  });
  it('keeps months out of problem advice', () => {
    const r = withProblems({ problems: [{ ...PROBLEMS[0], prevent: 'Spray in March.' }] });
    expect(checkCatalogue([{ file: 'tomato.json', json: r }], registry).problems.join('\n')).toMatch(/problems\[0\]\.prevent names a month/);
  });
  it('shows in the coverage report', () => {
    const { records } = checkCatalogue([{ file: 'tomato.json', json: withProblems() }], registry);
    expect(coverage(records)[0].cells.problems.filled).toBe('yes');
  });
});
