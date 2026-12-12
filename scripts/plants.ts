/*
 * The plant data tools (docs/PLANT-DATA.md):
 *   npm run plants:check    validate data/plants/*.json (schema, ids, neighbours, guilds, sources, no month names)
 *   npm run plants:build    check, then write src/data/catalogue.json (the bundled catalogue and the Firestore seed)
 *                           and src/data/tips.json (data/tips/*.md)
 *   npm run plants:report   check, then write docs/DATA-COVERAGE.md
 */
import fs from 'node:fs';
import path from 'node:path';

import { checkCatalogue, coverage, coverageMarkdown, type PlantFile, type RegistrySource } from '../src/domain/catalogueCheck';
import { parseTip } from '../src/domain/tips';

const root = path.join(__dirname, '..');
const dir = path.join(root, 'data', 'plants');
const files: PlantFile[] = (fs.existsSync(dir) ? fs.readdirSync(dir) : [])
  .filter(f => f.endsWith('.json'))
  .sort()
  .map(f => {
    const file = `data/plants/${f}`;
    try { return { file, json: JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')) }; }
    catch (e) { return { file, json: { error: `not valid JSON: ${(e as Error).message}` } }; }
  });
const registry = (JSON.parse(fs.readFileSync(path.join(root, 'data', 'sources.json'), 'utf8')) as { sources: RegistrySource[] }).sources;

const mode = process.argv[2] ?? 'check';
const { records, problems } = checkCatalogue(files, registry);

if (problems.length) {
  console.error(problems.join('\n'));
  console.error(`\n${problems.length} problem${problems.length === 1 ? '' : 's'} in ${files.length} plant files`);
  process.exit(1);
}
console.log(`plants: ${records.length} records pass`);

if (mode === 'build') {
  const out = path.join(root, 'src', 'data', 'catalogue.json');
  const sorted = records.slice().sort((a, b) => a.id.localeCompare(b.id));
  fs.writeFileSync(out, `${JSON.stringify(sorted)}\n`); // minified: it ships in the web bundle
  console.log(`wrote ${path.relative(root, out)}`);
  // Beginner tips (data/tips/*.md) ride along.
  const tipsDir = path.join(root, 'data', 'tips');
  const tips = fs.readdirSync(tipsDir).filter(f => f.endsWith('.md')).sort()
    .map(f => parseTip(f.replace(/\.md$/, ''), fs.readFileSync(path.join(tipsDir, f), 'utf8')));
  fs.writeFileSync(path.join(root, 'src', 'data', 'tips.json'), `${JSON.stringify(tips, null, 1)}\n`);
  console.log(`wrote src/data/tips.json (${tips.length} tips)`);
}
if (mode === 'report') {
  const out = path.join(root, 'docs', 'DATA-COVERAGE.md');
  // Local date (YYYY-MM-DD), not UTC: Australia is ahead of UTC.
  fs.writeFileSync(out, coverageMarkdown(coverage(records), new Date().toLocaleDateString('en-CA')));
  console.log(`wrote ${path.relative(root, out)}`);
}
