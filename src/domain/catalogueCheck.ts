import { type CatalogueRecord, GeneralCare, GLANCE_KINDS, GROUPS, type Group, isOrnamentalKind, ORNAMENTAL_KINDS, parseCatalogueRecord, REQUIRED_GROUPS } from './schema';

/*
 * The checks behind `npm run plants:check` and the table behind `npm run plants:report` (docs/DATA-COVERAGE.md).
 * Pure: the script (scripts/plants.ts) reads the files and hands them in.
 */

export interface RegistrySource { id: string; use: 'source' | 'starting point' | 'cross-check only' | 'dont-use'; title?: string }
export interface PlantFile { file: string; json: unknown }
export interface CheckResult { records: CatalogueRecord[]; problems: string[] }

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const MONTH_RE = new RegExp(`\\b(${[...MONTHS, 'Jan', 'Feb', 'Mar', 'Apr', 'Jun', 'Jul', 'Aug', 'Sep', 'Sept', 'Oct', 'Nov', 'Dec'].join('|')})\\b`);
/** Northern-hemisphere orientation advice: in Australia the sun is to the north. */
export const NORTHERN_RE = /\b(south[- ]facing|southern exposure|south side for sun|sunny south)\b/i;

/** Every string in a value, with its path. */
function strings(v: unknown, at: string, out: [string, string][] = []): [string, string][] {
  if (typeof v === 'string') out.push([at, v]);
  else if (Array.isArray(v)) v.forEach((x, i) => strings(x, `${at}[${i}]`, out));
  else if (v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => strings(x, at ? `${at}.${k}` : k, out));
  return out;
}

/** The parts of a record that are about growing (timing and advice), where months and orientation must not appear. */
const ADVICE_PARTS = ['start', 'care', 'glance', 'harvest', 'beginner', 'site', 'space', 'life', 'neighbours', 'permaculture', 'tree', 'look', 'problems'] as const;

/** Groups a record must source: the required ones, without harvest for an ornamental that has none, plus look and problems when present. */
export function requiredGroupsOf(r: CatalogueRecord): Group[] {
  const ornamental = isOrnamentalKind(r.identity.kind);
  return [
    ...REQUIRED_GROUPS.filter(g => !(g === 'harvest' && ornamental && !r.harvest)),
    ...(r.look ? ['look' as const] : []),
    ...(r.problems?.length ? ['problems' as const] : []),
  ];
}

export function checkCatalogue(files: PlantFile[], registry: RegistrySource[], extraIds: string[] = []): CheckResult {
  const problems: string[] = [];
  const records: CatalogueRecord[] = [];
  const seen = new Map<string, string>();

  for (const { file, json } of files) {
    const parsed = parseCatalogueRecord(json);
    if (!parsed.success) {
      parsed.error.issues.forEach(i => problems.push(`${file}: ${i.path.join('.') || '(record)'}: ${i.message}`));
      continue;
    }
    const r = parsed.data;
    const base = file.replace(/^.*[\\/]/, '').replace(/\.json$/, '');
    if (base !== r.id) problems.push(`${file}: id "${r.id}" doesn't match the file name`);
    if (seen.has(r.id)) problems.push(`${file}: id "${r.id}" is also used by ${seen.get(r.id)}`);
    seen.set(r.id, file);
    records.push(r);
  }

  const ids = new Set([...records.map(r => r.id), ...extraIds]);
  const byId = new Map(registry.map(s => [s.id, s]));

  for (const r of records) {
    const where = `${r.id}`;
    // Neighbours and guilds point at plants that exist.
    [...r.neighbours.companions, ...r.neighbours.apart].forEach(n => {
      if (!ids.has(n.id)) problems.push(`${where}: neighbour "${n.id}" isn't in the catalogue`);
      if (n.id === r.id) problems.push(`${where}: a plant can't be its own neighbour`);
    });
    r.permaculture.guild.forEach(g => { if (!ids.has(g)) problems.push(`${where}: guild plant "${g}" isn't in the catalogue`); });

    // Sources exist, may be used as a source, and cover the required groups.
    const refs = [...Object.entries(r.provenance.sources), ...Object.entries(r.provenance.fieldSources ?? {})];
    for (const [group, list] of refs) {
      for (const ref of list ?? []) {
        const src = byId.get(ref.id);
        if (!src) problems.push(`${where}: ${group} cites "${ref.id}", which isn't in data/sources.json`);
        else if (src.use === 'cross-check only' || src.use === 'dont-use') {
          problems.push(`${where}: ${group} cites "${ref.id}" (${src.use}); it can't be the source of a value`);
        }
      }
    }
    requiredGroupsOf(r).forEach(g => { if (!r.provenance.sources[g]?.length) problems.push(`${where}: no source for ${g}`); });
    if (r.look && !r.provenance.confidence.look) problems.push(`${where}: look needs a confidence`);
    if (r.problems?.length && !r.provenance.confidence.problems) problems.push(`${where}: problems need a confidence`);
    if (r.yield && !r.provenance.sources.yield?.length) problems.push(`${where}: a yield needs a source`);

    // Care at a glance agrees with the care rules (v4): a yes or optional has a rule that gives the when; a no has none.
    if (r.glance) {
      for (const [question, kind] of Object.entries(GLANCE_KINDS) as [keyof typeof GLANCE_KINDS, string][]) {
        const item = r.glance[question];
        if (!item) continue;
        const has = r.care.some(c => c.kind === kind);
        if (item.answer !== 'no' && !has) problems.push(`${where}: glance.${question} is "${item.answer}" but there's no "${kind}" care job to say when`);
        if (item.answer === 'no' && has) problems.push(`${where}: glance.${question} is "no" but there's a "${kind}" care job`);
      }
    }
    // Timing tied to flowering each year (v4) needs to know when it flowers. (The older { after: 'flowering' } on an
    // ornamental without look.flowers gives no dates either; those are listed in docs/DATA-GAPS.md, not failed here.)
    r.care.forEach((c, i) => {
      const byFlowering = 'flowers' in c.when || ('during' in c.when && c.when.during === 'flowering');
      if (byFlowering && !r.look?.flowers && !r.harvest) problems.push(`${where}: care.${i} is timed by flowering but the record has no look.flowers`);
    });

    // No month names or northern-hemisphere orientation in growing advice.
    for (const part of ADVICE_PARTS) {
      for (const [path, s] of strings(r[part], part)) {
        const m = MONTH_RE.exec(s);
        if (m) problems.push(`${where}: ${path} names a month ("${m[1]}"); timing comes from the postcode's climate`);
        if (NORTHERN_RE.test(s)) problems.push(`${where}: ${path} has northern-hemisphere orientation advice`);
      }
    }
  }
  // A look-alike group is for telling plants apart, so it needs at least two of them.
  const groups = new Map<string, string[]>();
  for (const r of records) if (r.identity.lookAlike) groups.set(r.identity.lookAlike, [...groups.get(r.identity.lookAlike) ?? [], r.id]);
  for (const [key, members] of groups) if (members.length < 2) problems.push(`${members[0]}: look-alike group "${key}" has no other plant in it`);
  return { records, problems };
}

