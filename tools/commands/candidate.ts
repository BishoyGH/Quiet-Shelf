// qs candidate [add|remove|targets|target]: works that could be translated later, and how many of each form and genre there should be
import { parseArgs } from 'node:util';
import { and, eq, inArray } from 'drizzle-orm';
import { GENRES, WORK_KINDS, type WorkKind } from '../../src/data/site';
import { type Db, write } from '../../src/db/client';
import { candidates, genres, TARGET_FORMS, targets, workGenres, works } from '../../src/db/schema';
import { assertArabic, assertReadable, dataOption, withDb } from './shared';
import { table } from './status';
import { syncGenres } from './work';

const text = { type: 'string' } as const;
// Option name → column, all required by `add`.
const FIELDS = {
  kind: 'kind',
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

// Also puts the genre into the table, which has only those that something uses.
async function requireGenre(db: Db, name: string) {
  if (!(GENRES as readonly string[]).includes(name))
    throw new Error(`Unknown genre: ${name}. Use one of: ${GENRES.join(', ')}.`);
  if (!(await db.select().from(genres).where(eq(genres.name, name)).get()))
    await write(db, await syncGenres(db, [name]));
}

function requireKind(name: string): WorkKind {
  if (!(WORK_KINDS as readonly string[]).includes(name))
    throw new Error(`--kind must be one of: ${WORK_KINDS.join(', ')}`);
  return name as WorkKind;
}

const formOf = (kind: WorkKind) => (kind === 'collection' ? 'novel' : kind);

// Every work is counted once, by its form and its first genre.
async function progress(db: Db): Promise<string> {
  const key = (form: string, genre: string) => `${form}|${genre}`;
  const kinds = new Map((await db.select().from(works).all()).map((w) => [w.slug, w.kind]));
  const have = (await db.select().from(workGenres).where(eq(workGenres.position, 0)).all()).map((g) =>
    key(formOf(kinds.get(g.work) as WorkKind), g.genre),
  );
  const listed = (await db.select().from(candidates).all()).map((c) => key(formOf(c.kind), c.genre));
  const goals = new Map((await db.select().from(targets).all()).map((t) => [key(t.form, t.genre), t.works]));
  const count = (list: string[], k: string) => list.filter((x) => x === k).length;
  const rows = TARGET_FORMS.flatMap((form) =>
    GENRES.map((genre) => {
      const k = key(form, genre);
      const [a, b, goal] = [count(have, k), count(listed, k), goals.get(k) ?? 0];
      return { form, genre, numbers: [a, b, goal, Math.max(0, goal - a - b)] };
    }),
  ).filter((r) => r.numbers.some(Boolean));
  const sum = (list: typeof rows) => [0, 1, 2, 3].map((i) => list.reduce((n, r) => n + (r.numbers[i] ?? 0), 0));
  return table(
    ['form', 'genre', 'works', 'candidates', 'target', 'still to find'],
    [
      ...TARGET_FORMS.flatMap((form) => {
        const own = rows.filter((r) => r.form === form);
        return own.length ? [...own.map((r) => [form, r.genre, ...r.numbers]), [form, 'all', ...sum(own)]] : [];
      }),
      ['total', '', ...sum(rows)],
    ],
  );
}

export async function candidate(argv: string[]): Promise<string> {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      ...dataOption,
      kind: text,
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
  return withDb(values.data, async (db) => {
    if (!action) {
      if (values.genre !== undefined && !(GENRES as readonly string[]).includes(values.genre))
        throw new Error(`Unknown genre: ${values.genre}. Use one of: ${GENRES.join(', ')}.`);
      if (values.kind !== undefined) requireKind(values.kind);
      const rows = (await db.select().from(candidates).all())
        .filter((c) => values.genre === undefined || c.genre === values.genre)
        .filter((c) => values.kind === undefined || c.kind === values.kind)
        .sort((a, b) => a.words - b.words || (a.slug < b.slug ? -1 : 1));
      if (!rows.length) return 'No candidates.';
      return table(
        ['work', 'kind', 'words', 'language', 'genre', 'title', 'author'],
        rows.map((c) => [c.slug, c.kind, c.words, c.language, c.genre, c.title, c.byline]),
      );
    }
    if (action === 'targets' && !rest.length) return progress(db);
    if (action === 'target' && rest.length === 3) {
      const [form, genre, number] = rest as [(typeof TARGET_FORMS)[number], string, string];
      if (!TARGET_FORMS.includes(form)) throw new Error(`The form must be one of: ${TARGET_FORMS.join(', ')}.`);
      if (!/^\d+$/.test(number)) throw new Error('The target must be a whole number.');
      await requireGenre(db, genre);
      if (Number(number) === 0)
        await db
          .delete(targets)
          .where(and(eq(targets.form, form), eq(targets.genre, genre)))
          .run();
      else
        await db
          .insert(targets)
          .values({ form, genre, works: Number(number) })
          .onConflictDoUpdate({ target: [targets.form, targets.genre], set: { works: Number(number) } })
          .run();
      return `The target of ${genre} (${form}) is ${number}.`;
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
      const kind = requireKind(given.kind);
      if (!/^[1-9]\d*$/.test(given.words)) throw new Error('--words must be a whole number.');
      if (await db.select().from(works).where(eq(works.slug, slug)).get())
        throw new Error(`${slug} is already in the library.`);
      if (await db.select().from(candidates).where(eq(candidates.slug, slug)).get())
        throw new Error(`${slug} is already a candidate.`);
      await requireGenre(db, given.genre);
      await db
        .insert(candidates)
        .values({ ...given, kind, slug, words: Number(given.words) })
        .run();
      return `Added the candidate ${slug}.`;
    }
    if (action === 'remove' && rest.length) {
      const known = await db.select().from(candidates).where(inArray(candidates.slug, rest)).all();
      const unknown = rest.filter((slug) => !known.some((c) => c.slug === slug));
      if (unknown.length) throw new Error(`Not a candidate: ${unknown.join(', ')}.`);
      await db.delete(candidates).where(inArray(candidates.slug, rest)).run();
      return `Removed: ${rest.join(', ')}.`;
    }
    throw new Error(
      'Use: qs candidate [--genre <genre>] [--kind <kind>], qs candidate add <slug>, qs candidate remove <slug>..., ' +
        'qs candidate targets, or qs candidate target story|novel|book <genre> <number>',
    );
  });
}
