import React, { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import type { Category, Climate, Plant } from '../domain/types';
import { COLOUR, PLANTS, SETS, byId } from '../domain/plants';
import { windows, windowWords } from '../domain/windows';
import { Garden, harms, helps } from '../domain/garden';
import { SANS, T, quiet, quietText, round, text } from './theme';

const TABS: [Category, string][] = [['vegetables', 'Vegetables'], ['herbs', 'Herbs'], ['flowers', 'Flowers']];
const SUN = { full: 'Full sun', partial: 'Part shade' };
const WATER = { low: 'Low water', moderate: 'Moderate water', regular: 'Regular water', high: 'Lots of water' };

export function Picker(props: {
  climate: Climate; garden: Garden; selected: Plant[]; counts: Record<string, number>;
  toggle: (p: Plant) => void; setCount: (id: string, n: number) => void; choose: (ids: string[]) => void;
}) {
  const { climate, garden, selected, counts, toggle, setCount, choose } = props;
  const [tab, setTab] = useState<Category>('vegetables');
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState('');
  const q = query.trim().toLowerCase();
  const list = q ? PLANTS.filter(p => p.name.toLowerCase().includes(q) || p.latin.toLowerCase().includes(q)) : PLANTS.filter(p => p.category === tab);

  const relations = (p: Plant) => {
    const good: [string, string][] = [], bad: [string, string][] = [];
    selected.forEach(s => {
      if (s.id === p.id) return;
      const h = helps(p, s), x = harms(p, s);
      if (x) bad.push([s.name, x.why]); else if (h) good.push([s.name, h.why]);
    });
    return { good, bad };
  };

  return (
    <View style={{ flex: 1 }}>
      <View style={{ paddingHorizontal: 16, paddingTop: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: T.paper, borderRadius: 999, paddingHorizontal: 16, minHeight: 44 }}>
          <TextInput value={query} onChangeText={setQuery} placeholder="Search plants" accessibilityLabel="Search plants"
            style={{ flex: 1, fontFamily: SANS, fontSize: 15, color: T.ink, outlineStyle: 'none' } as any} />
          {!!query && <Pressable onPress={() => setQuery('')}><Text style={text.muted}>Clear</Text></Pressable>}
        </View>
      </View>
      {!selected.length && !q && (
        <View style={{ paddingTop: 14 }}>
          <Text style={[text.muted, { marginHorizontal: 16, marginBottom: 8 }]}>Start with a set</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingHorizontal: 16 }}>
            {SETS.map(([name, ids]) => (
              <Pressable key={name} onPress={() => choose(ids.filter(id => byId(id) && !garden.misfit(byId(id)!)))} style={[quiet, { backgroundColor: T.paper }]}>
                <Text style={quietText}>{name}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}
      {!q && (
        <View style={{ flexDirection: 'row', margin: 16, marginBottom: 6, padding: 2, borderRadius: 12, backgroundColor: T.fill }}>
          {TABS.map(([key, word]) => {
            const n = selected.filter(p => p.category === key).length, on = tab === key;
            return (
              <Pressable key={key} onPress={() => setTab(key)} accessibilityRole="tab" accessibilityState={{ selected: on }}
                style={{ flex: 1, minHeight: 40, borderRadius: 10, backgroundColor: on ? T.card : 'transparent', alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 5 }}>
                <Text style={[text.body, { fontWeight: on ? '600' : '500' }]}>{word}</Text>
                {n > 0 && <View style={{ minWidth: 20, height: 20, paddingHorizontal: 6, borderRadius: 999, backgroundColor: T.green, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontFamily: SANS, color: '#FFF', fontSize: 12, fontWeight: '600' }}>{n}</Text></View>}
              </Pressable>
            );
          })}
        </View>
      )}
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 8, paddingBottom: 24 }}>
        {list.map(p => {
          const active = selected.some(s => s.id === p.id), n = counts[p.id] || 1, shown = open === p.id;
          const wrong = garden.misfit(p), runs = windows(p, climate), suited = runs.length > 0;
          const { good, bad } = relations(p);
          const tag = wrong || !suited ? null : bad.length ? ['Keep apart', T.red, T.redSoft] : good.length ? ['Good match', T.green, T.goSoft] : null;
          const need = garden.unit === 'squares' ? `${p.squares} sq` : garden.kind === 'pots' ? `${p.minPotCm} cm pot` : '';
          return (
            <View key={p.id} style={{ borderRadius: 12, backgroundColor: active ? T.paper : 'transparent', marginBottom: 2 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', paddingRight: 8 }}>
                <Pressable onPress={() => setOpen(shown ? '' : p.id)} accessibilityRole="button" accessibilityState={{ expanded: shown }} style={{ flex: 1, paddingVertical: 10, paddingHorizontal: 12 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <View style={{ width: 10, height: 10, borderRadius: 4, backgroundColor: COLOUR[p.id] }} />
                    <Text style={[text.body, { fontSize: 17, fontWeight: active ? '600' : '500' }]}>{p.name}</Text>
                    <Text style={text.small}>{shown ? '▲' : '▼'}</Text>
                  </View>
                  {wrong ? (
                    <Text style={[text.body, { color: T.red, marginTop: 4, marginLeft: 18 }]}>{wrong}</Text>
                  ) : (
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 4, marginLeft: 18 }}>
                      <Text style={[text.muted, !suited && { color: T.red }]}>{suited ? `Plant ${windowWords(runs)}` : 'Not suited to your climate'}</Text>
                      {!!need && <Text style={text.muted}>· {need}</Text>}
                      {tag && <View style={{ paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, backgroundColor: tag[2] }}><Text style={{ fontFamily: SANS, fontSize: 13, fontWeight: '600', color: tag[1] }}>{tag[0]}</Text></View>}
                    </View>
                  )}
                </Pressable>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  {active && <Pressable onPress={() => (n > 1 ? setCount(p.id, n - 1) : toggle(p))} style={[round, { width: 36, height: 36, backgroundColor: T.card }]} accessibilityLabel={n > 1 ? `One fewer ${p.name}` : `Remove ${p.name}`}><Text style={quietText}>{n > 1 ? '−' : '×'}</Text></Pressable>}
                  {active && <Text style={[text.body, { fontWeight: '600', minWidth: 22, textAlign: 'center' }]}>{n}</Text>}
                  <Pressable onPress={() => (active ? setCount(p.id, n + 1) : toggle(p))} style={[round, active && { width: 36, height: 36, backgroundColor: T.card }]} accessibilityLabel={active ? `One more ${p.name}` : `Add ${p.name}`}><Text style={quietText}>+</Text></Pressable>
                </View>
              </View>
              {shown && (
                <View style={{ paddingLeft: 30, paddingRight: 12, paddingBottom: 14, gap: 8 }}>
                  <Text style={text.muted}><Text style={{ fontStyle: 'italic' }}>{p.latin}</Text>. {p.difficulty === 'easy' ? 'Easy to grow' : 'Takes some care'}.</Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}>
                    <Fact big={`${p.days} days`} small={p.start === 'sow' ? 'Sowing to first pick' : 'Planting to first pick'} />
                    <Fact big={`${p.squares} × 30 cm`} small={p.perSquare ? `${p.perSquare} a square` : 'Squares'} />
                    <Fact big={SUN[p.sun]} small="Sun" />
                    <Fact big={WATER[p.water]} small="Water" />
                  </View>
                  <Text style={text.body}><Text style={{ fontWeight: '600' }}>Where you are: </Text>{suited ? `plant ${windowWords(runs).toLowerCase()}` : 'too hot, too cold, too frosty or too humid here'}.</Text>
                  {bad.map(([name, why]) => <Text key={name} style={text.body}><Text style={{ color: T.red, fontWeight: '600' }}>⊘ Keep apart from {name.toLowerCase()}. </Text>{why}.</Text>)}
                  {good.map(([name, why]) => <Text key={name} style={text.body}><Text style={{ color: T.green, fontWeight: '600' }}>✓ Good next to {name.toLowerCase()}. </Text>{why}.</Text>)}
                  {p.care.map((tip, i) => <Text key={i} style={text.body}>• {tip}</Text>)}
                  {p.temp.humidTender && <Text style={text.small}>Kept out of muggy weather, when it gets fungal disease.</Text>}
                  {!p.verified && <Text style={text.small}>Plant details not yet checked against published Australian sources.</Text>}
                </View>
              )}
            </View>
          );
        })}
        {!list.length && <Text style={[text.muted, { padding: 12 }]}>No plant matches that search.</Text>}
      </ScrollView>
    </View>
  );
}

function Fact({ big, small }: { big: string; small: string }) {
  return (
    <View>
      <Text style={[text.body, { fontWeight: '600' }]}>{big}</Text>
      <Text style={text.small}>{small}</Text>
    </View>
  );
}
