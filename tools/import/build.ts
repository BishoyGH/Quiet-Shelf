// Reads the Markdown catalogue into table rows. Nothing here touches the database.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { authorsOf, books, GENRES, isMultiChapter, shelves } from '../../src/data/site';
import { hashText, normalise } from '../db/hash';
import { parseImages, parseText } from './content';
import { headingWorks, parseGlossary } from './glossary';
import { addedDates } from './history';
import { backlogLinks, openPoints, parseReport } from './reports';

// Works by these authors were translated through an English version of another language.
const TRANSLATED_THROUGH = [
  'Anton Chekhov',
  'Leo Tolstoy',
  'Nikolai Gogol',
  'Ivan Turgenev',
  'Fyodor Dostoevsky',
  'Alexander Pushkin',
  'Hans Christian Andersen',
  'H. C. Andersen',
  'Gaston Leroux',
];
export const sourceRole = (authorOriginal: string) =>
  TRANSLATED_THROUGH.includes(authorOriginal) ? 'relay' : 'original';

// Glossary headings whose works cannot be read off the heading itself.
const HEADING_WORKS: Record<string, string> = {
  'Frankenstein / فرانكنشتاين (Mary Shelley, first published 1818; Gutenberg #84 is the 1831 text)': 'frankenstein',
  'Strange Case of Dr Jekyll and Mr Hyde / القضية الغريبة للدكتور جيكل والسيد هايد (R. L. Stevenson, 1886; Gutenberg #43)':
    'jekyll-and-hyde',
  'The Overcoat (Gogol, Claud Field\'s translation "The Mantle")': 'the-overcoat',
  'Chekhov, six more stories (Garnett translation; Gutenberg #13416, #13413, #1883, #1944)':
    'the-darling the-kiss the-man-in-a-case gooseberries about-love the-student',
  'حقائق تتعلق بالمرحوم آرثر جيرمين (Facts Concerning the Late Arthur Jermyn and His Family)':
    'facts-concerning-the-late-arthur-jermyn',
  'Lovecraft short pieces, batch A (Beast in the Cave, Alchemist, Memory, Juan Romero, Terrible Old Man, Tree, Street, Ex Oblivione, Azathoth, Moon-Bog)':
    'the-beast-in-the-cave the-alchemist memory the-transition-of-juan-romero the-terrible-old-man the-tree the-street ex-oblivione azathoth the-moon-bog',
  'Lovecraft collaborations, batch A (Green Meadow, Crawling Chaos, Poetry and the Gods, Two Black Bottles)':
    'the-green-meadow the-crawling-chaos poetry-and-the-gods two-black-bottles',
  'Lovecraft short pieces, batch B':
    'from-beyond old-bugs the-descendant the-very-old-folk history-of-the-necronomicon ibid sweet-ermengarde the-book the-evil-clergyman imprisoned-with-the-pharaohs',
  'Chekhov, six short stories, batch 3 (Garnett translation; Gutenberg #1732, #13417, #1944, #13413, #1883)':
    'misery vanka the-huntsman a-trifle-from-life the-lottery-ticket the-grasshopper',
  'Chekhov, six short stories, batch 4 (Garnett translation; Gutenberg #1732, #13417, #1944)':
    'the-schoolmistress sleepy oysters a-chameleon a-malefactor agafya',
  'Chekhov, batch 5 (Garnett)':
    'the-death-of-a-government-clerk fat-and-thin a-joke a-work-of-art rothschilds-fiddle gusev',
  'Lovecraft: remaining collaborations and minor pieces (2026-12-19)':
    'the-horror-in-the-museum the-horror-at-martins-beach ashes deaf-dumb-and-blind a-reminiscence-of-dr-samuel-johnson the-battle-that-ended-the-century collapsing-cosmoses',
  'Mark Twain':
    'my-watch the-jumping-frog the-story-of-the-bad-little-boy the-story-of-the-good-little-boy how-i-edited-an-agricultural-paper a-dogs-tale the-californians-tale the-five-boons-of-life',
  'Twain: *The $30,000 Bequest* (#142)': 'a-dogs-tale the-californians-tale the-five-boons-of-life',
};

const read = (path: string) => normalise(readFileSync(path, 'utf8'));
const hashId = (...parts: string[]) => hashText(parts.join('\u0000')).slice(0, 16);

