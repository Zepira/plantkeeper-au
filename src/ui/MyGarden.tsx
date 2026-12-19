import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { CaretRight, MapTrifold, Plus } from 'phosphor-react-native';

import type { CareTask } from '../domain/care';
import type { MyPlace } from '../domain/myPlants';
import { Button, Card, Page } from './kit';
import { F, T, text } from './theme';

/*
 * My garden (ADR 0017, G5): every plant they have, by place, food or not, with what's next for each. A plant needn't
 * be on the map. The phone's Garden tab opens here; the map is one tap away (drawing is a big-screen job, UX-PLAN §4).
 */

const month = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString('en-AU', { month: 'long' });
const VERB: Partial<Record<CareTask['kind'], string>> = { 'take cuttings': 'Take cuttings', 'cut back': 'Cut back', 'stake or trellis': 'Stake', 'protect from frost': 'Protect from frost', 'protect from heat': 'Protect from heat', 'check for pests': 'Check for pests', 'pinch out': 'Pinch out', 'tie in': 'Tie in', 'pull out': 'Pull out' };
export const kindWord = (k: CareTask['kind']) => VERB[k] ?? `${k[0].toUpperCase()}${k.slice(1)}`;

export function nextWords(next: CareTask | null, today: string): string | undefined {
  if (!next) return undefined;
  const soon = next.date <= today || next.date.slice(0, 7) === today.slice(0, 7);
  return `${kindWord(next.kind)} ${soon ? 'now' : `in ${month(next.date)}`}`;
}

export function MyGarden(props: {
  gardenName: string; places: MyPlace[]; today: string;
  onOpen: (plantingId: string) => void; onAdd: () => void; onMap?: () => void;
}) {
  const count = props.places.reduce((n, p) => n + p.plants.length, 0);
  return (
    <Page title="My garden" right={props.onMap ? (
      <Pressable onPress={props.onMap} accessibilityRole="button" accessibilityLabel="Open the map"
        style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 12, borderRadius: 999, backgroundColor: T.fill }}>
        <MapTrifold size={18} color={T.ink} />
        <Text style={{ fontFamily: F.semi, fontSize: 15, lineHeight: 20, color: T.ink }}>Map</Text>
      </Pressable>
    ) : undefined}
      footer={<Button label="Add a plant" onPress={props.onAdd} icon={<Plus size={18} color={T.white} weight="bold" />} />}>
      <Text style={text.muted}>{count ? `${count} ${count === 1 ? 'plant' : 'plants'} in ${props.gardenName}.` : `Nothing in ${props.gardenName} yet.`}</Text>
      {!count && (
        <Card>
          <Text style={text.h2}>Add the plants you have</Text>
          <Text style={text.body}>Carnations by the door, a hydrangea in a pot, lilies in the front bed: add them and see when to deadhead, cut back, prune and take cuttings where you live. No map needed.</Text>
        </Card>
      )}
      {props.places.map(place => (
        <Card key={place.where.id} style={{ padding: 0, gap: 0, overflow: 'hidden' }}>
          <View style={{ paddingHorizontal: 22, paddingTop: 18, paddingBottom: 8 }}>
            <Text style={text.h2}>{place.where.name}</Text>
            <Text style={text.small}>{place.where.drawn ? 'On your map' : place.where.pots ? 'In pots' : 'A place in your garden'}</Text>
          </View>
          {place.plants.map((p, i) => {
            const next = nextWords(p.next, props.today);
            const count = p.planting.count > 1 ? ` · ${p.planting.count} plants` : '';
            return (
              <Pressable key={p.planting.id} onPress={() => props.onOpen(p.planting.id)} accessibilityRole="button"
                accessibilityLabel={`${p.name}${next ? `, ${next}` : ''}`}
                style={state => ({ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 64, paddingHorizontal: 22, paddingVertical: 10,
                  borderTopWidth: i === 0 ? 0 : 1, borderColor: T.hair, backgroundColor: (state as { hovered?: boolean }).hovered ? T.rowActive : T.card })}>
                <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: p.record.identity.colour }} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={text.row}>{p.name}</Text>
                  <Text style={text.small}>{p.age}{count}{p.general ? ' · General care' : ''}</Text>
                  {next && <Text style={{ fontFamily: F.medium, fontSize: 14, lineHeight: 20, color: next.endsWith('now') ? T.green : T.ink2 }}>{next}</Text>}
                </View>
                <CaretRight size={16} color={T.ink2} />
              </Pressable>
            );
          })}
        </Card>
      ))}
    </Page>
  );
}
