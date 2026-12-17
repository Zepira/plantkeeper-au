import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';

import { growsAsPatch } from '../domain/plantings';
import type { PlantRecord } from '../domain/schema';
import { PlantGlyph, hasArt } from './icons';
import { F, T, chip } from './theme';

/*
 * The tray of plants to put in (the bed editor, and Plant your beds on the garden map): tap one to pick it up, then
 * tap where it goes; or drag it out. Each shows how many are in so far out of how many the plan wants.
 */

export interface TrayEntry { r: PlantRecord; placed: number; wanted: number }

const colourOf = (r: PlantRecord) => r.identity.colour ?? T.plantFallback;

export function Tray(props: {
  items: TrayEntry[]; placing: string | null;
  onTap: (id: string) => void; onChoose: () => void;
  onDragStart: () => void; onDragMove: (id: string, x: number, y: number) => void; onDrop: (id: string, x: number, y: number) => void;
  /** Where the tap goes, for screen readers ("the bed", "a bed on the map"). */
  target?: string;
  /** Extra buttons at the start of the row (Fill my beds). */
  lead?: React.ReactNode;
  /** Wrap onto several lines (a side panel) instead of scrolling sideways. */
  wrap?: boolean;
}) {
  return (
    <Box wrap={!!props.wrap}>
      {props.lead}
      {props.items.map(it => (
        <TrayItem key={it.r.id} entry={it} on={props.placing === it.r.id} target={props.target ?? 'the bed'}
          onTap={props.onTap} onDragStart={props.onDragStart} onDragMove={props.onDragMove} onDrop={props.onDrop} />
      ))}
      <Pressable onPress={props.onChoose} accessibilityRole="button" style={[chip, { height: 48, paddingHorizontal: 14, backgroundColor: T.card }]}>
        <Text style={{ fontFamily: F.medium, fontSize: 14, lineHeight: 18, color: T.green }}>{props.items.length ? 'Choose plants' : 'Choose plants to grow'}</Text>
      </Pressable>
    </Box>
  );
}

function Box({ wrap, children }: { wrap: boolean; children: React.ReactNode }) {
  return wrap
    ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 12, paddingBottom: 8, marginTop: 8 }} accessibilityLabel="Plants to put in">{children}</View>
    : <ScrollView horizontal style={{ flexGrow: 0, marginTop: 8 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 12, paddingBottom: 8 }} accessibilityLabel="Plants to put in">{children}</ScrollView>;
}

function TrayItem({ entry, on, target, onTap, onDragStart, onDragMove, onDrop }: {
  entry: TrayEntry; on: boolean; target: string; onTap: (id: string) => void;
  onDragStart: () => void; onDragMove: (id: string, x: number, y: number) => void; onDrop: (id: string, x: number, y: number) => void;
}) {
  const { r, placed, wanted } = entry;
  const colour = colourOf(r);
  const drag = usePanGesture({
    runOnJS: true,
    disableReanimated: true,
    minDistance: 8,
    onActivate: onDragStart,
    onUpdate: e => onDragMove(r.id, e.absoluteX, e.absoluteY),
    onDeactivate: e => onDrop(r.id, e.absoluteX, e.absoluteY),
  });
  const unit = growsAsPatch(r) ? ' patches' : '';
  const done = placed >= wanted;
  return (
    // A plain View for the gesture: gesture-handler on the web doesn't capture the pointer on role="button" elements,
    // and a drag out of the tray needs the capture.
    <GestureDetector gesture={drag}>
      <View collapsable={false}>
      <Pressable onPress={() => onTap(r.id)} accessibilityRole="button" accessibilityState={{ selected: on }}
        accessibilityLabel={`${r.identity.names.au}: ${placed} of ${wanted}${unit} in. Tap, then tap ${target} to put it in.`}
        style={[chip, { height: 48, paddingHorizontal: 12, backgroundColor: on ? T.green : T.card, borderWidth: 1, borderColor: on ? T.green : T.hair, opacity: done && !on ? 0.6 : 1 }]}>
        <View style={{ width: 28, height: 28, borderRadius: 8, backgroundColor: hasArt(r.id, r.identity.variantOf) ? 'transparent' : `${colour}22`, alignItems: 'center', justifyContent: 'center' }}><PlantGlyph id={r.id} variantOf={r.identity.variantOf} size={hasArt(r.id, r.identity.variantOf) ? 26 : 16} color={colour} /></View>
        <Text style={{ fontFamily: F.semi, fontSize: 14, lineHeight: 18, color: on ? T.white : T.ink }}>{r.identity.names.au}</Text>
        <Text style={{ fontFamily: F.sans, fontSize: 13, lineHeight: 18, color: on ? T.white : T.ink2 }}>{placed}/{wanted}</Text>
      </Pressable>
      </View>
    </GestureDetector>
  );
}
