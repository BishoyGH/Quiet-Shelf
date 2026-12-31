// qs work add|set|show
import { parseArgs } from 'node:util';
import { and, eq, sql } from 'drizzle-orm';
import { GENRES, WORK_KINDS, type WorkKind } from '../../src/data/site';
import { type Db, type Write, write } from '../../src/db/client';
import * as s from '../../src/db/schema';
import { assertArabic, assertReadable, clearChecks, dataOption, requireWork, withDb } from './shared';

// Option name → column, all required by `add`.
const FIELDS = {
  kind: 'kind',
  title: 'title',
  original: 'original',
  byline: 'byline',
  'byline-original': 'bylineOriginal',
  year: 'year',
  blurb: 'blurb',
  color: 'color',
} as const;

const text = { type: 'string' } as const;
const list = { type: 'string', multiple: true } as const;

// Keeps the positions in the genres table equal to the order of GENRES, adding the wanted ones.
// Positions are unique, so the old ones are first moved out of the way.
export async function syncGenres(db: Db, wanted: string[]): Promise<Write[]> {
  const order: readonly string[] = GENRES;
  const known = (await db.select().from(s.genres).all()).map((g) => g.name);
  const place = (name: string, position: number) =>
    db.insert(s.genres).values({ name, position }).onConflictDoUpdate({ target: s.genres.name, set: { position } });
  return [
    ...known.map((name, i) => place(name, -1 - i)),
    ...[...new Set([...known, ...wanted])].map((name, i) =>
      place(name, order.includes(name) ? order.indexOf(name) : order.length + i),
    ),
  ];
}

