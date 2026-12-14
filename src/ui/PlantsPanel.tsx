import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { ArrowRight, CalendarBlank, MagicWand, MagnifyingGlass, Minus, Plus } from 'phosphor-react-native';

import type { ISODate } from '../domain/dates';
import { lengthWords } from '../domain/planImage';
import type { PlantRecord } from '../domain/schema';
import { PlantGlyph } from './icons';
import { Label } from './kit';
import { F, T, card, chip, round, text } from './theme';

/*
 * The plants panel beside the garden map (wide screens). For the month picked under the map:
 * - your plan's plants, with how many to plant and how many are in, grouped into "plant now", "later in the year" and
 *   "all in". Pick one up, then tap a bed (each bed says how well it suits it);
 * - succession: crops coming out soon, with quick crops to follow them in the same ground;
 * - any other plant from the catalogue, added to the plan beyond what your family's needs worked out.
 */
export interface PanelRow {
  record: PlantRecord; wanted: number; placed: number; left: number;
  /** Can start within the month picked (its next planting day), or the next day it can start later in the year. */
  startsOn: ISODate | null; nextStart: ISODate | null;
  /** Planning by season: it doesn't grow in this season (nothing to plant; shown with when it's next possible). */
  outOfSeason?: boolean;
}
export interface SeasonTab { id: string; start: ISODate; end: ISODate }
const SEASON_WORD: Record<string, string> = { spring: 'Spring', summer: 'Summer', autumn: 'Autumn', winter: 'Winter', wet: 'The wet', dry: 'The dry' };
export interface FollowUp { key: string; text: string; options: { record: PlantRecord; plantOn: ISODate }[]; pick: (i: number) => void }

/** A plant's icon on a tint of its own colour. */
function Glyph({ record, size }: { record: PlantRecord; size: number }) {
  const colour = record.identity.colour ?? T.plantFallback;
  return (
    <View style={{ width: size, height: size, borderRadius: size / 3.5, backgroundColor: `${colour}22`, alignItems: 'center', justifyContent: 'center' }}>
      <PlantGlyph id={record.id} variantOf={record.identity.variantOf} size={size * 0.6} color={colour} />
    </View>
  );
}

const short = (d: ISODate) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', timeZone: 'UTC' });

