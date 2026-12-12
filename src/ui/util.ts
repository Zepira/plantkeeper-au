import { YEAR_W } from '../domain/windows';
import { T } from './theme';

const year = () => new Date().getFullYear();
export const dayOfYear = (d: Date) =>
  Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() - new Date(d.getFullYear(), 0, 1).getTime()) / 86400000);
export const todayWeek = () => dayOfYear(new Date()) / 7;
export const dateOfWeek = (week: number) => new Date(year(), 0, 1 + Math.round((((week % YEAR_W) + YEAR_W) % YEAR_W) * 7));
export const monthWeek = (m: number) => dayOfYear(new Date(year(), m, 1)) / 7;
export const shortDate = (d: Date) => d.toLocaleDateString('en-AU', { day: 'numeric', month: 'short' });
export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const stamp = (d: Date) => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
export const calendarLink = (title: string, d: Date) =>
  `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}` +
  `&dates=${stamp(d)}/${stamp(new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1))}&details=${encodeURIComponent('From PlantKeeper.')}`;

/** The plan is kept in this browser. Storage can be off or full: the plan still works, it just isn't kept. */
export const keep = {
  get<T>(key: string, fallback: T): T {
    try { const v = globalThis.localStorage?.getItem(key); return v ? (JSON.parse(v) as T) : fallback; } catch { return fallback; }
  },
  set(key: string, value: unknown) {
    try { globalThis.localStorage?.setItem(key, JSON.stringify(value)); } catch { /* not kept */ }
  },
};

/** Text on a coloured block: ink or white, whichever reads better. */
export function inkOn(hex: string) {
  const lum = (h: string) => {
    const v = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
  };
  const L = lum(hex);
  return (L + 0.05) / (lum(T.ink) + 0.05) >= 1.05 / (L + 0.05) ? T.ink : T.white;
}
