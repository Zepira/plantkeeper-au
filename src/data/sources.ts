import registry from '../../data/sources.json';

/** The source registry (data/sources.json), for "where this comes from" in the plant detail. */
export interface Source { id: string; title: string; publisher?: string; url?: string; licence?: string; use?: string }
export const SOURCES = (registry as { sources: Source[] }).sources;
