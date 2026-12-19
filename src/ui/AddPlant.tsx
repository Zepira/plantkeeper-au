import React, { useMemo, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { CaretRight, MagnifyingGlass } from 'phosphor-react-native';

import { lookAlikesOf } from '../domain/catalogue';
import { AGE_WORDS, type RoughAge, type Where, agesFor } from '../domain/myPlants';
import { type CatalogueRecord, type GeneralCare, isOrnamentalKind } from '../domain/schema';
import { Button, Card, Choice, Chip, Label, Page } from './kit';
import { F, T, text } from './theme';

/*
 * Add a plant (ADR 0017, G5): search; when a common name covers different plants ("lily"), a "which one is yours?"
 * picker; then where it is, roughly how old, and how many. A plant the catalogue doesn't have gets its kind's general
 * care. Nothing is saved until the last step.
 */

export interface AddPlantResult {
  /** A catalogue plant, or a new one cared for by its kind. */
  record: CatalogueRecord | { general: GeneralCare; name: string };
  /** An existing place or area, or a new place's name. */
  where: { id: string } | { newPlace: string };
  age: RoughAge;
  count: number;
  heightCm?: number;
}

const andList = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
const SEASONS = (r: CatalogueRecord) => (r.look?.flowers?.seasons.length ? andList(r.look.flowers.seasons) : undefined);
const describe = (r: CatalogueRecord) => [
  r.identity.kind === 'bulb' ? 'Grows from a bulb' : `${r.identity.kind[0].toUpperCase()}${r.identity.kind.slice(1)}`,
  SEASONS(r) ? `flowers in ${SEASONS(r)}` : undefined,
  `${Math.round(r.space.heightCm[1] / 10) * 10 >= 100 ? `up to ${(r.space.heightCm[1] / 100).toFixed(1).replace(/\.0$/, '')} m` : `up to ${r.space.heightCm[1]} cm`} tall`,
].filter(Boolean).join(', ');

const match = (r: CatalogueRecord, q: string) => {
  const n = r.identity.names;
  return [n.au, ...n.aliases, r.identity.latin].some(s => s.toLowerCase().includes(q));
};
/** Best first: its name starts with what they typed, then another of its names does, then a word in its name does. */
const rank = (r: CatalogueRecord, q: string) => {
  const n = r.identity.names, au = n.au.toLowerCase(), others = [...n.aliases, r.identity.latin].map(s => s.toLowerCase());
  if (au.startsWith(q)) return 0;
  if (others.some(s => s === q || s.startsWith(q))) return 1;
  if (au.split(/[\s(),-]+/).includes(q)) return 2;
  return 3;
};

export function AddPlant(props: {
  records: CatalogueRecord[]; general: GeneralCare[]; wheres: Where[];
  onSave: (r: AddPlantResult) => void; onBack: () => void;
}) {
  const [q, setQ] = useState('');
  const [picked, setPicked] = useState<CatalogueRecord | null>(null);
  const [which, setWhich] = useState<CatalogueRecord[] | null>(null);
  const [general, setGeneral] = useState<GeneralCare | null>(null);
  const [unknown, setUnknown] = useState(false);
  const [whereId, setWhereId] = useState<string | 'new' | null>(props.wheres.length ? null : 'new');
  const [newPlace, setNewPlace] = useState('');
  const [age, setAge] = useState<RoughAge | null>(null);
  const [count, setCount] = useState(1);
  const [height, setHeight] = useState('');

  const query = q.trim().toLowerCase();
  const results = useMemo(() => (query.length < 2 ? [] : props.records.filter(r => match(r, query))
    .sort((a, b) => rank(a, query) - rank(b, query) || a.identity.names.au.localeCompare(b.identity.names.au))
    .slice(0, 20)), [props.records, query]);

  const choose = (r: CatalogueRecord) => {
    const group = lookAlikesOf(r, props.records);
    if (group.length > 1) { setWhich(group); return; }
    setPicked(r);
  };
  const reset = () => { setPicked(null); setWhich(null); setGeneral(null); setUnknown(false); setAge(null); };

  /* Step 1: find it. */
  if (!picked && !general && !which && !unknown) {
    return (
      <Page title="Add a plant" onBack={props.onBack} backLabel="My garden">
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52, paddingHorizontal: 16, borderRadius: 16, backgroundColor: T.card, borderWidth: 1, borderColor: T.hair }}>
          <MagnifyingGlass size={20} color={T.ink2} />
          <TextInput value={q} onChangeText={setQ} placeholder="Hydrangea, lily, grevillea…" placeholderTextColor={T.placeholder} autoFocus
            accessibilityLabel="Search for a plant" style={{ flex: 1, fontFamily: F.sans, fontSize: 17, lineHeight: 22, color: T.ink, minHeight: 48 }} />
        </View>
        {query.length >= 2 && !results.length && <Text style={text.muted}>Nothing called “{q.trim()}” yet.</Text>}
        {results.length > 0 && (
          <Card style={{ padding: 0, gap: 0, overflow: 'hidden' }}>
            {results.map((r, i) => (
              <Pressable key={r.id} onPress={() => choose(r)} accessibilityRole="button"
                style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 60, paddingHorizontal: 20, paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderColor: T.hair }}>
                <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: r.identity.colour }} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={text.row} numberOfLines={1}>{r.identity.names.au}</Text>
                  <Text style={[text.small, { fontFamily: F.serifItalic }]} numberOfLines={1}>{r.identity.latin}</Text>
                </View>
                <CaretRight size={16} color={T.ink2} />
              </Pressable>
            ))}
          </Card>
        )}
        {query.length >= 2 && (
          <Button kind="quiet" label={`It's not here: add “${q.trim()}” anyway`} onPress={() => setUnknown(true)} />
        )}
      </Page>
    );
  }

  /* Step 1b: which one is yours? */
  if (which && !picked) {
    return (
      <Page title="Which one is yours?" onBack={reset} backLabel="Search">
        <Text style={text.muted}>Several different plants share this name, and their care differs. Pick the one that looks like yours.</Text>
        {which.map(r => (
          <Pressable key={r.id} onPress={() => setPicked(r)} accessibilityRole="button" accessibilityLabel={`${r.identity.names.au}, ${describe(r)}`}
            style={{ flexDirection: 'row', gap: 14, alignItems: 'center', padding: 18, borderRadius: 20, backgroundColor: T.card, borderWidth: 1, borderColor: T.hair }}>
            <View style={{ flexDirection: 'row', gap: 4, width: 62 }}>
              {(r.look?.flowers?.colours ?? [r.identity.colour]).slice(0, 3).map((c, i) => (
                <View key={i} style={{ width: 18, height: 36, borderRadius: 9, backgroundColor: c, borderWidth: 1, borderColor: T.hair }} />
              ))}
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={text.row}>{r.identity.names.au}</Text>
              <Text style={[text.small, { fontFamily: F.serifItalic }]}>{r.identity.latin}</Text>
              <Text style={text.body}>{describe(r)}.</Text>
            </View>
            <CaretRight size={16} color={T.ink2} />
          </Pressable>
        ))}
        <Text style={text.small}>Photos of each are still to come; the colours are their usual flower colours.</Text>
      </Page>
    );
  }

  /* Step 1c: a plant we don't have: what kind is it? */
  if (unknown && !general) {
    return (
      <Page title={q.trim() || 'Your plant'} onBack={reset} backLabel="Search">
        <Text style={text.muted}>We don't have this one yet. Say what kind of plant it is and we'll give it general care for its kind, clearly marked as general.</Text>
        {props.general.map(g => <Choice key={g.kind} label={g.name} on={false} onPress={() => setGeneral(g)} />)}
      </Page>
    );
  }

  /* Step 2: where, how old, how many. */
  const record = picked;
  const ages: RoughAge[] = record ? agesFor(record) : ['new', 'young', 'established'];
  const name = record?.identity.names.au ?? q.trim();
  const whereOk = whereId === 'new' ? newPlace.trim().length > 0 : !!whereId;
  const ageOk = ages.length === 1 || !!age;
  const h = Number(height);
  const done = () => props.onSave({
    record: record ?? { general: general!, name: q.trim() },
    where: whereId === 'new' ? { newPlace: newPlace.trim() } : { id: whereId! },
    age: ages.length === 1 ? ages[0] : age!, count, heightCm: h > 0 && h < 5000 ? Math.round(h) : undefined,
  });
  return (
    <Page title={name} onBack={reset} backLabel="Back"
      footer={<Button label={`Add ${name.toLowerCase()}`} disabled={!whereOk || !ageOk} onPress={done} />}>
      {general && <Text style={text.muted}>General care for {general.name.toLowerCase()}.</Text>}
      {record && !isOrnamentalKind(record.identity.kind) && <Text style={text.muted}>A food plant: it goes in your garden here; the planner still plans what to sow next.</Text>}

      <Label>Where is it?</Label>
      {props.wheres.map(w => <Choice key={w.id} label={w.name} hint={w.drawn ? 'On your map' : undefined} on={whereId === w.id} onPress={() => setWhereId(w.id)} />)}
      <Choice label="Somewhere new" on={whereId === 'new'} onPress={() => setWhereId('new')} />
      {whereId === 'new' && (
        <TextInput value={newPlace} onChangeText={setNewPlace} placeholder="Front bed, pots by the door…" placeholderTextColor={T.placeholder} maxLength={40}
          accessibilityLabel="Name the place" style={{ fontFamily: F.sans, fontSize: 17, lineHeight: 22, color: T.ink, minHeight: 52, paddingHorizontal: 16, borderRadius: 16, backgroundColor: T.card, borderWidth: 1, borderColor: T.hair }} />
      )}

      {ages.length > 1 && (
        <>
          <Label>How old is it?</Label>
          {ages.map(a => <Choice key={a} label={AGE_WORDS[a]} hint={a === 'established' ? 'Settled in, a few years old' : undefined} on={age === a} onPress={() => setAge(a)} />)}
        </>
      )}

      <Label>How many?</Label>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {[1, 2, 3, 4, 5, 10].map(n => <Chip key={n} label={String(n)} on={count === n} onPress={() => setCount(n)} />)}
      </View>

      <Label>How tall is it now? (optional)</Label>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <TextInput value={height} onChangeText={t => setHeight(t.replace(/[^0-9]/g, ''))} placeholder="40" placeholderTextColor={T.placeholder} keyboardType="number-pad" maxLength={4}
          accessibilityLabel="Height in centimetres" style={{ width: 100, fontFamily: F.sans, fontSize: 17, lineHeight: 22, color: T.ink, minHeight: 52, paddingHorizontal: 16, borderRadius: 16, backgroundColor: T.card, borderWidth: 1, borderColor: T.hair }} />
        <Text style={text.body}>cm</Text>
      </View>
      <Text style={text.small}>Some jobs wait until a plant is big enough, like taking cuttings from a small shrub.</Text>
    </Page>
  );
}

