import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { GestureDetector, usePanGesture, usePinchGesture, useSimultaneousGestures } from 'react-native-gesture-handler';
import Svg, { Path } from 'react-native-svg';
import {
  ArrowArcLeft, ArrowArcRight, ArrowsOutSimple, CaretLeft, CaretRight, MagicWand, MagnifyingGlassMinus, MagnifyingGlassPlus,
  PushPin, Trash, X,
} from 'phosphor-react-native';

import { type Want, autoArrange, followOn } from '../domain/arrange';
import { type PlanIssue, checkPlan, worstByPlanting } from '../domain/checkPlan';
import { type Casters, areaSun } from '../domain/shade';
import type { Household, Severity } from '../domain/checks';
import type { JournalEntry } from '../domain/journal';
import { type ISODate, addDays, toDay } from '../domain/dates';
import { type Area, type Garden, type History, KIND_WORD, type Pt, commit, halfSize, historyOf, materialOf, redo, undo } from '../domain/gardenMap';
import { nextCrops, startWithin } from '../domain/nextCrop';
import {
  type Footprint, type Planting, addSpot, defaultPatch, footprints, growsAsPatch, inGround, isPinned, movePlant, northIn, picksOf, placeAt,
  removeSpot, resizePatch, spacingOf, togglePin,
} from '../domain/plantings';
import { type Closeness, alignTo, closeness, fillPoints, growingAlongside, laterClash, plantAll, rowOf } from '../domain/plantingTools';
import type { PlantRecord } from '../domain/schema';
import type { Climate } from '../domain/types';
import { PlantGlyph, hasArt } from './icons';
import { Tray } from './Tray';
import { Header } from './kit';
import { type HarvestInfo, QuickLog, harvestLine } from './QuickLog';
import { MATERIAL_COLOUR, SoilLayer, rimCm } from './Materials';
import { F, T, card, chip, round, text } from './theme';

/*
 * The area editor (M2, PLAN §3.3): one bed or pot, to scale, with its plants. Each plant shows its spacing circle;
 * small crops are patches. Put plants in from the tray (tap one, then tap where it goes, or drag it in), drag them
 * around, pin them, and let Auto-arrange fill the rest. Plan health lists checkPlan's issues live; plants with an
 * error are outlined in red, warnings in amber. The date scrubber shows the bed week by week.
 *
 * Positions are in the area's own frame (centre 0, unrotated), so the area is drawn square to the screen with its own
 * north arrow. Like the garden map, ONE pan gesture on the canvas does all the dragging (studio learning P-16).
 */

interface View2 { s: number; ox: number; oy: number }
const MIN_S = 0.2, MAX_S = 12;
const clampS = (s: number) => Math.min(MAX_S, Math.max(MIN_S, s));
const SEVERITY_COLOUR: Record<Severity, string> = { error: T.red, warning: T.heat, tip: T.green };
const short = (d: ISODate) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const colourOf = (r: PlantRecord) => r.identity.colour ?? T.plantFallback;

/** The view that shows the whole area, clear of the toolbar down the right-hand side. */
const TOOLBAR_PX = 64;
function fitView(a: Area, size: { w: number; h: number }): View2 {
  const h = halfSize(a), m = 15, w = Math.max(size.w / 2, size.w - TOOLBAR_PX);
  const W = h.x * 2 + m * 2, H = h.y * 2 + m * 2;
  const s = clampS(Math.min(w / W, size.h / H));
  return { s, ox: -h.x - m - (w / s - W) / 2, oy: -h.y - m - (size.h / s - H) / 2 };
}

/** Why a plant can't go there: what's planned in that spot while it grows, and when. */
function clashWords(r: PlantRecord, hit: { planting: Planting; from: ISODate }, other?: PlantRecord): string {
  const day = new Date(`${hit.from}T00:00:00Z`).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  return `${r.identity.names.au} would still be growing there when the ${(other?.identity.names.au ?? hit.planting.plantId).toLowerCase()} planned for that spot goes in (${day}). Try another spot.`;
}

