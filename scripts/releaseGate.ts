/*
 * The release gate (M6): nothing ships that cites a source whose terms need permission we don't have yet.
 * A source in data/sources.json with `needsPermission: true` blocks a release until it also has
 * `permission: { grantedOn, by }` (a person records the written consent). Pure; scripts/release-check.ts runs it.
 */

export interface GateSource { id: string; title?: string; needsPermission?: boolean; permission?: { grantedOn: string; by: string; note?: string } }

/** Every `"id": "<source>"` citation in a JSON value, with where it was found. */
export function citations(v: unknown, where: string, out: { id: string; where: string }[] = []): { id: string; where: string }[] {
  if (Array.isArray(v)) v.forEach(x => citations(x, where, out));
  else if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>;
    for (const [k, x] of Object.entries(o)) {
      if ((k === 'sources' || k === 'fieldSources') && x) {
        const lists = Array.isArray(x) ? [x] : Object.values(x as Record<string, unknown>);
        for (const list of lists) for (const ref of Array.isArray(list) ? list : []) {
          if (typeof ref === 'string') out.push({ id: ref, where });
          else if (ref && typeof ref === 'object' && typeof (ref as { id?: unknown }).id === 'string') out.push({ id: (ref as { id: string }).id, where });
        }
      }
      citations(x, where, out);
    }
  }
  return out;
}

/** The problems that block a release: citations of sources that need permission and don't have it. */
export function releaseProblems(registry: GateSource[], files: { file: string; json: unknown }[]): string[] {
  const blocked = new Map(registry.filter(s => s.needsPermission && !s.permission).map(s => [s.id, s]));
  const hits = new Map<string, Set<string>>();
  for (const f of files) for (const c of citations(f.json, f.file)) if (blocked.has(c.id)) (hits.get(c.id) ?? hits.set(c.id, new Set()).get(c.id)!).add(c.where);
  return [...hits].map(([id, where]) => `${id} (${blocked.get(id)!.title ?? id}) needs written permission before release; cited in ${[...where].sort().join(', ')}`);
}
