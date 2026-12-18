import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Image, Platform, Pressable, Text, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { GestureDetector, usePanGesture, usePinchGesture, useSimultaneousGestures } from 'react-native-gesture-handler';
import {
  ArrowArcLeft, ArrowArcRight, ArrowsOutSimple, CaretLeft, CaretRight, ImageSquare, MagicWand, MagnetStraight, Ruler, X, MagnifyingGlassMinus, MagnifyingGlassPlus, Plant as PlantIcon, Plus,
} from 'phosphor-react-native';

import {
  type Area, type AreaKind, type Garden, type Handle, type History, KIND_WORD, LINE_CM, SNAP_ALL, SNAP_NONE, type Site, type Snaps, lineLength, snap, PEN_KINDS, type PlanImage, type Pt, areaAt, isDrawn, newId, outline, toLocal, areaM2, bounds, commit, corners,
  gardenBounds, halfSize, historyOf, isPlanting, moveArea, newArea, overlapping, redo, resizeArea, rotateTowards, toMap,
  materialOf, undo,
} from '../domain/gardenMap';
import { MATERIAL_COLOUR, SoilLayer, rimCm } from './Materials';
import { AreaSheet, AddAreaSheet } from './AreaSheet';
import { PotExtras, PotGardenPanel } from './PotPanels';
import { SunLayer, SunPanel } from './SunMap';
import { type SunSeason, bestSpots, sunGrid } from '../domain/sunMap';
import { type Want, mergeWants } from '../domain/arrange';
import type { SeasonSun } from '../domain/checkPlan';
import { type ISODate, addDays, toDay } from '../domain/dates';
import { type Fit, type PlaceInput, addToArea, bedFits, moveTo, takeOut, toPlace } from '../domain/placing';
import { addPots, bedForLeftovers, emptyPot, fillGarden, potInZone, resizePot, zoneSummary } from '../domain/pots';
import type { Planting } from '../domain/plantings';
import { type Casters, areaSun } from '../domain/shade';
import { type PlanCorner, insidePlan, movePlan, placePlan, planCorners, planHeight, planToMap, resizePlan, scalePlan, turnNorth, turnPlan } from '../domain/planImage';
import { CLOSE_CM, addCorner, boxFrom, canFinish, closes, cornersOf, moveCorner, onCorner, penPoint, removeCorner, shapeFromPen, sideMiddles, tooSmall } from '../domain/drawing';
import { distance, gaps } from '../domain/measure';
import { latLonAt, tilesFor } from '../domain/site';
import { IMAGERY_CREDIT, esriReady, imageryTile } from '../data/esri';
import { FindPlot } from './FindPlot';
import { DrawBar, type DrawTool } from './DrawBar';
import { PlanSheet } from './PlanSheet';
import { canPickPlan } from './planFile';
import { MonthBar, monthIndex, monthsFrom } from './MonthBar';
import { type MonthPlanting, PlannerPanel, type PlannerRow, type SuggestedRow } from './PlannerPanel';
import { PlantSprite, hasArt } from './icons';
import { dropInBed, dropInPots, fitsOnGrid, planRows, setPlanted, startDay, stateOf, stillSuggested, trimTo } from '../domain/planner';
import { monthLists } from '../domain/picture';
import type { Ambition } from '../domain/whatYouNeed';
import { ToolRail } from './ToolRail';
import { type YearPick, type YearRow, YearTimeline } from './YearTimeline';
import { bedYear, familyBefore, gapCrops, shiftWithFollowers } from '../domain/yearPlan';
import { clearPlanned, planSeason, topUpMonth, type SeasonResult } from '../domain/planYear';
import { type TooMuch, gapWants } from '../domain/family';
import { Confirm, Working, type WorkingState, nextPaint, workingClock } from './Loading';
import { monthRows, monthsShort, seasonOf, seasonRows, seasonWants, seasonsAhead, shortMonths } from '../domain/seasonPlan';
import { Tray } from './Tray';
import { inGround, overlapsInTime } from '../domain/plantings';
import type { PlantRecord } from '../domain/schema';
import { Button, Header } from './kit';
import { F, SANS, SANS_SEMI, T, card, chip, round, text } from './theme';

/*
 * On the dashboard this canvas is two pages (ADR 0013): the Garden page's layout (purpose 'layout': drawing, the photo,
 * the sun map; no plants) and Grow's planner (purpose 'plan': the beds a month at a time with no photo, plants drawn at
 * their stage, the planner's panel, and plants dragged onto beds on a 10 cm grid or into new pots in a pot garden).
 *
 * The garden map (M1): the whole garden to scale, north up. Drag an area to move it (it snaps to 10 cm and to other
 * areas' edges), drag a corner to resize, drag the round handle to turn it, tap it for exact sizes. Pan with one
 * finger on empty ground (or the mouse), pinch or scroll to zoom. Undo and redo; arrow keys nudge on the web.
 *
 * ONE pan gesture on the canvas does all the dragging: on press it works out what's under the finger (a handle of the
 * selected area, an area, or bare ground) and the drag goes to that. Separate gestures per area and handle competed
 * with the ground's pan and lost (studio learning P-16). Geometry lives in src/domain/gardenMap.ts.
 *
 * Plant your beds (the second mode): the plan's plants sit in a tray with how many are in so far. Pick one up (tap it)
 * and every bed shows how well it suits that crop, green, amber or grey with a short reason; tap a bed (or drag the
 * plant onto it) to put it in without moving what's there. Tap a bed with nothing picked up to open its editor. Fill
 * my beds shares out everything left; Undo takes back the last change. Areas can't be moved in this mode.
 *
 * Drawing (step 2 of the overlay plan): pick what to add, then drag a box on the map (a circle for pots, bags and
 * trees), or tap corners with the pen for the house, a shed, a path or a fence. Side lengths show while drawing and on
 * the selected area. Geometry is in src/domain/drawing.ts.
 *
 * Measuring and snapping (step 3): the snapping menu switches the grid, other shapes' edges and corners, and the pen's
 * right angles on and off (Ctrl gives one free move on the web). While an area is dragged, dashed distance lines show
 * the gap to its nearest neighbours. The ruler measures by dragging; measurements stay until cleared.
 *
 * Find my plot (ADR 0012): search an address and the map jumps there over Esri's aerial photo; tapping the house pins
 * the garden to that spot (the point is kept, never the address). The photo lies under everything, true to size, and
 * can be moved to line up with what's already drawn.
 *
 * Trace a plan (ADR 0011): a picture of the plot lies under the map. While its sheet is open and it isn't locked, the
 * drag goes to the picture (move, size from a corner, turn) instead of the beds. Setting the scale: two taps mark a
 * length the person knows, and the picture stretches so that length is true (planImage.ts). The sheet also turns north.
 */

const short = (d: ISODate) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', timeZone: 'UTC' });

interface View2 { s: number; ox: number; oy: number } // pixels per cm, and the map point (cm) at the canvas's top-left
const MIN_S = 0.05, MAX_S = 4;
const clampS = (s: number) => Math.min(MAX_S, Math.max(MIN_S, s));
/** The view that shows the whole garden (and its plan image, if any) in a canvas of this size. */
function fitView(list: Area[], size: { w: number; h: number }, pad = 0, plan?: PlanImage, site?: Site): View2 {
  let b = gardenBounds(list);
  // A garden found on the aerial photo but with nothing drawn yet: show 60 m around its spot.
  if (site && !list.length && !plan) b = { minX: site.x - 3000, minY: site.y - 3000, maxX: site.x + 3000, maxY: site.y + 3000 };
  if (plan) {
    const cs = Object.values(planCorners(plan));
    const pb = { minX: Math.min(...cs.map(c => c.x)), minY: Math.min(...cs.map(c => c.y)), maxX: Math.max(...cs.map(c => c.x)), maxY: Math.max(...cs.map(c => c.y)) };
    b = list.length ? { minX: Math.min(b.minX, pb.minX), minY: Math.min(b.minY, pb.minY), maxX: Math.max(b.maxX, pb.maxX), maxY: Math.max(b.maxY, pb.maxY) } : pb;
  }
  const w = Math.max(1, size.w - 2 * pad), h = Math.max(1, size.h - 2 * pad);
  const s = clampS(Math.min(w / (b.maxX - b.minX), h / (b.maxY - b.minY)));
  return { s, ox: b.minX - (size.w / s - (b.maxX - b.minX)) / 2, oy: b.minY - (size.h / s - (b.maxY - b.minY)) / 2 };
}

/** The snapping switches last chosen, kept for the session (a new map opens with them). */
let lastSnaps: Snaps = SNAP_ALL;

/** A plant drawn small inside its bed on the map: cm in the area's own frame. */
export interface MiniPlant {
  x: number; y: number; w: number; h: number; round: boolean; colour?: string;
  /** The planting it belongs to, which of its plants it is, and its name (to drag it to another bed, or out). */
  id?: string; spot?: number; name?: string;
  /** The planner (ADR 0013): which plant, its stage in the month shown, and whether it's been ticked planted. */
  plantId?: string; variantOf?: string; stage?: 'seedling' | 'grown' | 'flowering' | 'picking'; planted?: boolean;
}

