import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { ArrowRight, CalendarBlank, Check, MagicWand, MagnifyingGlass, Minus, Plus } from 'phosphor-react-native';

import type { ISODate } from '../domain/dates';
import { lengthWords } from '../domain/planImage';
import type { PlantingState } from '../domain/planner';
import type { PlantRecord } from '../domain/schema';
import type { Ambition } from '../domain/whatYouNeed';
import { Label } from './kit';
import { ART_SCALE, PlantArt, PlantGlyph, hasArt } from './icons';
import { F, T, card, chip, round, text } from './theme';

/*
 * The planner's panel on Grow (ADR 0013), beside the beds for the month shown:
 * - Your plants: wanted, planned and planted, and what's still to place. Drag one onto a bed or pot garden (or tap it,
 *   then tap a bed) to place what's still needed.
 * - Suggested for your family: what the consumption model says to grow, with how many plants. Drag one onto a bed to
 *   add it to your plants and place it, or add it here.
 * - Add another plant from the catalogue.
 * - In the garden this month: each planting, planned or planted; tick it once it's in the ground.
 */
export interface PlannerRow {
  record: PlantRecord; wanted: number; planned: number; planted: number; left: number;
  /** When it can next go in, from the month shown. */
  startsOn: ISODate | null;
}
/** A suggestion: `count` in all, of which `have` are already wanted (0 when it isn't in the plan yet). */
export interface SuggestedRow { record: PlantRecord; count: number; have?: number; kgYear: number | null; why: string }
export interface MonthPlanting {
  id: string; record: PlantRecord; count: number; where: string; plantedOn: ISODate; state: PlantingState;
}
export interface PanelDrag { onStart: () => void; onMove: (id: string, x: number, y: number) => void; onDrop: (id: string, x: number, y: number) => void }

const short = (d: ISODate) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const AMBITIONS: { id: Ambition; label: string }[] = [{ id: 'taste', label: 'A taste' }, { id: 'half', label: 'About half' }, { id: 'most', label: 'As much as we can' }];
const STATE_WORD: Record<PlantingState, string> = { planned: 'Planned', planted: 'Planted', overdue: 'Due: is it in?' };

