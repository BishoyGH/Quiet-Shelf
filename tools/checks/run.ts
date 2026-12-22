// Runs the checks on chapters and stores the results by chapter text hash.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { and, asc, eq } from 'drizzle-orm';
import type { Db } from '../../src/db/client';
import * as s from '../../src/db/schema';
import { hashText } from '../db/hash';
import { readSource, toParagraphs } from '../source/fetch';
import { CHECKS } from './index';
import type { Check, Context, Finding, Result } from './types';

export type Linker = (url: string) => Promise<'ok' | 'dead' | 'unknown'>;

// Only a clear "gone" counts as dead. A site that blocks robots or is unreachable is "unknown".
export const fetchLinker: Linker = async (url) => {
  try {
    for (const method of ['HEAD', 'GET']) {
      const res = await fetch(url, { method, redirect: 'follow', signal: AbortSignal.timeout(15000) });
      if (res.status < 400) return 'ok';
      if (method === 'GET') return res.status === 404 || res.status === 410 ? 'dead' : 'unknown';
    }
  } catch {}
  return 'unknown';
};

export type ChapterResult = {
  work: string;
  chapter: number;
  checks: { name: string; result: Result; findings: Finding[] }[];
};

export const worst = (findings: Finding[]): Result =>
  findings.some((f) => f.result === 'fail') ? 'fail' : findings.length ? 'warn' : 'pass';

export async function linkStatuses(urls: string[], linker: Linker | null) {
  const map = new Map<string, 'ok' | 'dead' | 'unknown'>();
  if (!linker) return map;
  const queue = [...new Set(urls)];
  await Promise.all(
    Array.from({ length: 8 }, async () => {
      for (let url = queue.pop(); url; url = queue.pop()) map.set(url, await linker(url));
    }),
  );
  return map;
}

function sourceText(dir: string, slug: string, src: Context['sources'][number] | undefined): string[] | null {
  if (!src) return null;
  const file = join(dir, slug, `${src.role}.txt`);
  if (!existsSync(file)) return null;
  const raw = readSource(file);
  return src.textHash && hashText(raw) === src.textHash ? toParagraphs(raw) : null;
}

export function contextsFor(
  db: Db,
  slug: string,
  opts: { sourcesDir: string; links: Map<string, 'ok' | 'dead' | 'unknown'> },
): Context[] {
  const work = db.select().from(s.works).where(eq(s.works.slug, slug)).get();
  if (!work) throw new Error(`No work "${slug}".`);
  const chapters = db.select().from(s.chapters).where(eq(s.chapters.work, slug)).orderBy(asc(s.chapters.number)).all();
  const sources = db.select().from(s.sources).where(eq(s.sources.work, slug)).all();
  const alignments = db.select().from(s.alignments).where(eq(s.alignments.work, slug)).all();
  const glossary = db
    .select()
    .from(s.glossary)
    .all()
    .filter((g) => g.work === null || g.work === slug);
  const quotes = db.select().from(s.bibleQuotes).where(eq(s.bibleQuotes.work, slug)).all();
  const images = db.select().from(s.images).where(eq(s.images.work, slug)).all();
  const allowRows = db
    .select()
    .from(s.allowlist)
    .all()
    .filter((a) => a.work === null || a.work === slug);
  // The original, unless only the relay is aligned.
  const original = sources.find((x) => x.role === 'original');
  const aligned = alignments.some((a) => a.sourceId === original?.id)
    ? original
    : (sources.find((x) => x.id === alignments[0]?.sourceId) ?? original);
  const text = sourceText(opts.sourcesDir, slug, aligned);
  return chapters.map((chapter) => ({
    work,
    chapter,
    chapters,
    sources,
    alignments,
    sourceText: text,
    glossary,
    bibleQuotes: quotes.filter((q) => q.chapter === chapter.number),
    images,
    linkStatus: opts.links,
    allow: (check, value) =>
      allowRows.some(
        (a) => a.check === check && a.value === value && (a.chapter === null || a.chapter === chapter.number),
      ),
  }));
}

export function runOne(ctx: Context, checks: Check[] = CHECKS): ChapterResult {
  return {
    work: ctx.work.slug,
    chapter: ctx.chapter.number,
    checks: checks.map((c) => {
      const findings = c.run(ctx);
      return { name: c.name, result: worst(findings), findings };
    }),
  };
}

// Results are kept for the chapter's current text only: a changed text is checked again anyway.
export function store(db: Db, ctx: Context, result: ChapterResult, checks: Check[] = CHECKS) {
  db.$client.transaction(() => {
    for (const r of result.checks) {
      const version = checks.find((c) => c.name === r.name)?.version ?? 1;
      db.delete(s.checks)
        .where(
          and(
            eq(s.checks.work, result.work),
            eq(s.checks.chapter, result.chapter),
            eq(s.checks.name, r.name),
            eq(s.checks.version, version),
          ),
        )
        .run();
      db.insert(s.checks)
        .values({
          work: result.work,
          chapter: result.chapter,
          chapterHash: ctx.chapter.bodyHash,
          name: r.name,
          version,
          result: r.result,
          details: r.findings.length ? r.findings.map((f) => `${f.result}: ${f.message}`).join('\n') : null,
        })
        .run();
    }
  })();
}
