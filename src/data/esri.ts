/*
 * Esri (ArcGIS Location Platform) for "Find my plot" (ADR 0012): address search and the World Imagery aerial tiles.
 * The key comes from EXPO_PUBLIC_ARCGIS_KEY at build time. It's a browser key, restricted to our domains in the
 * ArcGIS dashboard, like the Firebase web config. Without it, the feature says it isn't set up.
 *
 * Address search uses the geocoder's suggest (free) then findAddressCandidates without forStorage, so its results are
 * only used to move the map and are never stored. The garden stores the point the person taps on the photo instead.
 */
const KEY = process.env.EXPO_PUBLIC_ARCGIS_KEY ?? '';
export const esriReady = KEY.length > 0;

const GEOCODE = 'https://geocode-api.arcgis.com/arcgis/rest/services/World/GeocodeServer';
const IMAGERY = 'https://ibasemaps-api.arcgis.com/arcgis/rest/services/World_Imagery/MapServer/tile';

/** The attribution Esri asks for on the World Imagery basemap. */
export const IMAGERY_CREDIT = 'Powered by Esri · Imagery: Esri, Nearmap, Airbus, Maxar and the GIS user community';

export interface Suggestion { text: string; magicKey: string }
export interface Place { label: string; lat: number; lon: number }

/** Address suggestions as the person types (Australia only); empty below three characters or without a key. */
export async function suggestAddresses(text: string, signal?: AbortSignal): Promise<Suggestion[]> {
  const q = text.trim();
  if (!esriReady || q.length < 3) return [];
  const url = `${GEOCODE}/suggest?${new URLSearchParams({ text: q, countryCode: 'AUS', maxSuggestions: '6', f: 'json', token: KEY })}`;
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error('The address search isn’t answering. Try again in a moment.');
  const body = (await res.json()) as { suggestions?: { text: string; magicKey: string; isCollection?: boolean }[]; error?: { message?: string } };
  if (body.error) throw new Error('The address search isn’t answering. Try again in a moment.');
  return (body.suggestions ?? []).filter(s => !s.isCollection).map(s => ({ text: s.text, magicKey: s.magicKey }));
}

/** Where a suggestion (or a typed address) is. Null when nothing matches. Not stored (no forStorage). */
export async function locateAddress(text: string, magicKey?: string, signal?: AbortSignal): Promise<Place | null> {
  if (!esriReady) return null;
  const params: Record<string, string> = { singleLine: text, countryCode: 'AUS', maxLocations: '1', outFields: '', f: 'json', token: KEY };
  if (magicKey) params.magicKey = magicKey;
  const res = await fetch(`${GEOCODE}/findAddressCandidates?${new URLSearchParams(params)}`, { signal });
  if (!res.ok) throw new Error('The address search isn’t answering. Try again in a moment.');
  const body = (await res.json()) as { candidates?: { address: string; location: { x: number; y: number }; score: number }[] };
  const c = body.candidates?.[0];
  return c ? { label: c.address, lat: c.location.y, lon: c.location.x } : null;
}

/** One World Imagery tile (Web Mercator, 256 px). */
export const imageryTile = (z: number, x: number, y: number) => `${IMAGERY}/${z}/${y}/${x}?token=${encodeURIComponent(KEY)}`;
