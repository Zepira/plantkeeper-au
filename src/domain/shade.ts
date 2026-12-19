import { type Area, type Garden, type Pt, bounds, contains, halfSize, insidePolygon, isGrowSpace, isPlanting, outline, segmentsCross, toMap } from './gardenMap';

/*
 * Shade from the house, fences, sheds and trees on the garden map (PLAN §3, M2 follow-up). Pure.
 *
 * The sun's path comes from the garden's latitude and the day of the year (the usual declination and hour-angle
 * formulas, solar time, no refraction). For each sample point in a planting area and each quarter hour from sunrise to
 * sunset, a ray goes from the point towards the sun across the map; an obstacle shades the point when the ray passes
 * over its footprint closer than height ÷ tan(sun's elevation). Sun hours are the quarter hours left unshaded.
 *
 * Heights: each context shape can have its own `heightCm`; without one we use a typical height for its kind (stated in
 * the app, editable). Trees are counted as solid, which overstates their shade a little: canopies let some light
 * through. A deciduous tree (an existing tree marked deciduous, or a planted fruit tree whose record says so) casts no
 * shade while bare, taken as LEAFLESS below; bare branches still cast a little, which this leaves out.
 *
 * Planting areas shade others when something tall grows in them (a fruit tree, a row of corn, beans on a trellis):
 * the caller passes their heights from the plants in the ground (plantedCasters), and the whole area counts at the
 * tallest plant's mid height. This is an estimate to compare with what the person sees.
 */

/** Typical heights, cm, when a shape has none of its own: a single-storey house to around its ridge, a standard
 * 1.8 m paling or sheet fence, a garden shed, a medium backyard tree. Assumptions, editable per shape. */
export const DEFAULT_HEIGHT_CM: Partial<Record<Area['kind'], number>> = { house: 400, fence: 180, shed: 230, 'existing tree': 600 };
export const STEP_H = 0.25;
/** Sun below this elevation is too low and weak to count as direct sun (and its shadows reach very far). */
export const MIN_ELEVATION_DEG = 3;
const RAY_STEP_CM = 20;

const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;

/** The sun's elevation and azimuth (degrees, clockwise from true north) at a latitude, day of year and solar hour. */
export function sunPosition(lat: number, doy: number, hour: number): { elevation: number; azimuth: number } {
  const decl = rad(23.45 * Math.sin((2 * Math.PI * (284 + doy)) / 365));
  const H = rad(15 * (hour - 12));
  const phi = rad(lat);
  const sinEl = Math.sin(phi) * Math.sin(decl) + Math.cos(phi) * Math.cos(decl) * Math.cos(H);
  const elevation = deg(Math.asin(Math.max(-1, Math.min(1, sinEl))));
  const az = deg(Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(decl) * Math.cos(phi))) + 180;
  return { elevation, azimuth: ((az % 360) + 360) % 360 };
}

/** A compass bearing as a unit vector on the map (x east, y south), allowing for a map turned by northDeg. */
export function bearingOnMap(azimuth: number, northDeg: number): Pt {
  const n = rad(northDeg);
  const north = { x: -Math.sin(n), y: -Math.cos(n) };
  const a = rad(azimuth), c = Math.cos(a), s = Math.sin(a);
  // Clockwise on screen (y down).
  return { x: north.x * c - north.y * s, y: north.x * s + north.y * c };
}

/** Days of the year a deciduous tree is taken to be bare: about day 152 to day 250 (winter in the south). Midwinter
 * counts as bare; the equinox figure ("spring and autumn") counts the tree in leaf, because it is in autumn and may be
 * by the spring equinox. An assumption: leaf fall and bud burst vary by tree and climate. */
export const LEAFLESS = { from: 152, to: 250 } as const;
export const isBare = (doy: number) => doy >= LEAFLESS.from && doy <= LEAFLESS.to;
/** Plants at least this tall (mid height, cm) make their planting area cast shade. */
export const CASTS_FROM_CM = 150;

export interface Obstacle { area: Area; heightCm: number; deciduous?: boolean }
/** What grows tallest in each planting area, by area id: from the plants in the ground (plantedCasters). */
export type Casters = Record<string, { heightCm: number; deciduous: boolean; plantId: string }>;

/** The tallest plant in each planting area, when it's tall enough to shade its neighbours. */
export function plantedCasters(plants: { areaId: string; heightCm: number; deciduous: boolean; plantId: string }[]): Casters {
  const out: Casters = {};
  for (const p of plants) {
    if (p.heightCm < CASTS_FROM_CM) continue;
    const had = out[p.areaId];
    if (!had || p.heightCm > had.heightCm) out[p.areaId] = { heightCm: p.heightCm, deciduous: p.deciduous, plantId: p.plantId };
  }
  return out;
}

/** The shapes that cast shade, with their heights: houses, fences, sheds and trees, and planting areas with tall plants. */
export function obstaclesOf(g: Garden, casters: Casters = {}): Obstacle[] {
  return Object.values(g.areas)
    .map((a): Obstacle => (isPlanting(a)
      ? { area: a, heightCm: casters[a.id]?.heightCm ?? 0, deciduous: casters[a.id]?.deciduous }
      : { area: a, heightCm: a.heightCm ?? DEFAULT_HEIGHT_CM[a.kind] ?? 0, deciduous: a.kind === 'existing tree' ? a.deciduous : undefined }))
    .filter(o => o.heightCm > 0);
}

