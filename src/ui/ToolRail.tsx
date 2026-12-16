import React from 'react';
import { Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { ImageSquare, Ruler, Sun } from 'phosphor-react-native';

import { AREA_KINDS, type AreaKind, CONTEXT_KINDS, KIND_WORD, type Snaps } from '../domain/gardenMap';
import { Label } from './kit';
import { F, T, text } from './theme';

/*
 * The garden tools down the left of the map (wide screens): what you can add, each as a drawing tool (drag it out, or
 * the pen for odd shapes), the ruler, what's under the map (aerial photo, a plan, north) and the snapping switches.
 */
export const RAIL_W = 220;

export function ToolRail(props: {
  drawing: AreaKind | null; onDraw: (k: AreaKind) => void;
  ruling: boolean; onRuler: () => void; under: boolean; onUnder: () => void;
  snaps: Snaps; setSnaps: (s: Snaps) => void;
  /** Where beds would do best: the sun map over the plot. */
  sun?: boolean; onSun?: () => void;
}) {
  const kind = (k: AreaKind) => {
    const on = props.drawing === k;
    return (
      <Pressable key={k} onPress={() => props.onDraw(k)} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`Draw ${KIND_WORD[k].toLowerCase()}`}
        style={{ width: '48%', minHeight: 40, justifyContent: 'center', paddingHorizontal: 8, borderRadius: 10, borderWidth: 1, borderColor: on ? T.green : T.hair, backgroundColor: on ? T.goSoft : T.card }}>
        <Text style={{ fontFamily: on ? F.semi : F.medium, fontSize: 13, lineHeight: 16, color: on ? T.green : T.ink }}>{KIND_WORD[k]}</Text>
      </Pressable>
    );
  };
  const toggle = (label: string, on: boolean, onPress: () => void, icon: React.ReactNode) => (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: on }}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, paddingHorizontal: 10, borderRadius: 10, borderWidth: 1, borderColor: on ? T.green : T.hair, backgroundColor: on ? T.goSoft : T.card }}>
      {icon}<Text style={{ fontFamily: on ? F.semi : F.medium, fontSize: 14, lineHeight: 18, color: on ? T.green : T.ink }}>{label}</Text>
    </Pressable>
  );
  return (
    <View style={{ width: RAIL_W, borderRightWidth: 1, borderColor: T.hair, backgroundColor: T.paper }}>
      <ScrollView contentContainerStyle={{ padding: 12, gap: 8 }}>
        <Label>Somewhere to grow</Label>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>{[...AREA_KINDS, 'pot garden' as const].map(kind)}</View>
        <Label>Around the garden</Label>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>{CONTEXT_KINDS.filter(k => k !== 'pot garden').map(kind)}</View>
        <Text style={text.small}>A pot garden is a space for pots (a balcony, a step, paving): Fill my garden adds the pots. Pick one, then drag it out on the map. Beds, plots, the house, sheds, paths and fences can also be drawn corner by corner with the pen.</Text>
        <Label>Tools</Label>
        {toggle('Ruler', props.ruling, props.onRuler, <Ruler size={18} color={props.ruling ? T.green : T.ink} />)}
        {toggle('Under the map', props.under, props.onUnder, <ImageSquare size={18} color={props.under ? T.green : T.ink} />)}
        <Text style={text.small}>Aerial photo, a picture of a plan, and north.</Text>
        {props.onSun && toggle('Sun map', !!props.sun, props.onSun, <Sun size={18} color={props.sun ? T.green : T.ink} />)}
        {props.onSun && <Text style={text.small}>Where the sun falls, and where a new bed would do best.</Text>}
        <Label>Snapping</Label>
        <Switch label="To the 10 cm grid" on={props.snaps.grid} onPress={() => props.setSnaps({ ...props.snaps, grid: !props.snaps.grid })} />
        <Switch label="To other shapes" on={props.snaps.edges} onPress={() => props.setSnaps({ ...props.snaps, edges: !props.snaps.edges })} />
        <Switch label="Pen sides square" on={props.snaps.square} onPress={() => props.setSnaps({ ...props.snaps, square: !props.snaps.square })} />
        {Platform.OS === 'web' && <Text style={text.small}>Hold Ctrl to place one thing freely.</Text>}
      </ScrollView>
    </View>
  );
}

function Switch({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="switch" accessibilityState={{ checked: on }} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 40 }}>
      <View style={{ width: 36, height: 22, borderRadius: 999, backgroundColor: on ? T.green : T.hair2, justifyContent: 'center', paddingHorizontal: 3, alignItems: on ? 'flex-end' : 'flex-start' }}>
        <View style={{ width: 16, height: 16, borderRadius: 999, backgroundColor: T.white }} />
      </View>
      <Text style={[text.small, { flex: 1, color: T.ink }]}>{label}</Text>
    </Pressable>
  );
}
