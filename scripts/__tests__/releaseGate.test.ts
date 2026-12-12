import { describe, expect, it } from 'vitest';

import { citations, releaseProblems } from '../releaseGate';

const registry = [
  { id: 'abs', title: 'ABS' },
  { id: 'hort', title: 'Hort Handbook', needsPermission: true },
  { id: 'ok', title: 'Granted', needsPermission: true, permission: { grantedOn: '2027-01-10', by: 'Alana' } },
];

describe('the release gate', () => {
  it('finds citations in sources lists, group maps and Learn string lists', () => {
    const json = { foods: [{ id: 'tomato', sources: [{ id: 'abs' }, { id: 'hort' }] }], provenance: { sources: { yield: [{ id: 'ok' }] }, fieldSources: { 'x.y': [{ id: 'hort' }] } }, learn: [{ sources: ['abs'] }] };
    expect(citations(json, 'f').map(c => c.id).sort()).toEqual(['abs', 'abs', 'hort', 'hort', 'ok']);
  });
  it('blocks a source that needs permission until it is recorded', () => {
    const p = releaseProblems(registry, [{ file: 'b.json', json: { foods: [{ sources: [{ id: 'hort' }] }] } }, { file: 'a.json', json: { sources: [{ id: 'hort' }] } }]);
    expect(p).toEqual(['hort (Hort Handbook) needs written permission before release; cited in a.json, b.json']);
    expect(releaseProblems(registry, [{ file: 'c.json', json: { sources: [{ id: 'ok' }, { id: 'abs' }] } }])).toEqual([]);
  });
});
