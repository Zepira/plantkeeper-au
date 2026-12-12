/*
 * Winter chill from daily minimum and maximum temperatures, for scripts/build-climate.mjs.
 *
 * WHAT: "chill hours" = hours at or below 7.2 °C (45 °F) from 1 May to 31 August, the southern winter. This is the
 * classic Weinberger count that Australian nurseries use when they rate fruit varieties ("needs 400–600 chill hours"),
 * so the app can compare like with like. (The brief's "≤ 7 °C" is this count; 7.2 °C is the standard threshold.)
 *
 * HOW: SILO gives one minimum and one maximum a day, so hourly temperatures are estimated with Linvill's (1990) model:
 * a sine curve from sunrise to sunset (peaking a little after midday), then a logarithmic fall through the night to the
 * next morning's minimum, with sunrise and sunset from the latitude and day of the year. Why Linvill: chill builds up
 * at night, and its night curve tracks the fast evening drop and slow pre-dawn approach to the minimum much better than
 * a single sine wave over 24 hours, which overstates night temperatures in clear inland winters. It is the usual model
 * when only daily data exist (Linvill 1990, HortScience 25:14–16; used in Luedeling's chillR as "daily to hourly").
 *
 * LIMITS: the Weinberger count ignores warm hours that undo chill, so it overstates useful chill in mild coastal and
 * subtropical places. The Dynamic model (chill portions) is better there (logged in docs/DATA-GAPS.md). The figure is
 * an estimate from 0.05° gridded data, not a station record.
 */

export const CHILL_THRESHOLD_C = 7.2;

/** Day length in hours at a latitude (degrees, south negative) on a day of the year (1–366). */
export function dayLength(lat, doy) {
  const decl = (23.45 * Math.PI / 180) * Math.sin((2 * Math.PI * (284 + doy)) / 365);
  const x = -Math.tan((lat * Math.PI) / 180) * Math.tan(decl);
  if (x <= -1) return 24;
  if (x >= 1) return 0;
  return (24 / Math.PI) * Math.acos(x);
}

/**
 * Hourly temperatures (24 values, hours 0–23) for one day by Linvill's model.
 * prev, day and next are { tmax, tmin, doy }: last night falls from yesterday's sunset to today's minimum, and this
 * evening falls from today's sunset towards tomorrow's minimum.
 */
export function hourly(lat, prev, day, next = day) {
  const sun = d => { const L = dayLength(lat, d.doy); return { L, rise: 12 - L / 2, set: 12 + L / 2 }; };
  const p = sun(prev), t = sun(day);
  const dayT = (d, s, h) => d.tmin + (d.tmax - d.tmin) * Math.sin((Math.PI * (h - s.rise)) / (s.L + 4));
  const out = [];
  for (let h = 0; h < 24; h += 1) {
    if (h < t.rise) {
      // Last night: falling from yesterday's sunset temperature to this morning's minimum.
      const tss = dayT(prev, p, p.set), night = 24 - p.L, since = Math.max(1, h + 24 - p.set);
      out.push(tss - ((tss - day.tmin) * Math.log(since)) / Math.log(Math.max(night, 1.0001)));
    } else if (h <= t.set) {
      out.push(dayT(day, t, h));
    } else {
      // This evening: the start of tonight's fall towards tomorrow morning's minimum.
      const tss = dayT(day, t, t.set), night = 24 - t.L, since = Math.max(1, h - t.set);
      out.push(tss - ((tss - next.tmin) * Math.log(since)) / Math.log(Math.max(night, 1.0001)));
    }
  }
  return out;
}

const inChillSeason = m => m >= 5 && m <= 8; // May–August, the southern winter

/**
 * Median chill hours a year. `days` are { y, m, d, doy, tmin, tmax } in date order.
 * The first and last days of the data borrow their own values for the missing neighbour.
 */
export function chillHours(lat, days) {
  const byYear = new Map();
  for (let i = 0; i < days.length; i += 1) {
    const day = days[i];
    if (!inChillSeason(day.m) || !Number.isFinite(day.tmin) || !Number.isFinite(day.tmax)) continue;
    const prev = i > 0 ? days[i - 1] : day, next = i < days.length - 1 ? days[i + 1] : day;
    const n = hourly(lat, prev, day, next).filter(T => T <= CHILL_THRESHOLD_C).length;
    byYear.set(day.y, (byYear.get(day.y) ?? 0) + n);
  }
  const totals = [...byYear.values()].sort((a, b) => a - b);
  if (!totals.length) return null;
  return totals[Math.floor(totals.length / 2)];
}
