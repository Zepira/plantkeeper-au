import React, { useDeferredValue, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { ArrowClockwise, ArrowCounterClockwise, Lock, LockOpen, Plant as PlantIcon, Trash, X } from 'phosphor-react-native';

import { AREA_KINDS, type Area, type AreaKind, CONTEXT_KINDS, type Garden, KIND_WORD, MATERIALS, MATERIAL_WORD, PEN_KINDS, ROTATE_STEP_DEG, areaM2, isDrawn, isPlanting, lineLength, materialOf, setSize } from '../domain/gardenMap';
import { type Casters, DEFAULT_HEIGHT_CM, areaSun, getsSun } from '../domain/shade';
import { Chip, Label } from './kit';
import { F, T, card, chip, round, text } from './theme';

/*
 * The selected area's details (M1): exact sizes in cm (drag for rough, type for exact), kind, depth, sun hours, a
 * name, turning in 15° steps, laying out plants in it, and deleting it. Shade: a house, fence, shed or tree has a
 * height (and a tree can drop its leaves in winter); a bed shows the sun hours worked out from the map and the tall
 * plants in other beds (shade.ts), which can fill in its own sun hours.
 */
export function AreaSheet({ area, clash, isLayout, onChange, onDelete, onClose, onPlan, garden, lat, casters, corner, onRemoveCorner, extra }: {
  area: Area; clash: boolean; isLayout: boolean; onChange: (a: Area) => void; onDelete: () => void; onClose: () => void; onPlan: () => void;
  /** A drawn shape's picked corner, and taking it away. */
  corner?: number | null; onRemoveCorner?: () => void;
  /** For the shade estimate: the whole garden (with this area as it is now) and its latitude; absent without a postcode. */
  garden?: Garden; lat?: number;
  /** The tallest plant in each other planting area, for the shade it casts. */
  casters?: Casters;
  /** More for this kind of area, at the top (a pot garden's pots, a pot's size and contents). */
  extra?: React.ReactNode;
}) {
  const planting = isPlanting(area);
  // Keep its shape: a new width brings the length along in proportion, and the other way round.
  const [keepShape, setKeepShape] = useState(false);
  const casts = DEFAULT_HEIGHT_CM[area.kind] != null;
  // Deferred, so dragging stays smooth: the estimate catches up when the area stops moving.
  const lateArea = useDeferredValue(area), lateGarden = useDeferredValue(garden);
  const sun = useMemo(() => (getsSun(lateArea) && lateGarden && lat != null ? areaSun(lateArea, { ...lateGarden, areas: { ...lateGarden.areas, [lateArea.id]: lateArea } }, lat, casters) : null), [lateGarden, lat, lateArea, casters]);
  return (
    <View style={[card, { padding: 18, gap: 10, flexShrink: 1 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Text style={[text.h2, { flex: 1 }]} numberOfLines={1}>{area.name || KIND_WORD[area.kind]}</Text>
        <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" style={round}><X size={18} color={T.ink} /></Pressable>
      </View>
      <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={{ gap: 10 }}>
        {extra}
        {clash && <Text style={[text.small, { color: T.red }]}>This overlaps another bed or pot. Move it, or make it smaller.</Text>}
        {isDrawn(area) && (
          <View style={{ gap: 6, backgroundColor: T.tile, borderRadius: 14, padding: 12 }}>
            <Text style={text.small}>Drag a corner to move it. Tap or drag a + to add a corner{area.points && area.points.length > (area.shape === 'line' ? 2 : 3) ? '; tap a corner, then Remove corner, to take it away' : ''}.</Text>
            {corner != null && area.points && area.points.length > (area.shape === 'line' ? 2 : 3) && onRemoveCorner && (
              <Pressable onPress={onRemoveCorner} accessibilityRole="button" style={[chip, { height: 36, alignSelf: 'flex-start', backgroundColor: T.card }]}>
                <Trash size={16} color={T.red} /><Text style={{ fontFamily: F.medium, fontSize: 13, lineHeight: 18, color: T.red }}>Remove corner {corner + 1}</Text>
              </Pressable>
            )}
          </View>
        )}
        <Label>Name</Label>
        <Field key={`name-${area.id}`} value={area.name} label="Name" placeholder={KIND_WORD[area.kind]} onCommit={v => onChange({ ...area, name: v.slice(0, 40) })} />
        {area.shape === 'line' ? (
          <Text style={text.small}>About {Math.round(lineLength(area.points ?? []) / 10) / 10} m long. Drag its corner handles to stretch it.</Text>
        ) : (
          <>
            <Label>{area.shape === 'poly' ? 'Size of the box around it (cm)' : 'Size (cm)'}</Label>
            {area.shape === 'circle' ? (
              <Num key={`d-${area.id}-${area.diameterCm}`} label="Across" value={area.diameterCm!} onCommit={v => onChange(setSize(area, { diameterCm: v }))} />
            ) : (
              <>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <View style={{ flex: 1 }}><Num key={`w-${area.id}-${area.widthCm}`} label="Width" value={area.widthCm!} onCommit={v => onChange(setSize(area, keepShape ? { widthCm: v, lengthCm: (area.lengthCm! * v) / area.widthCm! } : { widthCm: v }))} /></View>
                  <View style={{ flex: 1 }}><Num key={`l-${area.id}-${area.lengthCm}`} label="Length" value={area.lengthCm!} onCommit={v => onChange(setSize(area, keepShape ? { lengthCm: v, widthCm: (area.widthCm! * v) / area.lengthCm! } : { lengthCm: v }))} /></View>
                </View>
                <Pressable onPress={() => setKeepShape(k => !k)} accessibilityRole="switch" accessibilityState={{ checked: keepShape }}
                  style={[chip, { height: 36, alignSelf: 'flex-start', backgroundColor: keepShape ? T.goSoft : T.tile }]}>
                  {keepShape ? <Lock size={16} color={T.green} /> : <LockOpen size={16} color={T.ink} />}
                  <Text style={{ fontFamily: F.medium, fontSize: 13, lineHeight: 18, color: keepShape ? T.green : T.ink }}>Keep its shape</Text>
                </Pressable>
              </>
            )}
            <Text style={text.small}>About {areaM2(area) < 10 ? areaM2(area).toFixed(2) : Math.round(areaM2(area))} m².</Text>
          </>
        )}
        {planting && (
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}><Num key={`dp-${area.id}-${area.depthCm}`} label="Soil depth" value={area.depthCm ?? 0} optional onCommit={v => onChange({ ...area, depthCm: v || undefined })} /></View>
            <View style={{ flex: 1 }}><Num key={`sun-${area.id}-${area.sunHours}`} label="Hours of sun" value={area.sunHours ?? 0} optional max={14} onCommit={v => onChange({ ...area, sunHours: v || undefined })} /></View>
          </View>
        )}
        {MATERIALS[area.kind] && (
          <View style={{ gap: 6 }}>
            <Label>{area.kind === 'bed' ? 'Its edge' : 'Made of'}</Label>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {MATERIALS[area.kind]!.map(m => (
                <Chip key={m} label={MATERIAL_WORD[m]} on={materialOf(area) === m} onPress={() => onChange({ ...area, material: m })} />
              ))}
            </View>
          </View>
        )}
        {sun && (
          <View style={{ gap: 6, backgroundColor: T.tile, borderRadius: 14, padding: 12 }}>
            <Text style={text.small}>
              <Text style={text.strong}>Sun from your map: </Text>
              about {sun.summer} h in midsummer, {sun.spring} h in spring and autumn, {sun.winter} h in midwinter
              {sun.shadedBy.length ? ` (shaded by ${sun.shadedBy.map(id => (garden!.areas[id]?.name || KIND_WORD[garden!.areas[id]?.kind ?? 'house']).toLowerCase()).join(', ')}).` : '. Nothing on your map shades it.'}
            </Text>
            <Text style={text.small}>Worked out from your postcode, the house, fences, sheds and trees you've drawn, and tall plants in your other beds. Check it against what you see.</Text>
            {area.sunHours !== sun.spring && (
              <Pressable onPress={() => onChange({ ...area, sunHours: sun.spring })} accessibilityRole="button" style={[chip, { height: 36, alignSelf: 'flex-start', backgroundColor: T.card }]}>
                <Text style={{ fontFamily: F.medium, fontSize: 13, lineHeight: 18, color: T.green }}>Use {sun.spring} h</Text>
              </Pressable>
            )}
          </View>
        )}
        {casts && (
          <>
            <Num key={`h-${area.id}-${area.heightCm}`} label="Height (cm)" value={area.heightCm ?? DEFAULT_HEIGHT_CM[area.kind]!} max={3000} onCommit={v => onChange({ ...area, heightCm: v || undefined })} />
            <Text style={text.small}>For the shade it casts on your beds. {area.heightCm == null ? `We've assumed ${DEFAULT_HEIGHT_CM[area.kind]! / 100} m, typical for ${/^[aeiou]/i.test(KIND_WORD[area.kind]) ? 'an' : 'a'} ${KIND_WORD[area.kind].toLowerCase()}.` : ''}</Text>
            {area.kind === 'existing tree' && (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                <Chip label="Keeps its leaves" on={!area.deciduous} onPress={() => onChange({ ...area, deciduous: undefined })} />
                <Chip label="Bare in winter" on={!!area.deciduous} onPress={() => onChange({ ...area, deciduous: true })} />
              </View>
            )}
          </>
        )}
        {area.shape === 'rect' && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Text style={[text.body, { flex: 1 }]}>Turned {Math.round(area.rotation)}°</Text>
            <Pressable onPress={() => onChange({ ...area, rotation: area.rotation - ROTATE_STEP_DEG })} accessibilityRole="button" accessibilityLabel="Turn left 15 degrees" style={round}><ArrowCounterClockwise size={18} color={T.ink} /></Pressable>
            <Pressable onPress={() => onChange({ ...area, rotation: area.rotation + ROTATE_STEP_DEG })} accessibilityRole="button" accessibilityLabel="Turn right 15 degrees" style={round}><ArrowClockwise size={18} color={T.ink} /></Pressable>
          </View>
        )}
        <Label>What it is</Label>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {(planting ? AREA_KINDS : CONTEXT_KINDS).filter(k => (isDrawn(area)
            ? PEN_KINDS[k as AreaKind] === area.shape // a drawn outline stays a building or path; a line stays a fence
            : (k === 'pot' || k === 'bag' || k === 'tree' || k === 'existing tree') === (area.shape === 'circle'))).map(k => (
            <Chip key={k} label={KIND_WORD[k as AreaKind]} on={area.kind === k} onPress={() => onChange({ ...area, kind: k as AreaKind })} />
          ))}
        </View>
        {planting && (
          <Pressable onPress={onPlan} accessibilityRole="button" style={[chip, { height: 48, justifyContent: 'center', backgroundColor: T.green, marginTop: 4 }]}>
            <PlantIcon size={18} color={T.white} />
            <Text style={{ fontFamily: F.semi, fontSize: 15, lineHeight: 20, color: T.white }}>{isLayout ? 'Plan plants here' : 'Lay out plants here'}</Text>
          </Pressable>
        )}
        {planting && <Text style={text.small}>On the map, drag one of its plants to another bed or a pot garden, or off the beds to take it out.</Text>}
        <Pressable onPress={() => { if (globalThis.confirm?.(`Delete ${area.name || KIND_WORD[area.kind].toLowerCase()}?`) ?? true) onDelete(); }} accessibilityRole="button"
          style={[chip, { height: 44, justifyContent: 'center', backgroundColor: T.redSoft }]}>
          <Trash size={18} color={T.red} /><Text style={{ fontFamily: F.semi, fontSize: 15, lineHeight: 20, color: T.red }}>Delete</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

export function AddAreaSheet({ onAdd, onClose }: { onAdd: (k: AreaKind) => void; onClose: () => void }) {
  return (
    <View style={[card, { padding: 18, gap: 10 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Text style={[text.h2, { flex: 1 }]}>Add to the map</Text>
        <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" style={round}><X size={18} color={T.ink} /></Pressable>
      </View>
      <Label>Somewhere to grow</Label>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {[...AREA_KINDS, 'pot garden' as const].map(k => <Chip key={k} label={KIND_WORD[k]} on={false} onPress={() => onAdd(k)} />)}
      </View>
      <Label>Around the garden (for shade and paths)</Label>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {CONTEXT_KINDS.filter(k => k !== 'pot garden').map(k => <Chip key={k} label={KIND_WORD[k]} on={false} onPress={() => onAdd(k)} />)}
      </View>
      <Text style={text.small}>Pick one, then draw it on the map: drag from corner to corner, or tap the corners of a house, shed, path or fence with the pen.</Text>
    </View>
  );
}

/** A number field that keeps the typing and applies it on blur or Return (so a half-typed size never moves things). */
function Num({ label, value, onCommit, optional, max }: { label: string; value: number; onCommit: (v: number) => void; optional?: boolean; max?: number }) {
  const show = (x: number) => (Number.isInteger(x) ? String(x) : x.toFixed(1));
  const [v, setV] = useState(value ? show(value) : '');
  const done = () => {
    const n = Number(v);
    if (v.trim() === '' && optional) onCommit(0);
    else if (Number.isFinite(n) && n > 0) onCommit(max ? Math.min(max, n) : n);
    else setV(value ? show(value) : '');
  };
  return (
    <View style={{ gap: 4 }}>
      <Text style={text.small}>{label}</Text>
      <TextInput value={v} onChangeText={t => setV(t.replace(/[^0-9.]/g, ''))} onBlur={done} onSubmitEditing={done} inputMode="decimal" accessibilityLabel={label}
        placeholder={optional ? '—' : undefined} placeholderTextColor={T.placeholder}
        style={{ minHeight: 44, borderRadius: 12, backgroundColor: T.tile, paddingHorizontal: 12, fontFamily: F.semi, fontSize: 16, lineHeight: 22, color: T.ink, outlineStyle: 'none' } as object} />
    </View>
  );
}

function Field({ value, label, placeholder, onCommit }: { value: string; label: string; placeholder: string; onCommit: (v: string) => void }) {
  const [v, setV] = useState(value);
  return (
    <TextInput value={v} onChangeText={setV} onBlur={() => onCommit(v.trim())} onSubmitEditing={() => onCommit(v.trim())} placeholder={placeholder} placeholderTextColor={T.placeholder} accessibilityLabel={label}
      style={{ minHeight: 44, borderRadius: 12, backgroundColor: T.tile, paddingHorizontal: 12, fontFamily: F.sans, fontSize: 16, lineHeight: 22, color: T.ink, outlineStyle: 'none' } as object} />
  );
}
