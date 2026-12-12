import React, { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { Trash } from 'phosphor-react-native';

import type { ISODate } from '../domain/dates';
import { type Area, KIND_WORD } from '../domain/gardenMap';
import { type JournalEntry, MAX_TEXT, entriesFor } from '../domain/journal';
import { Card, Page } from './kit';
import { F, T, chip, text } from './theme';

/*
 * The garden journal (M3): dated text notes and problems, for the whole garden or one bed. Text only for now
 * (photos need the paid Blaze plan).
 */

const long = (d: ISODate) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

export function Journal(props: {
  gardenName: string; entries: JournalEntry[]; areas: Area[]; plantingName: (id: string) => string | undefined;
  onAdd: (e: { text: string; kind: 'note' | 'problem'; areaId?: string }) => string | null; onDelete: (id: string) => void; onBack: () => void;
}) {
  const [areaId, setAreaId] = useState<string | undefined>();
  const [draft, setDraft] = useState('');
  const [kind, setKind] = useState<'note' | 'problem'>('note');
  const [error, setError] = useState<string | null>(null);
  const shown = entriesFor(props.entries, { areaId });
  const nameOf = (id?: string) => { const a = props.areas.find(x => x.id === id); return a ? a.name || KIND_WORD[a.kind] : undefined; };
  const opt = (label: string, on: boolean, set: () => void) => (
    <Pressable key={label} onPress={set} accessibilityRole="radio" accessibilityState={{ selected: on }} style={[chip, { height: 36 }, on && { backgroundColor: T.green }]}>
      <Text style={{ fontFamily: F.medium, fontSize: 13, lineHeight: 18, color: on ? T.white : T.ink }}>{label}</Text>
    </Pressable>
  );
  const save = () => {
    const err = props.onAdd({ text: draft, kind, areaId });
    setError(err);
    if (!err) setDraft('');
  };
  return (
    <Page title={`Journal: ${props.gardenName}`} onBack={props.onBack} backLabel="Back to Today">
      {props.areas.length > 0 && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {opt('Whole garden', !areaId, () => setAreaId(undefined))}
          {props.areas.map(a => opt(a.name || KIND_WORD[a.kind], areaId === a.id, () => setAreaId(a.id)))}
        </View>
      )}
      <Card>
        <TextInput value={draft} onChangeText={setDraft} placeholder={areaId ? `A note about ${nameOf(areaId)?.toLowerCase()}` : 'What did you notice?'} multiline maxLength={MAX_TEXT}
          accessibilityLabel="New note" placeholderTextColor={T.placeholder}
          style={{ minHeight: 88, fontFamily: F.sans, fontSize: 16, color: T.ink, backgroundColor: T.tile, borderRadius: 12, padding: 12, textAlignVertical: 'top' }} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
          {opt('Note', kind === 'note', () => setKind('note'))}{opt('Problem', kind === 'problem', () => setKind('problem'))}
          <View style={{ flex: 1 }} />
          <Pressable onPress={save} accessibilityRole="button" style={[chip, { height: 40, paddingHorizontal: 16, backgroundColor: T.green }]}>
            <Text style={{ fontFamily: F.semi, fontSize: 14, lineHeight: 18, color: T.white }}>Save</Text>
          </Pressable>
        </View>
        {error && <Text style={[text.small, { color: T.red }]}>{error}</Text>}
      </Card>
      {!shown.length && <Text style={text.muted}>No notes yet. Jot down what you planted, what came up, pests you spotted, what worked.</Text>}
      {shown.map(e => (
        <Card key={e.id}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text style={[text.small, { flex: 1 }]}>
              {long(e.date)}{e.kind === 'problem' ? ' · problem' : ''}{e.areaId ? ` · ${nameOf(e.areaId) ?? 'a bed'}` : ''}{e.plantingId ? ` · ${props.plantingName(e.plantingId) ?? ''}` : ''}
            </Text>
            <Pressable onPress={() => props.onDelete(e.id)} accessibilityRole="button" accessibilityLabel="Delete this note" style={{ padding: 6 }}><Trash size={16} color={T.ink2} /></Pressable>
          </View>
          <Text style={text.body}>{e.text}</Text>
        </Card>
      ))}
    </Page>
  );
}
