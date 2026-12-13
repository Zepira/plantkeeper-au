/*
 * npm run reference: compares the engine with the reference calendar (data/reference-calendar.json) and writes the
 * "How the engine compares" section of docs/REFERENCE-CALENDAR.md. Re-run after changing plant climate rules or the
 * climate data. The test (src/domain/__tests__/reference-calendar.test.ts) uses the same comparison.
 */
import fs from 'node:fs';
import path from 'node:path';

import { PLANTS } from '../src/data/catalogue';
import { TOLERANCE_WEEKS, compareWithReference } from '../src/domain/referenceCalendar';
import type { Climate } from '../src/domain/types';

const root = path.join(__dirname, '..');
const ref = JSON.parse(fs.readFileSync(path.join(root, 'data', 'reference-calendar.json'), 'utf8'));
const climates = JSON.parse(fs.readFileSync(path.join(root, 'data', 'climate.json'), 'utf8'));
const climateOf = (pc: string): Climate => {
  const [lat, lon, state, tmin, tmax, frostDays, rain, lastFrost, firstFrost, dewpoint, chillHours] = climates.postcodes[pc];
  return { postcode: pc, place: pc, state, lat, lon, tmin, tmax, frostDays, rain, dewpoint, lastFrost, firstFrost, chillHours, period: '', source: '' };
};

let total = 0, agree = 0;
const rows: string[] = [];
const byPlant = new Map<string, { extra: number; missing: number; n: number; ok: number; worst: string }>();
const detail: string[] = [];
for (const city of ref.cities as { id: string; name: string; postcode: string }[]) {
  const c = climateOf(city.postcode);
  const entries = (ref.entries as { plant: string; city: string; months: number[] }[]).filter(e => e.city === city.id);
  const results = entries.map(e => ({ e, r: compareWithReference(PLANTS.find(p => p.id === e.plant)!, c, e.months) }));
  const ok = results.filter(x => x.r.agrees).length;
  total += results.length; agree += ok;
  rows.push(`| ${city.name} (${city.postcode}) | ${ok} of ${results.length} |`);
  for (const { e, r } of results) {
    const b = byPlant.get(e.plant) ?? { extra: 0, missing: 0, n: 0, ok: 0, worst: '' };
    const prevWorst = b.worst ? Number(b.worst.split(' ')[1]) : -1;
    if (r.extraWeeks + r.missingWeeks > prevWorst) b.worst = `${city.name} ${r.extraWeeks + r.missingWeeks}`;
    b.extra += r.extraWeeks; b.missing += r.missingWeeks; b.n += 1; if (r.agrees) b.ok += 1;
    byPlant.set(e.plant, b);
  }
  results.filter(x => !x.r.agrees).forEach(({ e, r }) =>
    detail.push(`| ${city.name} | ${PLANTS.find(p => p.id === e.plant)!.name} | ${r.sourceWords} | ${r.engineWords} | ${r.extraWeeks} | ${r.missingWeeks} |`));
}

const plantTable = [...byPlant]
  .sort((a, b) => (b[1].extra + b[1].missing) - (a[1].extra + a[1].missing))
  .map(([id, b]) => `| ${PLANTS.find(p => p.id === id)!.name} | ${b.ok} of ${b.n} | ${b.extra} | ${b.missing} | ${b.worst.replace(/ (\d+)$/, ' ($1)')} |`)
  .join('\n');

const section = `## How the engine compares

_Written by \`npm run reference\` on ${new Date().toLocaleDateString('en-CA')} from \`data/climate.json\` (${climates.meta.period}, built ${climates.meta.built}). Don't edit by hand._

A pair agrees when the engine suggests no start more than ${TOLERANCE_WEEKS} weeks outside the sources' months, and misses no source month by more than ${TOLERANCE_WEEKS} weeks. **${agree} of ${total} pairs agree.** The others are \`test.todo\` in \`src/domain/__tests__/reference-calendar.test.ts\`; the engine has not been loosened to pass them (\`docs/DATA-GAPS.md\`, "Reference calendar").

| City | Agree |
|---|---|
${rows.join('\n')}

By plant, worst first. **Extra** weeks mean the plant's rules allow starts the sources don't (too loose: often \`growMax\` or \`nightMax\` too high for crops that bolt in heat). **Missing** weeks mean they forbid starts the sources give (too strict: often \`sowMin\` too high, \`humidTender\`, or a crop too long for the season). These are plant data to check against sources, not engine settings: engine-wide changes moved agreement by only 3 pairs (docs/DATA-GAPS.md).

| Plant | Agree | Weeks extra | Weeks missing | Worst city (weeks off) |
|---|---|---|---|---|
${plantTable}

| City | Plant | Sources say | Engine says | Weeks extra | Weeks missing |
|---|---|---|---|---|---|
${detail.join('\n')}
`;

const doc = path.join(root, 'docs', 'REFERENCE-CALENDAR.md');
const text = fs.readFileSync(doc, 'utf8');
const at = text.indexOf('## How the engine compares');
fs.writeFileSync(doc, `${(at >= 0 ? text.slice(0, at) : `${text.trimEnd()}\n\n`)}${section}`);
console.log(`reference: ${agree} of ${total} pairs agree; wrote docs/REFERENCE-CALENDAR.md`);
