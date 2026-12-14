import type { Pt, Site } from './gardenMap';

/*
 * The aerial photo under the garden map (ADR 0012). Pure: which Web Mercator tiles cover what the map shows, and where
 * each one goes on screen. The photo comes in 256 px tiles at zoom levels where one tile pixel is
 * 156 543 m × cos(latitude) / 2^z on the ground. Around a garden (a few hundred metres at most), that scale is constant,
 * so map cm and tile pixels are a plain scale apart: the photo is true to size without setting a scale.
 *
 * The garden's site pins one latitude and longitude to one map point (x, y). The photo is drawn true north up. When
 * the map's north is turned (northDeg), the photo turns with it, about that point.
 */

export const TILE_PX = 256;
const EARTH_M_PER_PX_Z0 = 156_543.033_92; // metres per tile pixel at zoom 0 on the equator
export const MAX_ZOOM = 19;
export const MIN_ZOOM = 3;
/** Never ask for more tiles than this at once: beyond it the map is zoomed out past any garden. */
export const MAX_TILES = 64;

const rad = (d: number) => (d * Math.PI) / 180;

/** Ground centimetres per tile pixel at a latitude and zoom. */
export const cmPerPx = (lat: number, z: number) => (EARTH_M_PER_PX_Z0 * Math.cos(rad(lat)) * 100) / 2 ** z;

/** A latitude and longitude as world pixel coordinates at a zoom (x east, y south). */
export function worldPx(lat: number, lon: number, z: number): Pt {
  const n = TILE_PX * 2 ** z;
  const s = Math.sin(rad(Math.max(-85.05, Math.min(85.05, lat))));
  return { x: ((lon + 180) / 360) * n, y: (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n };
}

/** The tile zoom whose pixels best match the screen at `pxPerCm` (the map's view scale), so tiles are drawn about 1:1. */
export function zoomFor(lat: number, pxPerCm: number): number {
  const z = Math.round(Math.log2((EARTH_M_PER_PX_Z0 * Math.cos(rad(lat)) * 100 * pxPerCm)));
  return Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, z));
}

const turn = (p: Pt, deg: number): Pt => {
  const c = Math.cos(rad(deg)), s = Math.sin(rad(deg));
  return { x: p.x * c - p.y * s, y: p.x * s + p.y * c };
};

/** A map point (cm) as a true-north offset from the site's point (cm east, cm south). */
export const trueOffset = (site: Site, northDeg: number, m: Pt): Pt => turn({ x: m.x - site.x, y: m.y - site.y }, northDeg);

/** A map point as a latitude and longitude (for showing where the map is centred). */
export function latLonAt(site: Site, northDeg: number, m: Pt): { lat: number; lon: number } {
  const t = trueOffset(site, northDeg, m);
  const z = MAX_ZOOM, c = worldPx(site.lat, site.lon, z), k = cmPerPx(site.lat, z);
  const x = c.x + t.x / k, y = c.y + t.y / k, n = TILE_PX * 2 ** z;
  const lon = (x / n) * 360 - 180;
  const lat = (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / n))) * 180) / Math.PI;
  return { lat, lon };
}

export interface Tile { z: number; x: number; y: number; left: number; top: number; size: number }

/**
 * The tiles covering a map view, placed relative to the site's point on screen (the caller draws them in a layer at
 * that point, turned by -northDeg). `view` is the map's view: px per cm and the map point at the top-left.
 */
export function tilesFor(site: Site, northDeg: number, view: { s: number; ox: number; oy: number }, w: number, h: number): Tile[] {
  if (!w || !h) return [];
  let z = zoomFor(site.lat, view.s);
  for (;;) {
    const k = cmPerPx(site.lat, z); // cm per tile pixel
    const c = worldPx(site.lat, site.lon, z);
    // The screen's corners as true-north world pixels.
    const corners = [[0, 0], [w, 0], [w, h], [0, h]].map(([sx, sy]) => {
      const t = trueOffset(site, northDeg, { x: view.ox + sx / view.s, y: view.oy + sy / view.s });
      return { x: c.x + t.x / k, y: c.y + t.y / k };
    });
    const n = 2 ** z;
    const tx0 = Math.max(0, Math.floor(Math.min(...corners.map(p => p.x)) / TILE_PX)), tx1 = Math.min(n - 1, Math.floor(Math.max(...corners.map(p => p.x)) / TILE_PX));
    const ty0 = Math.max(0, Math.floor(Math.min(...corners.map(p => p.y)) / TILE_PX)), ty1 = Math.min(n - 1, Math.floor(Math.max(...corners.map(p => p.y)) / TILE_PX));
    const count = (tx1 - tx0 + 1) * (ty1 - ty0 + 1);
    if (count > MAX_TILES && z > MIN_ZOOM) { z -= 1; continue; }
    if (count > MAX_TILES) return [];
    const scale = k * view.s; // screen px per tile pixel
    const out: Tile[] = [];
    for (let ty = ty0; ty <= ty1; ty += 1) {
      for (let tx = tx0; tx <= tx1; tx += 1) {
        out.push({ z, x: tx, y: ty, left: (tx * TILE_PX - c.x) * scale, top: (ty * TILE_PX - c.y) * scale, size: TILE_PX * scale });
      }
    }
    return out;
  }
}

/** Australia, roughly (with Lord Howe, Norfolk and the Torres Strait): a search result outside it is a mistake. */
export const inAustralia = (lat: number, lon: number) => lat >= -44.5 && lat <= -9 && lon >= 112 && lon <= 168.5;