export function AreaEditor(props: {
  garden: Garden; area: Area; plantings: Planting[]; setPlantings: (list: Planting[]) => void;
  /** The tallest plant in each planting area, for the shade it casts (shade.ts). */
  casters?: Casters;
  records: Record<string, PlantRecord>; catalogue: PlantRecord[]; climate: Climate; household: Household; today: ISODate;
  /** The plan's chosen plants and how many of each (the tray). */
  wants: Want[]; stagger: boolean;
  /** This area's journal notes (M3), and adding one (returns an error message or null). */
  notes: JournalEntry[]; addNote: (text: string, plantingId?: string) => string | null;
  /** Harvests (M5): what a planting has given and should give, and logging one. */
  harvestInfo?: (plantingId: string) => HarvestInfo; onLog?: (plantingId: string, grams: number) => string | null; beginner?: boolean;
  onBack: () => void; onChoosePlants: () => void; onOpen: (plantId: string) => void;
  /** Opened in place on the dashboard's garden page (one canvas): back goes to the whole garden. */
  embedded?: boolean;
}) {
  const { area, records, climate, today } = props;
  const { width: winW } = useWindowDimensions();
  const wide = winW >= 900;
  const [hist, setHist] = useState<History<Planting[]>>(() => historyOf(props.plantings));
  const all = hist.present;
  const [selected, setSelected] = useState<{ id: string; spot: number } | null>(null);
  const [placing, setPlacing] = useState<string | null>(null);
  // Planting tools (U2): one plant at a time, a row dragged out, or the whole bed filled.
  const [tool, setTool] = useState<'one' | 'row'>('one');
  const [rowDraft, setRowDraft] = useState<Pt[] | null>(null);
  // While a plant is dragged: how close it sits (amber, red) and the lines it's aligned to.
  const [dragInfo, setDragInfo] = useState<{ close: Closeness; guides: { x?: number; y?: number } } | null>(null);
  const [day, setDay] = useState<ISODate>(today);
  const [note, setNote] = useState<string | null>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [view, setView] = useState<View2>({ s: 1, ox: -100, oy: -100 });
  const canvas = useRef<React.ComponentRef<typeof View>>(null);

  // Hand each change up (App saves it a moment later).
  const { setPlantings } = props;
  const pushed = useRef(props.plantings);
  useEffect(() => {
    if (all === pushed.current) return;
    pushed.current = all;
    setPlantings(all);
  }, [all, setPlantings]);
  const change = useCallback((next: Planting[]) => setHist(h => commit(h, next)), []);

  const [fittedFor, setFittedFor] = useState('');
  const fitKey = `${area.id}|${Math.round(size.w)}x${Math.round(size.h)}`;
  if (size.w && size.h && fittedFor !== fitKey) { setFittedFor(fitKey); setView(fitView(area, size)); }

  // What's in this area, and what to show on the chosen day: in the ground, or going in within 8 weeks (dashed).
  const here = useMemo(() => all.filter(p => p.areaId === area.id && records[p.plantId]), [all, area.id, records]);
  const shown = useMemo(() => {
    const d = toDay(day);
    return here.map(p => {
      const g = inGround(p, records[p.plantId], climate);
      const state = toDay(g.from) <= d && d < toDay(g.to) ? 'in' as const : toDay(g.from) > d && toDay(g.from) - d <= 56 ? 'soon' as const : null;
      return state ? { p, r: records[p.plantId], state, f: footprints(p, records[p.plantId]) } : null;
    }).filter(Boolean) as { p: Planting; r: PlantRecord; state: 'in' | 'soon'; f: Footprint[] }[];
  }, [here, day, records, climate]);

  // The map's sun estimate for this area (shade.ts), so the sun check uses the season each crop grows in.
  const est = useMemo(() => areaSun(area, props.garden, climate.lat, props.casters), [area, props.garden, climate.lat, props.casters]);
  const issues = useMemo(() => checkPlan({
    garden: props.garden, plantings: all, records, climate, household: props.household, today, catalogue: props.catalogue,
    sun: est ? { [area.id]: est } : undefined,
  }).filter(i => i.areaId === area.id), [props.garden, all, records, climate, props.household, today, props.catalogue, area.id, est]);
  const worst = useMemo(() => worstByPlanting(issues), [issues]);

  // Refs for the gesture callbacks.
  const viewRef = useRef(view), shownRef = useRef(shown), selectedRef = useRef(selected), placingRef = useRef(placing), allRef = useRef(all), dayRef = useRef(day), toolRef = useRef(tool);
  useEffect(() => { viewRef.current = view; shownRef.current = shown; selectedRef.current = selected; placingRef.current = placing; allRef.current = all; dayRef.current = day; toolRef.current = tool; });

  const zoom = useCallback((factor: number, at?: Pt) => setView(v => {
    const s = clampS(v.s * factor), px = at?.x ?? size.w / 2, py = at?.y ?? size.h / 2;
    const mx = v.ox + px / v.s, my = v.oy + py / v.s;
    return { s, ox: mx - px / s, oy: my - py / s };
  }), [size]);

  /** Put a plant from the tray in at a point (cm, area frame): on its next planting day from the day shown. */
  const putIn = useCallback((plantId: string, at: Pt) => {
    const r = records[plantId];
    if (!r) return;
    const on = startWithin(r, climate, dayRef.current, 52) ?? dayRef.current;
    const list = allRef.current;
    const same = !growsAsPatch(r) && list.find(p => p.areaId === area.id && p.plantId === plantId && p.plantedOn === on && p.spots);
    // Not where something else is planned while it grows (next month's crop, say).
    const next = same ? addSpot(same, at) : placeAt(r, area, at, on, list.map(x => x.id));
    const hit = laterClash(next, same ? next.spots!.length - 1 : null, list, records, climate);
    if (hit) { setNote(clashWords(r, hit, records[hit.planting.plantId])); return; }
    if (same) {
      change(list.map(p => (p.id === same.id ? next : p)));
      setSelected({ id: same.id, spot: next.spots!.length - 1 });
    } else {
      change([...list, next]);
      setSelected({ id: next.id, spot: 0 });
    }
    if (on !== dayRef.current) setNote(`${r.identity.names.au} goes in from ${short(on)}, its next planting time.`);
  }, [records, climate, area, change]);

  /** A row or a fill: plants at these points, on the crop's next planting day from the day shown. */
  const plantPoints = useCallback((r: PlantRecord, pts: Pt[]) => {
    const on = startWithin(r, climate, dayRef.current, 52) ?? dayRef.current;
    const list = allRef.current;
    // A row skips the spots where something else is planned while this crop would be growing.
    const clear = pts.filter(pt => !laterClash(placeAt(r, area, pt, on, []), null, list, records, climate));
    const made = plantAll(r, area, clear, on, list.map(x => x.id));
    if (!made.length) { setNote(`No room for ${r.identity.names.au.toLowerCase()} there.`); return; }
    change([...list, ...made]);
    const n = made.reduce((k, p) => k + (p.patch ? 1 : p.count), 0);
    const unit = growsAsPatch(r) ? (n === 1 ? 'patch' : 'patches') : (n === 1 ? 'plant' : 'plants');
    setNote(`Put in ${n} ${r.identity.names.au.toLowerCase()} ${unit}${on !== dayRef.current ? ` from ${short(on)}, its next planting time` : ''}.`);
    setPlacing(null);
  }, [climate, area, change, records]);
  const fill = useCallback(() => {
    const r = records[placingRef.current ?? ''];
    if (!r) return;
    const on = startWithin(r, climate, dayRef.current, 52) ?? dayRef.current;
    plantPoints(r, fillPoints(r, area, allRef.current, records, climate, on));
  }, [records, climate, area, plantPoints]);

  /* ---------- One gesture: a patch's resize corner, a plant, or the ground ---------- */
  type Target = { kind: 'ground' } | { kind: 'plant'; p: Planting; spot: number } | { kind: 'resize'; p: Planting } | { kind: 'row'; from: Pt };
  const target = useRef<Target>({ kind: 'ground' });
  const panned = useRef(0), panStart = useRef(view), downAt = useRef<Pt>({ x: 0, y: 0 });
  const [draft, setDraft] = useState<Planting | null>(null);
  const HIT = 22;
  const targetAt = (sx: number, sy: number): Target => {
    const v = viewRef.current, at = { x: v.ox + sx / v.s, y: v.oy + sy / v.s };
    const sel = selectedRef.current && shownRef.current.find(x => x.p.id === selectedRef.current!.id);
    if (sel && sel.p.patch) {
      const c = { x: (sel.p.patch.x + sel.p.patch.w / 2 - v.ox) * v.s, y: (sel.p.patch.y + sel.p.patch.h / 2 - v.oy) * v.s };
      if (Math.hypot(c.x - sx, c.y - sy) <= HIT) return { kind: 'resize', p: sel.p };
    }
    let best: Target = { kind: 'ground' }, bestSize = Infinity;
    for (const x of shownRef.current) {
      x.f.forEach((f, i) => {
        const inside = f.kind === 'circle' ? Math.hypot(at.x - f.x, at.y - f.y) <= Math.max(f.r, 8 / v.s) : Math.abs(at.x - f.x) <= f.w / 2 && Math.abs(at.y - f.y) <= f.h / 2;
        const sz = f.kind === 'circle' ? f.r : Math.min(f.w, f.h) / 2;
        if (inside && sz < bestSize) { best = { kind: 'plant', p: x.p, spot: i }; bestSize = sz; }
      });
    }
    return best;
  };
  const shaped = (t: Target, tx: number, ty: number): Planting | null => {
    const s = viewRef.current.s;
    if (t.kind === 'plant') {
      // Lined up with other plants' centres within 6 px, when it's close.
      const moved = movePlant(t.p, tx / s, ty / s, t.spot);
      const f = footprints(moved, records[t.p.plantId])[t.p.patch ? 0 : t.spot];
      const centres = shownRef.current.flatMap(x => x.f.filter((_, i) => !(x.p.id === t.p.id && (x.p.patch || i === t.spot))).map(g => ({ x: g.x, y: g.y })));
      const { at } = alignTo({ x: f.x, y: f.y }, centres, 6 / s);
      return at.x !== f.x || at.y !== f.y ? movePlant(moved, at.x - f.x, at.y - f.y, t.spot) : moved;
    }
    if (t.kind === 'resize' && t.p.patch) return resizePatch(t.p, records[t.p.plantId], t.p.patch.w + (2 * tx) / s, t.p.patch.h + (2 * ty) / s);
    return null;
  };
  const pan = usePanGesture({
    runOnJS: true,
    disableReanimated: true,
    onBegin: e => {
      panned.current = 0;
      downAt.current = { x: e.x, y: e.y };
      const v = viewRef.current;
      const t: Target = placingRef.current && toolRef.current === 'row' ? { kind: 'row', from: { x: v.ox + e.x / v.s, y: v.oy + e.y / v.s } } : targetAt(e.x, e.y);
      target.current = t;
      if (t.kind === 'plant') setSelected({ id: t.p.id, spot: t.spot });
    },
    onActivate: () => { panStart.current = viewRef.current; },
    onUpdate: e => {
      panned.current = Math.max(panned.current, Math.abs(e.translationX) + Math.abs(e.translationY));
      const t = target.current;
      if (t.kind === 'ground') {
        const v = panStart.current;
        setView({ ...v, ox: v.ox - e.translationX / v.s, oy: v.oy - e.translationY / v.s });
      } else if (t.kind === 'row') {
        // The pointer's own position: translation counts from when the drag starts, not from the press (P-28).
        const r = records[placingRef.current ?? ''], v = viewRef.current;
        if (r) setRowDraft(rowOf(r, area, t.from, { x: v.ox + e.x / v.s, y: v.oy + e.y / v.s }));
      } else {
        const d = shaped(t, e.translationX, e.translationY);
        setDraft(d);
        if (d && t.kind === 'plant') {
          const f = footprints(d, records[d.plantId])[d.patch ? 0 : t.spot];
          const others = shownRef.current.flatMap(x => x.f.filter((_, i) => !(x.p.id === d.id && (x.p.patch || i === t.spot))));
          // Red over anything growing there at any time while this plant does, not only what's shown today.
          const alongside = growingAlongside(d, d.patch ? null : t.spot, allRef.current, records, climate);
          setDragInfo({ close: closeness(f, alongside, area), guides: alignTo({ x: f.x, y: f.y }, others.map(g => ({ x: g.x, y: g.y })), 0.5).guides });
        }
      }
    },
    onDeactivate: e => {
      const t = target.current;
      if (t.kind === 'row') {
        const r = records[placingRef.current ?? ''], v = viewRef.current;
        if (r) plantPoints(r, rowOf(r, area, t.from, { x: v.ox + e.x / v.s, y: v.oy + e.y / v.s }));
        return;
      }
      const next = shaped(target.current, e.translationX, e.translationY);
      if (next && panned.current >= 4) {
        // Moved onto something planned there while it grows: put it back, and say what's in the way.
        const hit = t.kind === 'plant' ? laterClash(next, next.patch ? null : t.spot, allRef.current, records, climate) : null;
        if (hit) { setNote(clashWords(records[next.plantId], hit, records[hit.planting.plantId])); return; }
        change(allRef.current.map(p => (p.id === next.id ? next : p)));
      }
    },
    onFinalize: () => {
      if (target.current.kind === 'ground' && panned.current < 4) {
        const v = viewRef.current, id = placingRef.current;
        if (id) { putIn(id, { x: v.ox + downAt.current.x / v.s, y: v.oy + downAt.current.y / v.s }); setPlacing(null); } else setSelected(null);
      }
      target.current = { kind: 'ground' };
      setDraft(null);
      setRowDraft(null);
      setDragInfo(null);
    },
  });
  const pinchStart = useRef(view);
  const pinch = usePinchGesture({
    runOnJS: true,
    disableReanimated: true,
    onActivate: () => { pinchStart.current = viewRef.current; },
    onUpdate: e => {
      const v = pinchStart.current, s = clampS(v.s * e.scale);
      const mx = v.ox + e.focalX / v.s, my = v.oy + e.focalY / v.s;
      setView({ s, ox: mx - e.focalX / s, oy: my - e.focalY / s });
    },
  });
  const gesture = useSimultaneousGestures(pan, pinch);

  const selectedPlanting = selected ? all.find(p => p.id === selected.id) ?? null : null;
  const removeSelected = useCallback(() => {
    if (!selected) return;
    const p = allRef.current.find(x => x.id === selected.id);
    if (!p) return;
    const rest = p.patch ? null : removeSpot(p, selected.spot);
    change(rest ? allRef.current.map(x => (x.id === p.id ? rest : x)) : allRef.current.filter(x => x.id !== p.id));
    setSelected(null);
  }, [selected, change]);

  // Wheel zoom and keyboard on the web.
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
      if (ev.key === 'Escape') { setSelected(null); setPlacing(null); return; }
      if (!selected) return;
      const step = ev.shiftKey ? 1 : 5;
      const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[ev.key];
      if (d) { ev.preventDefault(); const p = allRef.current.find(x => x.id === selected.id); if (p) { const n = movePlant(p, d[0], d[1], selected.spot); change(allRef.current.map(x => (x.id === p.id ? n : x))); } }
      if (ev.key === 'Delete' || ev.key === 'Backspace') { ev.preventDefault(); removeSelected(); }
    };
    globalThis.addEventListener?.('keydown', key);
    return () => { el?.removeEventListener('wheel', wheel); globalThis.removeEventListener?.('keydown', key); };
  }, [zoom, selected, removeSelected, change]);

  const arrange = () => {
    const res = autoArrange({ area, northDeg: props.garden.northDeg, wants: props.wants, plantings: all, records, climate, from: day, stagger: props.stagger });
    change(res.plantings);
    setSelected(null);
    const nameOf = (id: string) => records[id]?.identity.names.au.toLowerCase() ?? id;
    setNote(res.unplaced.length
      ? `Didn't fit: ${res.unplaced.map(u => `${nameOf(u.plantId)} ×${u.count}${u.why === 'climate' ? ' (not for your climate)' : u.why === 'container' ? ' (too big for this pot)' : u.why === 'only trees' ? ' (a fruit tree spot takes only a tree)' : ''}`).join(', ')}.`
      : 'Arranged: tall plants on the south side, thirsty plants together.');
  };

  // The tray: the plan's plants, with how many are in the whole garden now (the same count as Plant your beds).
  const placedCount = useMemo(() => {
    const m: Record<string, number> = {};
    all.forEach(p => { if (records[p.plantId] && toDay(inGround(p, records[p.plantId], climate).to) > toDay(today)) m[p.plantId] = (m[p.plantId] ?? 0) + (p.patch ? 1 : p.count); });
    return m;
  }, [all, records, climate, today]);

  // Dragging in from the tray: the canvas's place on the screen, to turn the finger's position into the bed's.
  const [ghost, setGhost] = useState<{ id: string; x: number; y: number } | null>(null);
  const origin = useRef<Pt>({ x: 0, y: 0 });
  const measure = useCallback(() => {
    const el = canvas.current as unknown as { getBoundingClientRect?: () => DOMRect; measureInWindow?: (cb: (x: number, y: number) => void) => void } | null;
    if (el?.getBoundingClientRect) { const r = el.getBoundingClientRect(); origin.current = { x: r.left, y: r.top }; } else el?.measureInWindow?.((x, y) => { origin.current = { x, y }; });
  }, []);
  const dropAt = useCallback((id: string, absX: number, absY: number) => {
    const sx = absX - origin.current.x, sy = absY - origin.current.y, v = viewRef.current;
    if (sx >= 0 && sy >= 0 && sx <= size.w && sy <= size.h) putIn(id, { x: v.ox + sx / v.s, y: v.oy + sy / v.s });
  }, [size, putIn]);

  const north = northIn(area, props.garden.northDeg);
  const toScreen = (p: Pt): Pt => ({ x: (p.x - view.ox) * view.s, y: (p.y - view.oy) * view.s });
  const h = halfSize(area);
  const tl = toScreen({ x: -h.x, y: -h.y });
  const material = materialOf(area);
  const rim = material && material !== 'none' ? rimCm(area, material) * view.s : 0;
  const rimColour = material && material !== 'none' ? MATERIAL_COLOUR[material] : T.soilEdge;
  const name = area.name || KIND_WORD[area.kind];
  const errors = issues.filter(i => i.severity === 'error').length, warnings = issues.filter(i => i.severity === 'warning').length;

  const panel = selectedPlanting && records[selectedPlanting.plantId] ? (
    <PlantingSheet p={selectedPlanting} spot={selected!.spot} r={records[selectedPlanting.plantId]} area={area} climate={climate} catalogue={props.catalogue}
      issues={issues.filter(i => i.plantingId === selectedPlanting.id)} all={all}
      notes={props.notes.filter(n => n.plantingId === selectedPlanting.id)} addNote={t => props.addNote(t, selectedPlanting.id)}
      harvest={props.harvestInfo?.(selectedPlanting.id)} onLog={props.onLog && toDay(selectedPlanting.plantedOn) <= toDay(props.today) ? g => props.onLog!(selectedPlanting.id, g) : undefined} beginner={!!props.beginner}
      onChange={next => change(all.map(p => (p.id === next.id ? next : p)))} onAdd={p => { change([...all, p]); setSelected({ id: p.id, spot: 0 }); }}
      onRemove={removeSelected} onClose={() => setSelected(null)} onOpen={() => props.onOpen(selectedPlanting.plantId)} />
  ) : (
    <Health issues={issues} records={records} onPick={i => { const p = all.find(x => x.id === i.plantingId); if (p) setSelected({ id: p.id, spot: 0 }); }} />
  );

  return (
    <View style={{ flex: 1, backgroundColor: T.paper }}>
      <Header title={name} onBack={props.onBack} backLabel={props.embedded ? 'Back to the whole garden' : 'Back to the garden map'}
        right={(
          <Pressable onPress={arrange} accessibilityRole="button" accessibilityLabel="Auto-arrange" style={[chip, { height: 44, paddingHorizontal: 16, backgroundColor: T.green }]}>
            <MagicWand size={18} color={T.white} /><Text style={{ fontFamily: F.semi, fontSize: 15, lineHeight: 20, color: T.white }}>Auto-arrange</Text>
          </Pressable>
        )} />
      <View style={{ flex: 1, flexDirection: wide ? 'row' : 'column' }}>
        <View style={{ flex: 1, minHeight: 260 }}>
          <View style={{ flex: 1, marginHorizontal: 12, borderRadius: 24, overflow: 'hidden', backgroundColor: T.sage }}>
            <GestureDetector gesture={gesture}>
              <View ref={canvas} style={{ flex: 1 }} onLayout={e => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
                accessibilityLabel={`${name}: ${here.length} plantings`}>
                {area.shape === 'poly' && area.points ? (
                  // An odd-shaped bed, drawn with the pen: its outline in its own frame.
                  <>
                    <Svg pointerEvents="none" width={size.w} height={size.h} style={{ position: 'absolute', left: 0, top: 0 }} aria-hidden>
                      <Path d={`M${area.points.map(toScreen).map(p => `${p.x},${p.y}`).join(' L')} Z`} fill={T.soil} stroke={rimColour} strokeWidth={Math.max(2, rim)} strokeLinejoin="round" />
                    </Svg>
                    <View pointerEvents="none" style={{ position: 'absolute', left: tl.x, top: tl.y, width: h.x * 2 * view.s, height: h.y * 2 * view.s }}>
                      <SoilLayer w={h.x * 2 * view.s} h={h.y * 2 * view.s} s={view.s} id={area.id}
                        clip={`M${area.points.map(p => `${(p.x + h.x) * view.s},${(p.y + h.y) * view.s}`).join(' L')} Z`} />
                    </View>
                  </>
                ) : (
                  <View pointerEvents="none" style={{
                    position: 'absolute', left: tl.x, top: tl.y, width: h.x * 2 * view.s, height: h.y * 2 * view.s,
                    backgroundColor: T.soil, borderRadius: area.shape === 'circle' ? 9999 : 8, overflow: 'hidden',
                  }}>
                    <SoilLayer w={h.x * 2 * view.s} h={h.y * 2 * view.s} s={view.s} id={area.id} />
                    <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, borderWidth: Math.max(2, rim), borderColor: rimColour, borderRadius: area.shape === 'circle' ? 9999 : 8 }} />
                  </View>
                )}
                {shown.map(({ p, r, state, f }) => (draft?.id === p.id ? { p: draft, r, state, f: footprints(draft, r) } : { p, r, state, f })).map(({ p, r, state, f }) => f.map((fp, i) => (
                  <PlantMark key={`${p.id}-${i}`} fp={fp} r={r} view={view} state={state} count={p.patch ? p.count : undefined}
                    pinned={p.patch ? p.patch.pinned : !!p.spots?.[i]?.pinned}
                    selected={selected?.id === p.id && (!!p.patch || selected.spot === i)}
                    severity={draft?.id === p.id && dragInfo && (p.patch || selected?.spot === i) ? (dragInfo.close === 'clash' ? 'error' : dragInfo.close === 'tight' ? 'warning' : undefined) : worst[p.id]} />
                )))}
                {selectedPlanting?.patch && shown.some(x => x.p.id === selectedPlanting.id) && (() => {
                  const pp = (draft?.id === selectedPlanting.id ? draft : selectedPlanting).patch!;
                  const c = toScreen({ x: pp.x + pp.w / 2, y: pp.y + pp.h / 2 });
                  return <View pointerEvents="none" accessibilityLabel="Resize the patch" style={{ position: 'absolute', left: c.x - 12, top: c.y - 12, width: 24, height: 24, borderRadius: 6, backgroundColor: T.white, borderWidth: 2.5, borderColor: T.green }} />;
                })()}
                {dragInfo?.guides.x != null && <View pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, left: toScreen({ x: dragInfo.guides.x, y: 0 }).x, width: 1, backgroundColor: T.green }} />}
                {dragInfo?.guides.y != null && <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: toScreen({ x: 0, y: dragInfo.guides.y }).y, height: 1, backgroundColor: T.green }} />}
                {rowDraft && placing && records[placing] && rowDraft.map((pt, i) => {
                  const r = records[placing], patch = growsAsPatch(r);
                  const q = toScreen(pt), d = (patch ? defaultPatch(r, area).w : spacingOf(r)) * view.s;
                  return <View key={i} pointerEvents="none" style={{ position: 'absolute', left: q.x - d / 2, top: q.y - d / 2, width: d, height: d, borderRadius: patch ? 6 : 9999, borderWidth: 2, borderStyle: 'dashed', borderColor: T.green, backgroundColor: T.goSoft }} />;
                })}
                <NorthArrow north={north} w={size.w} h={size.h} />
                {placing && (
                  <View pointerEvents="none" style={{ position: 'absolute', left: 12, right: 12, top: 12, alignItems: 'center' }}>
                    <View style={{ backgroundColor: T.white, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 6 }}>
                      <Text style={text.small}>{tool === 'row' ? `Drag a line for a row of ${records[placing]?.identity.names.au.toLowerCase()}` : `Tap where the ${records[placing]?.identity.names.au.toLowerCase()} goes`}</Text>
                    </View>
                  </View>
                )}
              </View>
            </GestureDetector>
            <View pointerEvents="box-none" style={{ position: 'absolute', right: 12, top: 12, gap: 8 }}>
              <Tool label="Undo" onPress={() => setHist(undo)} disabled={!hist.past.length}><ArrowArcLeft size={20} color={T.ink} /></Tool>
              <Tool label="Redo" onPress={() => setHist(redo)} disabled={!hist.future.length}><ArrowArcRight size={20} color={T.ink} /></Tool>
              <Tool label="Zoom in" onPress={() => zoom(1.25)}><MagnifyingGlassPlus size={20} color={T.ink} /></Tool>
              <Tool label="Zoom out" onPress={() => zoom(0.8)}><MagnifyingGlassMinus size={20} color={T.ink} /></Tool>
              <Tool label="Fit the bed" onPress={() => size.w && setView(fitView(area, size))}><ArrowsOutSimple size={20} color={T.ink} /></Tool>
            </View>
            {(errors > 0 || warnings > 0) && (
              <View pointerEvents="none" style={{ position: 'absolute', left: 12, bottom: 12, backgroundColor: T.white, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 6 }}>
                <Text style={[text.small, { color: errors ? T.red : T.heat }]}>{[errors && `${errors} to fix`, warnings && `${warnings} to check`].filter(Boolean).join(' · ')}</Text>
              </View>
            )}
          </View>
          {note && (
            <Pressable onPress={() => setNote(null)} accessibilityRole="button" accessibilityLabel={`${note} Dismiss`} style={{ marginHorizontal: 12, marginTop: 8, backgroundColor: T.card, borderRadius: 12, padding: 10 }}>
              <Text style={text.small}>{note}</Text>
            </Pressable>
          )}
          {placing && records[placing] && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginHorizontal: 12, marginTop: 8 }}>
              <Text style={text.small}>{records[placing].identity.names.au}:</Text>
              {([['one', 'One at a time'], ['row', 'A row']] as const).map(([k, label]) => (
                <Pressable key={k} onPress={() => setTool(k)} accessibilityRole="radio" accessibilityState={{ selected: tool === k }}
                  style={[chip, { height: 36, backgroundColor: tool === k ? T.green : T.card }]}>
                  <Text style={{ fontFamily: F.semi, fontSize: 14, lineHeight: 18, color: tool === k ? T.white : T.ink }}>{label}</Text>
                </Pressable>
              ))}
              <Pressable onPress={fill} accessibilityRole="button" style={[chip, { height: 36, backgroundColor: T.card }]}>
                <Text style={{ fontFamily: F.semi, fontSize: 14, lineHeight: 18, color: T.green }}>Fill the bed</Text>
              </Pressable>
              <Text style={text.small}>{tool === 'row' ? 'Drag across the bed: plants space themselves along it.' : 'Tap where it goes.'}</Text>
            </View>
          )}
          <Scrubber day={day} today={today} setDay={setDay} />
          <Tray items={props.wants.filter(w => records[w.plantId]).map(w => ({ r: records[w.plantId], placed: placedCount[w.plantId] ?? 0, wanted: w.count }))} placing={placing}
            onTap={id => { setSelected(null); setPlacing(placing === id ? null : id); }} onChoose={props.onChoosePlants}
            onDragStart={measure} onDragMove={(id, x, y) => setGhost({ id, x, y })} onDrop={(id, x, y) => { setGhost(null); dropAt(id, x, y); }} />
        </View>
        <View style={wide ? { width: 360, marginRight: 12, marginBottom: 12 } : { maxHeight: '45%', marginHorizontal: 12, marginBottom: 12 }}>{panel}</View>
      </View>
      {ghost && records[ghost.id] && (
        <View pointerEvents="none" style={{ position: 'absolute', left: ghost.x - 20, top: ghost.y - 20, width: 40, height: 40, borderRadius: 999, backgroundColor: `${colourOf(records[ghost.id])}55`, borderWidth: 2, borderColor: colourOf(records[ghost.id]) }} />
      )}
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

