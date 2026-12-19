import { describe, expect, it } from 'vitest';

import { DEFAULT_ANSWERS, eatsIt, priorityOf, householdFor, readAnswers } from '../answers';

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

describe('how we keep food', () => {
  it('defaults to a typical house: a shelf, a crisper, a freezer drawer, freezing only', () => {
    expect(DEFAULT_ANSWERS.keeping).toEqual({ coolSpot: 'a shelf', fridge: 'a crisper', freezer: 'a drawer', putBy: ['freeze'], share: true });
  });
  it('keeps what was answered and fills the rest with defaults', () => {
    const a = readAnswers({ keeping: { freezer: 'a chest freezer', putBy: ['freeze', 'bottle'] } });
    expect(a.keeping.freezer).toBe('a chest freezer');
    expect(a.keeping.putBy).toEqual(['freeze', 'bottle']);
    expect(a.keeping.coolSpot).toBe('a shelf');
  });
  it('knows what the household eats: everything but the foods at 0, or only the ticks on an older plan', () => {
    const now = readAnswers({ amounts: { tomato: 40, lettuce: 0 } });
    expect([eatsIt(now, 'tomato'), eatsIt(now, 'lettuce'), eatsIt(now, 'pumpkin')]).toEqual([true, false, true]);
    const old = readAnswers({ foods: { tomato: 'some' }, dislikes: { lettuce: true } });
    expect([eatsIt(old, 'tomato'), eatsIt(old, 'lettuce'), eatsIt(old, 'pumpkin')]).toEqual([true, false, false]);
  });
  it('reads what matters most from their choice, or from their goals until they choose', () => {
    expect(priorityOf(readAnswers({}))).toBe('both');
    expect(priorityOf(readAnswers({ goals: ['save money'] }))).toBe('money');
    expect(priorityOf(readAnswers({ goals: ['feed the family', 'kids'] }))).toBe('food');
    expect(priorityOf(readAnswers({ goals: ['save money', 'feed the family'] }))).toBe('both');
    expect(priorityOf(readAnswers({ goals: ['save money'], priority: 'food' }))).toBe('food');
    expect('priority' in DEFAULT_ANSWERS).toBe(false);
    expect(readAnswers({ priority: 'cheapest' }).priority).toBeUndefined();
  });
});
