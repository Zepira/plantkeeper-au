/*
 * Getting started (ADR 0016): the four steps a new person is led through, and which comes next. Pure.
 * 1. About us and what we eat  2. Our garden  3. Our growing summary  4. Plan it.
 * Nothing is locked: every step can be opened at any time; this only says what's done and what to do next.
 */

export const STEPS = ['eat', 'garden', 'summary', 'plan'] as const;
export type StepId = (typeof STEPS)[number];

export interface JourneyState {
  /** A postcode with a climate behind it. */
  postcode: boolean;
  /** They finished the welcome questions, or have said who's at home or what they eat. */
  answered: boolean;
  /** Beds, pots and other places to plant in the garden. */
  places: number;
  /** They've opened the growing summary. */
  seenSummary: boolean;
  /** Plantings in the garden, planned or planted. */
  plantings: number;
}
export interface Journey {
  steps: { id: StepId; done: boolean }[];
  /** The first step not yet done; null when all are. */
  next: StepId | null;
  complete: boolean;
}

export function journey(s: JourneyState): Journey {
  const planned = s.plantings > 0;
  const done: Record<StepId, boolean> = {
    eat: s.postcode && s.answered,
    garden: s.places > 0,
    // Looking at the summary is optional: a plan made without it still completes the journey.
    summary: s.seenSummary || planned,
    plan: planned,
  };
  const steps = STEPS.map(id => ({ id, done: done[id] }));
  const next = steps.find(x => !x.done)?.id ?? null;
  return { steps, next, complete: next === null };
}
