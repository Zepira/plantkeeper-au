import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, Text, View, useWindowDimensions } from 'react-native';
import Svg, { G, Line, Path, Text as SvgText } from 'react-native-svg';
import { GestureDetector, usePanGesture, usePinchGesture, useSimultaneousGestures } from 'react-native-gesture-handler';
import {
  ArrowArcLeft, ArrowArcRight, ArrowsOutSimple, MagnifyingGlassMinus, MagnifyingGlassPlus, Plant as PlantIcon, Plus,
} from 'phosphor-react-native';

import {
  type Area, type AreaKind, type Garden, type Handle, type History, KIND_WORD, type Pt, areaAt, areaM2, bounds, commit, corners,
  gardenBounds, halfSize, historyOf, isPlanting, moveArea, newArea, overlapping, redo, resizeArea, rotateTowards, toMap,
  undo,
} from '../domain/gardenMap';
import { AreaSheet, AddAreaSheet } from './AreaSheet';
import type { Casters } from '../domain/shade';
import { Header } from './kit';
import { F, SANS, SANS_SEMI, T, chip, round, text } from './theme';

/*
 * The garden map (M1): the whole garden to scale, north up. Drag an area to move it (it snaps to 10 cm and to other
 * areas' edges), drag a corner to resize, drag the round handle to turn it, tap it for exact sizes. Pan with one
 * finger on empty ground (or the mouse), pinch or scroll to zoom. Undo and redo; arrow keys nudge on the web.
 *
 * ONE pan gesture on the canvas does all the dragging: on press it works out what's under the finger (a handle of the
 * selected area, an area, or bare ground) and the drag goes to that. Separate gestures per area and handle competed
 * with the ground's pan and lost (studio learning P-16). Geometry lives in src/domain/gardenMap.ts.
 */

interface View2 { s: number; ox: number; oy: number } // pixels per cm, and the map point (cm) at the canvas's top-left
const MIN_S = 0.05, MAX_S = 4;
const clampS = (s: number) => Math.min(MAX_S, Math.max(MIN_S, s));
/** The view that shows the whole garden in a canvas of this size. */
function fitView(list: Area[], size: { w: number; h: number }): View2 {
  const b = gardenBounds(list);
  const s = clampS(Math.min(size.w / (b.maxX - b.minX), size.h / (b.maxY - b.minY)));
  return { s, ox: b.minX - (size.w / s - (b.maxX - b.minX)) / 2, oy: b.minY - (size.h / s - (b.maxY - b.minY)) / 2 };
}

/** A plant drawn small inside its bed on the map: cm in the area's own frame. */
export interface MiniPlant { x: number; y: number; w: number; h: number; round: boolean; colour?: string }