export function GardenMap(props: {
  garden: Garden; save: (g: Garden) => void; onBack: () => void; onPlan: (areaId: string, fromPlanting?: boolean) => void; layoutAreaId?: string;
  /** Today's plants in each area (M2). */
  plantsIn?: Record<string, MiniPlant[]>;
  /** The garden's latitude, for the shade estimate on a selected bed; absent without a postcode. */
  lat?: number;
  /** The tallest plant in each planting area (shade.ts plantedCasters), for the shade estimate. */
  casters?: Casters;
  /** Plant your beds: absent until the climate and the garden's plantings are loaded. */
  place?: {
    input: Omit<PlaceInput, 'garden' | 'from' | 'sun'>; wants: Want[]; today: ISODate;
    setPlantings: (list: Planting[]) => void; onChoose: () => void;
    /** Feed my family's "To cover more", as extra plantings (family.ts gapExtras): Fill my garden and Plan my year add them. */
    gaps?: Want[];
    /** The plan's counts grew to take in the gaps (after a fill that put something in). */
    onGrow?: (wants: Want[]) => void;
    /** Plan my year made a new plan: it needs confirming again before its sowing and planting jobs show. */
    onReplan?: () => void;
  };
  /** Open in Plant your beds. */
  startPlanting?: boolean;
  /** On the dashboard, a bed opens in place (one canvas): its editor, and going back to the whole garden. */
  renderBed?: (areaId: string, onBack: () => void) => React.ReactNode;
  /** The dashboard layout (wide screens): tools on the left, months under the map, plants on the right (or what's selected). */
  desk?: boolean;
  /** The plants in each area on a day (the month picked under the map); plantsIn is today's. */
  plantsAt?: (day: ISODate) => Record<string, MiniPlant[]>;
  /** The whole catalogue (adding plants beyond the plan, and crops to follow others). */
  catalogue?: PlantRecord[];
  onAddPlant?: (id: string) => void;
  onSetCount?: (id: string, n: number) => void;
  /**
   * On the dashboard (ADR 0013): 'layout' is the Garden page (beds and structures only, no plants); 'plan' is Grow's
   * planner (the beds a month at a time with no photo underneath, plants dragged in from the panel). Phones ignore it.
   */
  purpose?: 'layout' | 'plan';
  /** Layout: go to the planner. Plan: go to the layout. */
  onSwitch?: () => void;
  /** The planner: what's suggested for the family, how much of it to aim for, and adding a suggestion to the plan. */
  planner?: { suggested: SuggestedRow[] | null; ambition: Ambition; onAmbition: (a: Ambition) => void; onAccept: (id: string, count: number) => void;
    /** Plan health: crops grown past what the family eats or keeps (family.ts tooMuch). */
    tooMuch?: TooMuch[] };
  /** The plan image to trace over (ADR 0011): its URL once loaded, and storing or removing a picture. */
  planImage?: { url: string | null; pick: () => Promise<{ path: string; pxW: number; pxH: number } | null>; remove: (path: string) => void };
}) {
  const { width: winW } = useWindowDimensions();
  const wide = winW >= 900;
  const [hist, setHist] = useState<History<Record<string, Area>>>(() => historyOf(props.garden.areas));
  const areas = hist.present;
  const list = useMemo(() => Object.values(areas), [areas]);
  // The garden as drawn now, for the selected bed's shade estimate (recomputed only when the drawing changes).
  const drawn = useMemo(() => ({ ...props.garden, areas }), [props.garden, areas]);
  const [selected, setSelectedId] = useState<string | null>(null);
  // The corner picked on a drawn shape (its handle is filled; Delete or the sheet takes it away).
  const [corner, setCorner] = useState<number | null>(null);
  const setSelected = useCallback((id: string | null) => { setSelectedId(id); setCorner(null); }, []);
  const [adding, setAdding] = useState(false);
  // The dashboard plants from the panel at any time, so it never opens in Plant your beds (it has no Done button there).
  const [mode, setMode] = useState<'draw' | 'plant'>(props.startPlanting && !props.desk ? 'plant' : 'draw');
  const [armed, setArmed] = useState<string | null>(null);
  // The garden's year (Y2): the map or the year timeline, and the bar or gap picked on it.
  const [canvasMode, setCanvasMode] = useState<CanvasMode>('map');
  // The sun map (where beds would do best): the season shown, or off.
  const [sunSeason, setSunSeason] = useState<SunSeason | null>(null);
  // The bed open in place on the dashboard (one canvas), if any.
  const [openBed, setOpenBed] = useState<string | null>(null);
  const openArea = (id: string, fromPlanting?: boolean) => (props.desk && props.renderBed ? (setOpenBed(id), setSelected(null)) : props.onPlan(id, fromPlanting));
  const [yearPick, setYearPick] = useState<YearPick>(null);
  // The day plants go in from: today unless the person steps it on (the plantings may load after the map opens).
  const [pickedFrom, setFrom] = useState<ISODate | null>(null);
  const from = pickedFrom ?? props.place?.today ?? '';
  const [toast, setToast] = useState<{ text: string; undo?: Planting[]; dropAreas?: string[] } | null>(null);
  const [ghost, setGhost] = useState<{ id: string; x: number; y: number } | null>(null);
  // Trace a plan: the sheet, a drag in progress, the scale marks (null when not setting the scale), and the upload.
  const [planOpen, setPlanOpen] = useState(false);
  const [planDraft, setPlanDraft] = useState<PlanImage | null>(null);
  const [marks, setMarks] = useState<Pt[] | null>(null);
  const [planBusy, setPlanBusy] = useState(false);
  const [planError, setPlanError] = useState<string | undefined>();
  const plan = props.garden.plan;
  // Find my plot: the place found by a search while waiting for the tap that pins it, the photo being moved, and its drag.
  const site = props.garden.site;
  const [found, setFound] = useState<Site | null>(null);
  const [movingPhoto, setMovingPhoto] = useState(false);
  const [siteDraft, setSiteDraft] = useState<Site | null>(null);
  const shownSite = esriReady ? (found ?? (site?.shown ? site : null)) : null;
  // Drawing a new area: what, how, and the pen's corners so far; the box being dragged out; the pointer, for the pen's
  // next side (web); and the modifier keys (Shift square, Alt from the middle, Ctrl no snapping).
  const [drawing, setDrawing] = useState<{ kind: AreaKind; tool: DrawTool; pts: Pt[] } | null>(null);
  const [boxDraft, setBoxDraft] = useState<Area | null>(null);
  const [cursor, setCursor] = useState<{ at: Pt; free: boolean } | null>(null);
  const mods = useRef({ shift: false, alt: false, ctrl: false });
  // Snapping switches, the menu that holds them, and the ruler with its measurements (for this visit to the map).
  const [snaps, setSnapsState] = useState<Snaps>(lastSnaps);
  const setSnaps = (n: Snaps) => { lastSnaps = n; setSnapsState(n); };
  const [snapMenu, setSnapMenu] = useState(false);
  const [ruling, setRuling] = useState(false);
  const [measures, setMeasures] = useState<{ a: Pt; b: Pt }[]>([]);
  const [measuring, setMeasuring] = useState<{ a: Pt; b: Pt } | null>(null);
  const snapsRef = useRef(snaps), rulingRef = useRef(ruling);
  /** The snapping in force now: none while Ctrl is held. */
  const snapNow = () => (mods.current.ctrl ? SNAP_NONE : snapsRef.current);
  const adjusting = planOpen && !!plan && !plan.locked && !marks && mode === 'draw' && !movingPhoto && !found;
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [view, setView] = useState<View2>({ s: 0.5, ox: -50, oy: -50 });
  // The gesture's callbacks read the latest values through refs (they may be built before the last render).
  const viewRef = useRef(view), areasRef = useRef(areas), selectedRef = useRef(selected), modeRef = useRef(mode);
  const planRef = useRef(plan), adjustingRef = useRef(adjusting), marksRef = useRef(marks), drawingRef = useRef(drawing);
  const penTapRef = useRef<(p: Pt) => void>(() => undefined), boxDoneRef = useRef<(a: Area) => void>(() => undefined);
  const foundRef = useRef(found), movingPhotoRef = useRef(movingPhoto), siteRef = useRef(site), cornerRef = useRef(corner), armedRef = useRef(armed);
  const pinTapRef = useRef<(p: Pt) => void>(() => undefined), saveSiteRef = useRef<(s: Site | undefined) => void>(() => undefined);
  const finishPenRef = useRef<() => void>(() => undefined);
  const tapBedRef = useRef<(a: Area) => void>(() => undefined);
  // The planner (ADR 0013): taps and drags go to plants and beds; nothing on the map moves.
  const plannerRef = useRef(false);
  const placeRef = useRef(props.place);
  const shownPlantsRef = useRef<Record<string, MiniPlant[]> | undefined>(undefined);
  useEffect(() => { placeRef.current = props.place; });
  const tapArea = useRef<Area | null>(null);
  useEffect(() => {
    viewRef.current = view; areasRef.current = areas; selectedRef.current = selected; modeRef.current = mode;
    planRef.current = plan; adjustingRef.current = adjusting; marksRef.current = marks; drawingRef.current = drawing;
    snapsRef.current = snaps; rulingRef.current = ruling;
    foundRef.current = found; movingPhotoRef.current = movingPhoto; siteRef.current = site; cornerRef.current = corner;
    armedRef.current = props.desk && placeRef.current ? armed : null;
  });
  const canvas = useRef<React.ComponentRef<typeof View>>(null);

  // Save each change, a moment after the last one (not during a drag).
  const { save, garden } = props;
  useEffect(() => {
    if (areas === garden.areas) return undefined;
    const t = setTimeout(() => save({ ...garden, areas }), 400);
    return () => clearTimeout(t);
  }, [areas, garden, save]);

  // The plan image and north are saved straight away, with the beds as drawn now.
  const savePlan = useCallback((p: PlanImage | undefined) => {
    const g: Garden = { ...garden, areas, plan: p };
    if (!p) delete g.plan;
    save(g);
  }, [garden, areas, save]);
  const saveNorth = useCallback((deg: number) => save({ ...garden, areas, northDeg: deg }), [garden, areas, save]);
  const saveSite = useCallback((st: Site | undefined) => {
    const g: Garden = { ...garden, areas, site: st };
    if (!st) delete g.site;
    save(g);
  }, [garden, areas, save]);
  useEffect(() => { saveSiteRef.current = saveSite; });
  const savePlanRef = useRef(savePlan), planOpenRef = useRef(planOpen);
  useEffect(() => { savePlanRef.current = savePlan; planOpenRef.current = planOpen; });

  const putArea = useCallback((a: Area) => setHist(h => commit(h, { ...h.present, [a.id]: a })), []);
  const remove = useCallback((id: string) => { setHist(h => { const next = { ...h.present }; delete next[id]; return commit(h, next); }); setSelected(null); }, [setSelected]);

  const fit = useCallback(() => { if (size.w && size.h) setView(fitView(list, size, 0, plan, site)); }, [list, size, plan, site]);
  // Fit once per garden, and again when planting starts or the planting panel changes the map's height a lot.
  const [fittedFor, setFittedFor] = useState<string | null>(null);
  const fitKey = mode === 'plant' ? `${props.garden.id}|plant|${Math.round(size.h / 120)}` : props.garden.id;
  if (size.w && size.h && fittedFor !== fitKey) { setFittedFor(fitKey); setView(mode === 'plant' && list.some(isPlanting) ? fitView(list.filter(isPlanting), size, 48) : fitView(list, size, 0, plan, site)); }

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
  type Target = { kind: 'ground' } | { kind: 'area'; area: Area } | { kind: 'corner'; area: Area; handle: Handle } | { kind: 'turn'; area: Area; from: Pt }
    | { kind: 'plan'; plan: PlanImage; how: 'move' | 'turn' | PlanCorner; from: Pt } | { kind: 'box'; from: Pt } | { kind: 'ruler'; from: Pt }
    | { kind: 'site'; site: Site }
    | { kind: 'vertex'; area: Area; i: number } | { kind: 'mid'; area: Area; i: number; at: Pt }
    | { kind: 'plant'; area: Area; id: string; spot: number; name: string };
  const target = useRef<Target>({ kind: 'ground' });
  const panStart = useRef(view);
  const panned = useRef(0);
  const [draft, setDraft] = useState<Area | null>(null);
  const [plantDrag, setPlantDrag] = useState<{ name: string; x: number; y: number } | null>(null);
  const tapAt = useRef<Pt | null>(null);
  const dropPlantRef = useRef<(id: string, spot: number, from: Area, at: Pt) => void>(() => undefined);
  const HIT = 22; // px around a handle that counts as pressing it

  /** The plant drawn under a map point in an area, if any. */
  const plantHit = (a: Area, at: Pt, s: number) => {
    const l = toLocal(a, at);
    return (shownPlantsRef.current?.[a.id] ?? []).find(m => m.id && (m.round ? Math.hypot(l.x - m.x, l.y - m.y) <= Math.max(m.w / 2, 10 / s) : Math.abs(l.x - m.x) <= m.w / 2 && Math.abs(l.y - m.y) <= m.h / 2));
  };
  const targetAt = (sx: number, sy: number): Target => {
    const v = viewRef.current;
    const at = { x: v.ox + sx / v.s, y: v.oy + sy / v.s };
    const pl = planRef.current;
    if (adjustingRef.current && pl) {
      // Adjusting the plan image: its handles, then the picture itself; beds stay put.
      for (const [how, p] of planHandlePoints(pl, v.s)) {
        const q = { x: (p.x - v.ox) * v.s, y: (p.y - v.oy) * v.s };
        if (Math.hypot(q.x - sx, q.y - sy) <= HIT) return { kind: 'plan', plan: pl, how, from: p };
      }
      return insidePlan(pl, at) ? { kind: 'plan', plan: pl, how: 'move', from: at } : { kind: 'ground' };
    }
    const sel = selectedRef.current ? areasRef.current[selectedRef.current] : null;
    if (sel && isDrawn(sel)) {
      // A drawn shape: its corners, then the middles of its sides (a new corner).
      const near = (p: Pt) => Math.hypot((p.x - v.ox) * v.s - sx, (p.y - v.oy) * v.s - sy) <= HIT;
      const i = (outline(sel) ?? []).findIndex(near);
      if (i >= 0) return { kind: 'vertex', area: sel, i };
      const m = sideMiddles(sel).find(([, p]) => near(p));
      if (m) return { kind: 'mid', area: sel, i: m[0], at: m[1] };
    }
    if (sel) {
      for (const [h, p] of handlePoints(sel, v.s)) {
        const q = { x: (p.x - v.ox) * v.s, y: (p.y - v.oy) * v.s };
        if (Math.hypot(q.x - sx, q.y - sy) <= HIT) return h === 'turn' ? { kind: 'turn', area: sel, from: p } : { kind: 'corner', area: sel, handle: h };
      }
      // A plant in the selected bed: drag it to another bed, a pot garden, or off the beds to take it out.
      if (placeRef.current && isPlanting(sel)) {
        const hit = plantHit(sel, at, v.s);
        if (hit?.id) return { kind: 'plant', area: sel, id: hit.id, spot: hit.spot ?? 0, name: hit.name ?? 'Plant' };
      }
    }
    const a = areaAt(Object.values(areasRef.current), at, selectedRef.current, HIT / v.s);
    return a ? { kind: 'area', area: a } : { kind: 'ground' };
  };
  const shapedPlan = (t: Target, tx: number, ty: number): PlanImage | null => {
    if (t.kind !== 'plan') return null;
    const s = viewRef.current.s;
    if (t.how === 'move') return movePlan(t.plan, tx / s, ty / s);
    if (t.how === 'turn') return turnPlan(t.plan, { x: t.from.x + tx / s, y: t.from.y + ty / s });
    return resizePlan(t.plan, t.how, tx / s, ty / s);
  };
  /** A drawn point pulled onto another shape's corner nearby (16 px), when edges snap. */
  const toCorner = (p: Pt, sn: Snaps, skip?: string): Pt => (sn.edges ? onCorner(p, cornersOf(Object.values(areasRef.current).filter(a => a.id !== skip)), 16 / viewRef.current.s) : p);
  /** Where a dragged corner goes: on the grid (or a nearby corner of another shape). */
  const cornerAt = (sx: number, sy: number, skip: string): Pt => {
    const v = viewRef.current, sn = snapNow(), p = { x: v.ox + sx / v.s, y: v.oy + sy / v.s };
    const g = sn.grid ? { x: snap(p.x), y: snap(p.y) } : p;
    return toCorner(g, sn, skip);
  };
  const reshaped = (t: Target, sx: number, sy: number): Area | null => {
    if (t.kind === 'vertex') return moveCorner(t.area, t.i, cornerAt(sx, sy, t.area.id));
    if (t.kind === 'mid') return moveCorner(addCorner(t.area, t.i, t.at), t.i + 1, cornerAt(sx, sy, t.area.id));
    return null;
  };
  const shaped = (t: Target, tx: number, ty: number): Area | null => {
    const s = viewRef.current.s, sn = snapNow();
    // Snapped while dragging too, so the distance lines show where it will land.
    if (t.kind === 'area') return moveArea(t.area, tx / s, ty / s, Object.values(areasRef.current), sn);
    if (t.kind === 'corner') return resizeArea(t.area, t.handle, tx / s, ty / s, sn.grid);
    if (t.kind === 'turn') return rotateTowards(t.area, { x: t.from.x + tx / s, y: t.from.y + ty / s });
    return null;
  };

  const groundPan = usePanGesture({
    runOnJS: true,
    disableReanimated: true, // plain JS callbacks with React state; no worklets on the map
    onBegin: e => {
      panned.current = 0;
      if (plannerRef.current) {
        // The planner: a plant in any bed can be dragged to another bed, a pot garden, or off the beds to take it out;
        // otherwise a tap on a bed puts the picked-up plant in (or opens the bed), and a drag pans.
        const v = viewRef.current;
        const at = { x: v.ox + e.x / v.s, y: v.oy + e.y / v.s };
        tapAt.current = at;
        for (const a of Object.values(areasRef.current).filter(isPlanting)) {
          const hit = plantHit(a, at, v.s);
          if (hit?.id) { target.current = { kind: 'plant', area: a, id: hit.id, spot: hit.spot ?? 0, name: hit.name ?? 'Plant' }; tapArea.current = a; return; }
        }
        tapArea.current = areaAt(Object.values(areasRef.current).filter(a => isPlanting(a) || (armedRef.current && a.kind === 'pot garden')), at);
        target.current = { kind: 'ground' };
        return;
      }
      if (modeRef.current === 'plant' || armedRef.current) {
        // Planting: nothing moves; a tap on a bed puts the picked-up plant in (or opens the bed).
        const v = viewRef.current;
        tapAt.current = { x: v.ox + e.x / v.s, y: v.oy + e.y / v.s };
        tapArea.current = areaAt(Object.values(areasRef.current).filter(a => isPlanting(a) || (armedRef.current && a.kind === 'pot garden')), tapAt.current);
        target.current = { kind: 'ground' };
        return;
      }
      if (movingPhotoRef.current && siteRef.current) {
        // Moving the aerial photo: any drag on the map moves it.
        target.current = { kind: 'site', site: siteRef.current };
        return;
      }
      if (rulingRef.current) {
        // The ruler: the drag is the measurement.
        const v = viewRef.current;
        target.current = { kind: 'ruler', from: toCorner({ x: v.ox + e.x / v.s, y: v.oy + e.y / v.s }, snapNow()) };
        return;
      }
      if (marksRef.current || drawingRef.current || foundRef.current) {
        // Setting the scale or drawing with the pen: a tap marks a point; a drag still pans. Drawing a box: the drag is the box.
        const v = viewRef.current;
        tapAt.current = { x: v.ox + e.x / v.s, y: v.oy + e.y / v.s };
        target.current = drawingRef.current?.tool === 'box' ? { kind: 'box', from: toCorner(tapAt.current, snapNow()) } : { kind: 'ground' };
        return;
      }
      const t = targetAt(e.x, e.y);
      target.current = t;
      if (t.kind === 'area' && t.area.id !== selectedRef.current) setSelected(t.area.id);
      if (t.kind === 'vertex') setCorner(t.i);
    },
    onActivate: () => { panStart.current = viewRef.current; },
    onUpdate: e => {
      panned.current = Math.max(panned.current, Math.abs(e.translationX) + Math.abs(e.translationY));
      const t = target.current;
      if (t.kind === 'ground') {
        const v = panStart.current;
        setView({ ...v, ox: v.ox - e.translationX / v.s, oy: v.oy - e.translationY / v.s });
      } else if (t.kind === 'plant') {
        setPlantDrag({ name: t.name, x: e.x, y: e.y });
      } else if (t.kind === 'vertex' || t.kind === 'mid') {
        setDraft(reshaped(t, e.x, e.y));
      } else if (t.kind === 'site') {
        const s = viewRef.current.s;
        setSiteDraft({ ...t.site, x: t.site.x + e.translationX / s, y: t.site.y + e.translationY / s });
      } else if (t.kind === 'ruler') {
        const v = viewRef.current;
        setMeasuring({ a: t.from, b: toCorner({ x: v.ox + e.x / v.s, y: v.oy + e.y / v.s }, snapNow()) });
      } else if (t.kind === 'box') {
        // Where the pointer is now (not the gesture's translation, which starts once the drag is recognised).
        const d = drawingRef.current, v = viewRef.current, sn = snapNow();
        if (d) setBoxDraft(boxFrom(d.kind, 'draft', t.from, toCorner({ x: v.ox + e.x / v.s, y: v.oy + e.y / v.s }, sn), { square: mods.current.shift, fromMiddle: mods.current.alt, grid: sn.grid }));
      } else if (t.kind === 'plan') setPlanDraft(shapedPlan(t, e.translationX, e.translationY));
      else setDraft(shaped(t, e.translationX, e.translationY));
    },
    onDeactivate: e => {
      const t = target.current;
      if (t.kind === 'plant') {
        const v = viewRef.current;
        if (panned.current >= 4) dropPlantRef.current(t.id, t.spot, t.area, { x: v.ox + e.x / v.s, y: v.oy + e.y / v.s });
        return;
      }
      if (t.kind === 'vertex' || t.kind === 'mid') {
        const next = reshaped(t, e.x, e.y);
        if (next && panned.current >= 4) { putArea(next); setCorner(t.kind === 'mid' ? t.i + 1 : t.i); }
        return;
      }
      if (t.kind === 'site') {
        const s = viewRef.current.s;
        if (panned.current >= 4) saveSiteRef.current({ ...t.site, x: Math.round(t.site.x + e.translationX / s), y: Math.round(t.site.y + e.translationY / s) });
        return;
      }
      if (t.kind === 'ruler') {
        const v = viewRef.current;
        const b = toCorner({ x: v.ox + e.x / v.s, y: v.oy + e.y / v.s }, snapNow());
        if (distance(t.from, b) >= 1) setMeasures(m => [...m, { a: t.from, b }]);
        setMeasuring(null);
        return;
      }
      if (t.kind === 'box') {
        const d = drawingRef.current, v = viewRef.current, sn = snapNow();
        const to = toCorner({ x: v.ox + e.x / v.s, y: v.oy + e.y / v.s }, sn);
        if (d && !tooSmall(t.from, to)) boxDoneRef.current(boxFrom(d.kind, 'draft', t.from, to, { square: mods.current.shift, fromMiddle: mods.current.alt, grid: sn.grid }));
        return;
      }
      if (target.current.kind === 'plan') {
        const p = shapedPlan(target.current, e.translationX, e.translationY);
        if (p && panned.current >= 4) savePlanRef.current(p);
        return;
      }
      const next = shaped(target.current, e.translationX, e.translationY);
      if (next && panned.current >= 4) putArea(next);
    },
    onFinalize: () => {
      if (rulingRef.current) { target.current = { kind: 'ground' }; setMeasuring(null); return; }
      if (target.current.kind === 'site') { target.current = { kind: 'ground' }; setSiteDraft(null); return; }
      if (target.current.kind === 'plant') {
        // The planner: a tap on a plant (no drag) opens its bed.
        if (plannerRef.current && panned.current < 4) tapBedRef.current(target.current.area);
        target.current = { kind: 'ground' }; setPlantDrag(null); tapArea.current = null; return;
      }
      const tc = target.current;
      if (tc.kind === 'mid' && panned.current < 4) { putArea(addCorner(tc.area, tc.i, tc.at)); setCorner(tc.i + 1); }
      if (tc.kind === 'vertex' || tc.kind === 'mid') { target.current = { kind: 'ground' }; setDraft(null); return; }
      if (foundRef.current && tapAt.current) {
        // Pinning the garden: a tap on the photo is the house.
        if (panned.current < 4) pinTapRef.current(tapAt.current);
        tapAt.current = null;
        target.current = { kind: 'ground' };
        return;
      }
      if (modeRef.current === 'plant' || armedRef.current || plannerRef.current) {
        if (panned.current < 4 && tapArea.current) tapBedRef.current(tapArea.current);
        tapArea.current = null;
        target.current = { kind: 'ground' };
        return;
      }
      if (marksRef.current && tapAt.current && panned.current < 4) {
        const at = tapAt.current;
        setMarks(m => (m && m.length < 2 ? [...m, at] : m));
      } else if (drawingRef.current && tapAt.current) {
        // Drawing: a pen tap adds a corner; the box was handled when the drag ended. Nothing gets unselected.
        if (drawingRef.current.tool === 'pen' && panned.current < 4) penTapRef.current(tapAt.current);
        tapAt.current = null;
        target.current = { kind: 'ground' };
        setBoxDraft(null);
        return;
      }
      setBoxDraft(null);
      tapAt.current = null;
      if (target.current.kind === 'ground' && panned.current < 4 && !planOpenRef.current) setSelected(null);
      target.current = { kind: 'ground' };
      setDraft(null);
      setPlanDraft(null);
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
      if (ev.key === 'Escape' && marksRef.current) { setMarks(null); return; }
      if (ev.key === 'Escape' && rulingRef.current) { setRuling(false); setMeasures([]); return; }
      if (drawingRef.current) {
        if (ev.key === 'Escape') { setDrawing(null); return; }
        if (ev.key === 'Enter') { finishPenRef.current(); return; }
        if (ev.key === 'Backspace' || ev.key === 'Delete') { ev.preventDefault(); setDrawing(d => (d ? { ...d, pts: d.pts.slice(0, -1) } : d)); return; }
      }
      if (!selected) return;
      const step = ev.shiftKey ? 1 : 10;
      const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[ev.key];
      if (d) { ev.preventDefault(); setHist(h => { const a = h.present[selected]; return a ? commit(h, { ...h.present, [a.id]: { ...a, x: a.x + d[0], y: a.y + d[1] } }) : h; }); }
      if (ev.key === 'Delete' || ev.key === 'Backspace') {
        ev.preventDefault();
        const a = areasRef.current[selected];
        if (cornerRef.current != null && a && isDrawn(a)) { putArea(removeCorner(a, cornerRef.current)); setCorner(null); } else remove(selected);
      }
      if (ev.key === 'Escape') setSelected(null);
    };
    // Modifier keys for drawing: Shift (a square), Alt (from the middle), Ctrl (no snapping).
    const modKeys = (ev: KeyboardEvent) => { mods.current = { shift: ev.shiftKey, alt: ev.altKey, ctrl: ev.ctrlKey || ev.metaKey }; };
    // Where the pointer is, so the pen can show the side it would draw next.
    const move = (ev: PointerEvent) => {
      if (drawingRef.current?.tool !== 'pen' || !el) return;
      const r = el.getBoundingClientRect(), v = viewRef.current;
      mods.current = { shift: ev.shiftKey, alt: ev.altKey, ctrl: ev.ctrlKey || ev.metaKey };
      setCursor({ at: { x: v.ox + (ev.clientX - r.left) / v.s, y: v.oy + (ev.clientY - r.top) / v.s }, free: ev.ctrlKey || ev.metaKey });
    };
    const leave = () => setCursor(null);
    globalThis.addEventListener?.('keydown', key);
    globalThis.addEventListener?.('keydown', modKeys);
    globalThis.addEventListener?.('keyup', modKeys);
    el?.addEventListener('pointermove', move);
    el?.addEventListener('pointerleave', leave);
    return () => {
      el?.removeEventListener('wheel', wheel); globalThis.removeEventListener?.('keydown', key);
      globalThis.removeEventListener?.('keydown', modKeys); globalThis.removeEventListener?.('keyup', modKeys);
      el?.removeEventListener('pointermove', move); el?.removeEventListener('pointerleave', leave);
    };
  }, [zoom, selected, remove, putArea, setSelected]);

  const toScreen = (p: Pt): Pt => ({ x: (p.x - view.ox) * view.s, y: (p.y - view.oy) * view.s });

  const clashes = useMemo(() => new Set(overlapping(list).flat()), [list]);
  const sel = selected ? areas[selected] : null;
  // Draw context shapes underneath, then planting areas; the selected one last.
  // The property first (under everything, even when selected), then the things around the garden, then planting areas.
  const ordered = useMemo(() => [...list].sort((a, b) => Number(b.kind === 'property') - Number(a.kind === 'property') || Number(isPlanting(a)) - Number(isPlanting(b)) || Number(a.id === selected) - Number(b.id === selected)), [list, selected]);

  const add = (kind: AreaKind) => {
    const centre = { x: view.ox + size.w / 2 / view.s, y: view.oy + size.h / 2 / view.s };
    const a = newArea(kind, centre, list);
    putArea(a);
    setSelected(a.id);
    setAdding(false);
    setDrawing(null);
  };

  /* ---------- Drawing a new area ---------- */
  const startDraw = (kind: AreaKind) => { setRuling(false); setAdding(false); setSelected(null); setPlanOpen(false); setMarks(null); setDrawing({ kind, tool: 'box', pts: [] }); };
  const ids = list.map(a => a.id);
  const placeDrawn = (a: Area) => { putArea(a); setSelected(a.id); setDrawing(null); setCursor(null); };
  const finishPen = () => {
    if (!drawing) return;
    const a = shapeFromPen(drawing.kind, drawing.pts, ids);
    if (a) placeDrawn(a);
  };
  useEffect(() => {
    finishPenRef.current = finishPen;
    boxDoneRef.current = (a: Area) => { if (drawing) placeDrawn({ ...a, id: newId(drawing.kind.replace(/\s+/g, '-'), ids) }); };
    penTapRef.current = (p: Pt) => {
      if (!drawing) return;
      const slack = Math.max(CLOSE_CM, 16 / view.s);
      if (PEN_KINDS[drawing.kind] === 'poly' && closes(drawing.pts, p, slack)) { finishPen(); return; }
      const sn = snapNow();
      const at = toCorner(p, sn);
      setDrawing({ ...drawing, pts: [...drawing.pts, at !== p ? at : penPoint(drawing.pts, p, sn)] });
    };
  });
  const penNext = drawing?.tool === 'pen' && cursor ? penPoint(drawing.pts, cursor.at, cursor.free ? SNAP_NONE : snaps) : null;

  const planting = list.filter(isPlanting);

  /* ---------- Plant your beds ---------- */
  const place = props.place;
  const plantMode = mode === 'plant' && !!place;
  const desk = !!props.desk;
  // The dashboard's two pages (ADR 0013): Grow's planner, or the Garden page's layout (no plants on it).
  const isPlanner = desk && props.purpose === 'plan' && !!place;
  const isLayout = desk && !isPlanner;
  useEffect(() => { plannerRef.current = isPlanner; });
  // On the dashboard, plants are put in from the plants panel at any time: a picked-up plant goes into the bed tapped.
  const placing = !!place && (plantMode || desk);
  // The map's sun estimate for each bed, worked out once per drawing while planting (shade.ts).
  const sun = useMemo(() => {
    if (!placing || props.lat == null) return undefined;
    const out: Record<string, SeasonSun> = {};
    for (const a of Object.values(drawn.areas).filter(isPlanting)) { const e = areaSun(a, drawn, props.lat, props.casters); if (e) out[a.id] = e; }
    return out;
  }, [placing, drawn, props.lat, props.casters]);
  // The sun map's grid, worked out when it's on (the shade engine over the whole plot).
  const sunGridNow = useMemo(() => (sunSeason && props.lat != null ? sunGrid(drawn, props.lat, props.casters ?? {}, sunSeason) : null), [sunSeason, drawn, props.lat, props.casters]);
  const sunBest = useMemo(() => (sunGridNow ? bestSpots(sunGridNow.cells) : []), [sunGridNow]);
  const placeInput = useMemo<PlaceInput | null>(() => (place ? { ...place.input, garden: drawn, from, sun } : null), [place, drawn, from, sun]);
  const rows = useMemo(() => (place ? toPlace(place.wants, place.input.plantings, place.input.records, place.input.climate, from) : []), [place, from]);
  // On the dashboard, counts are by season (Y3): what you want growing in the season of the month picked.
  const season = useMemo(() => (place && desk ? seasonOf(place.input.climate, from || place.today) : null), [place, desk, from]);
  const seasons = useMemo(() => (place && desk ? seasonsAhead(place.input.climate, place.today) : []), [place, desk]);
  const sRows = useMemo(() => (place && season ? seasonRows(place.wants, place.input.plantings, place.input.records, place.input.climate, season, from) : []), [place, season, from]);
  // The planner: wanted, planned, planted and left for each plant, in the ground from the month shown.
  // Which months aren't fully planned: plantings each still needs, for the month bar's dots.
  const monthGaps = useMemo(() => (place ? monthsShort(place.wants, place.input.plantings, place.input.records, place.input.climate, monthsFrom(place.today).map(m => m.day)) : undefined), [place]);
  // The panel's rows for the month shown, counted as the month bar's dots count them (what's growing that month, and
  // what can still start in it), so a dot's number is the panel's "to place".
  const plannerRows = useMemo(() => {
    if (!place || !isPlanner) return [];
    const starts = monthsFrom(place.today).map(m => m.day);
    const i = monthIndex(place.today, from);
    const start = starts[i] ?? from;
    const rows = monthRows(place.wants, place.input.plantings, place.input.records, place.input.climate, start, starts[i + 1] ?? addDays(start, 30));
    const listed = new Set(rows.map(r => r.plantId));
    // Plants in the garden the plan doesn't list (added by hand): shown too, with nothing to place.
    const extra = planRows([], place.input.plantings, place.input.records, place.input.climate, start).filter(r => !listed.has(r.plantId));
    return [...rows.map(r => ({ plantId: r.plantId, wanted: place.wants.find(w => w.plantId === r.plantId)?.count ?? r.wanted, planned: r.placed, planted: r.planted, left: r.left, monthStart: r.startsOn })), ...extra.map(r => ({ ...r, monthStart: null }))];
  }, [place, isPlanner, from]);
  const leftOf = (id: string) => (isPlanner ? plannerRows.find(r => r.plantId === id)?.left : season ? sRows.find(r => r.plantId === id)?.left : rows.find(r => r.plantId === id)?.left) ?? 0;
  // Suggestions beyond the plan: new plants, and more of one already in it when the amount goes up.
  const suggested = useMemo<SuggestedRow[] | null>(() => {
    const all = props.planner?.suggested;
    if (!all) return null;
    const still = stillSuggested(all.map(x => ({ plantId: x.record.id, count: x.count })), place?.wants ?? []);
    return all.flatMap(x => { const g = still.find(t => t.plantId === x.record.id); return g ? [{ ...x, have: g.have }] : []; });
  }, [props.planner, place]);
  /**
   * The planner: how many to put in for a plant dragged from the panel. What's still to place; a suggestion joins the
   * plan at its suggested count (or raises it to that); a plant already all placed asks for one more.
   */
  const plannerCount = (plantId: string): number => {
    if (!place) return 1;
    const row = plannerRows.find(r => r.plantId === plantId);
    const sug = suggested?.find(x => x.record.id === plantId);
    // A suggestion dragged in joins the plan (or raises its count) to the suggested total, and what's left goes in.
    if (sug) { props.planner!.onAccept(plantId, sug.count); return (row?.left ?? 0) + sug.count - (sug.have ?? 0); }
    if (row && row.left > 0) return row.left;
    props.onSetCount?.(plantId, (row?.wanted ?? 0) + 1);
    return 1;
  };
  const fits = useMemo<Record<string, Fit> | null>(() => (placing && armed && placeInput ? (isPlanner ? fitsOnGrid : bedFits)(placeInput, armed, Math.max(1, leftOf(armed))) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [placing, armed, placeInput, rows, sRows, isPlanner]);
  const nameOf = (id: string) => place?.input.records[id]?.identity.names.au ?? id;
  const howMany = (id: string, n: number) => {
    const r = place?.input.records[id];
    const unit = r && (r.space.perSquare ?? 1) >= 4 ? (n === 1 ? 'patch' : 'patches') : (n === 1 ? 'plant' : 'plants');
    return `${n} ${nameOf(id).toLowerCase()} ${unit}`;
  };
  const putIn = (plantId: string, a: Area, at?: Pt) => {
    if (!place || !placeInput) return;
    if (isPlanner) {
      // On the bed's grid, nearest where it was dropped (ADR 0013).
      const want = plannerCount(plantId);
      const res = dropInBed(placeInput, a, plantId, want, toLocal(a, at ?? { x: a.x, y: a.y }));
      const bed = a.name || KIND_WORD[a.kind].toLowerCase();
      if (!res.units) {
        const why = res.why === 'only trees' ? 'a fruit tree spot takes only a tree' : res.why === 'container' ? 'the pot is too small' : res.why === 'climate' ? 'it doesn’t grow in your climate' : 'no room left then';
        setToast({ text: `${nameOf(plantId)} won't go in the ${bed}: ${why}.` });
        return;
      }
      place.setPlantings(res.plantings);
      const later = res.plantedOn && res.plantedOn !== from ? ` It goes in from ${short(res.plantedOn)}: it can’t go in sooner.` : '';
      const short2 = res.units < want ? ` No room for ${want - res.units} more.` : '';
      setToast({ text: `Put ${howMany(plantId, res.units)} in the ${bed}.${later}${short2}`, undo: place.input.plantings });
      setArmed(null);
      return;
    }
    const want = leftOf(plantId);
    const res = addToArea(placeInput, a, plantId, Math.max(1, want));
    const bed = a.name || KIND_WORD[a.kind].toLowerCase();
    if (!res.units) {
      setToast({ text: `${nameOf(plantId)} won't go in the ${bed}: ${fits?.[a.id]?.reason.toLowerCase() || res.why || 'no room'}.` });
      return;
    }
    place.setPlantings(res.plantings);
    setToast({ text: `Put ${howMany(plantId, res.units)} in the ${bed}.`, undo: place.input.plantings });
    if (res.units >= want) setArmed(null);
  };
  /** A plant dropped (or tapped) on a pot garden: a new pot of its size near that spot, with the plant in it. */
  const putInPot = (plantId: string, zone: Area, at: Pt) => {
    if (!place || !placeInput) return;
    if (isPlanner) {
      // One pot per plant, each at the plant's pot size (ADR 0013).
      const want = plannerCount(plantId);
      const res = dropInPots(placeInput, zone, plantId, want, at);
      const name = zone.name || 'pot garden';
      if (!res.units) { setToast({ text: `${nameOf(plantId)} won't go in the ${name}: ${res.why ?? 'no room'}.` }); return; }
      setHist(h => commit(h, { ...h.present, ...Object.fromEntries(res.pots.map(p => [p.id, p])) }));
      place.setPlantings(res.plantings);
      const r = place.input.records[plantId], when = r ? startDay(r, place.input.climate, from) : null;
      const later = when && when !== from ? ` They go in from ${short(when)}.` : '';
      const sizes = [...new Set(res.pots.map(p => p.diameterCm))].join(', ');
      setToast({ text: `Put ${howMany(plantId, res.units)} in ${res.units === 1 ? 'a new pot' : `${res.units} new pots`} (${sizes} cm) in the ${name}.${later}${res.units < want ? ` No room for ${want - res.units} more.` : ''}`, undo: place.input.plantings, dropAreas: res.pots.map(p => p.id) });
      setArmed(null);
      return;
    }
    const res = potInZone(placeInput, zone, plantId, at);
    const name = zone.name || 'pot garden';
    if ('why' in res) { setToast({ text: `${nameOf(plantId)} won't go in the ${name}: ${res.why}.` }); return; }
    setHist(h => commit(h, { ...h.present, [res.pot.id]: res.pot }));
    place.setPlantings(res.plantings);
    setToast({ text: `Put ${howMany(plantId, 1)} in a new ${res.pot.diameterCm} cm pot in the ${name}.`, undo: place.input.plantings, dropAreas: [res.pot.id] });
    if (leftOf(plantId) <= 1) setArmed(null);
  };
  // The gesture calls the latest tap handler through a ref (it may be built before the last render).
  useEffect(() => {
    tapBedRef.current = (a: Area) => {
      if (armed && a.kind === 'pot garden') putInPot(armed, a, tapAt.current ?? { x: a.x, y: a.y });
      else if (armed) putIn(armed, a, tapAt.current ?? undefined);
      else openArea(a.id, true);
    };
    dropPlantRef.current = (id, spot, fromArea, at) => {
      if (!place || !placeInput) return;
      const to = areaAt(list.filter(x => isPlanting(x) || x.kind === 'pot garden'), at);
      if (to?.id === fromArea.id) return;
      const before = place.input.plantings;
      const name = before.find(p => p.id === id)?.plantId;
      const plantName = name ? nameOf(name) : 'The plant';
      if (!to) {
        // Off the beds: taken out.
        const out = takeOut(before, id, spot);
        if (!out) return;
        place.setPlantings(out.plantings);
        setToast({ text: `Took ${howMany(out.plantId, out.units)} out of the ${fromArea.name || KIND_WORD[fromArea.kind].toLowerCase()}.`, undo: before });
        return;
      }
      const bed = to.name || KIND_WORD[to.kind].toLowerCase();
      if (to.kind === 'pot garden') {
        const out = takeOut(before, id, spot);
        if (!out) return;
        const res = potInZone({ ...placeInput, plantings: out.plantings }, to, out.plantId, at);
        if ('why' in res) { setToast({ text: `${plantName} won't go in the ${bed}: ${res.why}.` }); return; }
        setHist(h => commit(h, { ...h.present, [res.pot.id]: res.pot }));
        place.setPlantings(res.plantings);
        setToast({ text: `Moved ${plantName.toLowerCase()} into a new ${res.pot.diameterCm} cm pot in the ${bed}.`, undo: before, dropAreas: [res.pot.id] });
        return;
      }
      const res = moveTo(placeInput, id, spot, to);
      if (!res.units) { setToast({ text: `${plantName} won't go in the ${bed}: ${res.why === 'only trees' ? 'a fruit tree spot takes only a tree' : res.why === 'container' ? 'the pot is too small' : res.why === 'climate' ? 'it can’t go in then' : 'no room'}.` }); return; }
      place.setPlantings(res.plantings);
      setToast({ text: `Moved ${howMany(name ?? '', res.units)} into the ${bed}.`, undo: before });
    };
  });
  /** Fill my garden: beds first, then new pots in the pot gardens; what still doesn't fit is offered a new bed. */
  const [working, setWorking] = useState<WorkingState | null>(null);
  const fillAll = async (input: PlaceInput | null = placeInput) => {
    if (!place || !input || working) return;
    // By season on the dashboard: only what this season still needs (on top of what's in the ground from now).
    // Plus what the family is still short of (To cover more), so new beds get the crops that close the gaps.
    // The extras count from the same day the fill does (the month shown), so what's already there isn't counted twice.
    const gaps = gapWants(place.gaps ?? [], input.plantings, input.records, input.climate, input.from);
    const wants = mergeWants(season ? seasonWants(sRows, Object.fromEntries(rows.map(r => [r.plantId, r.placed]))) : place.wants, gaps);
    const hold = workingClock();
    setWorking({ title: 'Filling your garden', detail: 'Sharing the room between your crops, in rows…' });
    await nextPaint();
    let res: ReturnType<typeof fillGarden>;
    try { res = fillGarden(input, wants); await hold(); } finally { setWorking(null); }
    const n = Object.values(res.placed).reduce((x, y) => x + y, 0);
    const left = Object.entries(res.left).map(([id, k]) => howMany(id, k));
    setShortfall(Object.keys(res.left).length ? { left: res.left, words: left } : null);
    if (!n) { setToast(left.length ? null : { text: 'Everything is already in.' }); return; }
    if (res.pots.length) setHist(h => commit(h, { ...h.present, ...Object.fromEntries(res.pots.map(p => [p.id, p])) }));
    place.setPlantings(res.plantings);
    if (gaps.length) place.onGrow?.(mergeWants(place.wants, gaps));
    setArmed(null);
    const put = Object.entries(res.placed).map(([id, k]) => howMany(id, k));
    const pots = res.pots.length ? ` Added ${res.pots.length} ${res.pots.length === 1 ? 'pot' : 'pots'} to your pot garden.` : '';
    setToast({ text: `Put ${put.join(', ')} in your garden.${pots}`, undo: place.input.plantings, dropAreas: res.pots.map(p => p.id) });
  };
  /** Plan my year (Y4): fill the next four seasons in turn, each with what it still needs. */
  /** Plan my year replaces what's only planned: ask first when there is some (how many plantings it would take out). */
  const [askYear, setAskYear] = useState<{ planned: number; byHand: number } | null>(null);
  const askPlanYear = () => {
    if (!place || !placeInput) return;
    const planned = clearPlanned(placeInput.plantings, place.today).cleared;
    const byHand = clearPlanned(placeInput.plantings, place.today, true).cleared - planned;
    if (planned + byHand > 0) setAskYear({ planned, byHand }); else void planMyYear();
  };
  const planMyYear = async (alsoPinned = false) => {
    if (!place || !placeInput || !seasons.length || working) return;
    // From scratch each time: what's only planned comes out first (planted plants stay, and pinned ones unless starting
    // completely fresh; Undo brings it back).
    const fresh = clearPlanned(placeInput.plantings, place.today, alsoPinned);
    const yearWants = mergeWants(place.wants, gapWants(place.gaps ?? [], fresh.kept, placeInput.records, placeInput.climate, place.today));
    // Season by season, letting the screen show each step: on a big garden this takes a while.
    const title = 'Planning your whole year';
    const word = (id: string) => id[0].toUpperCase() + id.slice(1);
    let state: PlaceInput = { ...placeInput, plantings: fresh.kept, from: place.today };
    const res: { plantings: Planting[]; pots: Area[]; seasons: SeasonResult[] } = { plantings: [], pots: [], seasons: [] };
    const hold = workingClock();
    try {
      for (const [i, s] of seasons.entries()) {
        setWorking({ title, detail: `Fitting in ${word(s.id).toLowerCase()} (${i + 1} of ${seasons.length})…`, step: i, of: seasons.length });
        await nextPaint();
        const step = planSeason(state, yearWants, s, place.today);
        state = step.state;
        res.pots.push(...step.pots);
        res.seasons.push(step.result);
      }
      // Then any month still short (a season counts a crop growing at any point in it, so later months can be empty).
      // Only to the plan's own counts (the month bar's), not Feed my family's extras.
      const months = shortMonths(place.wants, state.plantings, state.records, state.climate, place.today);
      for (const [i, m] of months.entries()) {
        setWorking({ title, detail: `Filling the months still short (${i + 1} of ${months.length})…`, step: seasons.length, of: seasons.length + 1 });
        await nextPaint();
        state = topUpMonth(state, place.wants, m, place.today);
      }
      setWorking({ title, detail: 'Done.', step: seasons.length, of: seasons.length });
      await nextPaint();
      await hold();
    } finally { setWorking(null); }
    res.plantings = state.plantings;
    const added = res.plantings.length - fresh.kept.length;
    if (!added && !fresh.cleared) { setToast({ text: 'Nothing more to plan: every season already has what your plan asks for, or there is no room.' }); return; }
    if (res.pots.length) setHist(h => commit(h, { ...h.present, ...Object.fromEntries(res.pots.map(p => [p.id, p])) }));
    place.setPlantings(res.plantings);
    place.onReplan?.();
    if (place.gaps?.length) place.onGrow?.(yearWants);
    setArmed(null);
    // What didn't fit in any season (the most short in one season), offered a new bed like Fill my garden.
    const left: Record<string, number> = {}, words: string[] = [];
    for (const s of res.seasons) {
      for (const [id, n] of Object.entries(s.left)) {
        left[id] = Math.max(left[id] ?? 0, n);
        words.push(`${howMany(id, n)} in ${s.season.id}`);
      }
    }
    setShortfall(words.length ? { left, words } : null);
    const bySeason = res.seasons.map(s => `${s.season.id} ${Object.values(s.placed).reduce((a, b) => a + b, 0)}`).join(', ');
    const pots = res.pots.length ? ` Added ${res.pots.length} ${res.pots.length === 1 ? 'pot' : 'pots'}.` : '';
    setToast({ text: `Planned your year from scratch: ${added} plantings (${bySeason}).${fresh.cleared ? ` ${alsoPinned ? 'It replaced everything not yet planted.' : 'It replaced what was only planned; plants you placed by hand stayed.'}` : ''}${pots} See it in Year.`, undo: place.input.plantings, dropAreas: res.pots.map(p => p.id) });
  };
  const dropAreas = (ids: string[]) => setHist(h => { const next = { ...h.present }; ids.forEach(id => delete next[id]); return commit(h, next); });
  // Room ran out: what's left, offered a new bed (or a pot garden to draw).
  const [shortfall, setShortfall] = useState<{ left: Record<string, number>; words: string[] } | null>(null);
  const newBedSize = shortfall && place ? bedForLeftovers(shortfall.left, place.input.records) : null;
  const addBedForLeftovers = () => {
    if (!placeInput || !newBedSize) return;
    // A new raised bed of that size where the map is centred (moved along until it's clear of the other beds).
    const centre = { x: view.ox + size.w / 2 / view.s, y: view.oy + size.h / 2 / view.s };
    const made: Area = { ...newArea('bed', centre, list), widthCm: newBedSize.widthCm, lengthCm: newBedSize.lengthCm };
    putArea(made);
    setShortfall(null);
    fillAll({ ...placeInput, garden: { ...placeInput.garden, areas: { ...placeInput.garden.areas, [made.id]: made } } });
  };
  const origin = useRef<Pt>({ x: 0, y: 0 }), rootOrigin = useRef<Pt>({ x: 0, y: 0 });
  const rootRef = useRef<React.ComponentRef<typeof View>>(null);
  /** The drag ghost, in this screen's coordinates (it starts right of the sidebar on the dashboard). */
  const ghostAt = (id: string, x: number, y: number) => setGhost({ id, x: x - rootOrigin.current.x, y: y - rootOrigin.current.y });
  // A drag out of the tray ends with a press release on the chip: don't count that as a tap that picks it up.
  const draggedAt = useRef(0);
  const measure = useCallback(() => {
    draggedAt.current = Date.now();
    const el = canvas.current as unknown as { getBoundingClientRect?: () => DOMRect; measureInWindow?: (cb: (x: number, y: number) => void) => void } | null;
    if (el?.getBoundingClientRect) { const r = el.getBoundingClientRect(); origin.current = { x: r.left, y: r.top }; } else el?.measureInWindow?.((x, y) => { origin.current = { x, y }; });
    // The drag ghost is drawn inside this screen, which on the dashboard starts right of the sidebar.
    const root = rootRef.current as unknown as { getBoundingClientRect?: () => DOMRect; measureInWindow?: (cb: (x: number, y: number) => void) => void } | null;
    if (root?.getBoundingClientRect) { const r = root.getBoundingClientRect(); rootOrigin.current = { x: r.left, y: r.top }; } else root?.measureInWindow?.((x, y) => { rootOrigin.current = { x, y }; });
  }, []);
  const dropAt = (id: string, absX: number, absY: number) => {
    const sx = absX - origin.current.x, sy = absY - origin.current.y;
    if (sx < 0 || sy < 0 || sx > size.w || sy > size.h) return;
    const at = { x: view.ox + sx / view.s, y: view.oy + sy / view.s };
    const a = areaAt(list.filter(x => isPlanting(x) || x.kind === 'pot garden'), at);
    if (a?.kind === 'pot garden') putInPot(id, a, at);
    else if (a) putIn(id, a, at);
  };
  const planter = plantMode && place ? (
    <View style={[{ backgroundColor: T.card, borderRadius: 24, paddingVertical: 12, gap: 6 }]}>
      <Text style={[text.small, { paddingHorizontal: 16 }]}>
        {armed ? `${nameOf(armed)} picked up. Tap a bed to put it in, or drag it there.` : 'Pick a plant, then tap a bed. Tap a bed with nothing picked up to lay it out.'}
      </Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12 }}>
        <Pressable onPress={() => setFrom(toDay(addDays(from, -14)) < toDay(place.today) ? null : addDays(from, -14))} accessibilityRole="button" accessibilityLabel="Two weeks earlier" style={round}><CaretLeft size={16} color={T.ink} /></Pressable>
        <Text style={[text.strong, { minWidth: 120, textAlign: 'center' }]}>{from === place.today ? 'Planting from today' : `Planting from ${short(from)}`}</Text>
        <Pressable onPress={() => setFrom(addDays(from, 14))} accessibilityRole="button" accessibilityLabel="Two weeks later" style={round}><CaretRight size={16} color={T.ink} /></Pressable>
      </View>
      {toast && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: 12, backgroundColor: T.paper, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8 }}>
          <Text style={[text.small, { flex: 1, color: T.ink }]} accessibilityLiveRegion="polite">{toast.text}</Text>
          {toast.undo && (
            <Pressable onPress={() => { place.setPlantings(toast.undo!); if (toast.dropAreas?.length) dropAreas(toast.dropAreas); setToast(null); }} accessibilityRole="button" style={[chip, { height: 36, paddingHorizontal: 12, backgroundColor: T.card }]}>
              <Text style={{ fontFamily: F.semi, fontSize: 14, lineHeight: 18, color: T.green }}>Undo</Text>
            </Pressable>
          )}
        </View>
      )}
      <Tray wrap={wide} items={rows.map(r => ({ r: place.input.records[r.plantId], placed: r.placed, wanted: r.wanted }))} placing={armed} target="a bed on the map"
        onTap={id => { if (Date.now() - draggedAt.current > 600) setArmed(a => (a === id ? null : id)); }} onChoose={place.onChoose}
        onDragStart={measure} onDragMove={ghostAt} onDrop={(id, x, y) => { setGhost(null); draggedAt.current = Date.now(); dropAt(id, x, y); }}
        lead={rows.some(r => r.left > 0) ? (
          <Pressable onPress={() => fillAll()} accessibilityRole="button" style={[chip, { height: 48, paddingHorizontal: 14, backgroundColor: T.goSoft }]}>
            <MagicWand size={18} color={T.green} /><Text style={{ fontFamily: F.semi, fontSize: 14, lineHeight: 18, color: T.green }}>Fill my beds</Text>
          </Pressable>
        ) : undefined} />
    </View>
  ) : null;

  /* ---------- Trace a plan ---------- */
  /* ---------- Find my plot ---------- */
  const onFound = (p: { lat: number; lon: number }) => {
    const centre = { x: view.ox + size.w / 2 / view.s, y: view.oy + size.h / 2 / view.s };
    setFound({ lat: p.lat, lon: p.lon, x: Math.round(centre.x), y: Math.round(centre.y), opacity: 1, shown: true });
    setMovingPhoto(false);
    // About 60 m across, centred on the place found (closer than that, the photo's own pixels show).
    const s2 = clampS(size.w / 6000);
    setView({ s: s2, ox: centre.x - size.w / 2 / s2, oy: centre.y - size.h / 2 / s2 });
  };
  useEffect(() => {
    pinTapRef.current = (p: Pt) => {
      if (!found) return;
      const at = latLonAt(found, props.garden.northDeg, p);
      saveSite({ lat: at.lat, lon: at.lon, x: Math.round(p.x), y: Math.round(p.y), opacity: site?.opacity ?? 1, shown: true });
      setFound(null);
    };
  });
  const findPlot = (
    <FindPlot site={site} pinning={!!found} moving={movingPhoto} onFound={onFound} onCancelPin={() => setFound(null)}
      onChange={saveSite} onMove={setMovingPhoto} onRemove={() => { saveSite(undefined); setMovingPhoto(false); }} />
  );

  const openPlan = () => { setSelected(null); setAdding(false); setDrawing(null); setRuling(false); setPlanError(undefined); setPlanOpen(o => !o); setMarks(null); };
  const addPlan = async () => {
    if (!props.planImage || planBusy) return;
    setPlanBusy(true);
    setPlanError(undefined);
    try {
      const file = await props.planImage.pick();
      if (!file) return;
      const centre = { x: view.ox + size.w / 2 / view.s, y: view.oy + size.h / 2 / view.s };
      // A new picture replaces the old one where it lay; otherwise it lands in the middle of the view.
      const next = plan
        ? { ...plan, ...file, locked: false }
        : placePlan(file, centre, size.w / view.s, size.h / view.s);
      if (plan) props.planImage.remove(plan.path);
      savePlan(next);
    } catch (e) {
      setPlanError(e instanceof Error ? e.message : 'The picture couldn’t be saved. Check your connection and try again.');
    } finally {
      setPlanBusy(false);
    }
  };
  const removePlan = () => {
    if (!plan) return;
    props.planImage?.remove(plan.path);
    savePlan(undefined);
    setMarks(null);
  };
  const setScale = (realCm: number) => {
    if (!plan || marks?.length !== 2) return;
    const next = scalePlan(plan, marks[0], marks[1], realCm);
    if (!next) { setPlanError('That length doesn’t fit the marks: check the two ends and the number of metres.'); return; }
    setPlanError(undefined);
    savePlan(next);
    setMarks(null);
    if (size.w && size.h) setView(fitView(list, size, 32, next));
  };
  const markedCm = marks?.length === 2 ? Math.hypot(marks[1].x - marks[0].x, marks[1].y - marks[0].y) : undefined;
  const planSheet = (
    <PlanSheet plan={plan} northDeg={props.garden.northDeg} canPick={canPickPlan && !!props.planImage} busy={planBusy} error={planError}
      scale={marks ? { marks: marks.length, markedCm } : null}
      onAdd={addPlan} onRemove={removePlan} onChange={p => savePlan(p)}
      onStartScale={() => { setPlanError(undefined); setMarks([]); }} onCancelScale={() => setMarks(null)} onSetScale={setScale}
      onNorth={deg => saveNorth(turnNorth(deg, 0))} onClose={() => { setPlanOpen(false); setMarks(null); setFound(null); setMovingPhoto(false); }} top={findPlot} />
  );

  /* ---------- The plants panel (wide screens): the plan for the month picked, follow-on crops, and more plants ---------- */
  const { plantsAt, plantsIn } = props;
  // The Garden page is layout only (ADR 0013): no plants on it.
  const shownPlants = useMemo(() => (isLayout ? undefined : plantsAt && from ? plantsAt(from) : plantsIn), [isLayout, plantsAt, plantsIn, from]);
  useEffect(() => { shownPlantsRef.current = shownPlants; });
  const catalogueList = useMemo(() => props.catalogue ?? Object.values(place?.input.records ?? {}), [props.catalogue, place]);
  const monthLabel = place ? (() => { const m = monthsFrom(place.today)[monthIndex(place.today, from)]; return monthIndex(place.today, from) === 0 ? 'this month' : m.label; })() : '';
  const toastEl = toast ? (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: T.paper, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8 }}>
      <Text style={[text.small, { flex: 1, color: T.ink }]} accessibilityLiveRegion="polite">{toast.text}</Text>
      {toast.undo && place && (
        <Pressable onPress={() => { place.setPlantings(toast.undo!); if (toast.dropAreas?.length) dropAreas(toast.dropAreas); setToast(null); }} accessibilityRole="button" style={[chip, { height: 36, paddingHorizontal: 12, backgroundColor: T.card }]}>
          <Text style={{ fontFamily: F.semi, fontSize: 14, lineHeight: 18, color: T.green }}>Undo</Text>
        </Pressable>
      )}
    </View>
  ) : null;
  /* ---------- The planner's panel (ADR 0013) ---------- */
  const plannerPanelRows = useMemo<PlannerRow[]>(() => (place ? plannerRows.flatMap(r => {
    const record = place.input.records[r.plantId];
    return record ? [{ record, ...r, startsOn: r.monthStart ?? startDay(record, place.input.climate, from) }] : [];
  }) : []), [place, plannerRows, from]);
  // What's in the ground at some time in the month shown, planned or planted.
  const inGarden = useMemo<MonthPlanting[]>(() => {
    if (!place || !isPlanner) return [];
    const { plantings, records, climate } = place.input;
    const month = { from, to: addDays(from, 30) };
    return plantings.flatMap(p => {
      const r = records[p.plantId], a = areas[p.areaId];
      if (!r || !a || !overlapsInTime(month, inGround(p, r, climate))) return [];
      const where = a.kind === 'pot' ? `${a.diameterCm ?? ''} cm pot` : a.name || KIND_WORD[a.kind].toLowerCase();
      return [{ id: p.id, record: r, count: p.count, where, plantedOn: p.plantedOn, state: stateOf(p, place.today) }];
    }).sort((x, y) => toDay(x.plantedOn) - toDay(y.plantedOn));
  }, [place, isPlanner, from, areas]);
  const lists = useMemo(() => (place && isPlanner ? monthLists(drawn, place.input.plantings, place.input.records, place.input.climate, from, place.today) : null), [place, isPlanner, drawn, from]);
  const plannerPanel = place ? (
    <PlannerPanel monthLabel={monthLabel} month={from} rows={plannerPanelRows} armed={armed} onArm={setArmed}
      tooMuch={(props.planner?.tooMuch ?? []).map(t => ({ ...t, name: place.input.records[t.plantId]?.identity.names.au ?? t.plantId }))}
      onSetCount2={(id, n) => {
        // Plan health's "Plan 6": the plan's count, and the planned plantings past it taken out (Undo puts them back).
        props.onSetCount?.(id, n);
        const t = props.planner?.tooMuch?.find(x => x.plantId === id);
        if (!t) return;
        const ids = Object.values(place.input.records).filter(r => r.id === id || r.identity.variantOf === id).map(r => r.id);
        const next = trimTo(place.input.plantings, ids, t.have, n);
        const gone = place.input.plantings.length - next.length;
        if (next === place.input.plantings) return;
        setToast({ text: `Growing about ${n} ${place.input.records[id]?.identity.names.au.toLowerCase() ?? id} at a time now${gone ? `: took out ${gone} planned ${gone === 1 ? 'planting' : 'plantings'}` : ''}. Planted and pinned ones stayed.`, undo: place.input.plantings });
        place.setPlantings(next);
      }}
      onSetCount={(id, n) => props.onSetCount?.(id, n)}
      suggested={suggested} ambition={props.planner?.ambition ?? 'half'} onAmbition={a => props.planner?.onAmbition(a)}
      onAccept={(id, n) => props.planner?.onAccept(id, n)}
      catalogue={catalogueList} onAdd={id => props.onAddPlant?.(id)}
      inGarden={inGarden} onPlanted={(id, on) => place.setPlantings(setPlanted(place.input.plantings, id, on))}
      toPick={(lists?.toPick ?? []).flatMap(id => (place.input.records[id] ? [place.input.records[id]] : []))}
      inFlower={(lists?.inFlower ?? []).flatMap(id => (place.input.records[id] ? [place.input.records[id]] : []))}
      onFill={() => fillAll()} onPlanYear={seasons.length ? askPlanYear : undefined} toast={toastEl}
      shortfall={shortfall ? {
        words: shortfall.words, bed: newBedSize, onAddBed: addBedForLeftovers, onDismiss: () => setShortfall(null),
        onPotGarden: () => { setShortfall(null); props.onSwitch?.(); },
      } : undefined}
      drag={{ onStart: measure, onMove: ghostAt, onDrop: (id, x, y) => { setGhost(null); draggedAt.current = Date.now(); dropAt(id, x, y); } }} />
  ) : (
    <View style={[card, { padding: 16 }]}><Text style={text.small}>Add your postcode in Settings to plan what goes in each bed.</Text></View>
  );

  /* ---------- The garden's year ---------- */
  const yearFrom = place?.today ?? '', yearTo = place ? addDays(place.today, 365) : '';
  const yearRows = useMemo<YearRow[]>(() => (place && canvasMode === 'year'
    ? planting.map(a => ({ area: a, ...bedYear(a, place.input.plantings, place.input.records, place.input.climate, yearFrom, yearTo) }))
    : []), [place, canvasMode, planting, yearFrom, yearTo]);
  const yearDetail = (() => {
    if (!place || !placeInput || !yearPick) return null;
    const { plantings, records, climate } = place.input;
    if (yearPick.kind === 'bar') {
      const bar = yearRows.flatMap(row => row.bars).find(b => b.key === yearPick.key);
      const a = bar && areas[bar.plantings[0].areaId];
      if (!bar || !a) return null;
      const r = bar.record, ids = new Set(bar.plantings.map(p => p.id));
      const bed = a.name || KIND_WORD[a.kind].toLowerCase();
      // Moving later carries the crops after it in the same ground (all or nothing, each within its planting window).
      const earlier = shiftWithFollowers(plantings, [...ids], records, climate, -1), later = shiftWithFollowers(plantings, [...ids], records, climate, 1);
      const move = (next: Planting[] | null) => {
        if (!next) return;
        const carried = next.filter((q, i) => q !== plantings[i] && !ids.has(q.id)).length;
        place.setPlantings(next);
        const first = next.find(q => ids.has(q.id))!;
        // The bar's key follows its new planting day.
        setYearPick({ kind: 'bar', key: `${a.id}|${r.id}|${first.plantedOn}` });
        if (carried) setToast({ text: `Moved the ${r.identity.names.au.toLowerCase()} and ${carried} ${carried === 1 ? 'planting' : 'plantings'} after it.`, undo: plantings });
      };
      return (
        <View style={[card, { padding: 16, gap: 10 }]}>
          <Text style={text.h2}>{r.identity.names.au}{bar.count > 1 ? ` ×${bar.count}` : ''}</Text>
          <Text style={text.body}>In the {bed} from {short(bar.start)} until about {short(bar.end)}.</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            <Pressable onPress={() => move(earlier)} disabled={!earlier} accessibilityRole="button" style={[chip, { height: 40, paddingHorizontal: 12, opacity: earlier ? 1 : 0.4 }]}>
              <CaretLeft size={16} color={T.ink} /><Text style={{ fontFamily: F.medium, fontSize: 13, lineHeight: 18, color: T.ink }}>A week earlier</Text>
            </Pressable>
            <Pressable onPress={() => move(later)} disabled={!later} accessibilityRole="button" style={[chip, { height: 40, paddingHorizontal: 12, opacity: later ? 1 : 0.4 }]}>
              <Text style={{ fontFamily: F.medium, fontSize: 13, lineHeight: 18, color: T.ink }}>A week later</Text><CaretRight size={16} color={T.ink} />
            </Pressable>
          </View>
          <Text style={text.small}>{!earlier || !later ? 'It can only move within its planting window for your postcode. ' : ''}Moving it later moves the crops after it in the same ground too.</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            <Pressable onPress={() => openArea(a.id)} accessibilityRole="button" style={[chip, { height: 40, paddingHorizontal: 12, backgroundColor: T.goSoft }]}>
              <Text style={{ fontFamily: F.semi, fontSize: 13, lineHeight: 18, color: T.green }}>Open the {bed}</Text>
            </Pressable>
            <Pressable onPress={() => { place.setPlantings(plantings.filter(x => !ids.has(x.id))); setYearPick(null); setToast({ text: `Took the ${r.identity.names.au.toLowerCase()} out of the ${bed}.`, undo: plantings }); }}
              accessibilityRole="button" style={[chip, { height: 40, paddingHorizontal: 12, backgroundColor: T.redSoft }]}>
              <Text style={{ fontFamily: F.semi, fontSize: 13, lineHeight: 18, color: T.red }}>Take it out</Text>
            </Pressable>
          </View>
        </View>
      );
    }
    const a = areas[yearPick.areaId];
    if (!a) return null;
    const gap = yearPick.gap, bed = a.name || KIND_WORD[a.kind].toLowerCase();
    const fam = familyBefore(a, plantings, records, climate, gap.start);
    const crops = gapCrops(catalogueList, a, climate, gap, { afterFamily: fam, planned: place.wants.map(w => w.plantId) });
    const fillWith = (id: string, plantOn: ISODate) => {
      // Fill the free ground with it (as many as fit), going in on its first good day in the gap.
      const res = addToArea({ ...placeInput, from: plantOn }, a, id, 60);
      const name = records[id].identity.names.au;
      if (!res.units) { setToast({ text: `${name} won't go in the ${bed} then: ${res.why ?? 'no room'}.` }); return; }
      place.setPlantings(res.plantings);
      setYearPick(null);
      setToast({ text: `${name} goes in the ${bed} from ${short(plantOn)}.`, undo: plantings });
    };
    return (
      <View style={[card, { padding: 16, gap: 10 }]}>
        <Text style={text.h2}>The {bed} is free</Text>
        <Text style={text.body}>From {short(gap.start)} to {short(gap.end)}, about {Math.round(gap.days / 7)} weeks.</Text>
        {crops.length ? (
          <>
            <Text style={text.small}>Crops that can go in then and give a first pick before it ends{fam ? `, not from the same family as the crop before` : ''}. Yours first.</Text>
            {crops.map(c => (
              <Pressable key={c.record.id} onPress={() => fillWith(c.record.id, c.plantOn)} accessibilityRole="button" accessibilityLabel={`Fill the ${bed} with ${c.record.identity.names.au} from ${short(c.plantOn)}`}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, paddingHorizontal: 10, borderRadius: 12, backgroundColor: T.tile }}>
                <Text style={[text.strong, { flex: 1 }]}>{c.record.identity.names.au}</Text>
                <Text style={text.small}>from {short(c.plantOn)}</Text>
              </Pressable>
            ))}
          </>
        ) : <Text style={text.small}>Nothing in the catalogue fits this stretch here: it may be too short, or the wrong season for this bed.</Text>}
      </View>
    );
  })();

  const drawBar = drawing ? (
    <DrawBar kind={drawing.kind} tool={drawing.tool} pts={drawing.pts} onTool={t => setDrawing({ ...drawing, tool: t, pts: [] })}
      onFinish={finishPen} onUndo={() => setDrawing({ ...drawing, pts: drawing.pts.slice(0, -1) })} onTypical={() => add(drawing.kind)} onCancel={() => { setDrawing(null); setCursor(null); }} />
  ) : null;

  const rulerBar = ruling ? (
    <View style={[card, { padding: 18, gap: 10 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Text style={[text.h2, { flex: 1 }]}>Ruler</Text>
        <Pressable onPress={() => { setRuling(false); setMeasures([]); }} accessibilityRole="button" accessibilityLabel="Put the ruler away" style={round}><X size={18} color={T.ink} /></Pressable>
      </View>
      <Text style={text.body}>Drag on the map from one point to another to measure it.{snaps.edges ? ' The ends catch on corners nearby.' : ''} Measurements stay until you clear them or put the ruler away.</Text>
      {measures.length > 0 && <Text style={text.small}>{measures.map(m => fmt(distance(m.a, m.b))).join(', ')}</Text>}
      {measures.length > 0 && <Button label="Clear" kind="quiet" onPress={() => setMeasures([])} />}
    </View>
  ) : null;

  // Pot gardens (U3): a pot garden's pots and adding more; a pot's size and emptying it.
  const potExtra = !sel || !place ? null : sel.kind === 'pot garden' ? (
    <PotGardenPanel zone={sel} areas={list} plantings={place.input.plantings} records={place.input.records} climate={place.input.climate} day={from}
      summary={zoneSummary(sel, list, place.input.plantings, place.input.records, place.input.climate, from)}
      onSelect={id => setSelected(id)}
      onAddPots={(n, d) => {
        const added = addPots(sel, list, n, d);
        if (added.length) setHist(h => commit(h, { ...h.present, ...Object.fromEntries(added.map(a => [a.id, a])) }));
        return added.length;
      }} />
  ) : sel.kind === 'pot' && sel.shape === 'circle' ? (
    <PotExtras pot={sel} plantings={place.input.plantings} records={place.input.records} climate={place.input.climate} day={from}
      canUp={!!resizePot(sel, 1)} canDown={!!resizePot(sel, -1)}
      onResize={step => { const next = resizePot(sel, step); if (next) putArea(next); }}
      onEmpty={() => place.setPlantings(emptyPot(sel.id, place.input.plantings, from))} />
  ) : null;
  const sheet = plantMode ? planter : rulerBar ?? drawBar ?? (planOpen ? planSheet : adding
    ? <AddAreaSheet onAdd={startDraw} onClose={() => setAdding(false)} />
    : sel ? <AreaSheet area={sel} clash={clashes.has(sel.id)} onChange={putArea}
      corner={corner} onRemoveCorner={() => { if (corner != null) { putArea(removeCorner(sel, corner)); setCorner(null); } }} onDelete={() => remove(sel.id)} onClose={() => setSelected(null)} onPlan={() => openArea(sel.id)} isLayout={props.layoutAreaId === sel.id}
      garden={drawn} lat={props.lat} casters={props.casters} extra={potExtra} /> : null);

  const canvasEl = (
        <View style={{ flex: 1, margin: 12, marginTop: 0, borderRadius: 24, overflow: 'hidden', backgroundColor: T.sage }}>
          <GestureDetector gesture={ground}>
            <View ref={canvas} style={{ flex: 1 }}
              onLayout={e => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
              accessibilityLabel={`Map of ${props.garden.name}: ${planting.length} planting areas`}>
              {shownSite && !isPlanner && <SiteLayer site={siteDraft ?? shownSite} northDeg={props.garden.northDeg} view={view} w={size.w} h={size.h} />}
              {plan && !isPlanner && <PlanLayer plan={planDraft ?? plan} url={props.planImage?.url ?? null} view={view} />}
              <Grid view={view} w={size.w} h={size.h} northDeg={props.garden.northDeg} />
              {sunGridNow && <SunLayer cells={sunGridNow.cells} step={sunGridNow.step} best={sunBest} toScreen={toScreen} scale={view.s} />}
              {ordered.map(a => (
                <AreaView key={a.id} area={draft?.id === a.id ? draft : a} view={view} selected={!plantMode && !isPlanner && a.id === selected} clash={!plantMode && !isPlanner && clashes.has(a.id)} plants={shownPlants?.[a.id]} fit={fits?.[a.id]} named={plantMode || isPlanner || !!armed} illustrate={isPlanner} />
              ))}
              {fits && planting.map(a => fits[a.id] && <FitLabel key={`fit-${a.id}`} area={a} view={view} fit={fits[a.id]} />)}
              {sel && !plantMode && !drawing && <EdgeLengths area={draft?.id === sel.id ? draft : sel} toScreen={toScreen} />}
              {sel && !plantMode && !drawing && <Handles area={draft?.id === sel.id ? draft : sel} view={view} toScreen={toScreen} dragging={!!draft} />}
              {sel && !plantMode && !drawing && isDrawn(sel) && <CornerHandles area={draft?.id === sel.id ? draft : sel} corner={corner} toScreen={toScreen} />}
              {boxDraft && <AreaView area={boxDraft} view={view} selected clash={false} />}
              {boxDraft && <EdgeLengths area={boxDraft} toScreen={toScreen} />}
              {drawing?.tool === 'pen' && <PenLayer pts={drawing.pts} next={penNext} line={PEN_KINDS[drawing.kind] === 'line'} toScreen={toScreen} w={size.w} h={size.h}
                closable={PEN_KINDS[drawing.kind] === 'poly' && canFinish(drawing.kind, drawing.pts)} />}
              {adjusting && plan && <PlanHandles plan={planDraft ?? plan} view={view} toScreen={toScreen} />}
              {marks && <ScaleMarks marks={marks} toScreen={toScreen} w={size.w} h={size.h} />}
              {(draft ?? boxDraft) && <GapLines gaps={gaps(draft ?? boxDraft!, list)} toScreen={toScreen} w={size.w} h={size.h} />}
              {plantDrag && (
                <View pointerEvents="none" style={{ position: 'absolute', left: plantDrag.x - 18, top: plantDrag.y - 18, alignItems: 'center' }}>
                  <View style={{ width: 36, height: 36, borderRadius: 999, backgroundColor: T.goSoft, borderWidth: 2, borderColor: T.green }} />
                  <View style={{ marginTop: 4, backgroundColor: T.card, borderRadius: 8, paddingHorizontal: 6, paddingVertical: 2 }}>
                    <Text style={{ fontFamily: F.semi, fontSize: 11, lineHeight: 14, color: T.ink }}>{plantDrag.name}: drop on a bed, or off the beds to take it out</Text>
                  </View>
                </View>
              )}
              {(measures.length > 0 || measuring) && <Measures list={measuring ? [...measures, measuring] : measures} toScreen={toScreen} w={size.w} h={size.h} />}
              {isPlanner && !planting.length && (
                <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, top: '35%', alignItems: 'center', padding: 24 }}>
                  <View style={{ backgroundColor: T.glass75, borderRadius: 20, padding: 20, maxWidth: 360, gap: 10, alignItems: 'center' }}>
                    <Text style={[text.h2, { textAlign: 'center' }]}>No beds yet</Text>
                    <Text style={[text.muted, { textAlign: 'center' }]}>Draw your beds, pots and pot gardens on the Garden page, then plan what goes in them here.</Text>
                    {props.onSwitch && <Button label="Draw my garden" onPress={props.onSwitch} />}
                  </View>
                </View>
              )}
              {!isPlanner && !planting.length && !planOpen && !drawing && !adding && (
                <View pointerEvents="box-none" style={[{ position: 'absolute', left: 0, right: 0, alignItems: 'center', padding: 24 }, plan || site || list.length ? { bottom: 24 } : { top: '35%' }]}>
                  <View style={{ backgroundColor: T.glass75, borderRadius: 20, padding: 20, maxWidth: 360, gap: 10, alignItems: 'center' }}>
                    <Text style={[text.h2, { textAlign: 'center' }]}>Draw your garden</Text>
                    <Text style={[text.muted, { textAlign: 'center' }]}>Add your first bed or pot, at its real size, where it is in your yard. Have a plan or a satellite screenshot? Trace over it.</Text>
                    <Pressable onPress={() => setAdding(true)} accessibilityRole="button" style={[chip, { height: 44, paddingHorizontal: 18, backgroundColor: T.green }]}>
                      <Plus size={18} color={T.white} /><Text style={{ fontFamily: F.semi, fontSize: 15, lineHeight: 20, color: T.white }}>Add a bed or pot</Text>
                    </Pressable>
                    {!plan && !site && (
                      <Pressable onPress={openPlan} accessibilityRole="button" style={[chip, { height: 44, paddingHorizontal: 18, backgroundColor: T.card }]}>
                        <ImageSquare size={18} color={T.green} /><Text style={{ fontFamily: F.semi, fontSize: 15, lineHeight: 20, color: T.green }}>{esriReady ? 'Find my plot or trace a plan' : 'Trace over a plan'}</Text>
                      </Pressable>
                    )}
                  </View>
                </View>
              )}
            </View>
          </GestureDetector>
          <View pointerEvents="box-none" style={{ position: 'absolute', right: 12, top: 12, gap: 8 }}>
            {!plantMode && !desk && <Tool label="Add" on={adding || !!drawing} onPress={() => { setSelected(null); setPlanOpen(false); setMarks(null); setDrawing(null); setAdding(true); }}><Plus size={20} color={adding || drawing ? T.green : T.ink} /></Tool>}
            {!plantMode && !desk && <Tool label="Find my plot, trace a plan, set north" onPress={openPlan} on={planOpen}><ImageSquare size={20} color={planOpen ? T.green : T.ink} /></Tool>}
            {!plantMode && !isPlanner && <Tool label="Undo" onPress={() => setHist(undo)} disabled={!hist.past.length}><ArrowArcLeft size={20} color={T.ink} /></Tool>}
            {!plantMode && !isPlanner && <Tool label="Redo" onPress={() => setHist(redo)} disabled={!hist.future.length}><ArrowArcRight size={20} color={T.ink} /></Tool>}
            {!plantMode && !desk && <Tool label="Ruler" on={ruling} onPress={() => { setSelected(null); setAdding(false); setDrawing(null); setPlanOpen(false); setMarks(null); setRuling(r => !r); setMeasures([]); }}><Ruler size={20} color={ruling ? T.green : T.ink} /></Tool>}
            {!plantMode && !desk && <Tool label="Snapping" on={snapMenu} onPress={() => setSnapMenu(m => !m)}><MagnetStraight size={20} color={snapMenu ? T.green : T.ink} /></Tool>}
            <Tool label="Zoom in" onPress={() => zoom(1.25)}><MagnifyingGlassPlus size={20} color={T.ink} /></Tool>
            <Tool label="Zoom out" onPress={() => zoom(0.8)}><MagnifyingGlassMinus size={20} color={T.ink} /></Tool>
            <Tool label="Fit the garden" onPress={fit}><ArrowsOutSimple size={20} color={T.ink} /></Tool>
          </View>
          {shownSite && !isPlanner && (
            <View pointerEvents="none" style={{ position: 'absolute', left: 12, bottom: 44, backgroundColor: T.glass75, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2, maxWidth: '70%' }}>
              <Text style={{ fontFamily: F.sans, fontSize: 10, lineHeight: 14, color: T.ink }} numberOfLines={2}>{IMAGERY_CREDIT}</Text>
            </View>
          )}
          {snapMenu && !plantMode && (
            <View style={{ position: 'absolute', right: 68, top: 12, width: 240, backgroundColor: T.card, borderRadius: 16, padding: 14, gap: 6, borderWidth: 1, borderColor: T.hair }}>
              <Text style={text.strong}>Snapping</Text>
              <SnapSwitch label="To the 10 cm grid" on={snaps.grid} onPress={() => setSnaps({ ...snaps, grid: !snaps.grid })} />
              <SnapSwitch label="To other shapes’ edges and corners" on={snaps.edges} onPress={() => setSnaps({ ...snaps, edges: !snaps.edges })} />
              <SnapSwitch label="Pen sides to right angles" on={snaps.square} onPress={() => setSnaps({ ...snaps, square: !snaps.square })} />
              {Platform.OS === 'web' && <Text style={text.small}>Hold Ctrl to place one thing freely.</Text>}
            </View>
          )}
          {clashes.size > 0 && !plantMode && !isPlanner && (
            <View pointerEvents="none" style={{ position: 'absolute', left: 12, top: 12, backgroundColor: T.white, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 6 }}>
              <Text style={[text.small, { color: T.red }]}>Some areas overlap</Text>
            </View>
          )}
        </View>
  );

  /* ---------- The workspace on wide screens: tools, the map with the months under it, plants (or what's selected) ---------- */
  if (isPlanner && place) {
    // Grow's planner (ADR 0013): the beds a month at a time (or the year), and the planner's panel.
    const detail = canvasMode === 'year' ? (yearDetail ?? plannerPanel) : plannerPanel;
    return (
      <View ref={rootRef} style={{ flex: 1, backgroundColor: T.paper }}>
        {working && <Working state={working} />}
        {askYear != null && !working && (
          <Confirm title="Plan the whole year again?" go="Plan it again" onGo={() => { setAskYear(null); void planMyYear(); }} onCancel={() => setAskYear(null)}
            alt={askYear.byHand ? { label: 'Start completely fresh', onPress: () => { setAskYear(null); void planMyYear(true); } } : undefined}>
            {`This takes out the ${askYear.planned} ${askYear.planned === 1 ? 'planting' : 'plantings'} that are only planned (not in the ground yet) and plans all four seasons from scratch. Plants already in the ground or marked planted stay where they are.${askYear.byHand ? ` So do the ${askYear.byHand} you placed by hand, unless you start completely fresh.` : ''} You can undo it straight after.`}
          </Confirm>
        )}
        <Header title={`Plan ${props.garden.name}`} onBack={props.onBack} backLabel="Back"
          right={(
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <ModeSwitch mode={canvasMode} onMode={m => { setCanvasMode(m); setYearPick(null); setOpenBed(null); }} />
              {props.onSwitch && (
                <Pressable onPress={props.onSwitch} accessibilityRole="button" style={[chip, { height: 40, paddingHorizontal: 14, backgroundColor: T.card }]}>
                  <Text style={{ fontFamily: F.semi, fontSize: 14, lineHeight: 18, color: T.green }}>Edit the layout</Text>
                </Pressable>
              )}
            </View>
          )} />
        <View style={{ flex: 1, flexDirection: 'row' }}>
          {openBed && props.renderBed ? (
            <View style={{ flex: 1 }}>{props.renderBed(openBed, () => setOpenBed(null))}</View>
          ) : <>
          <View style={{ flex: 1 }}>
            <View style={{ flex: 1 }}>
              {canvasMode === 'year'
                ? <YearTimeline rows={yearRows} from={yearFrom} to={yearTo} pick={yearPick} onPick={setYearPick} onMonth={d => { setFrom(d === place.today ? null : d); setCanvasMode('map'); setYearPick(null); }} />
                : canvasEl}
            </View>
            {canvasMode === 'map' && <MonthBar today={place.today} value={from} short={monthGaps} onChange={d => { setFrom(d === place.today ? null : d); setArmed(null); }} />}
          </View>
          <View style={{ width: 380, padding: 12, paddingLeft: 0, gap: 8 }}>
            {toastEl && detail !== plannerPanel && <View style={[card, { padding: 8 }]}>{toastEl}</View>}
            {detail}
          </View>
          </>}
        </View>
        {ghost && place.input.records[ghost.id] && (
          <View pointerEvents="none" style={{ position: 'absolute', left: ghost.x - 22, top: ghost.y - 22, width: 44, height: 44, borderRadius: 999, backgroundColor: T.goSoft, borderWidth: 2, borderColor: T.green, alignItems: 'center', justifyContent: 'center' }}>
            <PlantSprite id={ghost.id} variantOf={place.input.records[ghost.id].identity.variantOf} size={24} color={place.input.records[ghost.id].identity.colour ?? T.green} seedling={false} />
          </View>
        )}
      </View>
    );
  }
  if (desk) {
    // The Garden page (ADR 0013): the layout only. Beds, pot gardens, structures, the photo or plan, the sun map.
    const sunPanel = sunSeason
      ? <SunPanel season={sunSeason} setSeason={setSunSeason} best={sunBest} onClose={() => setSunSeason(null)} noPostcode={props.lat == null} />
      : null;
    const detail = sunPanel ?? rulerBar ?? drawBar ?? (planOpen ? planSheet : adding ? <AddAreaSheet onAdd={startDraw} onClose={() => setAdding(false)} />
      : sel ? sheet : <LayoutHelp hasBeds={planting.length > 0} onPlan={props.onSwitch} />);
    return (
      <View ref={rootRef} style={{ flex: 1, backgroundColor: T.paper }}>
        {working && <Working state={working} />}
        {askYear != null && !working && (
          <Confirm title="Plan the whole year again?" go="Plan it again" onGo={() => { setAskYear(null); void planMyYear(); }} onCancel={() => setAskYear(null)}
            alt={askYear.byHand ? { label: 'Start completely fresh', onPress: () => { setAskYear(null); void planMyYear(true); } } : undefined}>
            {`This takes out the ${askYear.planned} ${askYear.planned === 1 ? 'planting' : 'plantings'} that are only planned (not in the ground yet) and plans all four seasons from scratch. Plants already in the ground or marked planted stay where they are.${askYear.byHand ? ` So do the ${askYear.byHand} you placed by hand, unless you start completely fresh.` : ''} You can undo it straight after.`}
          </Confirm>
        )}
        <Header title={props.garden.name} onBack={props.onBack} backLabel="Back to your gardens"
          right={(
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Text style={text.small}>{planting.length ? areaSummary(list) : 'Draw your beds and pots to start'}</Text>
              {props.onSwitch && planting.length > 0 && (
                <Pressable onPress={props.onSwitch} accessibilityRole="button" style={[chip, { height: 40, paddingHorizontal: 14, backgroundColor: T.green }]}>
                  <PlantIcon size={16} color={T.white} /><Text style={{ fontFamily: F.semi, fontSize: 14, lineHeight: 18, color: T.white }}>Plan what to grow</Text>
                </Pressable>
              )}
            </View>
          )} />
        <View style={{ flex: 1, flexDirection: 'row' }}>
          {openBed && props.renderBed ? (
            <View style={{ flex: 1 }}>{props.renderBed(openBed, () => setOpenBed(null))}</View>
          ) : <>
          <ToolRail drawing={drawing?.kind ?? null} onDraw={k => (drawing?.kind === k ? setDrawing(null) : startDraw(k))}
            ruling={ruling} onRuler={() => { setSelected(null); setAdding(false); setDrawing(null); setPlanOpen(false); setMarks(null); setRuling(r => !r); setMeasures([]); }}
            under={planOpen} onUnder={openPlan} snaps={snaps} setSnaps={setSnaps}
            sun={!!sunSeason} onSun={() => { setSunSeason(s => (s ? null : 'winter')); setSelected(null); }} />
          <View style={{ flex: 1 }}>{canvasEl}</View>
          <View style={{ width: 360, padding: 12, paddingLeft: 0, gap: 8 }}>
            {toastEl && <View style={[card, { padding: 8 }]}>{toastEl}</View>}
            {detail}
          </View>
          </>}
        </View>
      </View>
    );
  }

  return (
    <View ref={rootRef} style={{ flex: 1, backgroundColor: T.paper }}>
        {working && <Working state={working} />}
        {askYear != null && !working && (
          <Confirm title="Plan the whole year again?" go="Plan it again" onGo={() => { setAskYear(null); void planMyYear(); }} onCancel={() => setAskYear(null)}
            alt={askYear.byHand ? { label: 'Start completely fresh', onPress: () => { setAskYear(null); void planMyYear(true); } } : undefined}>
            {`This takes out the ${askYear.planned} ${askYear.planned === 1 ? 'planting' : 'plantings'} that are only planned (not in the ground yet) and plans all four seasons from scratch. Plants already in the ground or marked planted stay where they are.${askYear.byHand ? ` So do the ${askYear.byHand} you placed by hand, unless you start completely fresh.` : ''} You can undo it straight after.`}
          </Confirm>
        )}
      <Header title={props.garden.name} onBack={props.onBack} backLabel="Back to your gardens"
        right={plantMode ? (
          <Pressable onPress={() => { setMode('draw'); setArmed(null); setToast(null); }} accessibilityRole="button" style={[chip, { height: 44, paddingHorizontal: 16, backgroundColor: T.card }]}>
            <Text style={{ fontFamily: F.semi, fontSize: 15, lineHeight: 20, color: T.green }}>Done</Text>
          </Pressable>
        ) : planting.length > 0 ? (
          <Pressable onPress={() => (place ? (setSelected(null), setAdding(false), setMode('plant')) : props.onPlan(props.layoutAreaId && areas[props.layoutAreaId] ? props.layoutAreaId : planting[0].id))} accessibilityRole="button" style={[chip, { height: 44, paddingHorizontal: 16, backgroundColor: T.green }]}>
            <PlantIcon size={18} color={T.white} /><Text style={{ fontFamily: F.semi, fontSize: 15, lineHeight: 20, color: T.white }}>Plant your beds</Text>
          </Pressable>
        ) : undefined} />
      <View style={{ flex: 1, flexDirection: wide ? 'row' : 'column' }}>
        {canvasEl}
        {sheet && (
          <View style={wide ? { width: 360, marginRight: 12, marginBottom: 12 } : { maxHeight: '55%', marginHorizontal: 12, marginBottom: 12 }}>{sheet}</View>
        )}
      </View>
      {ghost && place?.input.records[ghost.id] && (
        <View pointerEvents="none" style={{ position: 'absolute', left: ghost.x - 20, top: ghost.y - 20, width: 40, height: 40, borderRadius: 999, backgroundColor: T.goSoft, borderWidth: 2, borderColor: T.green }} />
      )}
    </View>
  );
}

/* ---------- Map, picture or year ---------- */
type CanvasMode = 'map' | 'year';
function ModeSwitch({ mode, onMode }: { mode: CanvasMode; onMode: (m: CanvasMode) => void }) {
  const seg = (m: CanvasMode, label: string) => (
    <Pressable key={m} onPress={() => onMode(m)} accessibilityRole="tab" accessibilityState={{ selected: mode === m }}
      style={{ height: 36, paddingHorizontal: 14, borderRadius: 999, justifyContent: 'center', backgroundColor: mode === m ? T.green : 'transparent' }}>
      <Text style={{ fontFamily: F.semi, fontSize: 14, lineHeight: 18, color: mode === m ? T.white : T.ink }}>{label}</Text>
    </Pressable>
  );
  return <View accessibilityRole="tablist" style={{ flexDirection: 'row', padding: 3, borderRadius: 999, backgroundColor: T.fill }}>{seg('map', 'Beds')}{seg('year', 'Year')}</View>;
}

/* ---------- Plant your beds: how well a bed suits the plant picked up ---------- */
const FIT_EDGE = { good: T.green, ok: T.amber, no: T.ink2 } as const;
function FitLabel({ area, view, fit }: { area: Area; view: View2; fit: Fit }) {
  const h = halfSize(area);
  const cx = (area.x - view.ox) * view.s, cy = (area.y - view.oy) * view.s;
  if (!fit.reason) return null;
  // As wide as the bed (at least 96 px, at most 160) so neighbouring labels don't run into each other.
  const w = Math.min(160, Math.max(96, h.x * 2 * view.s + 16));
  const colour = fit.level === 'ok' ? T.amber : fit.level === 'good' ? T.green : T.ink2;
  const when = fit.startsOn ? `From ${new Date(`${fit.startsOn}T00:00:00Z`).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', timeZone: 'UTC' })}` : '';
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: cx - w / 2, top: cy + h.y * view.s + 4, width: w, alignItems: 'center' }}>
      <View style={{ backgroundColor: T.card, borderRadius: 10, paddingHorizontal: 6, paddingVertical: 2, borderWidth: 1, borderColor: FIT_EDGE[fit.level], alignItems: 'center' }}>
        <Text numberOfLines={2} style={{ fontFamily: F.medium, fontSize: 11, lineHeight: 14, color: colour, textAlign: 'center' }}>{fit.reason}</Text>
        {!!when && <Text numberOfLines={1} style={{ fontFamily: F.sans, fontSize: 11, lineHeight: 14, color: T.ink2 }}>{when}</Text>}
      </View>
    </View>
  );
}

