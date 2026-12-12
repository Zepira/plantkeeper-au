import { describe, expect, it } from 'vitest';

import { JournalEntry, MAX_TEXT, entriesFor, makeEntry, newEntryId } from '../journal';

describe('the journal', () => {
  it('makes a note with an id from its day', () => {
    const r = makeEntry({ date: '2026-11-20', text: '  First tomatoes flowering. ', areaId: 'bed-1' }, []);
    expect(r).toEqual({ ok: true, entry: { id: 'j-2026-11-20-1', date: '2026-11-20', text: 'First tomatoes flowering.', kind: 'note', areaId: 'bed-1' } });
    expect(newEntryId('2026-11-20', ['j-2026-11-20-1'])).toBe('j-2026-11-20-2');
  });
  it('refuses empty and over-long notes, in plain words', () => {
    expect(makeEntry({ date: '2026-11-20', text: '   ' }, [])).toEqual({ ok: false, error: 'Write something first.' });
    expect(makeEntry({ date: '2026-11-20', text: 'x'.repeat(MAX_TEXT + 1) }, []).ok).toBe(false);
  });
  it('validates stored entries', () => {
    expect(JournalEntry.safeParse({ id: 'j-2026-11-20-1', date: '2026-11-20', text: 'Aphids', kind: 'problem' }).success).toBe(true);
    expect(JournalEntry.safeParse({ id: 'x', date: '2026-11-20', text: 'Aphids', kind: 'problem' }).success).toBe(false);
    expect(JournalEntry.safeParse({ id: 'j-1', date: 'today', text: 'Aphids', kind: 'note' }).success).toBe(false);
    expect(JournalEntry.safeParse({ id: 'j-1', date: '2026-11-20', text: 'Aphids', kind: 'harvest' }).success).toBe(false);
  });
  it('lists newest first, for a bed or a planting', () => {
    const e = (id: string, date: string, extra = {}) => ({ id, date, text: id, kind: 'note' as const, ...extra });
    const all = [e('j-2026-11-01-1', '2026-11-01', { areaId: 'bed-1' }), e('j-2026-11-20-1', '2026-11-20', { areaId: 'bed-1', plantingId: 'tomato-1' }), e('j-2026-11-20-2', '2026-11-20')];
    expect(entriesFor(all).map(x => x.id)).toEqual(['j-2026-11-20-2', 'j-2026-11-20-1', 'j-2026-11-01-1']);
    expect(entriesFor(all, { areaId: 'bed-1' }).map(x => x.id)).toEqual(['j-2026-11-20-1', 'j-2026-11-01-1']);
    expect(entriesFor(all, { plantingId: 'tomato-1' }).map(x => x.id)).toEqual(['j-2026-11-20-1']);
  });
});