/* ---------- A plant (spacing circle) or a patch ---------- */
function PlantMark({ fp, r, view, state, count, pinned, selected, severity }: {
  fp: Footprint; r: PlantRecord; view: View2; state: 'in' | 'soon'; count?: number; pinned: boolean; selected: boolean; severity?: Severity;
}) {
  const colour = colourOf(r);
  const art = hasArt(r.id, r.identity.variantOf);
  const cx = (fp.x - view.ox) * view.s, cy = (fp.y - view.oy) * view.s;
  const W = fp.kind === 'circle' ? fp.r * 2 * view.s : fp.w * view.s, H = fp.kind === 'circle' ? W : fp.h * view.s;
  const edge = selected ? T.green : severity === 'error' ? T.red : severity === 'warning' ? T.heat : colour;
  const label = `${r.identity.names.au}${count ? `, a patch of ${count}` : ''}${state === 'soon' ? ', going in soon' : ''}${severity === 'error' ? ', has a problem' : ''}`;
  return (
    <View pointerEvents="none" accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected }}
      style={{
        position: 'absolute', left: cx - W / 2, top: cy - H / 2, width: W, height: H,
        borderRadius: fp.kind === 'circle' ? 9999 : 6, backgroundColor: state === 'in' ? `${colour}55` : T.glass45,
        borderWidth: selected || severity === 'error' || severity === 'warning' ? 2.5 : 1.5, borderColor: edge,
        borderStyle: state === 'soon' || fp.kind === 'rect' ? 'dashed' : 'solid', alignItems: 'center', justifyContent: 'center', overflow: art ? 'visible' : 'hidden',
      }}>
      {/* A watercolour sticker a little bigger than its space (neighbours overlap a touch); a line icon stays small inside. */}
      {Math.min(W, H) >= 22 && <PlantGlyph id={r.id} variantOf={r.identity.variantOf} size={art ? Math.min(W, H) * 1.4 : Math.min(28, Math.min(W, H) * 0.5)} color={colour} weight="bold" />}
      {count != null && Math.min(W, H) >= 40 && <Text style={{ fontFamily: F.semi, fontSize: 12, lineHeight: 14, color: T.ink }}>{count}</Text>}
      {pinned && <View style={{ position: 'absolute', top: 2, right: 2 }}><PushPin size={12} color={T.ink} weight="fill" /></View>}
    </View>
  );
}

