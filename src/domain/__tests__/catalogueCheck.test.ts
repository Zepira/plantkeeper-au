import { describe, expect, it } from 'vitest';

import { type RegistrySource, checkCatalogue, coverage, coverageMarkdown } from '../catalogueCheck';
import { ASPARAGUS_IN, LEMON_IN, TOMATO_IN } from './fixtures';

const registry: RegistrySource[] = [
  { id: 'test-source', use: 'source' },
  { id: 'gardenate', use: 'cross-check only' },
  { id: 'practical-plants', use: 'dont-use' },
];
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));
// The tomato fixture's companion (basil) isn't a fixture, so tell the check it exists.
const run = (files: { file: string; json: unknown }[]) => checkCatalogue(files, registry, ['basil']);
const good = () => [
  { file: 'data/plants/tomato.json', json: clone(TOMATO_IN) },
  { file: 'data/plants/asparagus.json', json: clone(ASPARAGUS_IN) },
  { file: 'data/plants/lemon.json', json: clone(LEMON_IN) },
];

describe('checkCatalogue', () => {
  it('passes good records', () => {
    const { records, problems } = run(good());
    expect(problems).toEqual([]);
    expect(records).toHaveLength(3);
  });

  it('reports schema errors with the file and path', () => {
    const files = good();
    (files[0].json as { harvest: { pickWeeks: number } }).harvest.pickWeeks = -1;
    expect(run(files).problems[0]).toMatch(/^data\/plants\/tomato\.json: harvest\.pickWeeks/);
  });

  it('needs ids that match the file name and are unique', () => {
    const files = good();
    files[1].file = 'data/plants/asparagus-crowns.json';
    files.push({ file: 'data/plants/tomato-2.json', json: clone(TOMATO_IN) });
    const p = run(files).problems.join('\n');
    expect(p).toMatch(/asparagus-crowns\.json: id "asparagus" doesn't match/);
    expect(p).toMatch(/id "tomato" is also used by data\/plants\/tomato\.json/);
  });

  it('needs neighbours and guild plants to exist', () => {
    const files = good();
    const t = files[0].json as { neighbours: { apart: unknown[] }; permaculture: { guild: string[] } };
    t.neighbours.apart.push({ id: 'fennel', why: 'x', evidence: 'traditional' });
    t.permaculture.guild.push('comfrey');
    const p = run(files).problems.join('\n');
    expect(p).toMatch(/neighbour "fennel" isn't in the catalogue/);
    expect(p).toMatch(/guild plant "comfrey" isn't in the catalogue/);
  });

  it('needs known sources that may be cited, covering the required groups', () => {
    const files = good();
    const prov = (files[0].json as { provenance: { sources: Record<string, unknown> } }).provenance;
    prov.sources.care = [{ id: 'gardenate', checked: '2026-12-12' }];
    prov.sources.space = [{ id: 'nowhere', checked: '2026-12-12' }];
    delete prov.sources.safety;
    const p = run(files).problems.join('\n');
    expect(p).toMatch(/care cites "gardenate" \(cross-check only\)/);
    expect(p).toMatch(/space cites "nowhere", which isn't in data\/sources.json/);
    expect(p).toMatch(/tomato: no source for safety/);
  });

  it('needs a source for a yield', () => {
    const files = good();
    (files[0].json as { yield: unknown }).yield = { basis: 'per plant per pick week', low: 0.2, typical: 0.4, high: 0.8 };
    expect(run(files).problems.join('\n')).toMatch(/a yield needs a source/);
  });

  it('refuses month names and northern orientation in growing advice', () => {
    const files = good();
    const t = files[0].json as { care: { howTo: string }[]; beginner: { firstYear: string } };
    t.care[0].howTo = 'Stake it in October.';
    t.beginner.firstYear = 'Plant against a south-facing wall.';
    const p = run(files).problems.join('\n');
    expect(p).toMatch(/care\[0\]\.howTo names a month \("October"\)/);
    expect(p).toMatch(/beginner\.firstYear has northern-hemisphere orientation advice/);
  });

  it('reports a file that isn\'t a record', () => {
    expect(run([{ file: 'data/plants/x.json', json: { error: 'not valid JSON' } }]).problems.length).toBeGreaterThan(0);
  });
});

describe('coverage report', () => {
  const { records } = run(good());
  it('marks filled, sourced and confidence per group', () => {
    const rows = coverage(records);
    expect(rows.map(r => r.name)).toEqual(['Asparagus', 'Lemon', 'Tomato']);
    const tomato = rows[2].cells;
    expect(tomato.identity).toEqual({ filled: 'yes', sourced: true, confidence: 'high' });
    expect(tomato.yield.filled).toBe('no');
    expect(tomato.tree.filled).toBe('n/a');
    expect(rows[1].cells.tree.filled).toBe('part'); // lemon has no varieties yet
  });
  it('writes a markdown table with totals', () => {
    const md = coverageMarkdown(coverage(records), '2026-12-12');
    expect(md).toContain('**3 plants, 0 verified (0%).**');
    expect(md).toContain('| Tomato | no | ●s H |');
    expect(md).toMatch(/\| \*\*Sourced\*\* \| \| 100% \|/);
  });
});