export function GardenMap(props: {
  garden: Garden; save: (g: Garden) => void; onBack: () => void; onPlan: (areaId: string) => void; layoutAreaId?: string;
  /** Today's plants in each area (M2). */
  plantsIn?: Record<string, MiniPlant[]>;
  /** The garden's latitude, for the shade estimate on a selected bed; absent without a postcode. */
  lat?: number;
  /** The tallest plant in each planting area (shade.ts plantedCasters), for the shade estimate. */
  casters?: Casters;
}) {
  const { width: winW } = useWindowDimensions();
  const wide = winW >= 900;
  const [hist, setHist] = useState<History<Record<string, Area>>>(() => historyOf(props.garden.areas));
  const areas = hist.present;
  const list = useMemo(() => Object.values(areas), [areas]);
  // The garden as drawn now, for the selected bed's shade estimate (recomputed only when the drawing changes).
  const drawn = useMemo(() => ({ ...props.garden, areas }), [props.garden, areas]);
  const [selected, setSelected] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [view, setView] = useState<View2>({ s: 0.5, ox: -50, oy: -50 });
  // The gesture's callbacks read the latest values through refs (they may be built before the last render).
  const viewRef = useRef(view), areasRef = useRef(areas), selectedRef = useRef(selected);
  useEffect(() => { viewRef.current = view; areasRef.current = areas; selectedRef.current = selected; });
  const canvas = useRef<React.ComponentRef<typeof View>>(null);

  // Save each change, a moment after the last one (not during a drag).
  const { save, garden } = props;
  useEffect(() => {
    if (areas === garden.areas) return undefined;
    const t = setTimeout(() => save({ ...garden, areas }), 400);
    return () => clearTimeout(t);
  }, [areas, garden, save]);

  const putArea = useCallback((a: Area) => setHist(h => commit(h, { ...h.present, [a.id]: a })), []);
  const remove = useCallback((id: string) => { setHist(h => { const next = { ...h.present }; delete next[id]; return commit(h, next); }); setSelected(null); }, []);

  const fit = useCallback(() => { if (size.w && size.h) setView(fitView(list, size)); }, [list, size]);
  // Fit once per garden, as soon as the canvas has a size.
  const [fittedFor, setFittedFor] = useState<string | null>(null);
  if (size.w && size.h && fittedFor !== props.garden.id) { setFittedFor(props.garden.id); setView(fitView(list, size)); }

  // Keep the selected area in view: the size sheet takes the bottom of the screen on a phone.
  const [shownFor, setShownFor] = useState('');
  const showKey = `${selected}|${Math.round(size.w)}x${Math.round(size.h)}`;
  if (selected && areas[selected] && size.w && size.h && showKey !== shownFor) {
    setShownFor(showKey);
    const b = bounds(areas[selected]), pad = 40 / view.s;
    const inView = b.minX - pad >= view.ox && b.minY - pad >= view.oy && b.maxX + pad <= view.ox + size.w / view.s && b.maxY + pad <= view.oy + size.h / view.s;
    if (!inView) {
      const s2 = clampS(Math.min(view.s, size.w / (b.maxX - b.minX + 2 * pad), size.h / (b.maxY - b.minY + 2 * pad)));
      setView({ s: s2, ox: (b.minX + b.maxX) / 2 - size.w / 2 / s2, oy: (b.minY + b.maxY) / 2 - size.h / 2 / s2 });
    }
  }

  const zoom = useCallback((factor: number, at?: Pt) => setView(v => {
    const s = clampS(v.s * factor);
    const px = at?.x ?? size.w / 2, py = at?.y ?? size.h / 2;
    const mx = v.ox + px / v.s, my = v.oy + py / v.s; // keep the map point under (px, py) still
    return { s, ox: mx - px / s, oy: my - py / s };
  }), [size]);

  /* ---------- One gesture for everything you drag ---------- */
  type Target = { kind: 'ground' } | { kind: 'area'; area: Area } | { kind: 'corner'; area: Area; handle: Handle } | { kind: 'turn'; area: Area; from: Pt };
  const target = useRef<Target>({ kind: 'ground' });
  const panStart = useRef(view);
  const panned = useRef(0);
  const [draft, setDraft] = useState<Area | null>(null);
  const HIT = 22; // px around a handle that counts as pressing it

  const targetAt = (sx: number, sy: number): Target => {
    const v = viewRef.current;
    const at = { x: v.ox + sx / v.s, y: v.oy + sy / v.s };
    const sel = selectedRef.current ? areasRef.current[selectedRef.current] : null;
    if (sel) {
      for (const [h, p] of handlePoints(sel, v.s)) {
        const q = { x: (p.x - v.ox) * v.s, y: (p.y - v.oy) * v.s };
        if (Math.hypot(q.x - sx, q.y - sy) <= HIT) return h === 'turn' ? { kind: 'turn', area: sel, from: p } : { kind: 'corner', area: sel, handle: h };
      }
    }
    const a = areaAt(Object.values(areasRef.current), at, selectedRef.current);
    return a ? { kind: 'area', area: a } : { kind: 'ground' };
  };
  const shaped = (t: Target, tx: number, ty: number, final: boolean): Area | null => {
    const s = viewRef.current.s;
    if (t.kind === 'area') return final ? moveArea(t.area, tx / s, ty / s, Object.values(areasRef.current)) : { ...t.area, x: t.area.x + tx / s, y: t.area.y + ty / s };
    if (t.kind === 'corner') return resizeArea(t.area, t.handle, tx / s, ty / s);
    if (t.kind === 'turn') return rotateTowards(t.area, { x: t.from.x + tx / s, y: t.from.y + ty / s });
    return null;
  };

  const groundPan = usePanGesture({
    runOnJS: true,
    disableReanimated: true, // plain JS callbacks with React state; no worklets on the map
    onBegin: e => {
      panned.current = 0;
      const t = targetAt(e.x, e.y);
      target.current = t;
      if (t.kind === 'area') setSelected(t.area.id);
    },
    onActivate: () => { panStart.current = viewRef.current; },
    onUpdate: e => {
      panned.current = Math.max(panned.current, Math.abs(e.translationX) + Math.abs(e.translationY));
      const t = target.current;
      if (t.kind === 'ground') {
        const v = panStart.current;
        setView({ ...v, ox: v.ox - e.translationX / v.s, oy: v.oy - e.translationY / v.s });
      } else setDraft(shaped(t, e.translationX, e.translationY, false));
    },
    onDeactivate: e => {
      const next = shaped(target.current, e.translationX, e.translationY, true);
      if (next && panned.current >= 4) putArea(next);
    },
    onFinalize: () => {
      if (target.current.kind === 'ground' && panned.current < 4) setSelected(null);
      target.current = { kind: 'ground' };
      setDraft(null);
    },
  });
  const pinchStart = useRef(view);
  const pinch = usePinchGesture({
    runOnJS: true,
    disableReanimated: true, // plain JS callbacks with React state; no worklets on the map
    onActivate: () => { pinchStart.current = viewRef.current; },
    onUpdate: e => {
      const v = pinchStart.current, s = clampS(v.s * e.scale);
      const mx = v.ox + e.focalX / v.s, my = v.oy + e.focalY / v.s;
      setView({ s, ox: mx - e.focalX / s, oy: my - e.focalY / s });
    },
  });
  const ground = useSimultaneousGestures(groundPan, pinch);

  // Mouse wheel zoom and keyboard nudges on the web.
  useEffect(() => {
    if (Platform.OS !== 'web') return undefined;
    const el = canvas.current as unknown as HTMLElement | null;
    const wheel = (ev: WheelEvent) => {
      ev.preventDefault();
      const r = el!.getBoundingClientRect();
      zoom(ev.deltaY < 0 ? 1.12 : 1 / 1.12, { x: ev.clientX - r.left, y: ev.clientY - r.top });
    };
    el?.addEventListener('wheel', wheel, { passive: false });
    const key = (ev: KeyboardEvent) => {
      const tag = (ev.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'z') { ev.preventDefault(); setHist(h => (ev.shiftKey ? redo(h) : undo(h))); return; }
      if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'y') { ev.preventDefault(); setHist(redo); return; }
      if (!selected) return;
      const step = ev.shiftKey ? 1 : 10;
      const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[ev.key];
      if (d) { ev.preventDefault(); setHist(h => { const a = h.present[selected]; return a ? commit(h, { ...h.present, [a.id]: { ...a, x: a.x + d[0], y: a.y + d[1] } }) : h; }); }
      if (ev.key === 'Delete' || ev.key === 'Backspace') { ev.preventDefault(); remove(selected); }
      if (ev.key === 'Escape') setSelected(null);
    };
    globalThis.addEventListener?.('keydown', key);
    return () => { el?.removeEventListener('wheel', wheel); globalThis.removeEventListener?.('keydown', key); };
  }, [zoom, selected, remove]);

  const toScreen = (p: Pt): Pt => ({ x: (p.x - view.ox) * view.s, y: (p.y - view.oy) * view.s });

  const clashes = useMemo(() => new Set(overlapping(list).flat()), [list]);
  const sel = selected ? areas[selected] : null;
  // Draw context shapes underneath, then planting areas; the selected one last.
  const ordered = useMemo(() => [...list].sort((a, b) => Number(isPlanting(a)) - Number(isPlanting(b)) || Number(a.id === selected) - Number(b.id === selected)), [list, selected]);

  const add = (kind: AreaKind) => {
    const centre = { x: view.ox + size.w / 2 / view.s, y: view.oy + size.h / 2 / view.s };
    const a = newArea(kind, centre, list);
    putArea(a);
    setSelected(a.id);
    setAdding(false);
  };

  const planting = list.filter(isPlanting);
  const sheet = adding
    ? <AddAreaSheet onAdd={add} onClose={() => setAdding(false)} />
    : sel ? <AreaSheet area={sel} clash={clashes.has(sel.id)} onChange={putArea} onDelete={() => remove(sel.id)} onClose={() => setSelected(null)} onPlan={() => props.onPlan(sel.id)} isLayout={props.layoutAreaId === sel.id}
      garden={drawn} lat={props.lat} casters={props.casters} /> : null;

  return (
    <View style={{ flex: 1, backgroundColor: T.paper }}>
      <Header title={props.garden.name} onBack={props.onBack} backLabel="Back to your gardens"
        right={planting.length > 0 ? (
          <Pressable onPress={() => props.onPlan(props.layoutAreaId && areas[props.layoutAreaId] ? props.layoutAreaId : planting[0].id)} accessibilityRole="button" style={[chip, { height: 44, paddingHorizontal: 16, backgroundColor: T.green }]}>
            <PlantIcon size={18} color={T.white} /><Text style={{ fontFamily: F.semi, fontSize: 15, lineHeight: 20, color: T.white }}>Plan plants</Text>
          </Pressable>
        ) : undefined} />
      <View style={{ flex: 1, flexDirection: wide ? 'row' : 'column' }}>
        <View style={{ flex: 1, margin: 12, marginTop: 0, borderRadius: 24, overflow: 'hidden', backgroundColor: T.sage }}>
          <GestureDetector gesture={ground}>
            <View ref={canvas} style={{ flex: 1 }}
              onLayout={e => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
              accessibilityLabel={`Map of ${props.garden.name}: ${planting.length} planting areas`}>
              <Grid view={view} w={size.w} h={size.h} northDeg={props.garden.northDeg} />
              {ordered.map(a => (
                <AreaView key={a.id} area={draft?.id === a.id ? draft : a} view={view} selected={a.id === selected} clash={clashes.has(a.id)} plants={props.plantsIn?.[a.id]} />
              ))}
              {sel && <Handles area={draft?.id === sel.id ? draft : sel} view={view} toScreen={toScreen} dragging={!!draft} />}
              {!planting.length && (
                <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, top: '35%', alignItems: 'center', padding: 24 }}>
                  <View style={{ backgroundColor: T.glass75, borderRadius: 20, padding: 20, maxWidth: 360, gap: 10, alignItems: 'center' }}>
                    <Text style={[text.h2, { textAlign: 'center' }]}>Draw your garden</Text>
                    <Text style={[text.muted, { textAlign: 'center' }]}>Add your first bed or pot, at its real size, where it is in your yard.</Text>
                    <Pressable onPress={() => setAdding(true)} accessibilityRole="button" style={[chip, { height: 44, paddingHorizontal: 18, backgroundColor: T.green }]}>
                      <Plus size={18} color={T.white} /><Text style={{ fontFamily: F.semi, fontSize: 15, lineHeight: 20, color: T.white }}>Add a bed or pot</Text>
                    </Pressable>
                  </View>
                </View>
              )}
            </View>
          </GestureDetector>
          <View pointerEvents="box-none" style={{ position: 'absolute', right: 12, top: 12, gap: 8 }}>
            <Tool label="Add" onPress={() => { setSelected(null); setAdding(true); }}><Plus size={20} color={T.ink} /></Tool>
            <Tool label="Undo" onPress={() => setHist(undo)} disabled={!hist.past.length}><ArrowArcLeft size={20} color={T.ink} /></Tool>
            <Tool label="Redo" onPress={() => setHist(redo)} disabled={!hist.future.length}><ArrowArcRight size={20} color={T.ink} /></Tool>
            <Tool label="Zoom in" onPress={() => zoom(1.25)}><MagnifyingGlassPlus size={20} color={T.ink} /></Tool>
            <Tool label="Zoom out" onPress={() => zoom(0.8)}><MagnifyingGlassMinus size={20} color={T.ink} /></Tool>
            <Tool label="Fit the garden" onPress={fit}><ArrowsOutSimple size={20} color={T.ink} /></Tool>
          </View>
          {clashes.size > 0 && (
            <View pointerEvents="none" style={{ position: 'absolute', left: 12, top: 12, backgroundColor: T.white, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 6 }}>
              <Text style={[text.small, { color: T.red }]}>Some areas overlap</Text>
            </View>
          )}
        </View>
        {sheet && (
          <View style={wide ? { width: 360, marginRight: 12, marginBottom: 12 } : { maxHeight: '55%', marginHorizontal: 12, marginBottom: 12 }}>{sheet}</View>
        )}
      </View>
    </View>
  );
}

