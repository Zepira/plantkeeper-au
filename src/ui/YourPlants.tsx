import React, { useEffect, useRef, useState } from 'react';
import { Linking, Pressable, Text, TextInput, View } from 'react-native';
import { MagnifyingGlass, Trash } from 'phosphor-react-native';

import { type AlaName, searchAlaNames } from '../data/ala';
import { toEnginePlant } from '../domain/catalogue';
import type { Kind, PlantRecord, StartMethodId } from '../domain/schema';
import { ESTIMATED_FIELDS, makeNewPlant, makeVariety } from '../domain/userPlants';
import { PlantTile } from './icons';
import { Button, Card, Chip, Choice, Label, Page } from './kit';
import { F, T, text } from './theme';

/*
 * Your own plants (D1 step 11b): visible only to you, labelled "Your plant" everywhere. Two ways to add one: a
 * variety of a catalogue plant (inherits everything), or a new plant from a few fields, with an optional name search
 * at the Atlas of Living Australia (only when you press Search). The form keeps its draft and asks before throwing
 * typing away (studio LEARNINGS L-K4).
 */
export function YourPlants(props: {
  own: PlantRecord[]; catalogue: PlantRecord[]; onSave: (r: PlantRecord) => void; onDelete: (id: string) => void;
  onBack: () => void; onOpen: (id: string) => void;
}) {
  const [mode, setMode] = useState<null | 'variety' | 'new'>(null);
  const [dirty, setDirty] = useState(false);
  const back = () => {
    if (mode && dirty && !(globalThis.confirm?.('Throw away this plant?') ?? true)) return;
    if (mode) { setMode(null); setDirty(false); } else props.onBack();
  };
  const taken = [...props.own, ...props.catalogue].map(r => r.id);
  const done = (r: PlantRecord) => { props.onSave(r); setMode(null); setDirty(false); };
  return (
    <Page title={mode === 'variety' ? 'A variety of…' : mode === 'new' ? 'A new plant' : 'Your plants'} onBack={back}>
      {!mode && (
        <>
          <Text style={text.muted}>Plants only you can see: a variety we don't list, or a plant we don't have yet. They work like any other plant in your plan.</Text>
          {props.own.map(r => (
            <Card key={r.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Pressable onPress={() => props.onOpen(r.id)} accessibilityRole="button" style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <PlantTile plant={toEnginePlant(r)} size={44} />
                <View style={{ flex: 1 }}>
                  <Text style={text.strong}>{r.identity.names.au}</Text>
                  <Text style={[text.small, { color: T.green }]}>Your plant</Text>
                </View>
              </Pressable>
              <Pressable onPress={() => { if (globalThis.confirm?.(`Delete ${r.identity.names.au}?`) ?? true) props.onDelete(r.id); }} accessibilityRole="button" accessibilityLabel={`Delete ${r.identity.names.au}`} style={{ padding: 10 }}>
                <Trash size={20} color={T.ink2} />
              </Pressable>
            </Card>
          ))}
          <Button label="A variety of a plant we have" onPress={() => setMode('variety')} />
          <Button kind="quiet" label="A new plant" onPress={() => setMode('new')} />
          <View style={{ opacity: 0.5 }} accessibilityState={{ disabled: true }}>
            <Button kind="quiet" label="Suggest this to PlantKeeper (coming later)" onPress={() => undefined} disabled />
          </View>
        </>
      )}
      {mode === 'variety' && <VarietyForm catalogue={props.catalogue} taken={taken} onDirty={() => setDirty(true)} onDone={done} />}
      {mode === 'new' && <NewForm catalogue={props.catalogue} taken={taken} onDirty={() => setDirty(true)} onDone={done} />}
    </Page>
  );
}

function VarietyForm({ catalogue, taken, onDirty, onDone }: { catalogue: PlantRecord[]; taken: string[]; onDirty: () => void; onDone: (r: PlantRecord) => void }) {
  const [parent, setParent] = useState<PlantRecord | null>(null);
  const [name, setName] = useState('');
  const [days, setDays] = useState('');
  const [q, setQ] = useState('');
  const list = catalogue.filter(r => r.identity.names.au.toLowerCase().includes(q.toLowerCase())).slice(0, 12);
  return (
    <>
      <Card>
        <Label>Which plant is it a variety of?</Label>
        <Field value={q} onChange={v => { setQ(v); onDirty(); }} placeholder="Search, e.g. tomato" label="Search plants" />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {list.map(r => <Chip key={r.id} label={r.identity.names.au} on={parent?.id === r.id} onPress={() => { setParent(r); onDirty(); }} />)}
        </View>
      </Card>
      {parent && (
        <Card>
          <Label>Its name</Label>
          <Field value={name} onChange={v => { setName(v); onDirty(); }} placeholder={`e.g. Black Krim ${parent.identity.names.au.toLowerCase()}`} label="Variety name" />
          <Label>Days to first harvest (optional)</Label>
          <Field value={days} onChange={v => { setDays(v.replace(/\D/g, '')); onDirty(); }} placeholder={`${parent.harvest.daysToFirstPick} (${parent.identity.names.au})`} label="Days to first harvest" numeric />
          <Text style={text.small}>Everything else comes from {parent.identity.names.au}: timing, care, spacing and safety.</Text>
          <Button label="Add it" disabled={!name.trim()} onPress={() => onDone(makeVariety(parent, { name, daysToFirstPick: days ? Number(days) : undefined }, taken))} />
        </Card>
      )}
    </>
  );
}

const KINDS: Kind[] = ['vegetable', 'herb', 'fruit', 'fruit tree', 'flower', 'bush food'];
const METHODS: StartMethodId[] = ['direct seed', 'punnet seed', 'seedling', 'cutting', 'tuber', 'bulb', 'crown', 'grafted tree'];

function NewForm({ catalogue, taken, onDirty, onDone }: { catalogue: PlantRecord[]; taken: string[]; onDirty: () => void; onDone: (r: PlantRecord) => void }) {
  const [name, setName] = useState('');
  const [latin, setLatin] = useState<AlaName | null>(null);
  const [found, setFound] = useState<AlaName[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState('');
  const [kind, setKind] = useState<Kind>('vegetable');
  const [cycle, setCycle] = useState<'annual' | 'biennial' | 'perennial'>('annual');
  const [method, setMethod] = useState<StartMethodId>('seedling');
  const [sameAs, setSameAs] = useState<PlantRecord | null>(null);
  const [spacing, setSpacing] = useState('30');
  const [height, setHeight] = useState('50');
  const [sun, setSun] = useState<'full' | 'part' | 'shade-tolerant'>('full');
  const [water, setWater] = useState<'low' | 'medium' | 'high'>('medium');
  const abort = useRef<AbortController | null>(null);
  useEffect(() => () => abort.current?.abort(), []);
  const touch = <V,>(f: (v: V) => void) => (v: V) => { f(v); onDirty(); };

  const search = async () => {
    abort.current?.abort();
    abort.current = new AbortController();
    setSearching(true); setError('');
    try { setFound(await searchAlaNames(name, abort.current.signal)); }
    catch { setError('Couldn\'t reach the Atlas of Living Australia. You can carry on without it.'); }
    finally { setSearching(false); }
  };
  const ok = name.trim() && Number(spacing) > 0 && Number(height) > 0;
  return (
    <>
      <Card>
        <Label>Name</Label>
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <View style={{ flex: 1 }}><Field value={name} onChange={touch(setName)} placeholder="e.g. Okra" label="Plant name" /></View>
          <Pressable onPress={search} disabled={name.trim().length < 3 || searching} accessibilityRole="button" accessibilityLabel="Search the Atlas of Living Australia"
            style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, borderRadius: 999, backgroundColor: T.fill }}>
            <MagnifyingGlass size={18} color={T.ink} /><Text style={text.label}>{searching ? 'Searching…' : 'Search'}</Text>
          </Pressable>
        </View>
        <Text style={text.small}>Search looks the name up at the Atlas of Living Australia (only the name is sent). Optional.</Text>
        {error ? <Text style={[text.small, { color: T.red }]}>{error}</Text> : null}
        {found && !found.length && <Text style={text.small}>No plants found by that name. Carry on with your own name.</Text>}
        {found?.map(f => (
          <Choice key={f.scientificName} label={`${f.scientificName}${f.commonName ? ` (${f.commonName})` : ''}`} hint={f.family} on={latin?.scientificName === f.scientificName}
            onPress={() => { setLatin(latin?.scientificName === f.scientificName ? null : f); onDirty(); }} />
        ))}
        {latin?.url ? <Text style={[text.small, { color: T.green, textDecorationLine: 'underline' }]} accessibilityRole="link" onPress={() => Linking.openURL(latin.url!)}>Is it native? See it on the Atlas of Living Australia</Text> : null}
      </Card>
      <Card>
        <Label>What kind of plant?</Label>
        <Chips values={KINDS} value={kind} set={touch(setKind)} />
        <Label>Life cycle</Label>
        <Chips values={['annual', 'biennial', 'perennial'] as const} value={cycle} set={touch(setCycle)} />
        <Label>How you'll start it</Label>
        <Chips values={METHODS} value={method} set={touch(setMethod)} />
        <Label>When to plant: the same as…</Label>
        <Text style={text.small}>We work dates out from your postcode's climate, so pick a plant with similar timing, or leave it to the defaults for a {kind}.</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <Chip label="Defaults" on={!sameAs} onPress={() => touch(setSameAs)(null)} />
          {catalogue.filter(r => r.identity.kind === kind).map(r => <Chip key={r.id} label={r.identity.names.au} on={sameAs?.id === r.id} onPress={() => touch(setSameAs)(r)} />)}
        </View>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ flex: 1 }}><Label>Spacing (cm)</Label><Field value={spacing} onChange={v => touch(setSpacing)(v.replace(/\D/g, ''))} label="Spacing in centimetres" numeric /></View>
          <View style={{ flex: 1 }}><Label>Height (cm)</Label><Field value={height} onChange={v => touch(setHeight)(v.replace(/\D/g, ''))} label="Height in centimetres" numeric /></View>
        </View>
        <Label>Sun</Label>
        <Chips values={['full', 'part', 'shade-tolerant'] as const} value={sun} set={touch(setSun)} />
        <Label>Water</Label>
        <Chips values={['low', 'medium', 'high'] as const} value={water} set={touch(setWater)} />
        <Text style={text.small}>We'll estimate the rest ({ESTIMATED_FIELDS.join(', ')}) and mark it "estimated".</Text>
        <Button label="Add it" disabled={!ok} onPress={() => onDone(makeNewPlant({
          name, latin: latin?.scientificName, family: latin?.family, kind, cycle, method, sameAs,
          spacingCm: Number(spacing), heightCm: Number(height), sun, water,
        }, taken))} />
      </Card>
    </>
  );
}

function Chips<V extends string>({ values, value, set }: { values: readonly V[]; value: V; set: (v: V) => void }) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{values.map(v => <Chip key={v} label={v[0].toUpperCase() + v.slice(1)} on={value === v} onPress={() => set(v)} />)}</View>;
}

function Field({ value, onChange, placeholder, label, numeric }: { value: string; onChange: (v: string) => void; placeholder?: string; label: string; numeric?: boolean }) {
  return (
    <TextInput value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor={T.placeholder} accessibilityLabel={label} inputMode={numeric ? 'numeric' : 'text'}
      style={{ minHeight: 48, borderRadius: 14, backgroundColor: T.tile, paddingHorizontal: 14, fontFamily: F.sans, fontSize: 16, lineHeight: 22, color: T.ink, outlineStyle: 'none' } as object} />
  );
}
