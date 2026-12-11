import type { Answers } from './answers';

/*
 * Beginner tips (D1 step 12): data/tips/*.md, each with front matter saying who it's for. Built into
 * src/data/tips.json by `npm run plants:build`, shown on Start here and in Learn. Pure.
 *
 * Front matter (all conditions optional; a tip with none is for everyone):
 *   title: Plant trees first
 *   order: 3
 *   experience: [none, some]      goals: [kids]      space: [backyard, big yard]
 *   renting: true | false         seasons: [spring, summer]      kinds: [fruit tree]
 */

export interface Tip {
  id: string;
  title: string;
  body: string;
  order: number;
  when: {
    experience?: string[]; goals?: string[]; space?: string[]; renting?: boolean; seasons?: string[]; kinds?: string[];
  };
}

const LIST_KEYS = ['experience', 'goals', 'space', 'seasons', 'kinds'] as const;

/** Parses one tip file. Throws with a clear message on anything it doesn't understand (the build fails loudly). */
export function parseTip(id: string, text: string): Tip {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/.exec(text);
  if (!m) throw new Error(`${id}: needs front matter between --- lines`);
  const meta: Record<string, string> = {};
  for (const line of m[1].split(/\r?\n/)) {
    if (!line.trim()) continue;
    const kv = /^(\w+):\s*(.*)$/.exec(line);
    if (!kv) throw new Error(`${id}: can't read "${line}"`);
    meta[kv[1]] = kv[2].trim();
  }
  if (!meta.title) throw new Error(`${id}: needs a title`);
  const list = (v: string) => {
    const l = /^\[(.*)\]$/.exec(v);
    if (!l) throw new Error(`${id}: "${v}" should be a [list]`);
    return l[1].split(',').map(s => s.trim()).filter(Boolean);
  };
  const when: Tip['when'] = {};
  for (const k of LIST_KEYS) if (meta[k]) when[k] = list(meta[k]);
  if (meta.renting) when.renting = meta.renting === 'true';
  const known = new Set(['title', 'order', 'renting', ...LIST_KEYS]);
  for (const k of Object.keys(meta)) if (!known.has(k)) throw new Error(`${id}: unknown key "${k}"`);
  return { id, title: meta.title, body: m[2].trim(), order: Number(meta.order ?? 99), when };
}

export interface TipContext { answers: Answers; season: string; kinds?: string[] }

/** The tips that fit this household now, in order. */
export function tipsFor(tips: Tip[], { answers, season, kinds = [] }: TipContext): Tip[] {
  const fits = (t: Tip) => {
    const w = t.when;
    if (w.experience && !w.experience.includes(answers.experience)) return false;
    if (w.goals && !w.goals.some(g => (answers.goals as string[]).includes(g))) return false;
    if (w.space && !w.space.includes(answers.space)) return false;
    if (w.renting != null && w.renting !== answers.renting) return false;
    if (w.seasons && !w.seasons.includes(season)) return false;
    if (w.kinds && !w.kinds.some(k => kinds.includes(k))) return false;
    return true;
  };
  return tips.filter(fits).sort((a, b) => a.order - b.order);
}