function NorthArrow({ north, w, h }: { north: Pt; w: number; h: number }) {
  if (!w || !h) return null;
  const deg = (Math.atan2(north.x, -north.y) * 180) / Math.PI;
  return (
    <View pointerEvents="none" accessibilityLabel={`North is ${Math.round((deg + 360) % 360)}° from the top of the bed`}
      style={{ position: 'absolute', left: 16, top: 16, width: 32, height: 32, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: `${deg}deg` }] }}>
      <View style={{ width: 0, height: 0, borderLeftWidth: 7, borderRightWidth: 7, borderBottomWidth: 18, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderBottomColor: T.ink }} />
      <Text style={{ fontFamily: F.semi, fontSize: 11, lineHeight: 12, color: T.ink }}>N</Text>
    </View>
  );
}

/* ---------- The date scrubber: the bed week by week ---------- */
function Scrubber({ day, today, setDay }: { day: ISODate; today: ISODate; setDay: (d: ISODate) => void }) {
  const weeks = Math.round((toDay(day) - toDay(today)) / 7);
  const step = (n: number) => setDay(addDays(day, n * 7));
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 12, marginTop: 8 }}>
      <Pressable onPress={() => step(-2)} accessibilityRole="button" accessibilityLabel="Two weeks earlier" style={[round, { width: 40, height: 40 }]}><CaretLeft size={18} color={T.ink} /></Pressable>
      <View style={{ flex: 1, alignItems: 'center' }} accessibilityLiveRegion="polite">
        <Text style={text.strong}>{weeks === 0 ? 'Today' : short(day)}</Text>
        <Text style={text.small}>{weeks === 0 ? 'What’s in the bed now' : weeks > 0 ? `In ${weeks} week${weeks === 1 ? '' : 's'}` : `${-weeks} week${weeks === -1 ? '' : 's'} ago`}</Text>
      </View>
      <Pressable onPress={() => step(2)} accessibilityRole="button" accessibilityLabel="Two weeks later" style={[round, { width: 40, height: 40 }]}><CaretRight size={18} color={T.ink} /></Pressable>
      {weeks !== 0 && (
        <Pressable onPress={() => setDay(today)} accessibilityRole="button" style={[chip, { height: 40 }]}><Text style={{ fontFamily: F.medium, fontSize: 14, lineHeight: 18, color: T.ink }}>Today</Text></Pressable>
      )}
    </View>
  );
}