export function PlannerPanel(props: {
  monthLabel: string; month: ISODate;
  rows: PlannerRow[]; armed: string | null; onArm: (id: string | null) => void; onSetCount: (id: string, n: number) => void;
  suggested: SuggestedRow[] | null; ambition: Ambition; onAmbition: (a: Ambition) => void; onAccept: (id: string, count: number) => void;
  catalogue: PlantRecord[]; onAdd: (id: string) => void;
  inGarden: MonthPlanting[]; onPlanted: (id: string, planted: boolean) => void;
  toPick: PlantRecord[]; inFlower: PlantRecord[];
  /** Fill my garden adds what's still to place; Plan it for me opens the growing summary (ADR 0016). */
  onFill: () => void; onPlanIt?: () => void; toast?: React.ReactNode; drag: PanelDrag;
  /** Plan health: crops grown past what the family eats or keeps, with about how many would do. */
  tooMuch?: { plantId: string; name: string; spareKg: number; have: number; enough: number }[];
  onSetCount2?: (id: string, n: number) => void;
  /** After Fill my garden: what didn't fit, with a new bed sized for it, or a pot garden to draw. */
  shortfall?: { words: string[]; bed: { widthCm: number; lengthCm: number } | null; onAddBed: () => void; onPotGarden: () => void; onDismiss: () => void };
}) {
  const toPlace = props.rows.filter(r => r.left > 0);
  const allIn = props.rows.filter(r => r.left === 0);
  const leftCount = toPlace.reduce((n, r) => n + r.left, 0);
  const overdue = props.inGarden.filter(p => p.state === 'overdue');
  const rest = props.inGarden.filter(p => p.state !== 'overdue');
  return (
    <View style={[card, { padding: 16, gap: 10, flex: 1 }]}>
      <Text style={text.h2} accessibilityRole="header">Plan {props.monthLabel}</Text>
      <Text style={text.small}>
        {props.rows.length
          ? `${leftCount ? `${leftCount} still to place. ` : 'Everything on your list has a spot. '}Drag a plant onto a bed: it goes in on the bed’s grid, as many as you still need. Dropped on a pot garden, each plant gets its own pot.`
          : 'Start with what’s suggested for your family, or add plants below. Then drag them onto your beds.'}
      </Text>
      {props.toast}
      {!!props.tooMuch?.length && (
        <View style={{ gap: 6, backgroundColor: T.amberSoft, borderRadius: 14, padding: 12 }}>
          <Text style={text.strong}>More than you'll eat or keep</Text>
          {props.tooMuch.slice(0, 4).map(t => (
            <View key={t.plantId} style={{ gap: 4 }}>
              <Text style={text.small}>About {Math.round(t.spareKg)} kg more {t.name.toLowerCase()} than you'll eat or keep. Grow {t.enough} instead of {t.have}, or plan to share.</Text>
              {props.onSetCount2 && (
                <Pressable onPress={() => props.onSetCount2!(t.plantId, t.enough)} accessibilityRole="button" style={[chip, { height: 36, paddingHorizontal: 12, alignSelf: 'flex-start', backgroundColor: T.card }]}>
                  <Text style={{ fontFamily: F.semi, fontSize: 13, lineHeight: 18, color: T.ink }}>Plan {t.enough}</Text>
                </Pressable>
              )}
            </View>
          ))}
        </View>
      )}
      {props.shortfall && (
        <View style={{ gap: 8, backgroundColor: T.amberSoft, borderRadius: 14, padding: 12 }} accessibilityLiveRegion="polite">
          <Text style={text.strong}>Not enough room for {props.shortfall.words.join(', ')}.</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {props.shortfall.bed && (
              <Pressable onPress={props.shortfall.onAddBed} accessibilityRole="button" style={[chip, { height: 40, paddingHorizontal: 12, backgroundColor: T.green }]}>
                <Text style={{ fontFamily: F.semi, fontSize: 13, lineHeight: 18, color: T.white }}>Add a {lengthWords(props.shortfall.bed.widthCm)} × {lengthWords(props.shortfall.bed.lengthCm)} bed</Text>
              </Pressable>
            )}
            <Pressable onPress={props.shortfall.onPotGarden} accessibilityRole="button" style={[chip, { height: 40, paddingHorizontal: 12, backgroundColor: T.card }]}>
              <Text style={{ fontFamily: F.semi, fontSize: 13, lineHeight: 18, color: T.ink }}>Draw a pot garden</Text>
            </Pressable>
            <Pressable onPress={props.shortfall.onDismiss} accessibilityRole="button" style={[chip, { height: 40, paddingHorizontal: 12, backgroundColor: 'transparent' }]}>
              <Text style={{ fontFamily: F.medium, fontSize: 13, lineHeight: 18, color: T.ink2 }}>Not now</Text>
            </Pressable>
          </View>
        </View>
      )}
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 6, paddingBottom: 8 }}>
        {(toPlace.length > 0 || props.onPlanIt) && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 4 }}>
            {toPlace.length > 0 && (
              <Pressable onPress={props.onFill} accessibilityRole="button" style={[chip, { height: 44, paddingHorizontal: 14, backgroundColor: T.goSoft }]}>
                <MagicWand size={18} color={T.green} /><Text style={{ fontFamily: F.semi, fontSize: 14, lineHeight: 18, color: T.green }}>Fill my garden</Text>
              </Pressable>
            )}
            {props.onPlanIt && (
              <Pressable onPress={props.onPlanIt} accessibilityRole="button" accessibilityLabel="Plan it for me: see what this garden could give, then plan the whole year"
                style={[chip, { height: 44, paddingHorizontal: 14, backgroundColor: T.green }]}>
                <CalendarBlank size={18} color={T.white} /><Text style={{ fontFamily: F.semi, fontSize: 14, lineHeight: 18, color: T.white }}>Plan it for me</Text>
              </Pressable>
            )}
          </View>
        )}

        {toPlace.length > 0 && <Label>Still to place</Label>}
        {toPlace.map(r => <PlantRow key={r.record.id} r={r} armed={props.armed === r.record.id} onArm={props.onArm} onSetCount={props.onSetCount} drag={props.drag} />)}
        {allIn.length > 0 && <Label>All placed</Label>}
        {allIn.map(r => <PlantRow key={r.record.id} r={r} armed={false} onArm={props.onArm} onSetCount={props.onSetCount} drag={props.drag} />)}

        {props.suggested && (
          <View style={{ gap: 6, marginTop: 8 }}>
            <Label>Suggested for your family</Label>
            <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {AMBITIONS.map(a => {
                const on = props.ambition === a.id;
                return (
                  <Pressable key={a.id} onPress={() => props.onAmbition(a.id)} accessibilityRole="radio" accessibilityState={{ selected: on }}
                    style={[chip, { height: 34, paddingHorizontal: 12, backgroundColor: on ? T.green : T.tile }]}>
                    <Text style={{ fontFamily: F.semi, fontSize: 13, lineHeight: 18, color: on ? T.white : T.ink }}>{a.label}</Text>
                  </Pressable>
                );
              })}
            </View>
            <Text style={text.small}>How much of what your family eats to grow. Amounts come from your household answers and draft yield figures.</Text>
            {props.suggested.length
              ? props.suggested.map(s => <SuggestRow key={s.record.id} s={s} onAccept={props.onAccept} drag={props.drag} />)
              : <Text style={text.small}>Everything suggested is on your list.</Text>}
          </View>
        )}

        <AddPlant catalogue={props.catalogue} have={new Set(props.rows.map(r => r.record.id))} onAdd={props.onAdd} />

        <View style={{ gap: 6, marginTop: 8 }}>
          <Label>In the garden in {props.monthLabel}</Label>
          {!props.inGarden.length && <Text style={text.small}>Nothing in the ground this month yet.</Text>}
          {[...overdue, ...rest].map(p => (
            <View key={p.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, paddingHorizontal: 8, borderRadius: 12, backgroundColor: p.state === 'overdue' ? T.amberSoft : T.tile }}>
              <Glyph record={p.record} size={26} />
              <View style={{ flex: 1 }}>
                <Text style={text.strong} numberOfLines={1}>{p.record.identity.names.au}{p.count > 1 ? ` ×${p.count}` : ''}</Text>
                <Text style={text.small} numberOfLines={1}>{p.where} · {p.state === 'planted' ? 'in' : 'goes in'} {short(p.plantedOn)}</Text>
              </View>
              <Pressable onPress={() => props.onPlanted(p.id, p.state !== 'planted')} accessibilityRole="checkbox" accessibilityState={{ checked: p.state === 'planted' }}
                accessibilityLabel={`${p.record.identity.names.au} in the ${p.where}: ${STATE_WORD[p.state]}. ${p.state === 'planted' ? 'Untick' : 'Tick when it’s in'}`}
                style={[chip, { height: 36, paddingHorizontal: 10, backgroundColor: p.state === 'planted' ? T.goSoft : T.card }]}>
                <View style={{ width: 18, height: 18, borderRadius: 5, borderWidth: 1.5, borderColor: T.green, backgroundColor: p.state === 'planted' ? T.green : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                  {p.state === 'planted' && <Check size={12} color={T.white} weight="bold" />}
                </View>
                <Text style={{ fontFamily: F.semi, fontSize: 13, lineHeight: 18, color: p.state === 'overdue' ? T.amber : T.ink }}>{STATE_WORD[p.state]}</Text>
              </Pressable>
            </View>
          ))}
          {props.toPick.length > 0 && <Text style={text.small}><Text style={text.strong}>To pick: </Text>{props.toPick.map(r => r.identity.names.au).join(', ')}</Text>}
          {props.inFlower.length > 0 && <Text style={text.small}><Text style={text.strong}>In flower: </Text>{props.inFlower.map(r => r.identity.names.au).join(', ')} (flowers bring pollinators)</Text>}
        </View>
      </ScrollView>
    </View>
  );
}

