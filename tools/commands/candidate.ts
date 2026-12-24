// qs candidate [add|remove|targets|target]: works that could be translated later, and how many each genre should have
import { parseArgs } from 'node:util';
import { eq, inArray } from 'drizzle-orm';
import { GENRES } from '../../src/data/site';
import type { Db } from '../../src/db/client';
import { candidates, genres, workGenres, works } from '../../src/db/schema';
import { assertArabic, assertReadable, dbOption, withDb } from './shared';
import { table } from './status';

const text = { type: 'string' } as const;
// Option name → column, all required by `add`.
const FIELDS = {
  title: 'title',
  original: 'original',
  byline: 'byline',
  'byline-original': 'bylineOriginal',
  year: 'year',
  genre: 'genre',
  blurb: 'blurb',
  words: 'words',
  language: 'language',
  source: 'url',
  rights: 'rights',
} as const;
const ARABIC = ['title', 'byline', 'blurb'];

function requireGenre(db: Db, name: string) {
  if (!(GENRES as readonly string[]).includes(name) || !db.select().from(genres).where(eq(genres.name, name)).get())
    throw new Error(`Unknown genre: ${name}. Use one of: ${GENRES.join(', ')}.`);
}

// Every work is counted once, by its first genre.
function targets(db: Db): string {
  const first = db.select().from(workGenres).where(eq(workGenres.position, 0)).all();
  const waiting = db.select().from(candidates).all();
  const rows = db
    .select()
    .from(genres)
    .all()
    .sort((a, b) => a.position - b.position)
    .map(({ name, target }) => {
      const have = first.filter((g) => g.genre === name).length;
      const listed = waiting.filter((c) => c.genre === name).length;
      return [name, have, listed, target ?? 0, Math.max(0, (target ?? 0) - have - listed)] as const;
    });
  const sum = (i: 1 | 2 | 3 | 4) => rows.reduce((n, row) => n + row[i], 0);
  return table(
    ['genre', 'works', 'candidates', 'target', 'still to find'],
    [...rows.map((r) => [...r]), ['total', sum(1), sum(2), sum(3), sum(4)]],
  );
}

export function candidate(argv: string[]): string {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      ...dbOption,
      title: text,
      original: text,
      byline: text,
      'byline-original': text,
      year: text,
      genre: text,
      blurb: text,
      words: text,
      language: text,
      source: text,
      rights: text,
    },
  });
  const [action, ...rest] = positionals;
  return withDb(values.db, (db) => {
    if (!action) {
      if (values.genre !== undefined) requireGenre(db, values.genre);
      const rows = db
        .select()
        .from(candidates)
        .all()
        .filter((c) => values.genre === undefined || c.genre === values.genre)
        .sort((a, b) => a.words - b.words || (a.slug < b.slug ? -1 : 1));
      if (!rows.length) return 'No candidates.';
      return table(
        ['work', 'words', 'language', 'genre', 'title', 'author'],
        rows.map((c) => [c.slug, c.words, c.language, c.genre, c.title, c.byline]),
      );
    }
    if (action === 'targets' && !rest.length) return targets(db);
    if (action === 'target' && rest.length === 2) {
      const [genre, number] = rest as [string, string];
      requireGenre(db, genre);
      if (!/^\d+$/.test(number)) throw new Error('The target must be a whole number.');
      db.update(genres)
        .set({ target: Number(number) })
        .where(eq(genres.name, genre))
        .run();
      return `The target of ${genre} is ${number}.`;
    }
    if (action === 'add' && rest.length === 1) {
      const slug = rest[0] as string;
      if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug))
        throw new Error('Give a slug of lowercase letters, digits and hyphens.');
      const options = Object.keys(FIELDS) as (keyof typeof FIELDS)[];
      const missing = options.filter((option) => !values[option]);
      if (missing.length) throw new Error(`Missing: ${missing.map((option) => `--${option}`).join(' ')}`);
      const given = Object.fromEntries(
        options.map((option) => {
          const assert = ARABIC.includes(option) ? assertArabic : assertReadable;
          return [FIELDS[option], assert(values[option] as string, option)];
        }),
      ) as Record<(typeof FIELDS)[keyof typeof FIELDS], string>;
      if (!/^[1-9]\d*$/.test(given.words)) throw new Error('--words must be a whole number.');
      requireGenre(db, given.genre);
      if (db.select().from(works).where(eq(works.slug, slug)).get())
        throw new Error(`${slug} is already in the library.`);
      if (db.select().from(candidates).where(eq(candidates.slug, slug)).get())
        throw new Error(`${slug} is already a candidate.`);
      db.insert(candidates)
        .values({ ...given, slug, words: Number(given.words) })
        .run();
      return `Added the candidate ${slug}.`;
    }
    if (action === 'remove' && rest.length) {
      const known = db.select().from(candidates).where(inArray(candidates.slug, rest)).all();
      const unknown = rest.filter((slug) => !known.some((c) => c.slug === slug));
      if (unknown.length) throw new Error(`Not a candidate: ${unknown.join(', ')}.`);
      db.delete(candidates).where(inArray(candidates.slug, rest)).run();
      return `Removed: ${rest.join(', ')}.`;
    }
    throw new Error(
      'Use: qs candidate [--genre <genre>], qs candidate add <slug>, qs candidate remove <slug>..., ' +
        'qs candidate targets, or qs candidate target <genre> <number>',
    );
  });
}