/* ---------- Plan health: checkPlan's issues for this area ---------- */
function Health({ issues, records, onPick }: { issues: PlanIssue[]; records: Record<string, PlantRecord>; onPick: (i: PlanIssue) => void }) {
  return (
    <View style={[card, { padding: 18, gap: 10, flexShrink: 1 }]}>
      <Text style={text.h2}>Plan health</Text>
      {!issues.length ? (
        <Text style={text.muted}>Nothing to fix. Put plants in from the tray, or tap Auto-arrange.</Text>
      ) : (
        <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={{ gap: 10 }}>
          {issues.map((i, k) => (
            <Pressable key={`${i.plantingId}-${i.code}-${k}`} onPress={() => onPick(i)} accessibilityRole="button"
              style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
              <View style={{ width: 10, height: 10, borderRadius: 999, marginTop: 6, backgroundColor: SEVERITY_COLOUR[i.severity] }} />
              <View style={{ flex: 1 }}>
                <Text style={text.body}><Text style={text.strong}>{records[i.plantId]?.identity.names.au}: </Text>{i.reason}</Text>
                <Text style={text.small}>{i.fix}</Text>
              </View>
            </Pressable>
          ))}
        </ScrollView>
      )}
      <Text style={text.small}>Plant details are drafts, not yet checked.</Text>
    </View>
  );
}