function useDrag(id: string, drag: PanelDrag) {
  return usePanGesture({
    runOnJS: true,
    disableReanimated: true,
    minDistance: 8,
    onActivate: () => drag.onStart(),
    onUpdate: e => drag.onMove(id, e.absoluteX, e.absoluteY),
    onDeactivate: e => drag.onDrop(id, e.absoluteX, e.absoluteY),
  });
}

function PlantRow({ r, armed, onArm, onSetCount, drag }: { r: PlannerRow; armed: boolean; onArm: (id: string | null) => void; onSetCount: (id: string, n: number) => void; drag: PanelDrag }) {
  const name = r.record.identity.names.au;
  const pan = useDrag(r.record.id, drag);
  const pct = r.wanted ? Math.min(1, r.planned / r.wanted) : 0;
  const when = r.left === 0 ? (r.planned ? `${r.planted} of ${r.planned} planted` : 'Not growing this month') : r.startsOn ? `${r.left} to place · from ${short(r.startsOn)}` : `${r.left} to place · not in season here`;
  return (
    // A plain View for the drag (gesture-handler on the web doesn't capture the pointer on role="button" elements).
    <GestureDetector gesture={pan}>
      <View collapsable={false} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 14, padding: 8, backgroundColor: armed ? T.goSoft : T.tile, borderWidth: armed ? 1.5 : 0, borderColor: T.green }}>
        <Pressable onPress={() => onArm(armed ? null : r.record.id)} disabled={r.left === 0} accessibilityRole="button" accessibilityState={{ selected: armed, disabled: r.left === 0 }}
          accessibilityLabel={`${name}: want ${r.wanted}, ${r.planned} planned, ${r.planted} planted. ${armed ? 'Picked up: tap a bed.' : 'Pick it up, or drag it onto a bed.'}`}
          style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 }}>
          <Glyph record={r.record} size={28} />
          <View style={{ flex: 1, gap: 3 }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
              <Text style={[text.strong, { flexShrink: 1 }]} numberOfLines={1}>{name}</Text>
              <Text style={{ fontFamily: F.semi, fontSize: 13, lineHeight: 18, color: r.left ? T.ink : T.green }}>{r.planned} of {r.wanted}</Text>
            </View>
            <View style={{ height: 4, borderRadius: 2, backgroundColor: T.hair }}>
              <View style={{ height: 4, borderRadius: 2, width: `${pct * 100}%`, backgroundColor: T.green }} />
            </View>
            <Text style={{ fontFamily: F.sans, fontSize: 12, lineHeight: 16, color: T.ink2 }}>{armed ? 'Picked up: tap a bed' : when}</Text>
          </View>
        </Pressable>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
          <Pressable onPress={() => onSetCount(r.record.id, r.wanted - 1)} disabled={r.wanted <= 1} accessibilityRole="button" accessibilityLabel={`Want one fewer ${name}`}
            style={[round, { width: 32, height: 32, backgroundColor: T.card, opacity: r.wanted <= 1 ? 0.4 : 1 }]}><Minus size={14} color={T.ink} /></Pressable>
          <Pressable onPress={() => onSetCount(r.record.id, r.wanted + 1)} accessibilityRole="button" accessibilityLabel={`Want one more ${name}`}
            style={[round, { width: 32, height: 32, backgroundColor: T.card }]}><Plus size={14} color={T.ink} /></Pressable>
        </View>
      </View>
    </GestureDetector>
  );
}

