import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Minus, Plus } from 'phosphor-react-native';

import type { ISODate } from '../domain/dates';
import type { Area } from '../domain/gardenMap';
import { type Planting, inGround } from '../domain/plantings';
import { POT_SIZES, potsIn, type ZoneSummary } from '../domain/pots';
import type { PlantRecord } from '../domain/schema';
import type { Climate } from '../domain/types';
import { PlantGlyph } from './icons';
import { Button, Chip } from './kit';
import { F, T, chip, round, text } from './theme';

/*
 * Pot gardens (U3): the panel for a pot garden (how many pots, how many planted, room for more; add pots by count and
 * size; its pots listed by plant or by size) and the extras for one pot (a size up or down, empty it).
 */
const growingIn = (pot: Area, plantings: Planting[], records: Record<string, PlantRecord>, climate: Climate, day: ISODate) =>
  plantings.filter(p => p.areaId === pot.id && records[p.plantId] && inGround(p, records[p.plantId], climate).to > day);

export function PotGardenPanel(props: {
  zone: Area; areas: Area[]; summary: ZoneSummary; plantings: Planting[]; records: Record<string, PlantRecord>; climate: Climate; day: ISODate;
  onAddPots: (count: number, diameterCm: number) => number; onSelect: (id: string) => void;
}) {
  const { summary: s, records } = props;
  const [count, setCount] = useState(4);
  const [size, setSize] = useState<number>(30);
  const [by, setBy] = useState<'plant' | 'size'>('plant');
  const [note, setNote] = useState<string | null>(null);
  const pots = potsIn(props.zone, props.areas);
  const rows = pots.map(p => ({ pot: p, plants: growingIn(p, props.plantings, records, props.climate, props.day).map(q => q.plantId) }));
  const groups = new Map<string, { label: string; pots: Area[]; plantId?: string }>();
  for (const r of rows) {
    const key = by === 'size' ? `s${String(r.pot.diameterCm).padStart(3, '0')}` : r.plants[0] ?? '~empty';
    const label = by === 'size' ? `${r.pot.diameterCm} cm` : r.plants[0] ? records[r.plants[0]]?.identity.names.au ?? r.plants[0] : 'Empty';
    const g = groups.get(key) ?? { label, pots: [], plantId: by === 'plant' ? r.plants[0] : undefined };
    g.pots.push(r.pot);
    groups.set(key, g);
  }
  const sorted = [...groups.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([, g]) => g);
  return (
    <View style={{ gap: 10 }}>
      <Text style={text.body}>
        {s.pots ? `${s.pots} ${s.pots === 1 ? 'pot' : 'pots'}, ${s.planted} planted` : 'No pots yet'}
        {`, room for ${s.room >= 50 ? 'lots' : `${s.room}`} more ${s.roomSize} cm ${s.room === 1 ? 'pot' : 'pots'}.`}
      </Text>
      <View style={{ gap: 8, backgroundColor: T.tile, borderRadius: 14, padding: 12 }}>
        <Text style={text.label}>Add pots</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Pressable onPress={() => setCount(c => Math.max(1, c - 1))} accessibilityRole="button" accessibilityLabel="One fewer" style={[round, { width: 36, height: 36 }]}><Minus size={16} color={T.ink} /></Pressable>
          <Text style={[text.strong, { minWidth: 28, textAlign: 'center' }]}>{count}</Text>
          <Pressable onPress={() => setCount(c => Math.min(30, c + 1))} accessibilityRole="button" accessibilityLabel="One more" style={[round, { width: 36, height: 36 }]}><Plus size={16} color={T.ink} /></Pressable>
          <Text style={text.body}>{count === 1 ? 'pot' : 'pots'}, {size} cm across</Text>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {POT_SIZES.map(d => <Chip key={d} label={`${d} cm`} on={size === d} onPress={() => setSize(d)} />)}
        </View>
        <Button label={`Add ${count} ${count === 1 ? 'pot' : 'pots'}`} onPress={() => {
          const n = props.onAddPots(count, size);
          setNote(n === count ? `Added ${n}. Drag plants onto them, or use Fill my garden.` : n ? `Only room for ${n}.` : 'No room for another pot that size.');
        }} />
        {note && <Text style={text.small}>{note}</Text>}
      </View>
      {pots.length > 0 && (
        <View style={{ gap: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text style={[text.label, { flex: 1 }]}>Its pots</Text>
            {(['plant', 'size'] as const).map(k => (
              <Pressable key={k} onPress={() => setBy(k)} accessibilityRole="radio" accessibilityState={{ selected: by === k }}
                style={[chip, { height: 32, backgroundColor: by === k ? T.green : T.tile }]}>
                <Text style={{ fontFamily: F.semi, fontSize: 13, lineHeight: 18, color: by === k ? T.white : T.ink }}>By {k}</Text>
              </Pressable>
            ))}
          </View>
          {sorted.map(g => (
            <View key={g.label} style={{ gap: 4 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                {g.plantId && <PlantGlyph id={g.plantId} size={18} color={records[g.plantId]?.identity.colour ?? T.green} />}
                <Text style={text.strong}>{g.label}</Text>
                <Text style={text.small}>{g.pots.length} {g.pots.length === 1 ? 'pot' : 'pots'}</Text>
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {g.pots.map(p => {
                  const names = growingIn(p, props.plantings, records, props.climate, props.day).map(q => records[q.plantId]?.identity.names.au ?? q.plantId);
                  const label = by === 'plant' ? `${p.diameterCm} cm` : names[0] ?? 'Empty';
                  return (
                    <Pressable key={p.id} onPress={() => props.onSelect(p.id)} accessibilityRole="button" accessibilityLabel={`Select the ${p.diameterCm} cm pot${names.length ? ` of ${names.join(' and ')}` : ', empty'}`}
                      style={[chip, { height: 32, backgroundColor: T.card, borderWidth: 1, borderColor: T.hair }]}>
                      <Text style={{ fontFamily: F.medium, fontSize: 13, lineHeight: 18, color: T.ink }}>{label}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

export function PotExtras(props: {
  pot: Area; plantings: Planting[]; records: Record<string, PlantRecord>; climate: Climate; day: ISODate;
  onResize: (step: 1 | -1) => void; canUp: boolean; canDown: boolean; onEmpty: () => void;
}) {
  const growing = growingIn(props.pot, props.plantings, props.records, props.climate, props.day);
  return (
    <View style={{ gap: 8, backgroundColor: T.tile, borderRadius: 14, padding: 12 }}>
      <Text style={text.label}>This pot</Text>
      <Text style={text.body}>
        {growing.length ? growing.map(p => props.records[p.plantId]?.identity.names.au ?? p.plantId).join(' and ') : 'Empty. Drag a plant onto it to plant it.'}
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Button kind="quiet" label="A size smaller" disabled={!props.canDown} onPress={() => props.onResize(-1)} />
        <Button kind="quiet" label="A size bigger" disabled={!props.canUp} onPress={() => props.onResize(1)} />
        {growing.length > 0 && <Button kind="quiet" label="Empty it" onPress={props.onEmpty} />}
      </View>
      {growing.length > 0 && <Text style={text.small}>Emptying pulls out what's growing from today and drops anything still to go in. To swap, empty it and drag the new plant on.</Text>}
    </View>
  );
}