/* ---------- The selected planting ---------- */
function PlantingSheet({ p, spot, r, area, climate, catalogue, issues, all, notes, addNote, harvest, onLog, beginner, onChange, onAdd, onRemove, onClose, onOpen }: {
  p: Planting; spot: number; r: PlantRecord; area: Area; climate: Climate; catalogue: PlantRecord[]; issues: PlanIssue[]; all: Planting[];
  notes: JournalEntry[]; addNote: (text: string) => string | null; harvest?: HarvestInfo; onLog?: (grams: number) => string | null; beginner: boolean;
  onChange: (p: Planting) => void; onAdd: (p: Planting) => void; onRemove: () => void; onClose: () => void; onOpen: () => void;
}) {
  const g = inGround(p, r, climate), pick = picksOf(p, r, climate);
  const methods = r.start.methods.filter(m => m.ok);
  const next = r.harvest.pick === 'once' && r.life.cycle !== 'perennial'
    ? nextCrops(catalogue, area, climate, g.to, { afterFamily: r.identity.family, withinWeeks: 4 }) : [];
  const pinned = p.patch ? p.patch.pinned : !!p.spots?.[spot]?.pinned;
  const shift = (weeks: number) => onChange({ ...p, plantedOn: addDays(p.plantedOn, weeks * 7) });
  return (
    <View style={[card, { padding: 18, gap: 10, flexShrink: 1 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Pressable onPress={onOpen} accessibilityRole="link" style={{ flex: 1 }}>
          <Text style={[text.h2, { color: T.green }]} numberOfLines={1}>{r.identity.names.au}</Text>
        </Pressable>
        <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" style={round}><X size={18} color={T.ink} /></Pressable>
      </View>
      <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={{ gap: 10 }}>
        {issues.map((i, k) => (
          <View key={`${i.code}-${k}`} style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ width: 10, height: 10, borderRadius: 999, marginTop: 6, backgroundColor: SEVERITY_COLOUR[i.severity] }} />
            <View style={{ flex: 1 }}><Text style={text.body}>{i.reason}</Text><Text style={text.small}>{i.fix}</Text></View>
          </View>
        ))}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Pressable onPress={() => shift(-1)} accessibilityRole="button" accessibilityLabel="A week earlier" style={[round, { width: 40, height: 40 }]}><CaretLeft size={18} color={T.ink} /></Pressable>
          <View style={{ flex: 1 }}>
            <Text style={text.strong}>In from {short(p.plantedOn)}</Text>
            <Text style={text.small}>{pick ? `Picking ${short(pick.first)} to ${short(pick.last)}` : `In the ground until ${short(g.to)}`}</Text>
          </View>
          <Pressable onPress={() => shift(1)} accessibilityRole="button" accessibilityLabel="A week later" style={[round, { width: 40, height: 40 }]}><CaretRight size={18} color={T.ink} /></Pressable>
        </View>
        {methods.length > 1 && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {methods.map(m => (
              <Pressable key={m.method} onPress={() => onChange({ ...p, method: m.method })} accessibilityRole="radio" accessibilityState={{ selected: p.method === m.method }}
                style={[chip, { height: 36 }, p.method === m.method && { backgroundColor: T.green }]}>
                <Text style={{ fontFamily: F.medium, fontSize: 13, lineHeight: 18, color: p.method === m.method ? T.white : T.ink }}>{m.method}</Text>
              </Pressable>
            ))}
          </View>
        )}
        {p.patch ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text style={[text.body, { flex: 1 }]}>{p.count} plants in {p.patch.w} × {p.patch.h} cm</Text>
            <Pressable onPress={() => onChange({ ...p, count: Math.max(1, p.count - 1) })} accessibilityRole="button" accessibilityLabel="One fewer" style={[round, { width: 40, height: 40 }]}><Text style={text.strong}>−</Text></Pressable>
            <Pressable onPress={() => onChange({ ...p, count: p.count + 1 })} accessibilityRole="button" accessibilityLabel="One more" style={[round, { width: 40, height: 40 }]}><Text style={text.strong}>+</Text></Pressable>
          </View>
        ) : (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text style={[text.body, { flex: 1 }]}>{p.count} plant{p.count === 1 ? '' : 's'}, {spacingOf(r)} cm apart</Text>
            <Pressable onPress={() => { const s = p.spots![spot]; onChange(addSpot(p, { x: s.x + spacingOf(r), y: s.y })); }} accessibilityRole="button" style={[chip, { height: 40 }]}>
              <Text style={{ fontFamily: F.medium, fontSize: 14, lineHeight: 18, color: T.ink }}>Add one</Text>
            </Pressable>
          </View>
        )}
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          <Pressable onPress={() => onChange(togglePin(p, spot))} accessibilityRole="switch" accessibilityState={{ checked: pinned }} style={[chip, { height: 40 }, pinned && { backgroundColor: T.green }]}>
            <PushPin size={16} color={pinned ? T.white : T.ink} /><Text style={{ fontFamily: F.medium, fontSize: 14, lineHeight: 18, color: pinned ? T.white : T.ink }}>{pinned ? 'Pinned' : 'Pin here'}</Text>
          </Pressable>
          <Pressable onPress={onRemove} accessibilityRole="button" style={[chip, { height: 40, backgroundColor: T.redSoft }]}>
            <Trash size={16} color={T.red} /><Text style={{ fontFamily: F.medium, fontSize: 14, lineHeight: 18, color: T.red }}>{p.patch || p.count === 1 ? 'Remove' : 'Remove this one'}</Text>
          </Pressable>
        </View>
        {next.length > 0 && (
          <>
            <Text style={text.label}>After it comes out ({short(g.to)}), follow with</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {next.map(n => (
                <Pressable key={n.record.id} onPress={() => onAdd(followOn(p, r, n.record, area, n.plantOn, all.map(x => x.id)))} accessibilityRole="button" style={[chip, { height: 40 }]}>
                  <Text style={{ fontFamily: F.medium, fontSize: 14, lineHeight: 18, color: T.ink }}>{n.record.identity.names.au}, {short(n.plantOn)}</Text>
                </Pressable>
              ))}
            </View>
          </>
        )}
        {isPinned(p) && <Text style={text.small}>Auto-arrange leaves pinned plants where they are.</Text>}
        {harvest && (
          <View style={{ gap: 6 }}>
            <Text style={text.strong}>Harvest</Text>
            <Text style={text.small}>{harvestLine(harvest, beginner)}</Text>
            {onLog ? <QuickLog key={p.id} label={r.identity.names.au} onLog={onLog} /> : null}
          </View>
        )}
        <PlantNotes key={p.id} notes={notes} addNote={addNote} />
      </ScrollView>
    </View>
  );
}

