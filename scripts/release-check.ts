/*
 * npm run release:check — run by the Deploy workflow before building. Fails while anything the app ships cites a
 * source that needs permission we don't have (scripts/releaseGate.ts). Development and CI are unaffected.
 */
import fs from 'node:fs';
import path from 'node:path';

import { type GateSource, releaseProblems } from './releaseGate';

const root = path.join(__dirname, '..');
const read = (p: string) => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
const registry = (read('data/sources.json') as { sources: GateSource[] }).sources;
const files: { file: string; json: unknown }[] = [
  { file: 'src/data/catalogue.json', json: read('src/data/catalogue.json') },
  { file: 'src/data/learn.json', json: read('src/data/learn.json') },
  ...fs.readdirSync(path.join(root, 'data', 'consumption')).filter(f => f.endsWith('.json')).map(f => ({ file: `data/consumption/${f}`, json: read(`data/consumption/${f}`) })),
];
const problems = releaseProblems(registry, files);
if (problems.length) {
  console.error(`Release blocked:\n${problems.map(p => `- ${p}`).join('\n')}\n\nRecord the permission in data/sources.json (permission: { grantedOn, by }) or replace those figures.`);
  process.exit(1);
}
console.log('release: no source is waiting on permission');
