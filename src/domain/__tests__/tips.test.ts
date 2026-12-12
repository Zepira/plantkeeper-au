import fs from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { Answers } from '../answers';
import { parseTip, tipsFor } from '../tips';

const dir = path.join(__dirname, '..', '..', '..', 'data', 'tips');
const TIPS = fs.readdirSync(dir).filter(f => f.endsWith('.md')).map(f => parseTip(f.replace(/\.md$/, ''), fs.readFileSync(path.join(dir, f), 'utf8')));

describe('tips', () => {
  it('parses every tip file, including the four the brief asks for', () => {
    expect(TIPS.length).toBeGreaterThanOrEqual(10);
    const titles = TIPS.map(t => t.title);
    for (const t of ['Grow what you eat', 'Share the glut', 'Plant trees first', 'Start with herbs']) expect(titles).toContain(t);
  });
  it('never names a month or a northern-hemisphere orientation', () => {
    TIPS.forEach(t => expect(`${t.title} ${t.body}`).not.toMatch(/\b(January|February|March|April|June|July|August|September|October|November|December)\b|south-facing/));
  });
  it('picks tips for the household: trees for owners with a yard, pots for renters', () => {
    const owner = tipsFor(TIPS, { answers: Answers.parse({ space: 'backyard' }), season: 'spring' }).map(t => t.id);
    const renter = tipsFor(TIPS, { answers: Answers.parse({ space: 'pots', renting: true }), season: 'spring' }).map(t => t.id);
    expect(owner).toContain('plant-trees-first');
    expect(owner).not.toContain('pots-for-renters');
    expect(renter).toContain('pots-for-renters');
    expect(renter).not.toContain('plant-trees-first');
    expect(owner[0]).toBe('grow-what-you-eat');
  });
  it('fails loudly on a bad file', () => {
    expect(() => parseTip('x', 'no front matter')).toThrow(/front matter/);
    expect(() => parseTip('x', '---\ntitle: A\ncolour: red\n---\nBody')).toThrow(/unknown key/);
    expect(() => parseTip('x', '---\ntitle: A\ngoals: kids\n---\nBody')).toThrow(/should be a \[list\]/);
  });
});
