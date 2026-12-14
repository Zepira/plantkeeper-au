import React, { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { CaretRight, PencilSimple, Plus, Trash } from 'phosphor-react-native';

import type { Garden } from '../domain/gardenMap';
import { areaSummary } from './GardenMap';
import { Button, Card, Page } from './kit';
import { F, T, round, text } from './theme';

/* Your gardens (M1): open one, add another ("Mum's place"), rename or delete. */
export function GardenList(props: {
  gardens: Garden[]; currentId?: string; onOpen: (id: string) => void; onAdd: (name: string) => void;
  onRename: (id: string, name: string) => void; onDelete: (id: string) => void; onBack: () => void;
  /** Tell me what I need: a garden worked out from the food you want. */
  onNeed?: () => void;
}) {
  const [naming, setNaming] = useState<string | null>(null); // a garden id, or 'new'
  const [name, setName] = useState('');
  const done = () => {
    const n = name.trim().slice(0, 60);
    if (n) { if (naming === 'new') props.onAdd(n); else if (naming) props.onRename(naming, n); }
    setNaming(null); setName('');
  };
  return (
    <Page title="Your gardens" onBack={props.onBack} backLabel="Back to Start here">
      {props.gardens.map(g => (
        <Card key={g.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 18 }}>
          {naming === g.id ? (
            <NameField value={name} setValue={setName} onDone={done} />
          ) : (
            <Pressable onPress={() => props.onOpen(g.id)} accessibilityRole="button" accessibilityLabel={`Open ${g.name}`} style={{ flex: 1, gap: 2 }}>
              <Text style={text.h2}>{g.name}</Text>
              <Text style={text.small}>{g.postcode ? `Postcode ${g.postcode} · ` : ''}{areaSummary(Object.values(g.areas))}</Text>
            </Pressable>
          )}
          {naming !== g.id && (
            <>
              <Pressable onPress={() => { setNaming(g.id); setName(g.name); }} accessibilityRole="button" accessibilityLabel={`Rename ${g.name}`} style={round}><PencilSimple size={18} color={T.ink} /></Pressable>
              {props.gardens.length > 1 && (
                <Pressable onPress={() => { if (globalThis.confirm?.(`Delete ${g.name} and everything drawn in it?`) ?? true) props.onDelete(g.id); }} accessibilityRole="button" accessibilityLabel={`Delete ${g.name}`} style={round}><Trash size={18} color={T.ink2} /></Pressable>
              )}
              <Pressable onPress={() => props.onOpen(g.id)} accessibilityRole="button" accessibilityLabel={`Open ${g.name}`} style={round}><CaretRight size={18} color={T.ink} /></Pressable>
            </>
          )}
        </Card>
      ))}
      {naming === 'new' ? (
        <Card><Text style={text.label}>Name the new garden</Text><NameField value={name} setValue={setName} onDone={done} /></Card>
      ) : (
        <Button kind="quiet" label="Add another garden" icon={<Plus size={18} color={T.ink} />} onPress={() => { setNaming('new'); setName(''); }} />
      )}
      {props.onNeed && <Button kind="quiet" label="Tell me what I need" onPress={props.onNeed} />}
      <Text style={text.small}>A second garden could be the front yard, a balcony, or Mum's place. Each keeps its own map.</Text>
    </Page>
  );
}

function NameField({ value, setValue, onDone }: { value: string; setValue: (v: string) => void; onDone: () => void }) {
  return (
    <View style={{ flex: 1, flexDirection: 'row', gap: 8, alignItems: 'center' }}>
      <TextInput autoFocus value={value} onChangeText={setValue} onSubmitEditing={onDone} placeholder="e.g. Back yard" placeholderTextColor={T.placeholder} accessibilityLabel="Garden name"
        style={{ flex: 1, minHeight: 44, borderRadius: 12, backgroundColor: T.tile, paddingHorizontal: 12, fontFamily: F.sans, fontSize: 16, lineHeight: 22, color: T.ink, outlineStyle: 'none' } as object} />
      <Pressable onPress={onDone} accessibilityRole="button" style={[round, { backgroundColor: T.green, width: 64 }]}><Text style={{ fontFamily: F.semi, fontSize: 15, lineHeight: 20, color: T.white }}>Save</Text></Pressable>
    </View>
  );
}