export function PlantsPanel(props: {
  monthLabel: string; rows: PanelRow[]; armed: string | null; onArm: (id: string | null) => void;
  onFill: () => void; onSetCount: (id: string, n: number) => void; onAdd: (id: string) => void;
  catalogue: PlantRecord[]; followUps: FollowUp[]; toast?: React.ReactNode;
  /** Planning by season: the season of the month picked, the four seasons ahead, and picking one. */
  season?: SeasonTab; seasons?: SeasonTab[]; onSeason?: (start: ISODate) => void;
  /** Plan my year: fill the next four seasons in turn. */
  onPlanYear?: () => void;
  /** Dragging a plant out of the panel onto the map (window coordinates). */
  drag?: { onStart: () => void; onMove: (id: string, x: number, y: number) => void; onDrop: (id: string, x: number, y: number) => void };
  /** After Fill my garden: what didn't fit, with a new bed sized for it, or a pot garden to draw. */
  shortfall?: { words: string[]; bed: { widthCm: number; lengthCm: number } | null; onAddBed: () => void; onPotGarden: () => void; onDismiss: () => void };
}) {
  const now = props.rows.filter(r => r.left > 0 && r.startsOn);
  const later = props.rows.filter(r => r.left > 0 && !r.startsOn);
  const done = props.rows.filter(r => r.left === 0 && !r.outOfSeason);
  const out = props.rows.filter(r => r.outOfSeason);
  const seasonWord = props.season ? SEASON_WORD[props.season.id] ?? props.season.id : null;
  const toGo = now.reduce((n, r) => n + r.left, 0);
  return (
    <View style={[card, { padding: 16, gap: 10, flex: 1 }]}>
      {props.seasons && props.seasons.length > 0 && (
        <View accessibilityRole="tablist" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {props.seasons.map(x => {
            const on = props.season?.start === x.start;
            return (
              <Pressable key={x.start} onPress={() => props.onSeason?.(x.start)} accessibilityRole="tab" accessibilityState={{ selected: on }}
                accessibilityLabel={`${SEASON_WORD[x.id] ?? x.id}: ${short(x.start)} to ${short(x.end)}`}
                style={[chip, { height: 34, paddingHorizontal: 12, backgroundColor: on ? T.green : T.tile }]}>
                <Text style={{ fontFamily: F.semi, fontSize: 13, lineHeight: 18, color: on ? T.white : T.ink }}>{SEASON_WORD[x.id] ?? x.id}</Text>
              </Pressable>
            );
          })}
        </View>
      )}
      <Text style={text.h2}>{seasonWord ? `${seasonWord}: ${short(props.season!.start)} – ${short(props.season!.end)}` : `Plants for ${props.monthLabel}`}</Text>
      <Text style={text.small}>
        {props.rows.length
          ? `${toGo ? `${toGo} to plant now. ` : 'Nothing more to plant this month. '}Drag one onto a bed or pot garden, or tap it then tap a bed: each bed says how well it suits it.`
          : 'Choose what to grow, or add plants below.'}
      </Text>
      {props.toast}
      {props.shortfall && (
        <View style={{ gap: 8, backgroundColor: T.amberSoft, borderRadius: 14, padding: 12 }} accessibilityLiveRegion="polite">
          <Text style={text.strong}>Not enough room for {props.shortfall.words.join(', ')}.</Text>
          <Text style={text.small}>Add a new bed for them, or draw a pot garden (a balcony, a step, some paving) and Fill my garden will put them in pots.</Text>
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
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 4 }}>
          {now.length > 0 && (
            <Pressable onPress={() => props.onFill()} accessibilityRole="button" style={[chip, { height: 44, paddingHorizontal: 14, backgroundColor: T.goSoft }]}>
              <MagicWand size={18} color={T.green} /><Text style={{ fontFamily: F.semi, fontSize: 14, lineHeight: 18, color: T.green }}>Fill my garden</Text>
            </Pressable>
          )}
          {props.onPlanYear && props.rows.length > 0 && (
            <Pressable onPress={props.onPlanYear} accessibilityRole="button" accessibilityLabel="Plan my year: fill the next four seasons, one after another"
              style={[chip, { height: 44, paddingHorizontal: 14, backgroundColor: T.green }]}>
              <CalendarBlank size={18} color={T.white} /><Text style={{ fontFamily: F.semi, fontSize: 14, lineHeight: 18, color: T.white }}>Plan my year</Text>
            </Pressable>
          )}
        </View>
        {now.length > 0 && <Label>Plant now</Label>}
        {now.map(r => <Row key={r.record.id} r={r} armed={props.armed === r.record.id} onArm={props.onArm} onSetCount={props.onSetCount} drag={props.drag} />)}
        {props.followUps.length > 0 && <Label>Follow on in the same ground</Label>}
        {props.followUps.map(f => (
          <View key={f.key} style={{ gap: 6, backgroundColor: T.tile, borderRadius: 14, padding: 10 }}>
            <Text style={text.small}>{f.text}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {f.options.map((o, i) => (
                <Pressable key={o.record.id} onPress={() => f.pick(i)} accessibilityRole="button" accessibilityLabel={`Plant ${o.record.identity.names.au} after it, from ${short(o.plantOn)}`}
                  style={[chip, { height: 36, backgroundColor: T.card }]}>
                  <Glyph record={o.record} size={18} />
                  <Text style={{ fontFamily: F.medium, fontSize: 13, lineHeight: 18, color: T.ink }}>{o.record.identity.names.au}</Text>
                  <Text style={{ fontFamily: F.sans, fontSize: 12, lineHeight: 16, color: T.ink2 }}>{short(o.plantOn)}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        ))}
        {later.length > 0 && <Label>{seasonWord ? 'Later this season' : 'Later in the year'}</Label>}
        {later.map(r => <Row key={r.record.id} r={r} armed={props.armed === r.record.id} onArm={props.onArm} onSetCount={props.onSetCount} drag={props.drag} />)}
        {done.length > 0 && <Label>{seasonWord ? 'Growing this season' : 'All in'}</Label>}
        {done.map(r => <Row key={r.record.id} r={r} armed={props.armed === r.record.id} onArm={props.onArm} onSetCount={props.onSetCount} drag={props.drag} />)}
        {out.length > 0 && (
          <View style={{ gap: 4, marginTop: 4 }}>
            <Label>Out of season</Label>
            <Text style={text.small}>
              {out.map(r => `${r.record.identity.names.au}${r.nextStart ? ` (next from ${short(r.nextStart)})` : ''}`).join(', ')}
            </Text>
          </View>
        )}
        <AddPlant catalogue={props.catalogue} have={new Set(props.rows.map(r => r.record.id))} onAdd={props.onAdd} />
      </ScrollView>
    </View>
  );
}

function Row({ r, armed, onArm, onSetCount, drag }: {
  r: PanelRow; armed: boolean; onArm: (id: string | null) => void; onSetCount: (id: string, n: number) => void; drag?: PanelDrag;
}) {
  const name = r.record.identity.names.au;
  const pan = usePanGesture({
    runOnJS: true,
    disableReanimated: true,
    minDistance: 8,
    enabled: !!drag,
    onActivate: () => drag?.onStart(),
    onUpdate: e => drag?.onMove(r.record.id, e.absoluteX, e.absoluteY),
    onDeactivate: e => drag?.onDrop(r.record.id, e.absoluteX, e.absoluteY),
  });
  const when = r.left === 0 ? 'All in' : r.startsOn ? `Plant from ${short(r.startsOn)}` : r.nextStart ? `Plant from ${short(r.nextStart)}` : 'Not in season here';
  const pct = r.wanted ? Math.min(1, r.placed / r.wanted) : 0;
  return (
    // A plain View for the drag (gesture-handler on the web doesn't capture the pointer on role="button" elements).
    <GestureDetector gesture={pan}>
    <View collapsable={false} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 14, padding: 8, backgroundColor: armed ? T.goSoft : T.tile, borderWidth: armed ? 1.5 : 0, borderColor: T.green }}>
      <Pressable onPress={() => onArm(armed ? null : r.record.id)} disabled={r.left === 0} accessibilityRole="button" accessibilityState={{ selected: armed, disabled: r.left === 0 }}
        accessibilityLabel={`${name}: ${r.placed} of ${r.wanted} in. ${when}. ${armed ? 'Picked up: tap a bed.' : 'Pick it up.'}`}
        style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 }}>
        <Glyph record={r.record} size={28} />
        <View style={{ flex: 1, gap: 3 }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
            <Text style={[text.strong, { flexShrink: 1 }]} numberOfLines={1}>{name}</Text>
            <Text style={{ fontFamily: F.semi, fontSize: 13, lineHeight: 18, color: r.left ? T.ink : T.green }}>{r.placed} of {r.wanted}</Text>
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
type PanelDrag = NonNullable<Parameters<typeof PlantsPanel>[0]['drag']>;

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
