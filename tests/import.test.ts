import { expect, test } from 'bun:test';
import { sourceRole } from '../tools/import/build';
import { parseImages, parseText } from '../tools/import/content';
import { headingWorks, parseGlossary } from '../tools/import/glossary';
import { backlogLinks, openPoints, parseReport } from '../tools/import/reports';

test('frontmatter is read and the body kept as it is', () => {
  const text = '\uFEFF---\r\ntitle: "عنوان: أول"\r\norder: 2\r\n---\r\n\r\nنص\r\n\r\n---\r\n';
  expect(parseText(text)).toEqual({ title: 'عنوان: أول', order: 2, note: null, body: 'نص\n\n---\n' });
  expect(() => parseText('نص')).toThrow('frontmatter');
});

test('illustrations keep their alt text and caption', () => {
  const body =
    '<figure>\n<img src="/images/w/a.webp" alt="أليس">\n<figcaption>تعليق</figcaption>\n</figure>\n<img src="/images/w/b.webp" alt="">';
  expect(parseImages(body)).toEqual([
    { file: 'a.webp', alt: 'أليس', caption: 'تعليق' },
    { file: 'b.webp', alt: '', caption: null },
  ]);
});

test('glossary tables become rows and the rest stays as prose', () => {
  const [, section] = parseGlossary(
    "# G\n\n## Dagon (داغون)\n\nDecision: MSA.\n\n| English | العربية | Notes |\n|---|---|---|\n| Dagon | داغون | god |\n| R'lyeh | رلييه |\n\n- Sea — البحر\n",
  );
  expect(section!.rows).toEqual([
    { english: 'Dagon', arabic: 'داغون', notes: 'god' },
    { english: "R'lyeh", arabic: 'رلييه', notes: null },
  ]);
  expect(section!.prose).toBe('Decision: MSA.\n\n\n- Sea — البحر');
});

test('a heading names works only by their whole titles', () => {
  const works = [
    { slug: 'he', title: 'هو', original: 'He' },
    { slug: 'the-tree', title: 'الشجرة', original: 'The Tree' },
    { slug: 'poetry-and-the-gods', title: 'الشعر والآلهة', original: 'Poetry and the Gods' },
  ];
  expect(headingWorks('The Tree on the Hill (the hill)', works)).toEqual([]);
  expect(headingWorks('Batch (He, Poetry and the Gods)', works)).toEqual(['he', 'poetry-and-the-gods']);
});

test('reports give one note per section and their open points', () => {
  const report =
    '# R\n\nSource: x.\n\n## Changes\n\n- fixed\n\n**Doubtful passages**\n1. one\n   more\n2. two\n\n## Still open\n\nA paragraph.\n';
  expect(parseReport(report).map((s) => s.heading)).toEqual(['R', 'Changes', 'Still open']);
  expect(openPoints(report)).toEqual([
    { heading: 'Doubtful passages', text: 'one\n   more' },
    { heading: 'Doubtful passages', text: 'two' },
    { heading: 'Still open', text: 'A paragraph.' },
  ]);
});

test('subheadings stay inside an open section', () => {
  const report = '## Doubtful points\n\n### Chapter 1\n- one\n\n**Chapter 2**\n- two\n\n## Fixed\n- three\n';
  expect(openPoints(report).map((p) => p.text)).toEqual(['one', 'two']);
});

test('backlog rows link reports to works', () => {
  const row = (slug: string) => `| \`${slug}\` | 1 | 2 | x | partial: [report](docs/revision-batch.md) |`;
  expect(backlogLinks(`${row('a')}\n${row('b')}`)).toEqual(new Map([['docs/revision-batch.md', ['a', 'b']]]));
});

test('works translated through another language have a relay source', () => {
  expect(sourceRole('Anton Chekhov')).toBe('relay');
  expect(sourceRole('H. P. Lovecraft')).toBe('original');
});