function Tool({ label, onPress, disabled, on, children }: { label: string; onPress: () => void; disabled?: boolean; on?: boolean; children: React.ReactNode }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled, selected: !!on }}
      style={[round, { backgroundColor: on ? T.goSoft : T.white, borderWidth: on ? 1.5 : 0, borderColor: T.green, opacity: disabled ? 0.4 : 1 }]}>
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
  bed: [T.soil, T.soilEdge], plot: [T.soil, T.soilEdge], box: [T.soil, T.soilEdge], bag: [T.soil, T.soilEdge],
  pot: [T.soil, T.soilEdge], vertical: [T.timber, T.ink], tree: [T.canopy, T.canopyEdge],
  house: [T.houseFill, T.ink2], shed: [T.houseFill, T.ink2], path: [T.pathFill, T.hair2], fence: [T.timber, T.timber], 'existing tree': [T.canopy, T.canopyEdge],
  'pot garden': [T.pathFill, T.terracotta], property: [T.grass, T.grassEdge],
};
export const sizeWords = (a: Area) => (a.shape === 'circle' ? `${a.diameterCm} cm across` : isDrawn(a) ? drawnWords(a) : `${fmt(a.widthCm!)} × ${fmt(a.lengthCm!)}`);
const drawnWords = (a: Area) => (a.shape === 'line' && a.points ? `${fmt(lineLength(a.points))} long` : `about ${areaM2(a) < 10 ? areaM2(a).toFixed(1) : Math.round(areaM2(a))} m²`);
const fmt = (cm: number) => (cm >= 100 ? `${Math.round(cm) / 100} m` : `${Math.round(cm)} cm`);

