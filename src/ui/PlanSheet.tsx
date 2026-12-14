import React, { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { ArrowClockwise, ArrowCounterClockwise, ImageSquare, Lock, LockOpen, Ruler, Trash, X } from 'phosphor-react-native';

import type { PlanImage } from '../domain/gardenMap';
import { NORTH_STEP_DEG, OPACITIES, lengthWords } from '../domain/planImage';
import { Button, Chip, Label } from './kit';
import { F, T, card, chip, round, text } from './theme';

/*
 * Under the map: find the plot on an aerial photo (FindPlot, ADR 0012), and trace a plan (ADR 0011): a picture of
 * the plot under the garden map. Add one, then line it up: drag it, size it from
 * a corner, turn it, and set its true size by marking a length you know. Make it more or less see-through, lock it so
 * it can't be nudged while drawing beds over it, and turn the north arrow to match the plan.
 */
export interface ScaleStep { marks: number; markedCm?: number }

export function PlanSheet(props: {
  plan?: PlanImage; northDeg: number; canPick: boolean; busy: boolean; error?: string; scale: ScaleStep | null;
  onAdd: () => void; onRemove: () => void; onChange: (p: PlanImage) => void;
  onStartScale: () => void; onCancelScale: () => void; onSetScale: (realCm: number) => void;
  onNorth: (deg: number) => void; onClose: () => void;
  /** Find my plot (the aerial photo), shown first. */
  top?: React.ReactNode;
}) {
  const { plan, scale } = props;
  // The north arrow is drawn turned by -northDeg: turning it clockwise lowers northDeg.
  const arrow = -props.northDeg;
  return (
    <View style={[card, { padding: 18, gap: 10, flexShrink: 1 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Text style={[text.h2, { flex: 1 }]} numberOfLines={1}>Under the map</Text>
        <Pressable onPress={props.onClose} accessibilityRole="button" accessibilityLabel="Close" style={round}><X size={18} color={T.ink} /></Pressable>
      </View>
      <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={{ gap: 10 }}>
        {props.top}
        {!!props.top && <View style={{ height: 1, backgroundColor: T.hair, marginVertical: 4 }} />}
        <Label>Picture of a plan</Label>
        {!plan && (
          <>
            <Text style={text.body}>
              Lay a picture of your yard under the map and draw your beds over it: a site plan from the council or builder, a sketch with a few
              measurements, or a screenshot of a satellite map.
            </Text>
            {props.canPick
              ? <Button label={props.busy ? 'Adding the picture…' : 'Add a picture'} onPress={props.onAdd} disabled={props.busy} icon={props.busy ? <ActivityIndicator color={T.white} /> : <ImageSquare size={20} color={T.white} />} />
              : <Text style={text.small}>Adding a picture works in the web app for now. Open PlantKeeper in a browser on your computer or tablet.</Text>}
          </>
        )}
        {!!props.error && <Text style={[text.small, { color: T.red }]} accessibilityLiveRegion="polite">{props.error}</Text>}

        {plan && scale && <Scale step={scale} onSet={props.onSetScale} onCancel={props.onCancelScale} />}

        {plan && !scale && (
          <>
            <Text style={text.small}>
              {plan.locked
                ? 'Locked in place, so it won’t move while you draw over it.'
                : 'Drag the picture to move it, a corner to size it, and the round handle to turn it. Then set the scale.'}
            </Text>
            <Pressable onPress={props.onStartScale} accessibilityRole="button" style={[chip, { height: 44, paddingHorizontal: 16, alignSelf: 'flex-start', backgroundColor: T.goSoft }]}>
              <Ruler size={18} color={T.green} /><Text style={{ fontFamily: F.semi, fontSize: 15, lineHeight: 20, color: T.green }}>Set the scale</Text>
            </Pressable>
            <Text style={text.small}>About {lengthWords(plan.widthCm)} across as it is now.</Text>

            <Label>How see-through</Label>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {OPACITIES.map(o => (
                <Chip key={o} label={o === 1 ? 'Solid' : `${Math.round(o * 100)}%`} on={Math.abs(plan.opacity - o) < 0.01} onPress={() => props.onChange({ ...plan, opacity: o })} />
              ))}
            </View>

            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
              <Pressable onPress={() => props.onChange({ ...plan, locked: !plan.locked })} accessibilityRole="switch" accessibilityState={{ checked: plan.locked }}
                style={[chip, { height: 44, paddingHorizontal: 14, backgroundColor: plan.locked ? T.goSoft : T.tile }]}>
                {plan.locked ? <Lock size={18} color={T.green} /> : <LockOpen size={18} color={T.ink} />}
                <Text style={{ fontFamily: F.semi, fontSize: 14, lineHeight: 18, color: plan.locked ? T.green : T.ink }}>{plan.locked ? 'Locked' : 'Lock in place'}</Text>
              </Pressable>
              {props.canPick && (
                <Pressable onPress={props.onAdd} disabled={props.busy} accessibilityRole="button" style={[chip, { height: 44, paddingHorizontal: 14 }]}>
                  <ImageSquare size={18} color={T.ink} /><Text style={{ fontFamily: F.semi, fontSize: 14, lineHeight: 18, color: T.ink }}>{props.busy ? 'Adding…' : 'Use another picture'}</Text>
                </Pressable>
              )}
              <Pressable onPress={props.onRemove} accessibilityRole="button" style={[chip, { height: 44, paddingHorizontal: 14 }]}>
                <Trash size={18} color={T.red} /><Text style={{ fontFamily: F.semi, fontSize: 14, lineHeight: 18, color: T.red }}>Remove</Text>
              </Pressable>
            </View>
          </>
        )}

        {!scale && (
          <>
            <Label>North</Label>
            <Text style={text.small}>
              Turn the arrow on the map to point north{plan ? ', as it does on your plan' : ''}. Sun and shade are worked out from it.
              {arrow ? ` Turned ${Math.abs(arrow)}° ${arrow > 0 ? 'clockwise' : 'anticlockwise'}.` : ' North is straight up now.'}
            </Text>
            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
              <Pressable onPress={() => props.onNorth(props.northDeg + NORTH_STEP_DEG)} accessibilityRole="button" accessibilityLabel={`Turn the north arrow ${NORTH_STEP_DEG}° anticlockwise`} style={round}><ArrowCounterClockwise size={18} color={T.ink} /></Pressable>
              <Pressable onPress={() => props.onNorth(props.northDeg - NORTH_STEP_DEG)} accessibilityRole="button" accessibilityLabel={`Turn the north arrow ${NORTH_STEP_DEG}° clockwise`} style={round}><ArrowClockwise size={18} color={T.ink} /></Pressable>
              {!!arrow && (
                <Pressable onPress={() => props.onNorth(0)} accessibilityRole="button" style={[chip, { height: 44, paddingHorizontal: 14 }]}>
                  <Text style={{ fontFamily: F.semi, fontSize: 14, lineHeight: 18, color: T.ink }}>North up</Text>
                </Pressable>
              )}
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

/** Setting the scale: mark both ends of a length you know on the map, then say how long it really is. */
function Scale({ step, onSet, onCancel }: { step: ScaleStep; onSet: (realCm: number) => void; onCancel: () => void }) {
  const [metres, setMetres] = useState('');
  const n = Number(metres.replace(',', '.'));
  const ok = step.marks === 2 && Number.isFinite(n) && n > 0;
  return (
    <View style={{ gap: 10, backgroundColor: T.tile, borderRadius: 14, padding: 12 }}>
      <Text style={text.strong}>Set the scale</Text>
      <Text style={text.body} accessibilityLiveRegion="polite">
        {step.marks === 0 && 'Tap one end of a length you know on the plan: a wall of the house, a fence, or a line with a measurement written on it.'}
        {step.marks === 1 && 'Now tap the other end.'}
        {step.marks === 2 && `How long is that really? On the map it’s about ${lengthWords(step.markedCm ?? 0)} now.`}
      </Text>
      {step.marks === 2 && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <TextInput value={metres} onChangeText={t => setMetres(t.replace(/[^0-9.,]/g, ''))} onSubmitEditing={() => ok && onSet(n * 100)} inputMode="decimal" autoFocus
            accessibilityLabel="Real length in metres" placeholder="12.5" placeholderTextColor={T.placeholder}
            style={{ width: 110, minHeight: 44, borderRadius: 12, backgroundColor: T.card, paddingHorizontal: 12, fontFamily: F.semi, fontSize: 16, lineHeight: 22, color: T.ink, outlineStyle: 'none' } as object} />
          <Text style={text.body}>metres</Text>
        </View>
      )}
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {step.marks === 2 && <Button label="Set the scale" onPress={() => onSet(n * 100)} disabled={!ok} />}
        <Button label="Cancel" kind="quiet" onPress={onCancel} />
      </View>
    </View>
  );
}