/**
 * General care by kind (data/general-care/<kind>.json, ADR 0017): the schema, the file name is the kind, sources exist
 * and may be cited, the glance agrees with the care rules, no months or northern orientation, and every ornamental
 * kind has one.
 */
export function checkGeneralCare(files: PlantFile[], registry: RegistrySource[]): { general: GeneralCare[]; problems: string[] } {
  const problems: string[] = [];
  const general: GeneralCare[] = [];
  const byId = new Map(registry.map(s => [s.id, s]));
  for (const { file, json } of files) {
    const parsed = GeneralCare.safeParse(json);
    if (!parsed.success) { parsed.error.issues.forEach(i => problems.push(`${file}: ${i.path.join('.') || '(file)'}: ${i.message}`)); continue; }
    const g = parsed.data;
    const where = `general care for ${g.kind}`;
    if (file.replace(/^.*[\\/]/, '').replace(/\.json$/, '') !== g.kind) problems.push(`${file}: kind "${g.kind}" doesn't match the file name`);
    for (const ref of g.provenance.sources.care) {
      const src = byId.get(ref.id);
      if (!src) problems.push(`${where}: cites "${ref.id}", which isn't in data/sources.json`);
      else if (src.use === 'cross-check only' || src.use === 'dont-use') problems.push(`${where}: cites "${ref.id}" (${src.use}); it can't be the source of a value`);
    }
    for (const [question, kind] of Object.entries(GLANCE_KINDS) as [keyof typeof GLANCE_KINDS, string][]) {
      const item = g.glance[question];
      if (!item) continue;
      const has = g.care.some(c => c.kind === kind);
      if (item.answer !== 'no' && !has) problems.push(`${where}: glance.${question} is "${item.answer}" but there's no "${kind}" care job to say when`);
      if (item.answer === 'no' && has) problems.push(`${where}: glance.${question} is "no" but there's a "${kind}" care job`);
    }
    if (g.care.some(c => 'flowers' in c.when || ('during' in c.when && c.when.during === 'flowering'))) problems.push(`${where}: timing by flowering needs a plant's own flowering seasons; use a season`);
    for (const [path, s] of strings({ care: g.care, glance: g.glance, name: g.name }, 'general')) {
      const m = MONTH_RE.exec(s);
      if (m) problems.push(`${where}: ${path} names a month ("${m[1]}")`);
      if (NORTHERN_RE.test(s)) problems.push(`${where}: ${path} has northern-hemisphere orientation advice`);
    }
    general.push(g);
  }
  if (files.length) for (const k of ORNAMENTAL_KINDS) if (!general.some(g => g.kind === k) && !problems.some(p => p.includes(`${k}.json`))) problems.push(`no general care for ${k} (data/general-care/${k}.json)`);
  return { general, problems };
}

/* ---------- Coverage report ---------- */