export async function work(argv: string[]): Promise<string> {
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
      blurb: text,
      color: text,
      'added-at': text,
      author: list,
      genre: list,
      source: text,
      'source-role': text,
      'source-language': text,
      'source-edition': text,
      'source-rights': text,
      batch: text,
    },
  });
  const [action, slug] = positionals;

  const given: Partial<Record<(typeof FIELDS)[keyof typeof FIELDS], string>> = {};
  for (const [option, column] of Object.entries(FIELDS)) {
    const value = values[option as keyof typeof FIELDS];
    const assert = ['title', 'byline', 'blurb'].includes(option) ? assertArabic : assertReadable;
    if (value !== undefined) given[column] = assert(value, option);
  }
  if (given.kind && !(WORK_KINDS as readonly string[]).includes(given.kind))
    throw new Error(`--kind must be one of: ${WORK_KINDS.join(', ')}`);
  const unknown = values.genre?.filter((g) => !(GENRES as readonly string[]).includes(g));
  if (unknown?.length)
    throw new Error(`Unknown genre: ${unknown.join(', ')}. Add it to GENRES in src/data/site.ts first.`);

  if (values.batch !== undefined && !/^B\d\d$/.test(values.batch)) throw new Error('--batch must be like B01.');
  if (values['added-at'] !== undefined) assertReadable(values['added-at'], 'added-at date');
  if (values.source !== undefined) assertReadable(values.source, 'source');
  const detail = (option: 'source-edition' | 'source-rights') => {
    const value = values[option];
    return value === undefined ? undefined : assertReadable(value, option);
  };
  const sourceDetails = { edition: detail('source-edition'), rights: detail('source-rights') };
  const sourceGiven = [values.source, values['source-language'], values['source-edition'], values['source-rights']];
  const sourceChange = [values['source-role'], ...sourceGiven].some((v) => v !== undefined);

  // Replaces the whole list when one is given.
  const setLists = async (db: Db, slug: string): Promise<Write[]> => {
    const writes: Write[] = [];
    if (values.author) {
      writes.push(db.delete(s.workAuthors).where(eq(s.workAuthors.work, slug)));
      values.author.forEach((name, position) => {
        writes.push(
          db
            .insert(s.authors)
            .values({ name: assertReadable(name, 'author') })
            .onConflictDoNothing(),
          db.insert(s.workAuthors).values({ work: slug, author: name, position }),
        );
      });
    }
    if (values.genre) {
      writes.push(db.delete(s.workGenres).where(eq(s.workGenres.work, slug)), ...(await syncGenres(db, values.genre)));
      values.genre.forEach((genre, position) => {
        writes.push(db.insert(s.workGenres).values({ work: slug, genre, position }));
      });
    }
    if (sourceChange) {
      const role = values['source-role'] ?? 'original';
      if (role !== 'original' && role !== 'relay') throw new Error('--source-role must be original or relay');
      const originals = and(eq(s.sources.work, slug), eq(s.sources.role, 'original'));
      // The site links to the original of every work.
      if (role === 'relay' && !(await db.select().from(s.sources).where(originals).get()))
        throw new Error('Give the original source first, then add the relay with `qs work set`.');
      const same = and(eq(s.sources.work, slug), eq(s.sources.role, role));
      const old = await db.select().from(s.sources).where(same).get();
      const url = values.source ?? old?.url;
      if (!url) throw new Error(`There is no ${role} source yet: give its address with --source.`);
      if (sourceGiven.every((v) => v === undefined))
        throw new Error(
          '--source-role says which source to change: add --source, --source-language, --source-edition or --source-rights.',
        );
      const given = values['source-language'];
      const language = given === undefined ? old?.language : assertReadable(given, 'source language');
      if (!language) throw new Error('A new source needs --source-language (for example en or ru).');
      if (!old)
        writes.push(
          db.insert(s.sources).values({ id: Bun.randomUUIDv7(), work: slug, role, language, url, ...sourceDetails }),
        );
      else {
        // A new address is a new text: the recorded hash, edition and rights no longer describe it.
        const stale = old.url === url ? {} : { textHash: null, edition: null, rights: null };
        // An option that was not given is undefined: it must not overwrite what is cleared here.
        const details = Object.fromEntries(Object.entries(sourceDetails).filter(([, v]) => v !== undefined));
        writes.push(
          db
            .update(s.sources)
            .set({ url, language, ...stale, ...details })
            .where(same),
        );
        if (old.url !== url) writes.push(clearChecks(db, slug));
      }
    }
    return writes;
  };

  return withDb(values.data, async (db) => {
    if (action === 'add') {
      if (!slug || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug))
        throw new Error('Give a slug of lowercase letters, digits and hyphens.');
      const missing = Object.entries(FIELDS).filter(([, column]) => !given[column]);
      if (missing.length) throw new Error(`Missing: ${missing.map(([option]) => `--${option}`).join(' ')}`);
      values.author ??= [given.byline!];
      await write(db, [
        db.insert(s.works).values({
          ...(given as Required<typeof given> & { kind: WorkKind }),
          slug,
          batch: values.batch,
          addedAt: values['added-at'] ?? new Date().toISOString(),
          // New works go to the end of the catalogue.
          position: sql`(select coalesce(max(position), -1) + 1 from works)`,
        }),
        ...(await setLists(db, slug)),
        db.delete(s.candidates).where(eq(s.candidates.slug, slug)),
      ]);
      return `Added ${slug}.`;
    }
    if (action === 'set') {
      const found = await requireWork(db, slug);
      if (values.batch && values.batch !== found.batch) {
        // A failed audit counts for the works that are in its batch now, so a move would escape it, or bring it along.
        const audited = (
          await db
            .select({ slug: s.works.slug, batch: s.works.batch })
            .from(s.reviews)
            .innerJoin(s.works, eq(s.reviews.work, s.works.slug))
            .where(and(eq(s.reviews.stage, 'audit'), eq(s.reviews.verdict, 'failed')))
            .all()
        ).find((x) => x.slug === slug || x.batch === values.batch || (x.batch && x.batch === found.batch));
        if (audited)
          throw new Error(
            `An audit of ${audited.slug} (batch ${audited.batch ?? 'none'}) failed, so ${slug} cannot change its batch.`,
          );
      }
      const changes = {
        ...(given as Partial<typeof found>),
        ...(values['added-at'] && { addedAt: values['added-at'] }),
        ...(values.batch && { batch: values.batch }),
      };
      await write(db, [
        ...(Object.keys(changes).length ? [db.update(s.works).set(changes).where(eq(s.works.slug, found.slug))] : []),
        ...(await setLists(db, found.slug)),
      ]);
      return `Saved ${found.slug}.`;
    }
    if (action === 'show') {
      const found = await requireWork(db, slug);
      const own = <T extends { work: string; position?: number }>(rows: T[]) =>
        rows.filter((r) => r.work === found.slug).sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
      const show = {
        ...found,
        authors: own(await db.select().from(s.workAuthors).all()).map((r) => r.author),
        genres: own(await db.select().from(s.workGenres).all()).map((r) => r.genre),
        sources: await db.select().from(s.sources).where(eq(s.sources.work, found.slug)).all(),
        chapters: own(await db.select().from(s.chapters).all()).map(({ number, position, title, bodyHash }) => ({
          number,
          position,
          title,
          bodyHash,
        })),
      };
      return JSON.stringify(show, null, 2);
    }
    throw new Error('Use: qs work add|set|show <slug>');
  });
}