/* ---------- A planting's journal notes (M3) ---------- */
function PlantNotes({ notes, addNote }: { notes: JournalEntry[]; addNote: (text: string) => string | null }) {
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);
  return (
    <View style={{ gap: 6 }}>
      <Text style={text.label}>Notes</Text>
      {[...notes].sort((a, b) => (a.id < b.id ? 1 : -1)).slice(0, 5).map(n => (
        <Text key={n.id} style={text.body}><Text style={text.small}>{short(n.date)} </Text>{n.text}</Text>
      ))}
      <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
        <TextInput value={draft} onChangeText={setDraft} placeholder="Add a note" maxLength={2000} accessibilityLabel="A note about this plant" placeholderTextColor={T.placeholder}
          style={{ flex: 1, fontFamily: F.sans, fontSize: 15, color: T.ink, backgroundColor: T.tile, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8 }} />
        <Pressable onPress={() => { const e = addNote(draft); setError(e); if (!e) setDraft(''); }} accessibilityRole="button" style={[chip, { height: 38 }]}>
          <Text style={{ fontFamily: F.medium, fontSize: 14, lineHeight: 18, color: T.green }}>Save</Text>
        </Pressable>
      </View>
      {error && <Text style={[text.small, { color: T.red }]}>{error}</Text>}
    </View>
  );
}