function Tool({ label, onPress, disabled, children }: { label: string; onPress: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }}
      style={[round, { backgroundColor: T.white, opacity: disabled ? 0.4 : 1 }]}>
      {children}
    </Pressable>
  );
}

/* ---------- The ground: a 50 cm grid (1 m lines stronger), a scale bar and a north arrow ---------- */
function Grid({ view, w, h, northDeg }: { view: View2; w: number; h: number; northDeg: number }) {
  if (!w || !h) return null;
  const step = view.s * 50 < 12 ? (view.s * 100 < 12 ? 500 : 100) : 50;
  const lines: React.ReactNode[] = [];
  const x0 = Math.floor(view.ox / step) * step, y0 = Math.floor(view.oy / step) * step;
  for (let x = x0; (x - view.ox) * view.s <= w; x += step) {
    const sx = (x - view.ox) * view.s;
    lines.push(<Line key={`x${x}`} x1={sx} y1={0} x2={sx} y2={h} stroke={x % 100 === 0 ? T.mapGridStrong : T.mapGrid} strokeWidth={1} />);
  }
  for (let y = y0; (y - view.oy) * view.s <= h; y += step) {
    const sy = (y - view.oy) * view.s;
    lines.push(<Line key={`y${y}`} x1={0} y1={sy} x2={w} y2={sy} stroke={y % 100 === 0 ? T.mapGridStrong : T.mapGrid} strokeWidth={1} />);
  }
  const bar = view.s * 100 >= 40 ? 100 : view.s * 500 >= 40 ? 500 : 1000;
  return (
    <Svg width={w} height={h} style={{ position: 'absolute', left: 0, top: 0 }} pointerEvents="none" aria-hidden>
      {lines}
      <G x={16} y={h - 22}>
        <Line x1={0} y1={0} x2={bar * view.s} y2={0} stroke={T.ink} strokeWidth={2} />
        <Line x1={0} y1={-5} x2={0} y2={5} stroke={T.ink} strokeWidth={2} />
        <Line x1={bar * view.s} y1={-5} x2={bar * view.s} y2={5} stroke={T.ink} strokeWidth={2} />
        <SvgText x={0} y={-9} fontSize={12} fill={T.ink} fontFamily={SANS}>{bar >= 100 ? `${bar / 100} m` : `${bar} cm`}</SvgText>
      </G>
      <G transform={`translate(${w - 92} ${h - 40}) rotate(${-northDeg})`}>
        <Path d="M0,-18 L7,6 L0,1 L-7,6 Z" fill={T.ink} />
        <SvgText y={20} textAnchor="middle" fontSize={12} fill={T.ink} fontFamily={SANS_SEMI}>N</SvgText>
      </G>
    </Svg>
  );
}