/** The Garden page's panel when nothing is selected (ADR 0013): it's for the layout; plants are planned on Grow. */
function LayoutHelp({ hasBeds, onPlan }: { hasBeds: boolean; onPlan?: () => void }) {
  return (
    <View style={[card, { padding: 18, gap: 10 }]}>
      <Text style={text.h2}>Your garden’s layout</Text>
      <Text style={text.body}>Draw beds, pots and pot gardens at their real size, and the house, sheds, paths, fences and trees around them. They shade your beds, so the sun hours are right.</Text>
      <Text style={text.small}>Use the tools on the left: draw a shape, trace over a plan or aerial photo, measure, and see where the sun falls. Tap a shape to change its size, name or sun.</Text>
      {hasBeds && onPlan && <Button label="Plan what to grow" onPress={onPlan} />}
      {!hasBeds && <Text style={text.small}>Once you have a bed or pot garden, plan what goes in it on Grow.</Text>}
    </View>
  );
}

/** The bed's planting grid on the planner: 10 cm when zoomed in enough to see it, else 30 cm, from its corner. */
/**
 * The bed's 10 cm grid (30 cm when zoomed far out), counted from the north-west corner of the box around it, as drops
 * snap to it. A bed drawn with the pen passes its outline (`clip`, an SVG path in the same pixels) to keep the lines in.
 */