function SuggestRow({ s, onAccept, drag }: { s: SuggestedRow; onAccept: (id: string, count: number) => void; drag: PanelDrag }) {
  const name = s.record.identity.names.au;
  const pan = useDrag(s.record.id, drag);
  const have = s.have ?? 0, more = s.count - have;
  const unit = (s.record.space.perSquare ?? 1) >= 4 ? (more === 1 ? 'patch' : 'patches') : (more === 1 ? 'plant' : 'plants');
  const amount = have > 0 ? `${more} more ${unit} (${s.count} in all)` : `${s.count} ${unit}`;
  return (
    <GestureDetector gesture={pan}>
      <View collapsable={false} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 14, padding: 8, borderWidth: 1, borderColor: T.hair, borderStyle: 'dashed' }}>
        <Glyph record={s.record} size={28} />
        <View style={{ flex: 1 }}>
          <Text style={text.strong} numberOfLines={1}>{name}</Text>
          <Text style={text.small} numberOfLines={2}>{amount}{s.kgYear != null ? ` · about ${Math.round(s.kgYear)} kg a year` : ''}</Text>
        </View>
        <Pressable onPress={() => onAccept(s.record.id, s.count)} accessibilityRole="button" accessibilityLabel={have > 0 ? `Add ${more} more ${name}, for ${s.count} in all` : `Add ${s.count} ${name} to your plants`}
          style={[chip, { height: 36, paddingHorizontal: 12, backgroundColor: T.goSoft }]}>
          <Plus size={14} color={T.green} /><Text style={{ fontFamily: F.semi, fontSize: 13, lineHeight: 18, color: T.green }}>Add</Text>
        </Pressable>
      </View>
    </GestureDetector>
  );
}

