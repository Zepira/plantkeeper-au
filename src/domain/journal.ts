import { z } from 'zod';

import { type ISODate, isDate, toDay } from './dates';

/*
 * The garden journal (M3, PLAN §4): users/{uid}/gardens/{gardenId}/journal/{entryId}. Pure.
 * Text only: photos need Firebase Storage, which needs the paid Blaze plan (PLAN §4). Harvest entries come with M5.
 */

export const JOURNAL_KINDS = ['note', 'problem'] as const;
export const MAX_TEXT = 2000;

export const JournalEntry = z.object({
  id: z.string().regex(/^j-[a-z0-9-]{1,60}$/),
  date: z.string().refine(isDate, 'a date'),
  text: z.string().trim().min(1).max(MAX_TEXT),
  kind: z.enum(JOURNAL_KINDS),
  areaId: z.string().regex(/^[a-z0-9-]{1,40}$/).optional(),
  plantingId: z.string().regex(/^[a-z0-9-]{1,60}$/).optional(),
});
export type JournalEntry = z.infer<typeof JournalEntry>;

/** A new entry's id: the day and a number, so ids sort by date. */
export function newEntryId(date: ISODate, taken: string[]): string {
  for (let n = 1; ; n += 1) {
    const id = `j-${date}-${n}`;
    if (!taken.includes(id)) return id;
  }
}

/** Make an entry, or say what's wrong with it. */
export function makeEntry(input: { date: ISODate; text: string; kind?: (typeof JOURNAL_KINDS)[number]; areaId?: string; plantingId?: string }, taken: string[]):
  { ok: true; entry: JournalEntry } | { ok: false; error: string } {
  const text = input.text.trim();
  if (!text) return { ok: false, error: 'Write something first.' };
  if (text.length > MAX_TEXT) return { ok: false, error: `Keep it under ${MAX_TEXT} characters.` };
  const entry = JournalEntry.parse({
    id: newEntryId(input.date, taken), date: input.date, text, kind: input.kind ?? 'note',
    ...(input.areaId ? { areaId: input.areaId } : {}), ...(input.plantingId ? { plantingId: input.plantingId } : {}),
  });
  return { ok: true, entry };
}

/** Newest first; optionally only one area's or one planting's entries. */
export function entriesFor(entries: JournalEntry[], filter: { areaId?: string; plantingId?: string } = {}): JournalEntry[] {
  return entries
    .filter(e => (!filter.areaId || e.areaId === filter.areaId) && (!filter.plantingId || e.plantingId === filter.plantingId))
    .sort((a, b) => toDay(b.date) - toDay(a.date) || b.id.localeCompare(a.id, undefined, { numeric: true }));
}
