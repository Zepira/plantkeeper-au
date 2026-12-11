import { describe, expect, it } from 'vitest';

import { DEFAULT_ANSWERS, householdFor, readAnswers } from '../answers';

describe('answers', () => {
  it('skipping everything gives sensible defaults', () => {
    expect(DEFAULT_ANSWERS).toMatchObject({ experience: 'none', space: 'beds', renting: false, time: '1 hour', eating: 'bit more veg', away: 'mostly home', foods: {}, pets: [] });
  });
  it('keeps the valid parts of stored answers and drops the rest', () => {
    const a = readAnswers({ experience: 'some', space: 'mansion', foods: { tomato: 'loads' }, pets: ['dogs', 'dragons'] });
    expect(a.experience).toBe('some');
    expect(a.space).toBe('beds');
    expect(a.foods).toEqual({ tomato: 'loads' });
    expect(a.pets).toEqual([]);
    expect(readAnswers(null)).toEqual(DEFAULT_ANSWERS);
  });
  it('assumes two adults until they tell us who\'s at home', () => {
    expect(householdFor(DEFAULT_ANSWERS)).toMatchObject({ assumed: true, people: [{ ageBand: 'adult' }, { ageBand: 'adult' }] });
    const kid = readAnswers({ household: { k: { ageBand: '4-8' } } });
    expect(householdFor(kid)).toEqual({ assumed: false, people: [{ ageBand: '4-8', appetite: 'average' }] });
  });
});
