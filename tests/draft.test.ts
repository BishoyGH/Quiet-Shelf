// qs draft, with a translator that costs nothing.
import { afterEach, expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import * as s from '../src/db/schema';
import { draft } from '../tools/commands/draft';
import { hashText } from '../tools/store/hash';
import type { Ask } from '../tools/translate/run';
import { closeData, openData } from './helpers/data';

const source = Array.from({ length: 6 }, (_, i) => `Mr Smith wrote sentence number ${i + 1} of the book.`).join('\n\n');

afterEach(() => {
  process.exitCode = 0;
});

async function sample() {
  const dir = mkdtempSync(join(tmpdir(), 'qs-draft-'));
  const path = join(dir, 'data');
  const db = await openData(path);
  for (const [position, slug] of ['cats', 'dogs'].entries()) {
    const at = '2026-12-24T00:00:00.000Z';
    await db
      .insert(s.works)
      .values({
        ...{ slug, kind: 'book', title: 'قطط', original: 'Cats', byline: 'فلان', bylineOriginal: 'Someone' },
        ...{ year: '1900', blurb: 'نبذة', color: '#111111', addedAt: at, position },
      })
      .run();
    const sourceHash = hashText(source);
    await db
      .insert(s.sources)
      .values({ id: slug, work: slug, role: 'original', language: 'en', url: 'https://x', textHash: sourceHash })
      .run();
    for (const number of [1, 2])
      await db
        .insert(s.chapterOutlines)
        .values({
          ...{
            work: slug,
            number,
            position: number,
            title: `فصل ${number}`,
            note: number === 2 ? 'The setting' : null,
            sourceHash,
            skips: [],
          },
          ...{ sourceFrom: 3 * number - 2, sourceTo: 3 * number },
          marks: number === 2 ? [{ after: 4, text: '* * *' }] : [],
        })
        .run();
    mkdirSync(join(dir, 'sources', slug), { recursive: true });
    writeFileSync(join(dir, 'sources', slug, 'original.txt'), source);
  }
  await db.insert(s.glossary).values({ id: 'g1', english: 'Mr Smith', arabic: 'السيد سميث' }).run();
  await closeData(db);
  const args = ['--data', path, '--dir', join(dir, 'sources'), '--out', join(dir, 'out')];
  const read = async () => {
    const now = await openData(path);
    const rows = await now.select().from(s.chapters).all();
    const aligned = (await now.select().from(s.alignments).all()).length;
    await closeData(now);
    return { rows, aligned };
  };
  return { args, read };
}

const translator =
  (steps: string[]): Ask =>
  async (step, text) => {
    steps.push(step);
    if (step === 'brief') return 'ورقة';
    if (step === 'meaning' || step === 'reader') return '<issues></issues>';
    const from = text.slice(text.lastIndexOf('<source>'), text.lastIndexOf('</source>'));
    const list = [...from.matchAll(/<p n="(\d+)">/g)].map(([, n]) => `<p n="${n}">كتب السيد سميث الجملة رقم ${n}.</p>`);
    return `<notes></notes><translation>${list.join('\n')}</translation>`;
  };

test('the plan shows words and names, and changes nothing', async () => {
  const { args, read } = await sample();
  const steps: string[] = [];
  const out = await draft(['cats', '--plan', ...args], () => translator(steps));
  expect(out).toContain(
    'cats: 2 chapters, 54 words, about $0.06 at list price: $0.03 for the translation and $0.03 for one check.',
  );
  expect(out).toContain('name: Mr Smith = السيد سميث (g1)');
  expect(out).not.toContain('Total');
  const both = await draft(['cats', 'dogs', '--plan', ...args], () => translator(steps));
  expect(both).toEndWith('Total: 2 works, 108 words, about $0.12 at list price.');
  rmSync(join(args[3], 'dogs'), { recursive: true });
  const offline = async () => {
    throw new Error('busy');
  };
  const partly = await draft(['cats', 'dogs', '--plan', ...args], () => translator(steps), offline);
  expect(partly).toEndWith(
    'Total: 1 works, 54 words, about $0.06 at list price. NOT COUNTED: 1 works that stopped, see above.',
  );
  expect(steps).toEqual([]);
  expect((await read()).rows).toEqual([]);
});

test('missing chapters are translated, saved and aligned, and a second run has nothing to do', async () => {
  const { args, read } = await sample();
  const steps: string[] = [];
  const out = await draft(['cats', '--chapter', '2', ...args], () => translator(steps));
  expect(out).toContain('cats: 1 chapters translated and saved');
  const { rows, aligned } = await read();
  expect(rows.map((r) => [r.work, r.number, r.title])).toEqual([['cats', 2, 'فصل 2']]);
  expect(rows[0].body).toContain('رقم 4.\n\n* * *\n\nكتب');
  expect(rows[0].draftSession).toBeTruthy();
  expect(aligned).toBeGreaterThan(0);
  const count = steps.length;
  const again = await draft(['cats', '--chapter', '2', ...args], () => translator(steps));
  expect(again).toStartWith('cats: nothing to translate.');
  expect(again).toContain('chapter 2: the reader may need a note about');
  expect(steps.length).toBe(count);
});

test('a failure of Claude is reported, keeps what was saved and starts no other chapter', async () => {
  const { args, read } = await sample();
  let briefs = 0;
  const ask: Ask = async (step, text) => {
    if (step === 'brief' && ++briefs > 2) throw new Error('claude failed: usage limit reached');
    return translator([])(step, text);
  };
  const out = await draft(['cats', 'dogs', ...args], () => ask);
  expect(out).toContain('STOPPED');
  expect(out).toContain('usage limit reached');
  expect(process.exitCode).toBe(1);
  expect((await read()).rows.length).toBe(2);
  expect(await draft(['cats', 'dogs', ...args], () => translator([]))).not.toContain('STOPPED');
  expect((await read()).rows.length).toBe(4);
});

test('an unknown work stops the command before anything is paid for', async () => {
  const { args } = await sample();
  const steps: string[] = [];
  await expect(draft(['cats', 'birds', ...args], () => translator(steps))).rejects.toThrow('birds');
  expect(steps).toEqual([]);
});

test('a chapter that was saved but not matched is matched by the next run, without a new translation', async () => {
  const { args, read } = await sample();
  await draft(['cats', ...args], () => translator([]));
  const db = await openData(args[1]);
  await db.delete(s.alignments).run();
  await closeData(db);
  const steps: string[] = [];
  expect(await draft(['cats', ...args], () => translator(steps))).toStartWith('cats: nothing to translate.');
  expect(steps).toEqual([]);
  expect((await read()).aligned).toBeGreaterThan(0);
});