/** The obstacles casting shade on a day: bare deciduous trees drop out. */
export const inLeaf = (obstacles: Obstacle[], doy: number) => (isBare(doy) ? obstacles.filter(o => !o.deciduous) : obstacles);

/** Is a map point in shade at this sun position? */
export function shaded(p: Pt, obstacles: Obstacle[], sun: { elevation: number; dir: Pt }): boolean {
  const tanE = Math.tan(rad(sun.elevation));
  for (const o of obstacles) {
    if (contains(o.area, p)) continue; // a point on the obstacle itself isn't "behind" it
    const reach = o.heightCm / tanE;
    const b = bounds(o.area);
    // Skip obstacles too far away for their shadow to reach.
    const dx = Math.max(b.minX - p.x, 0, p.x - b.maxX), dy = Math.max(b.minY - p.y, 0, p.y - b.maxY);
    if (Math.hypot(dx, dy) > reach) continue;
    // A fence drawn as a line is thinner than a ray step: test the ray against its segments instead.
    const line = o.area.shape === 'line' ? outline(o.area) : null;
    if (line) {
      const end = { x: p.x + sun.dir.x * reach, y: p.y + sun.dir.y * reach };
      if (line.slice(1).some((q, i) => segmentsCross(p, end, line[i], q))) return true;
      continue;
    }
    for (let t = RAY_STEP_CM; t <= reach; t += RAY_STEP_CM) {
      if (contains(o.area, { x: p.x + sun.dir.x * t, y: p.y + sun.dir.y * t })) return true;
    }
  }
  return false;
}

/** Hours of direct sun at a map point on a day of the year. */
export function sunHoursAt(p: Pt, all: Obstacle[], lat: number, northDeg: number, doy: number): number {
  const obstacles = inLeaf(all, doy);
  let n = 0;
  for (let h = STEP_H / 2; h < 24; h += STEP_H) {
    const s = sunPosition(lat, doy, h);
    if (s.elevation < MIN_ELEVATION_DEG) continue;
    if (!shaded(p, obstacles, { elevation: s.elevation, dir: bearingOnMap(s.azimuth, northDeg) })) n += 1;
  }
  return n * STEP_H;
}

/** Sample points across an area: its centre and eight around it, inset from the edge. */
export function samplePoints(a: Area): Pt[] {
  const h = halfSize(a);
  if (a.shape === 'poly' && a.points) {
    // An odd-shaped bed: a 5 × 5 grid over its box, kept to the points inside the outline (at least its middle).
    const pts = a.points;
    const inside = [-0.8, -0.4, 0, 0.4, 0.8].flatMap(fx => [-0.8, -0.4, 0, 0.4, 0.8].map(fy => ({ x: fx * h.x, y: fy * h.y }))).filter(p => insidePolygon(pts, p));
    const mid = { x: pts.reduce((s, p) => s + p.x, 0) / pts.length, y: pts.reduce((s, p) => s + p.y, 0) / pts.length };
    return (inside.length ? inside : [mid]).map(p => toMap(a, p));
  }
  const local: Pt[] = a.shape === 'circle'
    ? [{ x: 0, y: 0 }, ...Array.from({ length: 6 }, (_, i) => ({ x: Math.cos((i * Math.PI) / 3) * h.x * 0.6, y: Math.sin((i * Math.PI) / 3) * h.x * 0.6 }))]
    : [-0.6, 0, 0.6].flatMap(fx => [-0.6, 0, 0.6].map(fy => ({ x: fx * h.x, y: fy * h.y })));
  return local.map(p => toMap(a, p));
}

/** Southern-hemisphere days: midsummer, the spring equinox and midwinter. */
export const SEASON_DAYS = { summer: 355, spring: 265, winter: 172 } as const;

export interface SunEstimate { summer: number; spring: number; winter: number; open: { summer: number; spring: number; winter: number }; shadedBy: string[] }

/** Places that get a sun estimate: beds, pots and the like, and pot gardens (the space where the plan puts pots). */
export const getsSun = isGrowSpace;

/**
 * An area's average sun hours in midsummer, at the spring equinox and in midwinter, with the open-sky hours for
 * comparison and which shapes shade it (its own plants don't count). Null for context shapes.
 */
export function areaSun(a: Area, g: Garden, lat: number, casters: Casters = {}): SunEstimate | null {
  if (!getsSun(a)) return null;
  const obstacles = obstaclesOf(g, casters).filter(o => o.area.id !== a.id);
  const pts = samplePoints(a);
  const avg = (doy: number, obs: Obstacle[]) => Math.round((pts.reduce((n, p) => n + sunHoursAt(p, obs, lat, g.northDeg, doy), 0) / pts.length) * 2) / 2;
  const est = (obs: Obstacle[]) => ({ summer: avg(SEASON_DAYS.summer, obs), spring: avg(SEASON_DAYS.spring, obs), winter: avg(SEASON_DAYS.winter, obs) });
  const withShade = est(obstacles);
  const open = est([]);
  const shadedBy = obstacles.filter(o => {
    const only = [o];
    return (Object.values(SEASON_DAYS) as number[]).some(doy => pts.some(p => sunHoursAt(p, only, lat, g.northDeg, doy) < sunHoursAt(p, [], lat, g.northDeg, doy)));
  }).map(o => o.area.id);
  return { ...withShade, open, shadedBy };
}