/* ---------- One area: drawn to scale; drag to move ---------- */
const FILL: Partial<Record<AreaKind, [string, string]>> = {
  bed: [T.soil, T.soilEdge], plot: [T.soil, T.soilEdge], box: [T.soil, T.soilEdge], bag: [T.soilEdge, T.ink],
  pot: [T.terracotta, T.soilEdge], vertical: [T.timber, T.ink], tree: [T.canopy, T.canopyEdge],
  house: [T.houseFill, T.ink2], shed: [T.houseFill, T.ink2], path: [T.pathFill, T.hair2], fence: [T.timber, T.timber], 'existing tree': [T.canopy, T.canopyEdge],
};
export const sizeWords = (a: Area) => (a.shape === 'circle' ? `${a.diameterCm} cm across` : `${fmt(a.widthCm!)} × ${fmt(a.lengthCm!)}`);
const fmt = (cm: number) => (cm >= 100 ? `${Math.round(cm) / 100} m` : `${Math.round(cm)} cm`);

function AreaView({ area, view, selected, clash, plants }: { area: Area; view: View2; selected: boolean; clash: boolean; plants?: MiniPlant[] }) {
  const h = halfSize(area);
  const W = h.x * 2 * view.s, H = h.y * 2 * view.s;
  const cx = (area.x - view.ox) * view.s, cy = (area.y - view.oy) * view.s;
  const [fill, edge] = FILL[area.kind] ?? [T.soil, T.soilEdge];
  const label = area.name || KIND_WORD[area.kind];
  const showLabel = Math.min(W, H) > 22 && W > 50;
  const dark = area.kind === 'house' || area.kind === 'path' || area.kind === 'shed';
  return (
    <View pointerEvents="none" accessibilityRole="button" accessibilityLabel={`${label}, ${sizeWords(area)}${plants?.length ? `, ${plants.length} plants` : ''}`} accessibilityState={{ selected }}
      style={{
        position: 'absolute', left: cx - W / 2, top: cy - H / 2, width: W, height: H, transform: [{ rotate: `${area.rotation}deg` }],
        backgroundColor: fill, opacity: isPlanting(area) ? 1 : 0.85,
        borderRadius: area.shape === 'circle' ? 9999 : Math.min(6, W / 4, H / 4),
        borderWidth: selected || clash ? 2.5 : 1.5, borderColor: clash ? T.red : selected ? T.green : edge,
        borderStyle: area.kind === 'existing tree' || area.kind === 'tree' ? 'dashed' : 'solid',
        alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
      }}>
      {plants?.map((p, i) => (
        <View key={i} style={{
          position: 'absolute', left: (p.x + h.x) * view.s - (p.w * view.s) / 2, top: (p.y + h.y) * view.s - (p.h * view.s) / 2,
          width: p.w * view.s, height: p.h * view.s, borderRadius: p.round ? 9999 : 3, backgroundColor: p.colour ?? T.plantFallback, opacity: 0.75,
        }} />
      ))}
      {showLabel && !plants?.length && (
        <View style={{ alignItems: 'center', paddingHorizontal: 4 }}>
          <Text numberOfLines={1} style={{ fontFamily: F.semi, fontSize: 12, lineHeight: 16, color: dark ? T.ink : T.white }}>{label}</Text>
          {H > 40 && <Text numberOfLines={1} style={{ fontFamily: F.sans, fontSize: 11, lineHeight: 14, color: dark ? T.ink2 : T.white }}>{sizeWords(area)}</Text>}
        </View>
      )}
    </View>
  );
}

