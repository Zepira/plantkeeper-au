/*
 * The plant data tools (docs/PLANT-DATA.md):
 *   npm run plants:check    validate data/plants/*.json (schema, ids, neighbours, guilds, sources, no month names)
 *   npm run plants:build    check, then write src/data/catalogue.json (the bundled catalogue and the Firestore seed)
 *                           and src/data/tips.json (data/tips/*.md), and src/data/learn.json (data/learn/course and
 *                           data/learn/how, checked by checkLearn)
 *   npm run plants:report   check, then write docs/DATA-COVERAGE.md
 * General care by kind (data/general-care/*.json, ADR 0017) is checked with the plants and built to
 * src/data/generalCare.json.
 */
import fs from 'node:fs';
import path from 'node:path';

import { checkCatalogue, checkGeneralCare, coverage, coverageMarkdown, type PlantFile, type RegistrySource } from '../src/domain/catalogueCheck';
import { checkLearn, type LearnDoc, parseLearnDoc } from '../src/domain/learn';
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

const gDir = path.join(root, 'data', 'general-care');
const gFiles: PlantFile[] = (fs.existsSync(gDir) ? fs.readdirSync(gDir) : []).filter(f => f.endsWith('.json')).sort().map(f => {
  const file = `data/general-care/${f}`;
  try { return { file, json: JSON.parse(fs.readFileSync(path.join(gDir, f), 'utf8')) }; }
  catch (e) { return { file, json: { error: `not valid JSON: ${(e as Error).message}` } }; }
});
const { general, problems: gProblems } = checkGeneralCare(gFiles, registry);
problems.push(...gProblems);

// Learn (M4): the course and the job how-tos. A lesson's id drops its order prefix (01-start-small -> start-small).
const learnDocs: LearnDoc[] = [];
for (const [sub, type] of [['course', 'lesson'], ['how', 'how-to']] as const) {
  const d = path.join(root, 'data', 'learn', sub);
  for (const f of (fs.existsSync(d) ? fs.readdirSync(d) : []).filter(x => x.endsWith('.md')).sort()) {
    try { learnDocs.push(parseLearnDoc(type, f.replace(/\.md$/, '').replace(/^\d+-/, ''), fs.readFileSync(path.join(d, f), 'utf8'))); }
    catch (e) { problems.push(`data/learn/${sub}/${f}: ${(e as Error).message}`); }
  }
}
problems.push(...checkLearn(learnDocs, registry));

if (problems.length) {
  console.error(problems.join('\n'));
  console.error(`\n${problems.length} problem${problems.length === 1 ? '' : 's'} in ${files.length} plant files`);
  process.exit(1);
}
console.log(`plants: ${records.length} records pass; general care: ${general.length} kinds; learn: ${learnDocs.length} lessons and how-tos pass`);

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
  fs.writeFileSync(path.join(root, 'src', 'data', 'learn.json'), `${JSON.stringify(learnDocs)}\n`);
  fs.writeFileSync(path.join(root, 'src', 'data', 'generalCare.json'), `${JSON.stringify(general.slice().sort((a, b) => a.kind.localeCompare(b.kind)))}\n`);
  console.log(`wrote src/data/generalCare.json (${general.length} kinds)`);
  console.log(`wrote src/data/learn.json (${learnDocs.length} lessons and how-tos)`);
}
if (mode === 'report') {
  const out = path.join(root, 'docs', 'DATA-COVERAGE.md');
  // Local date (YYYY-MM-DD), not UTC: Australia is ahead of UTC.
  fs.writeFileSync(out, coverageMarkdown(coverage(records), new Date().toLocaleDateString('en-CA')));
  console.log(`wrote ${path.relative(root, out)}`);
}
