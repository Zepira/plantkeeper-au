import React, { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { CaretDown, CaretUp, Check, MagnifyingGlass, Minus, Plus, Prohibit, Trash, X } from 'phosphor-react-native';
import type { Category, Climate, Plant } from '../domain/types';
import { SETS } from '../domain/plants';
import { windows, windowWords } from '../domain/windows';
import { Garden, harms, helps } from '../domain/garden';
import { PlantTile } from './icons';
import { F, T, chip, text } from './theme';

const TABS: [Category, string][] = [['vegetables', 'Veg'], ['herbs', 'Herbs'], ['fruit', 'Fruit'], ['flowers', 'Flowers']];
const SUN = { full: 'Full sun', partial: 'Part shade' };
const WATER = { low: 'Low', moderate: 'Moderate', regular: 'Regular', high: 'High' };

export function Picker(props: {
  catalogue: Plant[]; climate: Climate; garden: Garden; selected: Plant[]; counts: Record<string, number>;
  toggle: (p: Plant) => void; setCount: (id: string, n: number) => void; choose: (ids: string[]) => void; onOpen?: (id: string) => void;
}) {
  const { catalogue, climate, garden, selected, counts, toggle, setCount, choose, onOpen } = props;
  const [tab, setTab] = useState<Category>('vegetables');
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [open, setOpen] = useState('');
  const q = query.trim().toLowerCase();
  const list = q ? catalogue.filter(p => p.name.toLowerCase().includes(q) || p.latin.toLowerCase().includes(q)) : catalogue.filter(p => p.category === tab);

  const relations = (p: Plant) => {
    const good: [string, string][] = [], bad: [string, string][] = [];
    selected.forEach(s => {
      if (s.id === p.id) return;
      const x = harms(p, s), h = helps(p, s);
      if (x) bad.push([s.name, x.why]); else if (h) good.push([s.name, h.why]);
    });
    return { good, bad };
  };

  return (
    <View style={{ flex: 1 }}>
      {searching && (
        <View style={{ paddingHorizontal: 16, paddingTop: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: T.tile, borderRadius: 999, paddingHorizontal: 16, minHeight: 48 }}>
            <MagnifyingGlass size={18} color={T.ink2} />
            <TextInput autoFocus value={query} onChangeText={setQuery} placeholder="Search plants" placeholderTextColor={T.ink2} accessibilityLabel="Search plants"
              style={{ flex: 1, fontFamily: F.sans, fontSize: 16, color: T.ink, outlineStyle: 'none' } as any} />
          </View>
        </View>
      )}
      {!selected.length && !q && (
        <View style={{ paddingTop: 14 }}>
          <Text style={[text.muted, { marginHorizontal: 20, marginBottom: 8 }]}>Start with a set</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }}>
            {SETS.map(([name, ids]) => (
              <Pressable key={name} onPress={() => choose(ids.filter(id => { const p = catalogue.find(c => c.id === id); return p && !garden.misfit(p); }))} style={[chip, { height: 40, paddingHorizontal: 16 }]}>
                <Text style={{ fontFamily: F.medium, fontSize: 15, color: T.ink }}>{name}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}
      <View style={{ flexDirection: 'row', alignItems: 'center', marginHorizontal: 20, marginTop: 14, borderBottomWidth: 1, borderColor: T.hair }}>
        {!q && TABS.map(([key, word]) => {
          const n = selected.filter(p => p.category === key).length, on = tab === key;
          return (
            <Pressable key={key} onPress={() => setTab(key)} accessibilityRole="tab" accessibilityState={{ selected: on }}
              style={{ paddingVertical: 12, marginRight: 22, borderBottomWidth: 2, borderColor: on ? T.green : 'transparent', marginBottom: -1, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={{ fontFamily: on ? F.semi : F.medium, fontSize: 16, color: on ? T.green : T.ink2 }}>{word}</Text>
              {n > 0 && <View style={{ minWidth: 22, height: 22, paddingHorizontal: 6, borderRadius: 999, backgroundColor: T.green, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontFamily: F.semi, color: T.white, fontSize: 12 }}>{n}</Text></View>}
            </Pressable>
          );
        })}
        {!!q && <Text style={[text.label, { paddingVertical: 12, flex: 1 }]}>{list.length} found</Text>}
        <View style={{ flex: 1 }} />
        <Pressable onPress={() => { setSearching(!searching); setQuery(''); }} accessibilityLabel={searching ? 'Close search' : 'Search plants'} style={{ padding: 10 }}>
          {searching ? <X size={18} color={T.ink2} /> : <MagnifyingGlass size={20} color={T.ink2} />}
        </Pressable>
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" style={{ flex: 1 }} contentContainerStyle={{ padding: 10, paddingBottom: 24 }}>
        {list.map(p => {
          const active = selected.some(s => s.id === p.id), n = counts[p.id] || 1, shown = open === p.id;
          const wrong = garden.misfit(p), runs = windows(p, climate), suited = runs.length > 0;
          const { good, bad } = relations(p);
          const tag = wrong || !suited ? null : bad.length ? ['Keep apart', T.red, T.redSoft] : good.length ? ['Good match', T.green, T.goSoft] : null;
          return (
            <View key={p.id} style={{ borderRadius: 16, backgroundColor: active ? T.rowActive : 'transparent', marginBottom: 4 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', paddingRight: 8 }}>
                <Pressable onPress={() => setOpen(shown ? '' : p.id)} accessibilityRole="button" accessibilityState={{ expanded: shown }} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14, padding: 10 }}>
                  <PlantTile plant={p} size={48} />
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Text style={[text.row, active && { fontFamily: F.semi }]}>{p.name}</Text>
                      {p.own && <Text style={[text.small, { color: T.green }]}>Your plant</Text>}
                      {shown ? <CaretUp size={14} color={T.ink2} /> : <CaretDown size={14} color={T.ink2} />}
                    </View>
                    {wrong ? <Text style={[text.small, { color: T.red, marginTop: 2 }]}>{wrong}</Text> : (
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 2 }}>
                        <Text style={[text.small, { fontSize: 14 }, !suited && { color: T.red }]}>{!suited ? 'Not suited here' : p.difficulty === 'easy' ? 'Easy to grow' : 'Takes some care'}</Text>
                        {tag && <View style={{ paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, backgroundColor: tag[2] }}><Text style={{ fontFamily: F.medium, fontSize: 13, color: tag[1] }}>{tag[0]}</Text></View>}
                      </View>
                    )}
                  </View>
                </Pressable>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  {active && (
                    <Pressable onPress={() => (n > 1 ? setCount(p.id, n - 1) : toggle(p))} style={stepBtn} accessibilityLabel={n > 1 ? `One fewer ${p.name}` : `Remove ${p.name}`}>
                      {n > 1 ? <Minus size={16} color={T.ink} /> : <Trash size={18} color={T.ink} />}
                    </Pressable>
                  )}
                  {active && <Text style={{ fontFamily: F.semi, fontSize: 17, color: T.ink, minWidth: 22, textAlign: 'center' }}>{n}</Text>}
                  <Pressable onPress={() => (active ? setCount(p.id, n + 1) : toggle(p))} style={stepBtn} accessibilityLabel={active ? `One more ${p.name}` : `Add ${p.name}`}>
                    <Plus size={18} color={T.ink} />
                  </Pressable>
                </View>
              </View>
              {shown && (
                <View style={{ paddingLeft: 72, paddingRight: 16, paddingBottom: 16, gap: 10 }}>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 22, borderTopWidth: 1, borderBottomWidth: 1, borderColor: T.hair, paddingVertical: 12 }}>
                    <Fact big={`${p.days} days`} small="First harvest" />
                    <Fact big={`${p.squares} sq`} small="30 cm squares" />
                    <Fact big={SUN[p.sun]} small="Sun" />
                    <Fact big={WATER[p.water]} small="Water" />
                  </View>
                  <Text style={text.body}><Text style={text.strong}>Plant here: </Text>{suited ? windowWords(runs) : 'too hot, too cold, too frosty or too humid here'}.</Text>
                  {bad.map(([name, why]) => <Line key={name} icon={<Prohibit size={18} color={T.red} />} head={`Keep apart from ${name.toLowerCase()}.`} why={why} />)}
                  {good.map(([name, why]) => <Line key={name} icon={<Check size={18} color={T.green} />} head={`Good next to ${name.toLowerCase()}.`} why={why} />)}
                  {p.care.map((tip, i) => <Text key={i} style={[text.body, { color: T.ink2 }]}>•  {tip}</Text>)}
                  {!p.verified && <Text style={[text.small, { color: T.red }]}>Unverified data: a draft, not yet checked against its sources.</Text>}
                  {onOpen && <Text style={[text.label, { color: T.green, textDecorationLine: 'underline' }]} accessibilityRole="link" onPress={() => onOpen(p.id)}>More about {p.name.toLowerCase()}: care, harvest, safety and sources</Text>}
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

const stepBtn = { width: 44, height: 44, borderRadius: 999, borderWidth: 1, borderColor: T.hair2, backgroundColor: T.white, alignItems: 'center' as const, justifyContent: 'center' as const };
const Fact = ({ big, small }: { big: string; small: string }) => (
  <View><Text style={text.strong}>{big}</Text><Text style={text.small}>{small}</Text></View>
);
const Line = ({ icon, head, why }: { icon: React.ReactNode; head: string; why: string }) => (
  <View style={{ flexDirection: 'row', gap: 8 }}>{icon}<Text style={[text.body, { flex: 1 }]}><Text style={text.strong}>{head} </Text>{why}.</Text></View>
);