/** A plant's illustration filling the tile, or its icon on a tint of its own colour. */
function Glyph({ record, size }: { record: PlantRecord; size: number }) {
  const colour = record.identity.colour ?? T.plantFallback;
  if (hasArt(record.id, record.identity.variantOf)) return <PlantArt id={record.id} variantOf={record.identity.variantOf} size={size * ART_SCALE * 0.9} />;
  return (
    <View style={{ width: size, height: size, borderRadius: size / 3.5, backgroundColor: `${colour}22`, alignItems: 'center', justifyContent: 'center' }}>
      <PlantGlyph id={record.id} variantOf={record.identity.variantOf} size={size * 0.6} color={colour} />
    </View>
  );
}

/** Add any plant from the catalogue, beyond the plan worked out from your family's needs. */
function AddPlant({ catalogue, have, onAdd }: { catalogue: PlantRecord[]; have: Set<string>; onAdd: (id: string) => void }) {
  const [q, setQ] = useState('');
  const hits = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (s.length < 2) return [];
    return catalogue.filter(r => !have.has(r.id) && [r.identity.names.au, ...(r.identity.names.aliases ?? [])].some(n => n.toLowerCase().includes(s))).slice(0, 6);
  }, [q, catalogue, have]);
  return (
    <View style={{ gap: 6, marginTop: 8 }}>
      <Label>Add another plant</Label>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: T.tile, borderRadius: 12, paddingHorizontal: 10 }}>
        <MagnifyingGlass size={16} color={T.ink2} />
        <TextInput value={q} onChangeText={setQ} placeholder="Find a plant (e.g. capsicum)" placeholderTextColor={T.placeholder} accessibilityLabel="Find a plant to add"
          style={{ flex: 1, minHeight: 40, fontFamily: F.sans, fontSize: 15, lineHeight: 20, color: T.ink, outlineStyle: 'none' } as object} />
      </View>
      {hits.map(r => (
        <Pressable key={r.id} onPress={() => { onAdd(r.id); setQ(''); }} accessibilityRole="button" accessibilityLabel={`Add ${r.identity.names.au} to the plan`}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, paddingHorizontal: 8, borderRadius: 12, backgroundColor: T.card, borderWidth: 1, borderColor: T.hair }}>
          <Glyph record={r} size={24} />
          <Text style={[text.body, { flex: 1 }]}>{r.identity.names.au}</Text>
          <Text style={{ fontFamily: F.semi, fontSize: 13, lineHeight: 18, color: T.green }}>Add</Text>
          <ArrowRight size={14} color={T.green} />
        </Pressable>
      ))}
      <Text style={text.small}>Added plants aren’t counted in what your family needs; set how many you want with − and +.</Text>
    </View>
  );
}