export type Filled = 'yes' | 'part' | 'no' | 'n/a';
export interface CoverageCell { filled: Filled; sourced: boolean; confidence: 'low' | 'medium' | 'high' | null }
export interface CoverageRow { id: string; name: string; verified: boolean; cells: Record<Group, CoverageCell> }

const FOOD_ONLY: Group[] = ['harvest', 'yield', 'kitchen', 'value'];

function filledOf(r: CatalogueRecord, g: Group): Filled {
  if (isOrnamentalKind(r.identity.kind) && FOOD_ONLY.includes(g) && !r[g as 'harvest']) return 'n/a';
  switch (g) {
    case 'yield': return r.yield ? 'yes' : 'no';
    case 'look': return r.look ? 'yes' : 'no';
    case 'problems': return r.problems?.length ? 'yes' : 'no';
    case 'harvest': return r.harvest ? 'yes' : 'no';
    case 'kitchen': return r.kitchen ? 'yes' : 'no';
    case 'tree': return r.identity.kind !== 'fruit tree' ? 'n/a' : r.tree?.varieties?.length ? 'yes' : 'part';
    case 'value': return !r.value ? 'no' : r.value.retailAud ? 'yes' : 'part';
    case 'neighbours': return r.neighbours.companions.length + r.neighbours.apart.length ? 'yes' : 'part';
    case 'permaculture': return r.permaculture.functions.length ? 'yes' : 'part';
    case 'care': return r.care.length ? 'yes' : 'no';
    case 'start': // seed methods should say how deep and how warm
      return r.start.methods.filter(m => m.ok && (m.method === 'direct seed' || m.method === 'punnet seed'))
        .every(m => m.germTempC && m.sowDepthMm != null) ? 'yes' : 'part';
    case 'beginner': return r.beginner.mistakes.length ? 'yes' : 'part';
    default: return 'yes';
  }
}

export function coverage(records: CatalogueRecord[]): CoverageRow[] {
  return records.slice().sort((a, b) => a.identity.names.au.localeCompare(b.identity.names.au)).map(r => ({
    id: r.id,
    name: r.identity.names.au,
    verified: r.provenance.verified,
    cells: Object.fromEntries(GROUPS.map(g => [g, {
      filled: filledOf(r, g),
      sourced: !!r.provenance.sources[g]?.length,
      confidence: r.provenance.confidence[g] ?? null,
    }])) as Record<Group, CoverageCell>,
  }));
}

const MARK: Record<Filled, string> = { yes: '●', part: '◐', no: '○', 'n/a': '·' };
const CONF = { low: 'L', medium: 'M', high: 'H' } as const;

/** docs/DATA-COVERAGE.md. `today` is passed in so the output is reproducible in tests. */
export function coverageMarkdown(rows: CoverageRow[], today: string): string {
  const cell = (c: CoverageCell) => c.filled === 'n/a' ? '·' : `${MARK[c.filled]}${c.sourced ? 's' : ''}${c.confidence ? ` ${CONF[c.confidence]}` : ''}`;
  const head = `| Plant | Verified | ${GROUPS.join(' | ')} |\n|---|---|${GROUPS.map(() => '---').join('|')}|`;
  const body = rows.map(r => `| ${r.name} | ${r.verified ? 'yes' : 'no'} | ${GROUPS.map(g => cell(r.cells[g])).join(' | ')} |`).join('\n');
  const n = rows.length;
  const count = (f: (c: CoverageCell) => boolean) => GROUPS.map(g => rows.filter(r => f(r.cells[g])).length);
  const applicable = GROUPS.map(g => rows.filter(r => r.cells[g].filled !== 'n/a').length);
  const pct = (a: number[]) => a.map((x, i) => (applicable[i] ? `${Math.round((x / applicable[i]) * 100)}%` : '·')).join(' | ');
  const totals = [
    `| **Filled** | | ${pct(count(c => c.filled === 'yes'))} |`,
    `| **Sourced** | | ${pct(count(c => c.sourced && c.filled !== 'n/a'))} |`,
    `| **High confidence** | | ${pct(count(c => c.confidence === 'high'))} |`,
  ].join('\n');
  const verified = rows.filter(r => r.verified).length;
  const lows = rows.flatMap(r => GROUPS.filter(g => r.cells[g].confidence === 'low').map(g => `${r.name} · ${g}`));
  return `# Data coverage

_Generated by \`npm run plants:report\` on ${today}. Don't edit by hand._

**${n} plants, ${verified} verified (${n ? Math.round((verified / n) * 100) : 0}%).** Every draft is labelled "Unverified data" in the app until a person checks it (\`CLAUDE.md\`).

Each cell: ● filled, ◐ partly filled, ○ empty, · doesn't apply; **s** = sourced; then confidence **H**igh, **M**edium or **L**ow.

${head}
${body}
${totals}

## Low-confidence groups (${lows.length})

${lows.length ? lows.map(l => `- ${l}`).join('\n') : 'None.'}
`;
}
