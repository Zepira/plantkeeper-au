#!/usr/bin/env node
/*
 * npm run rules: checks ESLint can't express, after the studio's `npm run rules` (zepira-apps scripts/rules).
 * Each check names the studio LEARNINGS entry it comes from (docs/STUDIO-LEARNINGS.md). Plain Node, no shell, so it
 * runs the same on Windows (L-W4) and in CI.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const rel = f => path.relative(root, f).split(path.sep).join('/');
const read = f => fs.readFileSync(f, 'utf8');
function walk(dir, keep) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', '.git', 'dist', '.expo', 'coverage'].includes(e.name)) continue;
    const f = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(f, keep));
    else if (keep(f)) out.push(f);
  }
  return out;
}

const problems = [];
const fail = (check, where, what) => problems.push(`${check}: ${where}: ${what}`);
const lines = (f, re, check, what) =>
  read(f).split(/\r?\n/).forEach((l, i) => { if (re.test(l)) fail(check, `${rel(f)}:${i + 1}`, what); });

const screens = [path.join(root, 'App.tsx'), ...walk(path.join(root, 'src', 'ui'), f => /\.tsx?$/.test(f))]
  .filter(f => !/[\\/]__tests__[\\/]/.test(f) && !f.endsWith(`${path.sep}theme.ts`));
const code = [path.join(root, 'App.tsx'), ...walk(path.join(root, 'src'), f => /\.(ts|tsx|js|mjs)$/.test(f))];

// L-TH1: colours come from the theme tokens (src/ui/theme.ts), never raw hex or rgba in screens.
screens.forEach(f => lines(f, /#[0-9a-fA-F]{3,8}\b|rgba?\(/, 'raw-colour', 'use a token from src/ui/theme.ts'));

// L-T1: custom fonts are registered per weight; fontWeight with them is ignored on Android.
screens.forEach(f => lines(f, /fontWeight/, 'font-weight', 'pick the weight with its font family (F.semi, SANS_SEMI)'));

// Layout follows the window (useWindowDimensions), never a one-off Dimensions.get.
code.forEach(f => lines(f, /Dimensions\.get\(/, 'dimensions-get', 'use useWindowDimensions()'));

// L-S2: EXPO_PUBLIC_ values ship inside the app; never put a secret in one.
// One named exception (ADR 0012): EXPO_PUBLIC_ARCGIS_KEY is Esri's browser API key. It's public by design (every map
// tile request carries it) and restricted to our domains in the ArcGIS dashboard, like the Firebase web config.
[...code, path.join(root, 'app.json'), path.join(root, '.env.example')].filter(fs.existsSync)
  .forEach(f => lines(f, /EXPO_PUBLIC_(?!ARCGIS_KEY\b)\w*(TOKEN|SECRET|PASSWORD|KEY)\w*/, 'expo-public-secret', 'secrets never go in EXPO_PUBLIC_*'));

// L-B18: bundled assets have no spaces in their names (iOS re-encodes the URL and Metro answers 404).
walk(path.join(root, 'assets'), () => true).filter(f => /\s/.test(rel(f)))
  .forEach(f => fail('asset-names', rel(f), 'rename without spaces'));

// L-S1: secrets and keys are ignored by git.
{
  const ignore = read(path.join(root, '.gitignore'));
  ['*service-account*.json', '*.keystore', '*.jks', '.env*', '!.env.example', 'google-services.json', 'GoogleService-Info.plist']
    .filter(p => !ignore.split(/\r?\n/).includes(p))
    .forEach(p => fail('gitignore', '.gitignore', `add ${p}`));
}

// L-S4: the studio's ownUserTree() is pasted unchanged into firestore.rules.
{
  const want = ['function ownUserTree(uid) {', 'return request.auth != null && request.auth.uid == uid;', '}'];
  const rules = read(path.join(root, 'firestore.rules')).split(/\r?\n/).map(l => l.trim());
  const at = rules.indexOf(want[0]);
  if (at < 0 || rules[at + 1] !== want[1] || rules[at + 2] !== want[2]) fail('own-user-tree', 'firestore.rules', 'paste ownUserTree() unchanged');
}

// L-B1: Expo-managed packages use ~ ranges; everything else is pinned exactly. No ^ anywhere.
{
  const pkg = JSON.parse(read(path.join(root, 'package.json')));
  for (const [name, v] of Object.entries({ ...pkg.dependencies, ...pkg.devDependencies })) {
    if (/^[\^>*]|^latest$/.test(v)) fail('pinned-deps', 'package.json', `${name} ${v}: pin it exactly (or ~ for Expo packages)`);
  }
}

// L-S3: docs are code. Repo paths in backticks in CLAUDE.md, README.md and our own docs must exist.
// (The planning copies in docs/PLAN.md, docs/CONSUMPTION-MODEL.md, docs/research/ and docs/prompts/ name files that
// later milestones create, so they are skipped.)
{
  const docs = ['CLAUDE.md', 'README.md', ...fs.readdirSync(path.join(root, 'docs')).filter(f => f.endsWith('.md')).map(f => `docs/${f}`)]
    .filter(f => !['docs/PLAN.md', 'docs/CONSUMPTION-MODEL.md'].includes(f) && fs.existsSync(path.join(root, f)));
  const ignored = new Set(read(path.join(root, '.gitignore')).split(/\r?\n/).map(l => l.trim().replace(/\/$/, '')));
  const repoPath = /`((?:src|scripts|data|docs|firebase|\.github)\/[\w./-]+)`/g;
  for (const d of docs) {
    for (const [, p] of read(path.join(root, d)).matchAll(repoPath)) {
      if (/[*<>{}]/.test(p)) continue; // patterns and placeholders
      if (ignored.has(p.replace(/\/$/, ''))) continue; // gitignored, made on your machine (scripts/abs)
      if (!fs.existsSync(path.join(root, p.replace(/:\d+$/, '')))) fail('doc-paths', d, `\`${p}\` does not exist`);
    }
  }
}

if (problems.length) {
  console.error(problems.join('\n'));
  console.error(`\n${problems.length} problem${problems.length === 1 ? '' : 's'} (npm run rules; see docs/STUDIO-LEARNINGS.md)`);
  process.exit(1);
}
console.log('rules: all checks pass');
