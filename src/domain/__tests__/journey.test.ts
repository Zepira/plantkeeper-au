import { describe, expect, it } from 'vitest';

import { type JourneyState, journey } from '../journey';

const at = (over: Partial<JourneyState> = {}) => journey({ postcode: false, answered: false, places: 0, seenSummary: false, plantings: 0, ...over });
const done = (j: ReturnType<typeof journey>) => j.steps.filter(s => s.done).map(s => s.id);

describe('getting started (ADR 0016)', () => {
  it('starts with about you and what you eat', () => {
    const j = at();
    expect(j.steps.map(s => s.id)).toEqual(['eat', 'garden', 'summary', 'plan']);
    expect(done(j)).toEqual([]);
    expect(j.next).toBe('eat');
    expect(j.complete).toBe(false);
  });
  it('needs a postcode as well as answers for the first step', () => {
    expect(at({ answered: true }).next).toBe('eat');
    expect(at({ postcode: true }).next).toBe('eat');
    expect(at({ postcode: true, answered: true }).next).toBe('garden');
  });
  it('moves on to the summary once there is somewhere to plant, then to the plan', () => {
    const garden = at({ postcode: true, answered: true, places: 3 });
    expect(garden.next).toBe('summary');
    expect(at({ postcode: true, answered: true, places: 3, seenSummary: true }).next).toBe('plan');
  });
  it('is complete once anything is planned, whether or not the summary was opened', () => {
    const j = at({ postcode: true, answered: true, places: 3, plantings: 12 });
    expect(done(j)).toEqual(['eat', 'garden', 'summary', 'plan']);
    expect(j.next).toBeNull();
    expect(j.complete).toBe(true);
  });
  it('steps can be done out of order: a garden drawn before any questions still points back to them', () => {
    const j = at({ places: 2 });
    expect(done(j)).toEqual(['garden']);
    expect(j.next).toBe('eat');
  });
});
