import { describe, expect, it } from 'vitest';

import { Garden, type Site } from '../gardenMap';
import { MAX_TILES, TILE_PX, cmPerPx, inAustralia, latLonAt, tilesFor, worldPx, zoomFor } from '../site';

const melb: Site = { lat: -37.8136, lon: 144.9631, x: 500, y: 300, opacity: 1, shown: true };

describe('aerial photo tiles', () => {
  it('knows the ground size of a tile pixel', () => {
    // 156 543 m / 2^19 on the equator is about 29.9 cm; at Melbourne's latitude about 23.6 cm.
    expect(cmPerPx(0, 19)).toBeCloseTo(29.86, 1);
    expect(cmPerPx(melb.lat, 19)).toBeCloseTo(23.6, 1);
  });
  it('puts latitude and longitude on the world pixel grid', () => {
    expect(worldPx(0, 0, 0)).toEqual({ x: 128, y: 128 });
    const p = worldPx(melb.lat, melb.lon, 19);
    // Melbourne is east of Greenwich and south of the equator: right of and below the middle.
    expect(p.x).toBeGreaterThan(TILE_PX * 2 ** 18);
    expect(p.y).toBeGreaterThan(TILE_PX * 2 ** 18);
  });
  it('picks the zoom whose pixels best match the screen', () => {
    // 1 screen px per cm wants about 1 cm per tile pixel: beyond the top zoom, so the top zoom (19).
    expect(zoomFor(melb.lat, 1)).toBe(19);
    // 0.0425 px per cm (a 1 m square is about 4 px): about 23.5 cm per px is zoom 19; 0.01 px/cm is about zoom 17.
    expect(zoomFor(melb.lat, 0.0425)).toBe(19);
    expect(zoomFor(melb.lat, 0.0106)).toBe(17);
  });
  it('covers the whole screen, with the site’s own point inside its tile', () => {
    const view = { s: 0.04, ox: 500 - 600 / 0.04 / 2, oy: 300 - 400 / 0.04 / 2 }; // the site point in the middle of 600 × 400
    const tiles = tilesFor(melb, 0, view, 600, 400);
    expect(tiles.length).toBeGreaterThan(0);
    expect(tiles.length).toBeLessThanOrEqual(MAX_TILES);
    // Positions are relative to the site's point on screen (300, 200): together they reach every corner.
    const minL = Math.min(...tiles.map(t => t.left)), maxR = Math.max(...tiles.map(t => t.left + t.size));
    const minT = Math.min(...tiles.map(t => t.top)), maxB = Math.max(...tiles.map(t => t.top + t.size));
    expect(minL).toBeLessThanOrEqual(-300);
    expect(maxR).toBeGreaterThanOrEqual(300);
    expect(minT).toBeLessThanOrEqual(-200);
    expect(maxB).toBeGreaterThanOrEqual(200);
    expect(tiles.some(t => t.left <= 0 && t.left + t.size > 0 && t.top <= 0 && t.top + t.size > 0)).toBe(true);
    // Tiles are drawn at the map's scale: tile pixels × cm per pixel × px per cm.
    expect(tiles[0].size).toBeCloseTo(TILE_PX * cmPerPx(melb.lat, tiles[0].z) * 0.04, 6);
  });
  it('drops to a coarser zoom rather than asking for too many tiles', () => {
    const view = { s: 0.0005, ox: -2_000_000, oy: -2_000_000 };
    const tiles = tilesFor(melb, 0, view, 1600, 1200);
    expect(tiles.length).toBeLessThanOrEqual(MAX_TILES);
  });
  it('turns with the map’s north, and finds where a map point is on Earth', () => {
    const view = { s: 0.04, ox: 500 - 7500, oy: 300 - 5000 };
    expect(tilesFor(melb, 30, view, 600, 400).length).toBeGreaterThan(0);
    const at = latLonAt(melb, 0, { x: 500, y: 300 });
    expect(at.lat).toBeCloseTo(melb.lat, 6);
    expect(at.lon).toBeCloseTo(melb.lon, 6);
    // 100 m east on the map is about 0.00114° of longitude at Melbourne.
    expect(latLonAt(melb, 0, { x: 500 + 10_000, y: 300 }).lon - melb.lon).toBeCloseTo(0.001138, 4);
    // With north turned 90°, "east on the map" is true south.
    expect(latLonAt(melb, 90, { x: 500 + 10_000, y: 300 }).lat).toBeLessThan(melb.lat);
  });
  it('keeps a site with the garden, and checks a search result is in Australia', () => {
    const g = Garden.parse({ id: 'g', name: 'G', postcode: '3000', northDeg: 0, areas: {}, site: { lat: melb.lat, lon: melb.lon, x: 0, y: 0 } });
    expect(g.site).toMatchObject({ opacity: 1, shown: true });
    expect(inAustralia(melb.lat, melb.lon)).toBe(true);
    expect(inAustralia(51.5, -0.12)).toBe(false);
  });
});