const BedGrid = React.memo(function BedGrid({ w, h, s, clip, id }: { w: number; h: number; s: number; clip?: string; id?: string }) {
  const step = 10 * s >= 8 ? 10 : 30;
  const px = step * s;
  if (px < 6) return null;
  const xs = Array.from({ length: Math.floor(w / px) }, (_, i) => (i + 1) * px).filter(x => x < w - 0.5);
  const ys = Array.from({ length: Math.floor(h / px) }, (_, i) => (i + 1) * px).filter(y => y < h - 0.5);
  const clipId = `bed-grid-${id ?? 'box'}`;
  return (
    <Svg width={w} height={h} style={{ position: 'absolute', left: 0, top: 0 }} pointerEvents="none">
      {clip && <Defs><ClipPath id={clipId}><Path d={clip} /></ClipPath></Defs>}
      <G clipPath={clip ? `url(#${clipId})` : undefined}>
        {xs.map(x => <Line key={`x${x}`} x1={x} y1={0} x2={x} y2={h} stroke={T.glass75} strokeWidth={0.5} opacity={0.35} />)}
        {ys.map(y => <Line key={`y${y}`} x1={0} y1={y} x2={w} y2={y} stroke={T.glass75} strokeWidth={0.5} opacity={0.35} />)}
      </G>
    </Svg>
  );
});

