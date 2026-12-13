import { describe, expect, it } from 'vitest';

import type { RegistrySource } from '../catalogueCheck';
import { TASK_KINDS, checkLearn, course, howToFor, inline, parseBody, parseLearnDoc, progress, setLearned, type LearnDoc } from '../learn';

const lessonText = (order: number, extra = '') => `---
title: Lesson ${order}
summary: A short line.
order: ${order}
minutes: 3
sources: [sga]
confidence: low
verified: false${extra}
---
Some text.`;

const registry: RegistrySource[] = [
  { id: 'sga', use: 'source' }, { id: 'gardenate', use: 'cross-check only' },
];

const how = (id: string, kinds: string[]): LearnDoc => ({
  id, type: 'how-to', title: id, summary: 's', order: 99, minutes: 2, kinds: kinds as LearnDoc['kinds'], sources: [], confidence: 'low', verified: false,
  body: [{ t: 'p', text: 'Do it.' }],
});
const allHowTos = () => [how('picking', ['first pick', 'last pick', 'harvest regularly']), ...TASK_KINDS
  .filter(k => !['first pick', 'last pick', 'harvest regularly'].includes(k)).map(k => how(k.replace(/ /g, '-'), [k]))];

describe('Learn files', () => {
  it('reads front matter and the Markdown subset', () => {
    const d = parseLearnDoc('lesson', 'soil', `---
title: Soil is alive
summary: Feed the soil.
order: 2
minutes: 4
sources: [sga, abc-gardening-australia]
confidence: medium
verified: false
---
Good soil is **crumbly** and dark.
It smells sweet.

## Try this
- Dig a hole.
  Look at the colour.
- Squeeze a handful.

1. Water it.
2. Watch it drain.`);
    expect(d).toMatchObject({ id: 'soil', type: 'lesson', title: 'Soil is alive', order: 2, minutes: 4, sources: ['sga', 'abc-gardening-australia'], confidence: 'medium', verified: false, kinds: [] });
    expect(d.body).toEqual([
      { t: 'p', text: 'Good soil is **crumbly** and dark. It smells sweet.' },
      { t: 'h', text: 'Try this' },
      { t: 'ul', items: ['Dig a hole. Look at the colour.', 'Squeeze a handful.'] },
      { t: 'ol', items: ['Water it.', 'Watch it drain.'] },
    ]);
  });
  it('fails loudly on what it does not understand', () => {
    expect(() => parseLearnDoc('lesson', 'x', 'no front matter')).toThrow(/front matter/);
    expect(() => parseLearnDoc('lesson', 'x', lessonText(1, '\ncolour: red'))).toThrow(/unknown key "colour"/);
    expect(() => parseLearnDoc('lesson', 'x', lessonText(1).replace('confidence: low', 'confidence: sure'))).toThrow(/confidence/);
    expect(() => parseLearnDoc('lesson', 'x', lessonText(1).replace('sources: [sga]', 'sources: sga'))).toThrow(/list/);
  });
  it('reads an optional diagram, and refuses one it can\'t draw', () => {
    expect(parseLearnDoc('how-to', 'p', lessonText(1, '\ndiagram: pinch-out')).diagram).toBe('pinch-out');
    expect(() => parseLearnDoc('how-to', 'p', lessonText(1, '\ndiagram: rocket'))).toThrow(/unknown diagram/);
  });
  it('splits bold text', () => {
    expect(inline('Water **deeply**, not often.')).toEqual([
      { text: 'Water ', bold: false }, { text: 'deeply', bold: true }, { text: ', not often.', bold: false },
    ]);
    expect(parseBody('')).toEqual([]);
  });
});

describe('checkLearn', () => {
  const lesson = (order: number, extra = '') => parseLearnDoc('lesson', `l${order}`, lessonText(order, extra));
  it('passes a clean set where every job kind has one how-to', () => {
    expect(checkLearn([lesson(1), lesson(2), ...allHowTos()], registry)).toEqual([]);
  });
  it('finds month names, northern advice, bad sources and self-verified drafts', () => {
    const bad = parseLearnDoc('lesson', 'bad', lessonText(3, '').replace('sources: [sga]', 'sources: [gardenate, nope]').replace('verified: false', 'verified: true')
      .replace('Some text.', 'Sow in October in a south-facing bed.'));
    const p = checkLearn([bad], registry);
    expect(p).toContain('course/bad: names a month ("October"); timing comes from the postcode\'s climate');
    expect(p).toContain('course/bad: has northern-hemisphere orientation advice');
    expect(p).toContain('course/bad: cites "gardenate" (cross-check only); it can\'t be a source');
    expect(p).toContain('course/bad: cites "nope", which isn\'t in data/sources.json');
    expect(p).toContain('course/bad: verified needs verifiedBy and verifiedOn (a person checks it)');
  });
  it('wants every job kind explained once, and lesson orders unique', () => {
    const hows = allHowTos().filter(h => h.id !== 'water');
    hows.push(how('watering-2', ['feed']));
    const p = checkLearn([lesson(1), lesson(1), ...hows], registry);
    expect(p).toContain('how: no how-to explains "water" jobs');
    expect(p).toContain('how/watering-2: "feed" is already explained by how/feed');
    expect(p.some(x => /order 1 is also/.test(x))).toBe(true);
  });
});

describe('the course', () => {
  const docs: LearnDoc[] = [
    { ...how('a', []), type: 'lesson', id: 'two', order: 2 },
    { ...how('a', []), type: 'lesson', id: 'one', order: 1 },
    how('picking', ['first pick', 'harvest regularly']),
  ];
  it('orders lessons and finds the next unread one', () => {
    expect(course(docs).map(d => d.id)).toEqual(['one', 'two']);
    expect(progress(docs, [])).toMatchObject({ done: 0, total: 2, next: { id: 'one' } });
    expect(progress(docs, ['one'])).toMatchObject({ done: 1, next: { id: 'two' } });
    expect(progress(docs, ['one', 'two', 'gone']).next).toBeUndefined();
  });
  it('links job kinds to their how-to', () => {
    expect(howToFor(docs, 'harvest regularly')?.id).toBe('picking');
    expect(howToFor(docs, 'water')).toBeUndefined();
    expect(howToFor(docs, 'own')).toBeUndefined();
  });
  it('marks lessons read and unread without repeats', () => {
    expect(setLearned(['one'], 'one', true)).toEqual(['one']);
    expect(setLearned(['one'], 'two', true)).toEqual(['one', 'two']);
    expect(setLearned(['one', 'two'], 'one', false)).toEqual(['two']);
  });
});
