/*
 * Atlas of Living Australia name search, for "add your own plant" (D1 step 11b). Called only when a person types a
 * name and searches; nothing is sent otherwise, and only the search words are sent. Names come from the Australian
 * Plant Name Index / Census (CC BY, via ALA; data/sources.json "ala").
 * The search answer doesn't say whether a species is native, so the app links to its ALA page instead
 * (docs/DATA-GAPS.md).
 */
export interface AlaName {
  scientificName: string;
  commonName?: string;
  family?: string;
  rank?: string;
  /** The species page on ALA, for native status and more. */
  url?: string;
}

const SEARCH = 'https://bie-ws.ala.org.au/ws/search.json';

export async function searchAlaNames(query: string, signal?: AbortSignal): Promise<AlaName[]> {
  const q = query.trim();
  if (q.length < 3) return [];
  const url = `${SEARCH}?q=${encodeURIComponent(q)}&fq=idxtype:TAXON&pageSize=15`;
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`ALA search failed (${res.status})`);
  const body = (await res.json()) as { searchResults?: { results?: Record<string, unknown>[] } };
  return (body.searchResults?.results ?? [])
    .filter(r => typeof r.scientificName === 'string' && r.kingdom === 'Plantae') // plants only (no viruses or animals)
    .map(r => ({
      scientificName: String(r.scientificName),
      commonName: typeof r.commonNameSingle === 'string' ? r.commonNameSingle : undefined,
      family: typeof r.family === 'string' ? r.family : undefined,
      rank: typeof r.rank === 'string' ? r.rank : undefined,
      url: typeof r.guid === 'string' ? `https://bie.ala.org.au/species/${encodeURIComponent(r.guid)}` : undefined,
    }))
    .slice(0, 8);
}
