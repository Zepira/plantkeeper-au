import { MONTH_RE, NORTHERN_RE, type RegistrySource } from './catalogueCheck';
import type { TaskKind } from './care';
import { CareKind } from './schema';

/*
 * Learn (M4, PLAN §7): the beginner course and the job how-tos. Each is a Markdown file:
 *   data/learn/course/*.md   one lesson each, in course order
 *   data/learn/how/*.md      one how-to each, for one or more of Today's job kinds
 * `npm run plants:build` turns them into src/data/learn.json; `npm run plants:check` runs checkLearn. Pure.
 *
 * Front matter (one `key: value` per line):
 *   title: Water deeply, not often          order: 5 (lessons)       minutes: 4
 *   summary: One line for the list.         kinds: [water] (how-tos: the job kinds it explains)
 *   sources: [sga, abc-gardening-australia] ids from data/sources.json; [] when it's general knowledge
 *   confidence: low | medium | high         verified: false (a person sets true, with verifiedBy and verifiedOn)
 *   diagram: pinch-out                      optional: one of DIAGRAMS, drawn by the app above the steps
 *
 * The body is a small Markdown subset: paragraphs, `## ` headings, `- ` lists, `1. ` steps, and **bold**.
 * Like the plant data, Claude drafts and a person checks; drafts carry the app's "Unverified" label.
 */

/** The simple diagrams the app can draw for a how-to (src/ui/Diagrams.tsx). */
export const DIAGRAMS = ['pinch-out', 'tie-in', 'hand-pollinate', 'thin'] as const;
export type Diagram = (typeof DIAGRAMS)[number];

export const LIFE_KINDS = ['sow', 'plant out', 'first pick', 'last pick', 'pull out', 'renew', 'cure', 'check the store'] as const;
export const TASK_KINDS: TaskKind[] = [...new Set<TaskKind>([...CareKind.options, ...LIFE_KINDS])];

export type Block =
  | { t: 'p'; text: string }
  | { t: 'h'; text: string }
  | { t: 'ul'; items: string[] }
  | { t: 'ol'; items: string[] };

export interface LearnDoc {
  id: string;
  type: 'lesson' | 'how-to';
  title: string;
  summary: string;
  order: number;
  minutes: number;
  /** How-tos: the job kinds it explains. */
  kinds: TaskKind[];
  sources: string[];
  confidence: 'low' | 'medium' | 'high';
  verified: boolean;
  verifiedBy?: string;
  verifiedOn?: string;
  diagram?: Diagram;
  body: Block[];
}

const KEYS = new Set(['title', 'summary', 'order', 'minutes', 'kinds', 'sources', 'confidence', 'verified', 'verifiedBy', 'verifiedOn', 'diagram']);

/** Turns the body's Markdown subset into blocks. */
export function parseBody(md: string): Block[] {
  const blocks: Block[] = [];
  let para: string[] = [];
  const flush = () => { if (para.length) blocks.push({ t: 'p', text: para.join(' ') }); para = []; };
  for (const raw of md.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) { flush(); continue; }
    const h = /^##\s+(.*)$/.exec(line);
    const ul = /^[-*]\s+(.*)$/.exec(line);
    const ol = /^\d+\.\s+(.*)$/.exec(line);
    if (h) { flush(); blocks.push({ t: 'h', text: h[1] }); continue; }
    const item = ul ?? ol;
    if (item) {
      flush();
      const t = ul ? 'ul' : 'ol';
      const last = blocks[blocks.length - 1];
      if (last && last.t === t) last.items.push(item[1]);
      else blocks.push({ t, items: [item[1]] });
      continue;
    }
    // A line under a list item carries on that item; otherwise it's paragraph text.
    const last = blocks[blocks.length - 1];
    if (!para.length && last && (last.t === 'ul' || last.t === 'ol') && raw.startsWith(' ')) {
      last.items[last.items.length - 1] += ` ${line}`;
      continue;
    }
    para.push(line);
  }
  flush();
  return blocks;
}

/** Parses one file. Throws with a clear message on anything it doesn't understand (the build fails loudly). */
export function parseLearnDoc(type: LearnDoc['type'], id: string, text: string): LearnDoc {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/.exec(text);
  if (!m) throw new Error(`${id}: needs front matter between --- lines`);
  const meta: Record<string, string> = {};
  for (const line of m[1].split(/\r?\n/)) {
    if (!line.trim()) continue;
    const kv = /^(\w+):\s*(.*)$/.exec(line);
    if (!kv) throw new Error(`${id}: can't read "${line}"`);
    if (!KEYS.has(kv[1])) throw new Error(`${id}: unknown key "${kv[1]}"`);
    meta[kv[1]] = kv[2].trim();
  }
  const list = (k: string) => {
    if (meta[k] == null) return [];
    const l = /^\[(.*)\]$/.exec(meta[k]);
    if (!l) throw new Error(`${id}: ${k} "${meta[k]}" should be a [list]`);
    return l[1].split(',').map(s => s.trim()).filter(Boolean);
  };
  for (const k of ['title', 'summary', 'confidence', 'verified', 'minutes']) if (!meta[k]) throw new Error(`${id}: needs ${k}`);
  if (!['low', 'medium', 'high'].includes(meta.confidence)) throw new Error(`${id}: confidence is low, medium or high`);
  if (!['true', 'false'].includes(meta.verified)) throw new Error(`${id}: verified is true or false`);
  const doc: LearnDoc = {
    id, type, title: meta.title, summary: meta.summary,
    order: Number(meta.order ?? 99), minutes: Number(meta.minutes),
    kinds: list('kinds') as TaskKind[], sources: list('sources'),
    confidence: meta.confidence as LearnDoc['confidence'], verified: meta.verified === 'true',
    body: parseBody(m[2]),
  };
  if (meta.verifiedBy) doc.verifiedBy = meta.verifiedBy;
  if (meta.verifiedOn) doc.verifiedOn = meta.verifiedOn;
  if (meta.diagram) {
    if (!(DIAGRAMS as readonly string[]).includes(meta.diagram)) throw new Error(`${id}: unknown diagram "${meta.diagram}"`);
    doc.diagram = meta.diagram as Diagram;
  }
  if (!Number.isFinite(doc.order) || !Number.isFinite(doc.minutes)) throw new Error(`${id}: order and minutes are numbers`);
  return doc;
}