/** One plant on the planner: its sprite on a soft disc, faded and dashed while it's only planned (ADR 0013). */
/** How much bigger than its space a plant's sticker is drawn: a little overlap reads as a full, growing bed. */
const STICKER_OVER = 1.55;

function PlantOnBed({ p, h, s }: { p: MiniPlant; h: Pt; s: number }) {
  const W = p.w * s, H = p.h * s;
  const seedling = p.stage === 'seedling';
  // A sticker reads small for its box (it carries a white border), so it's drawn past its spacing circle, centred:
  // neighbours may overlap a little, which reads as a full bed. A line icon keeps inside the circle.
  const art = hasArt(p.plantId ?? '', p.variantOf);
  // Stickers a little bigger than their space (about 1.55 across, the border and some leaf past the edge), so the bed reads full.
  // Never bigger than the area itself (a pot clips at its rim).
  const icon = Math.min(Math.min(h.x, h.y) * 2 * s * 0.95, Math.max(art ? 16 : 8, Math.min(W, H) * (seedling ? (art ? 1 : 0.5) : art ? STICKER_OVER : 0.82)));
  const colour = p.colour ?? T.plantFallback;
  const many = !p.round && W > icon * 2.2 && H > icon * 2.2;
  const marks = p.stage === 'flowering' ? T.bloom : p.stage === 'picking' ? T.pick : null;
  return (
    <View style={{
      position: 'absolute', left: (p.x + h.x) * s - W / 2, top: (p.y + h.y) * s - H / 2, width: W, height: H,
      borderRadius: p.round ? 9999 : 4, backgroundColor: p.planted ? T.glass75 : 'transparent',
      borderWidth: 1, borderColor: p.planted ? 'transparent' : T.glass75, borderStyle: 'dashed', opacity: p.planted ? 1 : 0.7,
      alignItems: 'center', justifyContent: 'center', flexDirection: 'row', flexWrap: 'wrap', alignContent: 'center',
    }}>
      {(many ? [0, 1, 2, 3] : [0]).map(k => (
        <View key={k} style={many ? { width: '50%', alignItems: 'center' } : undefined}>
          <PlantSprite id={p.plantId ?? ''} variantOf={p.variantOf} size={many ? icon * 0.8 : icon} color={colour} seedling={seedling} />
        </View>
      ))}
      {marks && <View style={{ position: 'absolute', right: W * 0.12, top: H * 0.12, width: Math.max(4, W * 0.16), height: Math.max(4, W * 0.16), borderRadius: 999, backgroundColor: marks }} />}
    </View>
  );
}