/** Where the selected area's handles are, in map cm: its corners (or one on a circle's rim) and the turn knob above it. */
function handlePoints(a: Area, s: number): [Handle | 'turn', Pt][] {
  if (a.shape === 'circle') return [['se', toMap(a, { x: a.diameterCm! / 2 / Math.SQRT2, y: a.diameterCm! / 2 / Math.SQRT2 })]];
  const cs = corners(a);
  return [['nw', cs[0]], ['ne', cs[1]], ['se', cs[2]], ['sw', cs[3]], ['turn', toMap(a, { x: 0, y: -halfSize(a).y - 36 / s })]];
}

/* ---------- Handles on the selected area: corners resize, the round one above turns it ---------- */
function Handles({ area, view, toScreen, dragging }: { area: Area; view: View2; toScreen: (p: Pt) => Pt; dragging: boolean }) {
  const pts = handlePoints(area, view.s);
  const top = toScreen(toMap(area, { x: 0, y: -halfSize(area).y }));
  const turn = pts.find(([h]) => h === 'turn');
  const S = 26;
  return (
    <>
      {turn && (
        <Svg pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' }} aria-hidden>
          <Line x1={top.x} y1={top.y} x2={toScreen(turn[1]).x} y2={toScreen(turn[1]).y} stroke={T.green} strokeWidth={1.5} />
        </Svg>
      )}
      {pts.map(([h, p]) => {
        const at = toScreen(p);
        return (
          <View key={h} pointerEvents="none" accessibilityLabel={h === 'turn' ? 'Turn' : `Resize from the ${h} corner`}
            style={{ position: 'absolute', left: at.x - S / 2, top: at.y - S / 2, width: S, height: S, borderRadius: h === 'turn' ? 999 : 6, backgroundColor: T.white, borderWidth: 2.5, borderColor: T.green }} />
        );
      })}
      {dragging && (
        <View pointerEvents="none" style={{ position: 'absolute', left: 8, bottom: 8, backgroundColor: T.white, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4 }}>
          <Text style={text.small}>{sizeWords(area)}{area.rotation ? ` · ${Math.round(area.rotation)}°` : ''}</Text>
        </View>
      )}
    </>
  );
}

export const areaSummary = (areas: Area[]) => {
  const planting = areas.filter(isPlanting);
  if (!planting.length) return 'Nothing drawn yet.';
  const m2 = planting.reduce((s, a) => s + areaM2(a), 0);
  const count = (k: AreaKind) => planting.filter(a => a.kind === k).length;
  const parts = (['bed', 'plot', 'pot', 'box', 'bag', 'vertical', 'tree'] as AreaKind[]).filter(k => count(k)).map(k => `${count(k)} ${KIND_WORD[k].toLowerCase()}${count(k) > 1 ? 's' : ''}`);
  return `${parts.join(', ')}: about ${m2 < 10 ? m2.toFixed(1) : Math.round(m2)} m² to grow in.`;
};
