// qs check <slug> | --all
import { parseArgs } from 'node:util';
import { asc } from 'drizzle-orm';
import { sources, works } from '../../src/db/schema';
import { CHECKS } from '../checks';
import { type ChapterResult, contextsFor, fetchLinker, type Linker, linkStatuses, runOne, store } from '../checks/run';
import { dbOption, requireWork, withDb } from './shared';
import { SOURCES } from './source';

export async function check(argv: string[], linker: Linker = fetchLinker): Promise<string> {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      ...dbOption,
      all: { type: 'boolean' },
      only: { type: 'string' },
      'no-links': { type: 'boolean' },
      verbose: { type: 'boolean' },
      dir: { type: 'string' },
    },
  });
  const [slug] = positionals;
  if (!slug && !values.all)
    throw new Error('Use: qs check <slug> | qs check --all [--only <name>] [--no-links] [--verbose]');
  const checks = values.only ? CHECKS.filter((c) => c.name === values.only) : CHECKS;
  if (!checks.length) throw new Error(`No check "${values.only}". Checks: ${CHECKS.map((c) => c.name).join(', ')}.`);

  const slugs = withDb(values.db, (db) => {
    if (!values.all) return [requireWork(db, slug).slug];
    return db
      .select({ slug: works.slug })
      .from(works)
      .orderBy(asc(works.position), asc(works.slug))
      .all()
      .map((w) => w.slug);
  });
  const urls = withDb(values.db, (db) =>
    db
      .select({ url: sources.url })
      .from(sources)
      .all()
      .map((r) => r.url),
  );
  const links = await linkStatuses(slugs.length ? urls : [], values['no-links'] ? null : linker);

  const lines: string[] = [];
  const tally = { pass: 0, warn: 0, fail: 0 };
  let chapterCount = 0;
  withDb(values.db, (db) => {
    for (const s of slugs) {
      for (const ctx of contextsFor(db, s, { sourcesDir: values.dir ?? SOURCES, links })) {
        const result: ChapterResult = runOne(ctx, checks);
        store(db, ctx, result, checks);
        chapterCount++;
        for (const r of result.checks) {
          tally[r.result]++;
          if (r.result === 'pass' || (r.result === 'warn' && !values.verbose && values.all)) continue;
          lines.push(`${s} ${ctx.chapter.number} ${r.name}: ${r.result}`);
          for (const f of r.findings.slice(0, values.verbose ? 100 : 5)) lines.push(`  ${f.message}`);
          if (r.findings.length > 5 && !values.verbose) lines.push(`  … and ${r.findings.length - 5} more`);
        }
      }
    }
  });
  const summary = `${chapterCount} chapters, ${checks.length} checks: ${tally.pass} passed, ${tally.warn} warnings, ${tally.fail} failed.`;
  const report = [...lines, summary].join('\n');
  if (tally.fail) throw new Error(report);
  return report;
}