/** Areas drawn as painted soil, with a rim or edge in what they're made of. */
const SOILED: AreaKind[] = ['bed', 'plot', 'pot', 'box', 'bag'];

/** Memoised: while one area is dragged or a panel changes, the others keep their drawing. */
const AreaView = React.memo(function AreaView({ area, view, selected, clash, plants, fit, named, illustrate }: { area: Area; view: View2; selected: boolean; clash: boolean; plants?: MiniPlant[]; fit?: Fit; named?: boolean; illustrate?: boolean }) {
  const h = halfSize(area);
  const W = h.x * 2 * view.s, H = h.y * 2 * view.s;
  const cx = (area.x - view.ox) * view.s, cy = (area.y - view.oy) * view.s;
  const [fill, edge] = FILL[area.kind] ?? [T.soil, T.soilEdge];
  const soiled = SOILED.includes(area.kind);
  const material = materialOf(area);
  const rim = material ? Math.max(1.5, rimCm(area, material) * view.s) : 0;
  const rimColour = material ? MATERIAL_COLOUR[material] : edge;
  const label = area.name || KIND_WORD[area.kind];
  const showLabel = Math.min(W, H) > 22 && W > 50;
  const dark = area.kind === 'house' || area.kind === 'path' || area.kind === 'shed' || area.kind === 'pot garden' || area.kind === 'property';
  // The plants, in the area's own (rotated) frame: the same for a drawn outline as for a rectangle or circle.
  // Plants with an illustration show it on the layout too; the rest keep their colour dot there (the planner draws icons).
  const plantDots = plants?.map((p, i) => (illustrate || hasArt(p.plantId ?? '', p.variantOf)
    ? <PlantOnBed key={i} p={p} h={h} s={view.s} />
    : (
      <View key={i} style={{
        position: 'absolute', left: (p.x + h.x) * view.s - (p.w * view.s) / 2, top: (p.y + h.y) * view.s - (p.h * view.s) / 2,
        width: p.w * view.s, height: p.h * view.s, borderRadius: p.round ? 9999 : 3, backgroundColor: p.colour ?? T.plantFallback, opacity: 0.75,
      }} />
    )));
  if (isDrawn(area) && area.points) {
    // An outline or a line drawn with the pen: its points sit in the same rotated box as any other area.
    const at = area.points.map(p => `${(p.x + h.x) * view.s},${(p.y + h.y) * view.s}`);
    const line = area.shape === 'line';
    const stroke = selected ? T.green : line ? T.timber : edge;
    return (
      <View pointerEvents="none" accessibilityRole="button" accessibilityLabel={`${label}, ${drawnWords(area)}`} accessibilityState={{ selected }}
        style={{ position: 'absolute', left: cx - W / 2, top: cy - H / 2, width: W, height: H, transform: [{ rotate: `${area.rotation}deg` }], overflow: 'visible' }}>
        <Svg width={W} height={H} style={{ overflow: 'visible' } as object}>
          {line
            ? <Path d={`M${at.join(' L')}`} fill="none" stroke={stroke} strokeWidth={Math.max(selected ? 4 : 3, LINE_CM * view.s)} strokeLinecap="round" strokeLinejoin="round" />
            : <Path d={`M${at.join(' L')} Z`} fill={fill} fillOpacity={soiled ? 1 : 0.85} stroke={stroke} strokeWidth={selected ? 2.5 : 1.5} strokeLinejoin="round" />}
        </Svg>
        {soiled && !line && <SoilLayer w={W} h={H} s={view.s} id={area.id} clip={`M${at.join(' L')} Z`} />}
        {soiled && !line && material && material !== 'none' && !selected && (
          <Svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' } as object} pointerEvents="none">
            <Path d={`M${at.join(' L')} Z`} fill="none" stroke={rimColour} strokeWidth={rim} strokeLinejoin="round" />
          </Svg>
        )}
        {illustrate && !line && isPlanting(area) && <BedGrid w={W} h={H} s={view.s} clip={`M${at.join(' L')} Z`} id={area.id} />}
        {!line && plantDots}
        {showLabel && !line && (
          <View style={{ position: 'absolute', left: 0, right: 0, top: H / 2 - 9, alignItems: 'center' }}>
            <Text numberOfLines={1} style={[{ fontFamily: F.semi, fontSize: 12, lineHeight: 16, color: T.ink }, plants?.length ? { backgroundColor: T.glass75, borderRadius: 6, paddingHorizontal: 5 } : null]}>{label}</Text>
          </View>
        )}
      </View>
    );
  }
  return (
    <View pointerEvents="none" accessibilityRole="button" accessibilityLabel={`${label}, ${sizeWords(area)}${plants?.length ? `, ${plants.length} ${plants.length === 1 ? 'plant' : 'plants'}` : ''}`} accessibilityState={{ selected }}
      style={{
        position: 'absolute', left: cx - W / 2, top: cy - H / 2, width: W, height: H, transform: [{ rotate: `${area.rotation}deg` }],
        backgroundColor: fill, opacity: fit?.level === 'no' ? 0.45 : isPlanting(area) ? 1 : 0.85,
        borderRadius: area.shape === 'circle' ? 9999 : Math.min(6, W / 4, H / 4),
        borderWidth: fit ? 3 : selected || clash ? 2.5 : 1.5, borderColor: fit ? FIT_EDGE[fit.level] : clash ? T.red : selected ? T.green : edge,
        borderStyle: area.kind === 'existing tree' || area.kind === 'tree' || area.kind === 'pot garden' ? 'dashed' : 'solid',
        alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
      }}>
      {soiled && <SoilLayer w={W} h={H} s={view.s} id={area.id} />}
      {soiled && material && material !== 'none' && !(fit || selected || clash) && (
        // The rim (a pot's wall, a raised bed's sleepers), painted inside the box so plants keep their places.
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, borderWidth: rim, borderColor: rimColour, borderRadius: area.shape === 'circle' ? 9999 : Math.min(6, W / 4, H / 4) }} />
      )}
      {illustrate && isPlanting(area) && area.shape === 'rect' && <BedGrid w={W} h={H} s={view.s} />}
      {plantDots}
      {showLabel && !!plants?.length && named && isPlanting(area) && (
        <View style={{ position: 'absolute', top: 3, left: 4, backgroundColor: T.glass75, borderRadius: 6, paddingHorizontal: 5 }}>
          <Text numberOfLines={1} style={{ fontFamily: F.semi, fontSize: 11, lineHeight: 15, color: T.ink }}>{label}</Text>
        </View>
      )}
      {showLabel && !plants?.length && (
        <View style={{ alignItems: 'center', paddingHorizontal: 4 }}>
          <Text numberOfLines={1} style={{ fontFamily: F.semi, fontSize: 12, lineHeight: 16, color: dark ? T.ink : T.white }}>{label}</Text>
          {H > 40 && <Text numberOfLines={1} style={{ fontFamily: F.sans, fontSize: 11, lineHeight: 14, color: dark ? T.ink2 : T.white }}>{sizeWords(area)}</Text>}
        </View>
      )}
    </View>
  );
});