export function build(added: (path: string) => string = addedDates()) {
  const problems: string[] = [];
  const rows = {
    authors: [] as { name: string }[],
    genres: GENRES.map((name, position) => ({ name: name as string, position })),
    shelves: shelves.map((s, position) => ({ ...s, position })),
    works: [] as Record<string, unknown>[],
    workAuthors: [] as { work: string; author: string; position: number }[],
    workGenres: [] as { work: string; genre: string; position: number }[],
    sources: [] as Record<string, unknown>[],
    chapters: [] as Record<string, unknown>[],
    images: [] as { work: string; file: string; alt: string; caption: string | null }[],
    glossary: [] as Record<string, unknown>[],
    notes: [] as {
      id: string;
      kind: 'report' | 'open-point' | 'style';
      origin: string;
      heading: string | null;
      text: string;
    }[],
    noteWorks: [] as { note: string; work: string }[],
  };
  const authors = new Set<string>();
  const slugs = new Set(books.map((b) => b.slug));

  for (const [position, b] of books.entries()) {
    const work = b.slug;
    const multi = isMultiChapter(b);
    const dir = multi ? `src/content/chapters/${work}` : 'src/content/stories';
    const files = multi
      ? existsSync(dir)
        ? readdirSync(dir)
            .filter((f) => f.endsWith('.md'))
            .sort()
        : []
      : existsSync(`${dir}/${work}.md`)
        ? [`${work}.md`]
        : [];
    if (!files.length) problems.push(`${work}: no text`);

    rows.works.push({
      slug: work,
      kind: b.kind,
      title: b.title,
      original: b.original,
      byline: b.author,
      bylineOriginal: b.authorOriginal,
      year: b.year,
      blurb: b.blurb,
      color: b.color,
      position,
      addedAt: added(multi ? dir : `${dir}/${work}.md`),
    });
    authorsOf(b).forEach((author, position) => {
      authors.add(author);
      rows.workAuthors.push({ work, author, position });
    });
    b.genres.forEach((genre, position) => {
      rows.workGenres.push({ work, genre, position });
    });
    rows.sources.push({
      id: hashId(work, sourceRole(b.authorOriginal)),
      work,
      role: sourceRole(b.authorOriginal),
      language: 'en',
      url: b.source,
    });

    const images = new Map<string, (typeof rows.images)[number]>();
    for (const file of files) {
      const path = join(dir, file).replaceAll('\\', '/');
      const number = multi ? Number(file.match(/^chapter-(\d+)\.md$/)?.[1]) : 1;
      try {
        if (!number) throw new Error('not named chapter-NN.md');
        const { title, order, note, body } = parseText(read(path));
        if (multi && order === undefined) throw new Error('no order');
        rows.chapters.push({ work, number, position: multi ? order : 1, title, note, body, bodyHash: hashText(body) });
        for (const image of parseImages(body)) {
          if (!existsSync(`public/images/${work}/${image.file}`)) problems.push(`${path}: missing image ${image.file}`);
          if (!images.has(image.file)) images.set(image.file, { work, ...image });
        }
      } catch (e) {
        problems.push(`${path}: ${(e as Error).message}`);
      }
    }
    rows.images.push(...images.values());
  }
  rows.authors = [...authors].sort().map((name) => ({ name }));

  for (const f of readdirSync('src/content/stories'))
    if (f.endsWith('.md') && !slugs.has(f.slice(0, -3))) problems.push(`src/content/stories/${f}: not in site.ts`);
  for (const d of readdirSync('src/content/chapters'))
    if (!slugs.has(d)) problems.push(`src/content/chapters/${d}: not in site.ts`);

  const addNote = (note: Omit<(typeof rows.notes)[number], 'id'>, id: string, works: string[]) => {
    rows.notes.push({ id, ...note });
    for (const work of new Set(works)) rows.noteWorks.push({ note: id, work });
  };
  const numbered = (origin: string, n: number) => `${origin}#${String(n).padStart(3, '0')}`;

  const glossary = new Map<string, Record<string, unknown>>();
  const parents: string[][] = []; // works of the enclosing headings, by level
  let count = 0;
  for (const section of parseGlossary(read('glossary.md'))) {
    const { heading, level } = section;
    let works: string[] = [];
    if (heading) {
      works = HEADING_WORKS[heading]?.split(' ') ?? headingWorks(heading, books);
      for (const w of works) if (!slugs.has(w)) problems.push(`glossary.md: unknown work ${w}`);
      if (!works.length)
        works =
          parents
            .slice(0, level)
            .reverse()
            .find((w) => w?.length) ?? [];
      parents.length = level;
      parents[level] = works;
      if (!works.length) problems.push(`glossary.md: no work for the heading "${heading}"`);
    }
    for (const row of section.rows) {
      const work = works.length === 1 ? works[0]! : null;
      const id = hashId(work ?? heading ?? '', row.english, row.arabic);
      const old = glossary.get(id);
      // The same entry written twice: keep both notes.
      const notes = [...new Set([old?.notes, row.notes].filter(Boolean))].join('; ') || null;
      glossary.set(id, { id, english: row.english, arabic: row.arabic, notes, work });
    }
    for (const line of section.bad) problems.push(`glossary.md: unreadable row ${line}`);
    if (section.prose)
      addNote(
        { kind: 'style', origin: 'glossary.md', heading, text: section.prose },
        numbered('glossary.md', ++count),
        works,
      );
  }
  rows.glossary = [...glossary.values()];

  const links = backlogLinks(read('TASKS.md'));
  const reported = new Set<string>();
  for (const name of readdirSync('docs').sort()) {
    if (!/^revision-.*\.md$/.test(name)) continue;
    const origin = `docs/${name}`;
    // A report the backlog does not link is matched by its file name.
    const stem = name.slice('revision-'.length, -'.md'.length);
    const named = [...slugs].filter((s) => stem === s || stem.startsWith(`${s}-`)).sort((a, b) => b.length - a.length);
    const works = links.get(origin) ?? named.slice(0, 1);
    if (!works.length) problems.push(`${origin}: linked to no work`);
    for (const w of works) {
      if (!slugs.has(w)) problems.push(`TASKS.md: unknown work ${w}`);
      reported.add(w);
    }
    const source = read(origin);
    let n = 0;
    for (const s of parseReport(source)) addNote({ kind: 'report', origin, ...s }, numbered(origin, ++n), works);
    for (const p of openPoints(source)) addNote({ kind: 'open-point', origin, ...p }, numbered(origin, ++n), works);
  }
  for (const slug of slugs) if (!reported.has(slug)) problems.push(`${slug}: no report`);

  return { rows, problems };
}
