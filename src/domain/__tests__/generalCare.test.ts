import { describe, expect, it } from 'vitest';

import { glanceOf } from '../care';
import { type RegistrySource, checkGeneralCare } from '../catalogueCheck';
import { GENERAL_NOTE, generalCareFor, makeGeneralPlant } from '../generalCare';
import { GeneralCare } from '../schema';
import { COOL } from './fixtures';

const SHRUBS = (): unknown => ({
  kind: 'shrub', name: 'Shrubs',
  care: [
    { kind: 'prune', when: { season: 'winter', part: 'late' }, howTo: 'Take out dead and crossing stems.', why: 'Keeps it healthy.', skill: 'easy', optional: false },
    { kind: 'take cuttings', cutting: 'semi-hardwood', when: { season: 'summer', part: 'late' }, howTo: 'Firm tips, 10 cm.', why: 'Most shrubs root this way.', skill: 'moderate', optional: true },
    { kind: 'mulch', when: { season: 'spring', part: 'early' }, howTo: 'Mulch, clear of the stems.', why: 'Holds moisture.', skill: 'easy', optional: false },
  ],
  glance: {
    deadhead: { answer: 'no', why: 'Rarely needed.' }, prune: { answer: 'yes', why: 'A light prune.' }, cuttings: { answer: 'yes', why: 'Most root.' },
    dont: [{ what: 'Don\'t cut into bare wood.', why: 'Many won\'t regrow.' }],
  },
  defaults: { cycle: 'perennial', lifespanYears: [10, 30], deciduous: false, heightCm: [60, 200], spreadCm: [60, 150], spacingCm: 100, rootDepthCm: 40, sun: 'part', water: 'medium', frost: 'half-hardy', start: 'seedling' },
  provenance: { sources: { care: [{ id: 'rhs', url: 'https://www.rhs.org.uk/', checked: '2026-12-19' }] }, confidence: { care: 'low' }, verified: false },
});
const registry: RegistrySource[] = [{ id: 'rhs', use: 'source' }, { id: 'yates', use: 'cross-check only' }];

describe('general care', () => {
  const g = GeneralCare.parse(SHRUBS());

  it('makes an own plant cared for by its kind, labelled as general', () => {
    const r = makeGeneralPlant({ name: 'Mystery shrub', kind: 'shrub' }, g, [], '2026-12-19');
    expect(r.id).toBe('own-mystery-shrub');
    expect(r.provenance.verified).toBe(false);
    expect(r.provenance.notes).toContain(GENERAL_NOTE(g));
    const a = Object.fromEntries(glanceOf(r, COOL, '2026-12-19').map(x => [x.question, x]));
    expect(a.prune.answer).toBe('yes');
    expect(a.prune.next).toBeDefined();
    expect(a.deadhead.answer).toBe('no');
  });

  it('finds the general care for a kind', () => {
    expect(generalCareFor('shrub', [g])).toBe(g);
    expect(generalCareFor('fern', [g])).toBeUndefined();
  });

  it('checks the files', () => {
    const ok = checkGeneralCare([{ file: 'data/general-care/shrub.json', json: SHRUBS() }], registry).problems;
    expect(ok.filter(p => !p.startsWith('no general care for'))).toEqual([]);
    expect(ok.some(p => p === 'no general care for fern (data/general-care/fern.json)')).toBe(true);

    const bad = SHRUBS() as { glance: { deadhead: { answer: string } }; provenance: { sources: { care: { id: string }[] } }; care: { howTo: string }[] };
    bad.glance.deadhead.answer = 'yes';
    bad.provenance.sources.care[0].id = 'yates';
    bad.care[0].howTo = 'Prune in July.';
    const p = checkGeneralCare([{ file: 'data/general-care/shrub.json', json: bad }], registry).problems;
    expect(p.some(x => /glance\.deadhead is "yes"/.test(x))).toBe(true);
    expect(p.some(x => /cross-check only/.test(x))).toBe(true);
    expect(p.some(x => /names a month/.test(x))).toBe(true);
    expect(checkGeneralCare([{ file: 'data/general-care/tree.json', json: SHRUBS() }], registry).problems.some(x => /doesn't match the file name/.test(x))).toBe(true);
  });
});