/** All the text a person reads in a doc, for the month and orientation checks. */
const readable = (d: LearnDoc) => [d.title, d.summary, ...d.body.flatMap(b => ('text' in b ? [b.text] : b.items))];

/** The checks behind `npm run plants:check` for Learn. */
export function checkLearn(docs: LearnDoc[], registry: RegistrySource[]): string[] {
  const problems: string[] = [];
  const byId = new Map(registry.map(s => [s.id, s]));
  const seen = new Set<string>();
  const orders = new Map<number, string>();
  const cover = new Map<string, string>();
  const known = new Set<string>(TASK_KINDS);
  for (const d of docs) {
    const where = `${d.type === 'lesson' ? 'course' : 'how'}/${d.id}`;
    if (seen.has(`${d.type}:${d.id}`)) problems.push(`${where}: id used twice`);
    seen.add(`${d.type}:${d.id}`);
    if (!d.body.length) problems.push(`${where}: has no body`);
    if (d.verified && (!d.verifiedBy || !d.verifiedOn)) problems.push(`${where}: verified needs verifiedBy and verifiedOn (a person checks it)`);
    for (const s of d.sources) {
      const src = byId.get(s);
      if (!src) problems.push(`${where}: cites "${s}", which isn't in data/sources.json`);
      else if (src.use === 'cross-check only' || src.use === 'dont-use') problems.push(`${where}: cites "${s}" (${src.use}); it can't be a source`);
    }
    if (d.confidence !== 'low' && !d.sources.length) problems.push(`${where}: ${d.confidence} confidence needs sources`);
    for (const s of readable(d)) {
      const mo = MONTH_RE.exec(s);
      if (mo) problems.push(`${where}: names a month ("${mo[1]}"); timing comes from the postcode's climate`);
      if (NORTHERN_RE.test(s)) problems.push(`${where}: has northern-hemisphere orientation advice`);
    }
    if (d.type === 'lesson') {
      if (d.kinds.length) problems.push(`${where}: lessons don't take kinds`);
      if (orders.has(d.order)) problems.push(`${where}: order ${d.order} is also ${orders.get(d.order)}`);
      orders.set(d.order, d.id);
    } else {
      if (!d.kinds.length) problems.push(`${where}: a how-to needs kinds`);
      for (const k of d.kinds) {
        if (!known.has(k)) problems.push(`${where}: "${k}" isn't a job kind`);
        else if (cover.has(k)) problems.push(`${where}: "${k}" is already explained by how/${cover.get(k)}`);
        else cover.set(k, d.id);
      }
    }
  }
  if (docs.some(d => d.type === 'how-to')) {
    for (const k of TASK_KINDS) if (!cover.has(k)) problems.push(`how: no how-to explains "${k}" jobs`);
  }
  return problems;
}

/** The course, in order. */
export const course = (docs: LearnDoc[]) => docs.filter(d => d.type === 'lesson').sort((a, b) => a.order - b.order);

/** The how-tos, A to Z. */
export const howTos = (docs: LearnDoc[]) => docs.filter(d => d.type === 'how-to').sort((a, b) => a.title.localeCompare(b.title));

/** The how-to for a job kind, if there is one (custom jobs have none). */
export const howToFor = (docs: LearnDoc[], kind: TaskKind | 'own') =>
  kind === 'own' ? undefined : docs.find(d => d.type === 'how-to' && d.kinds.includes(kind));

export interface Progress { done: number; total: number; next: LearnDoc | undefined }

/** How far through the course they are, and the next lesson to read (the first unread one). */
export function progress(docs: LearnDoc[], learned: readonly string[]): Progress {
  const lessons = course(docs);
  const read = new Set(learned);
  return { done: lessons.filter(l => read.has(l.id)).length, total: lessons.length, next: lessons.find(l => !read.has(l.id)) };
}

/** Marks a lesson read (or unread). Keeps the list small and free of repeats. */
export function setLearned(learned: readonly string[], id: string, on: boolean): string[] {
  const rest = learned.filter(x => x !== id);
  return on ? [...rest, id] : rest;
}

/** Splits text on **bold** for the screens: [plain, bold, plain, ...]. */
export function inline(s: string): { text: string; bold: boolean }[] {
  return s.split('**').map((text, i) => ({ text, bold: i % 2 === 1 })).filter(p => p.text);
}