/** Where the selected area's handles are, in map cm: its corners (or one on a circle's rim) and the turn knob above it. */
function handlePoints(a: Area, s: number): [Handle | 'turn', Pt][] {
  // A drawn shape is reshaped by its own corners (CornerHandles); only the turn knob here.
  if (isDrawn(a)) return [['turn', toMap(a, { x: 0, y: -halfSize(a).y - 36 / s })]];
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

/* ---------- A drawn shape's corners (drag to move, tap one to pick it) and side middles (tap or drag to add one) ---------- */
function CornerHandles({ area, corner, toScreen }: { area: Area; corner: number | null; toScreen: (p: Pt) => Pt }) {
  const pts = (outline(area) ?? []).map(toScreen);
  const mids = sideMiddles(area).map(([, p]) => toScreen(p));
  return (
    <>
      {mids.map((p, i) => (
        <View key={`m${i}`} pointerEvents="none" accessibilityLabel="Add a corner here"
          style={{ position: 'absolute', left: p.x - 8, top: p.y - 8, width: 16, height: 16, borderRadius: 999, backgroundColor: T.glass75, borderWidth: 1.5, borderColor: T.green, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: F.semi, fontSize: 12, lineHeight: 14, color: T.green }}>+</Text>
        </View>
      ))}
      {pts.map((p, i) => (
        <View key={`c${i}`} pointerEvents="none" accessibilityLabel={`Corner ${i + 1}${corner === i ? ', picked' : ''}`}
          style={{ position: 'absolute', left: p.x - 10, top: p.y - 10, width: 20, height: 20, borderRadius: 999, backgroundColor: corner === i ? T.green : T.white, borderWidth: 2.5, borderColor: T.green }} />
      ))}
    </>
  );
}

/* ---------- Snapping switches, distance lines and the ruler ---------- */
function SnapSwitch({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="switch" accessibilityState={{ checked: on }} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 }}>
      <View style={{ width: 40, height: 24, borderRadius: 999, backgroundColor: on ? T.green : T.hair2, justifyContent: 'center', paddingHorizontal: 3, alignItems: on ? 'flex-end' : 'flex-start' }}>
        <View style={{ width: 18, height: 18, borderRadius: 999, backgroundColor: T.white }} />
      </View>
      <Text style={[text.small, { flex: 1, color: T.ink }]}>{label}</Text>
    </Pressable>
  );
}

function GapLines({ gaps: list, toScreen, w, h }: { gaps: { from: Pt; to: Pt; cm: number }[]; toScreen: (p: Pt) => Pt; w: number; h: number }) {
  if (!list.length) return null;
  const at = list.map(g => ({ a: toScreen(g.from), b: toScreen(g.to), cm: g.cm }));
  return (
    <>
      <Svg pointerEvents="none" width={w} height={h} style={{ position: 'absolute', left: 0, top: 0 }} aria-hidden>
        {at.map((g, i) => <Line key={i} x1={g.a.x} y1={g.a.y} x2={g.b.x} y2={g.b.y} stroke={T.pick} strokeWidth={1.5} strokeDasharray="4 3" />)}
      </Svg>
      {at.map((g, i) => Math.hypot(g.b.x - g.a.x, g.b.y - g.a.y) >= 24 && <LengthTag key={i} at={{ x: (g.a.x + g.b.x) / 2, y: (g.a.y + g.b.y) / 2 }} cm={g.cm} />)}
    </>
  );
}

function Measures({ list, toScreen, w, h }: { list: { a: Pt; b: Pt }[]; toScreen: (p: Pt) => Pt; w: number; h: number }) {
  const at = list.map(m => ({ a: toScreen(m.a), b: toScreen(m.b), cm: distance(m.a, m.b) }));
  return (
    <>
      <Svg pointerEvents="none" width={w} height={h} style={{ position: 'absolute', left: 0, top: 0 }} aria-hidden>
        {at.map((m, i) => (
          <G key={i}>
            <Line x1={m.a.x} y1={m.a.y} x2={m.b.x} y2={m.b.y} stroke={T.ink} strokeWidth={2} />
            <Circle cx={m.a.x} cy={m.a.y} r={4} fill={T.white} stroke={T.ink} strokeWidth={2} />
            <Circle cx={m.b.x} cy={m.b.y} r={4} fill={T.white} stroke={T.ink} strokeWidth={2} />
          </G>
        ))}
      </Svg>
      {at.map((m, i) => <LengthTag key={i} at={{ x: (m.a.x + m.b.x) / 2, y: (m.a.y + m.b.y) / 2 }} cm={m.cm} />)}
    </>
  );
}

/* ---------- Side lengths: on the selected area, the box being drawn, and the pen's sides ---------- */
function LengthTag({ at, cm }: { at: Pt; cm: number }) {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: at.x - 40, top: at.y - 10, width: 80, alignItems: 'center' }}>
      <View style={{ backgroundColor: T.card, borderRadius: 8, paddingHorizontal: 5, borderWidth: 1, borderColor: T.hair2 }}>
        <Text numberOfLines={1} style={{ fontFamily: F.semi, fontSize: 11, lineHeight: 16, color: T.ink }}>{fmt(cm)}</Text>
      </View>
    </View>
  );
}
/** A tag on each side long enough on screen to carry one (36 px), moved `off` px to the side (clear of + handles). */
function sideTags(pts: Pt[], closed: boolean, toScreen: (p: Pt) => Pt, off = 0) {
  const sides = pts.slice(1).map((p, i) => [pts[i], p] as const);
  if (closed && pts.length >= 3) sides.push([pts[pts.length - 1], pts[0]]);
  return sides.map(([a, b], i) => {
    const sa = toScreen(a), sb = toScreen(b);
    const len = Math.hypot(sb.x - sa.x, sb.y - sa.y);
    if (len < 36) return null;
    const nx = off ? ((sb.y - sa.y) / len) * off : 0, ny = off ? (-(sb.x - sa.x) / len) * off : 0;
    return <LengthTag key={i} at={{ x: (sa.x + sb.x) / 2 + nx, y: (sa.y + sb.y) / 2 + ny }} cm={Math.hypot(b.x - a.x, b.y - a.y)} />;
  });
}
function EdgeLengths({ area, toScreen }: { area: Area; toScreen: (p: Pt) => Pt }) {
  const o = outline(area);
  if (o) return <>{sideTags(o, area.shape === 'poly', toScreen, 18)}</>;
  if (area.shape === 'circle') return <LengthTag at={toScreen({ x: area.x, y: area.y + area.diameterCm! / 2 })} cm={area.diameterCm!} />;
  const cs = corners(area);
  return <>{sideTags([cs[3], cs[0], cs[1]], false, toScreen)}</>;
}

/** The pen at work: corners so far, the side it would draw next, and the first corner ringed when tapping it closes the outline. */
function PenLayer({ pts, next, line, closable, toScreen, w, h }: { pts: Pt[]; next: Pt | null; line: boolean; closable: boolean; toScreen: (p: Pt) => Pt; w: number; h: number }) {
  const at = pts.map(toScreen), n = next && pts.length ? toScreen(next) : null;
  return (
    <>
      <Svg pointerEvents="none" width={w} height={h} style={{ position: 'absolute', left: 0, top: 0 }} aria-hidden>
        {at.length > 1 && <Path d={`M${at.map(p => `${p.x},${p.y}`).join(' L')}`} fill="none" stroke={T.green} strokeWidth={line ? 4 : 2.5} strokeLinejoin="round" strokeLinecap="round" />}
        {n && <Line x1={at[at.length - 1].x} y1={at[at.length - 1].y} x2={n.x} y2={n.y} stroke={T.green} strokeWidth={2} strokeDasharray="6 4" />}
        {at.map((p, i) => <Circle key={i} cx={p.x} cy={p.y} r={i === 0 && closable ? 10 : 5} fill={i === 0 && closable ? T.goSoft : T.white} stroke={T.green} strokeWidth={2.5} />)}
      </Svg>
      {sideTags(next && pts.length ? [...pts, next] : pts, false, toScreen)}
    </>
  );
}

/* ---------- Find my plot: the aerial photo, in tiles, true north up about the garden's spot ---------- */
function SiteLayer({ site, northDeg, view, w, h }: { site: Site; northDeg: number; view: View2; w: number; h: number }) {
  const tiles = tilesFor(site, northDeg, view, w, h);
  const at = { x: (site.x - view.ox) * view.s, y: (site.y - view.oy) * view.s };
  return (
    // A zero-size box at the garden's spot, turned by -northDeg, so the photo turns about that spot.
    <View pointerEvents="none" style={{ position: 'absolute', left: at.x, top: at.y, width: 0, height: 0, overflow: 'visible', opacity: site.opacity, transform: [{ rotate: `${-northDeg}deg` }] }}
      accessibilityLabel="Aerial photo of your plot">
      {tiles.map(t => (
        // The +0.5 px hides hairline seams between tiles.
        <Image key={`${t.z}/${t.x}/${t.y}`} source={{ uri: imageryTile(t.z, t.x, t.y) }} style={{ position: 'absolute', left: t.left, top: t.top, width: t.size + 0.5, height: t.size + 0.5 }} />
      ))}
    </View>
  );
}

/* ---------- Trace a plan: the picture under the map, its handles, and the scale marks ---------- */
function PlanLayer({ plan, url, view }: { plan: PlanImage; url: string | null; view: View2 }) {
  const W = plan.widthCm * view.s, H = planHeight(plan) * view.s;
  const cx = (plan.x - view.ox) * view.s, cy = (plan.y - view.oy) * view.s;
  const box = { position: 'absolute' as const, left: cx - W / 2, top: cy - H / 2, width: W, height: H, transform: [{ rotate: `${plan.rotation}deg` }] };
  return url
    ? <Image source={{ uri: url }} resizeMode="stretch" style={[box, { opacity: plan.opacity }]} accessibilityLabel="Your plan, under the map" pointerEvents="none" />
    : (
      <View pointerEvents="none" style={[box, { backgroundColor: T.glass45, borderWidth: 1, borderColor: T.hair2, alignItems: 'center', justifyContent: 'center' }]}>
        <Text style={text.small}>Loading your plan…</Text>
      </View>
    );
}

/** Where the plan image's handles are, in map cm: its four corners and the turn knob above it. */
function planHandlePoints(p: PlanImage, s: number): ['turn' | PlanCorner, Pt][] {
  const cs = planCorners(p);
  return [['nw', cs.nw], ['ne', cs.ne], ['se', cs.se], ['sw', cs.sw], ['turn', planToMap(p, { x: 0, y: -planHeight(p) / 2 - 36 / s })]];
}

function PlanHandles({ plan, view, toScreen }: { plan: PlanImage; view: View2; toScreen: (p: Pt) => Pt }) {
  const pts = planHandlePoints(plan, view.s);
  const cs = planCorners(plan);
  const outline = [cs.nw, cs.ne, cs.se, cs.sw].map(toScreen);
  const top = toScreen(planToMap(plan, { x: 0, y: -planHeight(plan) / 2 })), knob = toScreen(pts[4][1]);
  const S = 26;
  return (
    <>
      <Svg pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' }} aria-hidden>
        <Path d={`M${outline.map(p => `${p.x},${p.y}`).join(' L')} Z`} fill="none" stroke={T.green} strokeWidth={2} strokeDasharray="6 4" />
        <Line x1={top.x} y1={top.y} x2={knob.x} y2={knob.y} stroke={T.green} strokeWidth={1.5} />
      </Svg>
      {pts.map(([h, p]) => {
        const at = toScreen(p);
        return (
          <View key={h} pointerEvents="none" accessibilityLabel={h === 'turn' ? 'Turn the plan' : `Size the plan from the ${h} corner`}
            style={{ position: 'absolute', left: at.x - S / 2, top: at.y - S / 2, width: S, height: S, borderRadius: h === 'turn' ? 999 : 6, backgroundColor: T.white, borderWidth: 2.5, borderColor: T.green }} />
        );
      })}
    </>
  );
}

function ScaleMarks({ marks, toScreen, w, h }: { marks: Pt[]; toScreen: (p: Pt) => Pt; w: number; h: number }) {
  const at = marks.map(toScreen);
  return (
    <Svg pointerEvents="none" width={w} height={h} style={{ position: 'absolute', left: 0, top: 0 }} aria-hidden>
      {at.length === 2 && <Line x1={at[0].x} y1={at[0].y} x2={at[1].x} y2={at[1].y} stroke={T.pick} strokeWidth={3} />}
      {at.map((p, i) => (
        <G key={i}>
          <Circle cx={p.x} cy={p.y} r={9} fill={T.white} stroke={T.pick} strokeWidth={3} />
          <Rect x={p.x - 1.5} y={p.y - 1.5} width={3} height={3} fill={T.pick} />
        </G>
      ))}
    </Svg>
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
