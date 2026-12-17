/**
 * Plant illustrations (docs/ILLUSTRATIONS.md):
 *   npm run illustrations:build   check assets/illustrations/*.svg and write src/data/illustrations.json
 *
 * Each file must be named for a catalogue plant ({id}.svg, {id}--seedling.svg, {id}--growing.svg) and pass cleanSvg
 * (no scripts, links or embedded pictures; under the size limit). Problems stop the build; the report lists which food
 * plants still have no illustration.
 */
import fs from 'node:fs';
import path from 'node:path';

import { type ArtSet, cleanSvg, parseArtName } from '../src/domain/illustrations';

const root = path.resolve(__dirname, '..');
const dir = path.join(root, 'assets', 'illustrations');
const catalogue = JSON.parse(fs.readFileSync(path.join(root, 'src', 'data', 'catalogue.json'), 'utf8')) as { id: string; identity: { kind: string; names: { au: string } } }[];
const ids = new Set(catalogue.map(r => r.id));
const FOOD = new Set(['vegetable', 'herb', 'fruit', 'fruit tree', 'flower', 'bush food', 'green manure']);

const out: Record<string, ArtSet> = {};
const problems: string[] = [];
for (const file of fs.existsSync(dir) ? fs.readdirSync(dir).sort() : []) {
  if (file === 'README.md' || file.startsWith('.')) continue;
  const name = parseArtName(file);
  if (!name) { problems.push(`${file}: name it {plant id}.svg, {plant id}--seedling.svg or {plant id}--growing.svg`); continue; }
  if (!ids.has(name.plantId)) { problems.push(`${file}: no plant with the id "${name.plantId}"`); continue; }
  const res = cleanSvg(fs.readFileSync(path.join(dir, file), 'utf8'));
  if ('why' in res) { problems.push(`${file}: ${res.why}`); continue; }
  (out[name.plantId] ??= {})[name.stage] = res.svg;
}

if (problems.length) {
  console.error(`illustrations: ${problems.length} problem(s)\n${problems.map(p => `  - ${p}`).join('\n')}`);
  process.exit(1);
}
const sorted = Object.fromEntries(Object.keys(out).sort().map(k => [k, out[k]]));
fs.writeFileSync(path.join(root, 'src', 'data', 'illustrations.json'), `${JSON.stringify(sorted, null, 1)}\n`);
const food = catalogue.filter(r => FOOD.has(r.identity.kind));
const missing = food.filter(r => !out[r.id]?.full);
const kb = Math.round(Buffer.byteLength(JSON.stringify(sorted)) / 1024);
console.log(`illustrations: ${Object.keys(out).length} plants (${kb} KB); food plants still without one: ${missing.length} of ${food.length}`);
if (missing.length) console.log(`  ${missing.map(r => r.id).join(', ')}`);
