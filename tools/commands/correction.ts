// qs correction <slug> <n>: what a correction changed in an approved text, before and after, and whether it is right:
// Claude, in calls of its own and without tools, compares only the changed paragraphs with the original. The result
// is recorded for exactly this text, and `qs approve --correction` rests on it.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { write } from '../../src/db/client';
import { corrections } from '../../src/db/schema';
import { lastFailure, recordsFor } from '../review/state';
import { readSource, toParagraphs } from '../source/fetch';
import { parseChapter } from '../store/chapter';
import { contentHash, hashText, normalise } from '../store/hash';
import { meaning, reader } from '../translate/prompts';
import { type Ask, claude, type Issue, parseIssues, toXml, type Usage } from '../translate/run';
import { dataOption, outlineFor, requireSession, requireWork, withDb } from './shared';
import { SOURCES } from './source';

// As toParagraphs counts them, but with their line breaks: a lost one breaks a poem.
const withBreaks = (text: string) =>
  normalise(text)
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

type Change = { before: string[]; after: number[]; at: number };

// The paragraphs that differ, by the longest common run of equal ones. `after` are numbers in the new text, and `at`
// is the number of the last equal paragraph before the change.
export function changesOf(old: string[], now: string[]): Change[] {
  const same = Array.from({ length: old.length + 1 }, () => new Array<number>(now.length + 1).fill(0));
  for (let i = old.length - 1; i >= 0; i--)
    for (let j = now.length - 1; j >= 0; j--)
      same[i]![j] = old[i] === now[j] ? same[i + 1]![j + 1]! + 1 : Math.max(same[i + 1]![j]!, same[i]![j + 1]!);
  const out: Change[] = [];
  let open: Change | undefined;
  for (let i = 0, j = 0; i < old.length || j < now.length; ) {
    if (i < old.length && j < now.length && old[i] === now[j]) {
      open = undefined;
      i++;
      j++;
      continue;
    }
    if (!open) {
      open = { before: [], after: [], at: j };
      out.push(open);
    }
    if (j >= now.length || (i < old.length && same[i + 1]![j]! >= same[i]![j + 1]!)) open.before.push(old[i++]!);
    else open.after.push(++j);
  }
  return out;
}

// The text of the chapter in a commit, or undefined if it was not there.
function textIn(data: string, since: string, slug: string, number: number) {
  const path = `./works/${slug}/chapter-${String(number).padStart(2, '0')}.md`;
  const git = Bun.spawnSync(['git', '-C', data, 'show', `${since}:${path}`]);
  return git.success ? parseChapter(git.stdout.toString()) : undefined;
}

export async function correction(
  argv: string[],
  makeAsk: (usage: Usage[]) => Ask = (usage) => claude('opus', usage),
): Promise<string> {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      ...dataOption,
      since: { type: 'string', default: 'main' },
      dir: { type: 'string', default: SOURCES },
      session: { type: 'string' },
    },
  });
  const [slug, n] = positionals;
  if (positionals.length !== 2 || !/^[1-9]\d*$/.test(n!))
    throw new Error('Use: qs correction <slug> <chapter> [--since <commit with the approved text>]');
  const session = requireSession(values.session);
  const r = await withDb(values.data, async (db) => recordsFor(db, (await requireWork(db, slug)).slug, Number(n)));
  const { chapter } = r;
  const name = `${chapter.work} chapter ${chapter.number}`;
  if (chapter.editedSince !== null) throw new Error(`Record the edit first: qs save ${chapter.work}`);

  const old = textIn(values.data, values.since, chapter.work, chapter.number);
  if (!old) throw new Error(`${name} is not in ${values.since}. Name the commit with the approved text: --since.`);
  const before = contentHash(old);
  // For this source, and not taken back by an audit or a verification that failed later.
  const approvals = [
    ...r.ownerApprovals.map((a) => ({ hash: a.textHash, source: a.sourceHash, at: a.at })),
    ...r.reviews
      .filter((x) => x.stage === 'verify' && x.verdict === 'passed')
      .map((x) => ({ hash: x.textHashAfter, source: x.sourceHash, at: x.startedAt })),
  ];
  if (!approvals.some((a) => a.hash === before && a.source === r.sourceHash && a.at > lastFailure(r)))
    throw new Error(
      `The text of ${name} in ${values.since} is not approved for this source, so the whole chapter needs a check.`,
    );
  if (before === r.contentHash) return `${name} is the same as in ${values.since}.`;

  const file = join(values.dir, chapter.work, 'original.txt');
  const raw = existsSync(file) ? readSource(file) : '';
  if (hashText(raw) !== r.sourceHash) throw new Error(`Fetch the source first: qs source fetch ${chapter.work}`);
  if (r.aligned?.role !== 'original')
    throw new Error(`${name} is not aligned with the original. Run: qs align ${chapter.work} ${n} --save`);
  if (r.alignment.some((a) => a.chapterHash !== chapter.bodyHash || a.sourceHash !== r.sourceHash))
    throw new Error(`The alignment is out of date. Run: qs align ${chapter.work} ${n} --save`);

  const source = toParagraphs(raw);
  const arabic = withBreaks(chapter.body);
  const changes = changesOf(withBreaks(old.body), arabic);
  const lines = [
    ...(old.title === chapter.title ? [] : [`Title before: ${old.title}`, `Title after:  ${chapter.title}`]),
    ...(old.note === chapter.note ? [] : [`Note before: ${old.note ?? '-'}`, `Note after:  ${chapter.note ?? '-'}`]),
    ...changes.flatMap((c) => [
      ...c.before.map((p) => `Before: ${p}`),
      ...c.after.map((i) => `After [${i}]: ${arabic[i - 1]}`),
      ...(c.after.length ? [] : [`After: removed, below paragraph ${c.at}`]),
      '',
    ]),
  ];

  // Of a removed paragraph, the ones beside it: what was lost must be missing there.
  const touched = new Set(changes.flatMap((c) => (c.after.length ? c.after : [c.at, c.at + 1])));
  const rows = r.alignment.filter((a) => a.arabicParagraphs.some((i) => touched.has(i)));
  const isAlone = (p: number) => rows.some((a) => a.arabicParagraphs.includes(p) && !a.sourceParagraphs.length);
  const list = rows.map((a) => ({
    n: a.arabicParagraphs[0]!,
    from: [...a.sourceParagraphs],
    text: a.arabicParagraphs.map((i) => arabic[i - 1]).join('\n'),
  }));
  // Where text was removed, its original may be left without a partner: it goes to the paragraph beside it, so that the
  // comparison sees that it is missing.
  const shrunk = new Set(
    changes.filter((c) => c.before.length > c.after.length).flatMap((c) => [c.at, c.at + 1, ...c.after]),
  );
  const outline = await withDb(values.data, (db) => outlineFor(db, chapter.work, chapter.number, r.sourceHash));
  const skipped = new Set(outline?.skips.map((x) => x.paragraph));
  for (const [i, a] of r.alignment.entries()) {
    if (a.arabicParagraphs.length || a.sourceParagraphs.every((p) => skipped.has(p))) continue;
    const beside = [r.alignment.slice(0, i).reverse(), r.alignment.slice(i + 1)].flatMap(
      (part) => part.find((x) => x.arabicParagraphs.length)?.arabicParagraphs ?? [],
    );
    if (!beside.some((p) => shrunk.has(p))) continue;
    const to = list.find((p) =>
      rows.some((x) => x.arabicParagraphs[0] === p.n && x.arabicParagraphs.some((k) => beside.includes(k))),
    );
    to?.from.push(...a.sourceParagraphs);
  }
  const added: Issue[] = changes
    .filter((c) => c.after.length > c.before.length)
    .flatMap((c) => c.after.filter(isAlone))
    .map((p) => ({ n: p, severity: 'major', note: 'A new paragraph that has no partner in the original.' }));
  // A heading in the outline or a note of ours has no partner, and the title and the note are read as Arabic only.
  const extra = [chapter.title !== old.title && chapter.title, chapter.note !== old.note && chapter.note].filter(
    (t): t is string => Boolean(t),
  );
  const withSource = list
    .filter((p) => p.from.length)
    .map((p) => ({
      ...p,
      source: p.from
        .sort((a, b) => a - b)
        .map((i) => source[i - 1])
        .join('\n'),
    }));
  const usage: Usage[] = [];
  const ask = makeAsk(usage);
  const known = list.map((p) => p.n);
  const [wrong, unclear] = await Promise.all([
    withSource.length
      ? ask('meaning', meaning(toXml(withSource.map((p) => ({ n: p.n, text: p.source }))), toXml(withSource))).then(
          (a) => parseIssues(a, known, 'meaning'),
        )
      : [],
    extra.length || list.length
      ? ask('reader', reader(toXml([...extra.map((t) => ({ n: 0, text: t })), ...list]))).then((a) =>
          parseIssues(a, [0, ...known], 'reader'),
        )
      : [],
  ]);
  const remarks: Issue[] = [...added, ...wrong, ...unclear];
  const passed = !remarks.some((i) => i.severity === 'critical' || i.severity === 'major');
  await withDb(values.data, async (db) => {
    const now = await recordsFor(db, chapter.work, chapter.number);
    if (now.contentHash !== r.contentHash || now.sourceHash !== r.sourceHash)
      throw new Error('The text or the source changed while it was compared. Run it again.');
    await write(db, [
      db.insert(corrections).values({
        id: Bun.randomUUIDv7(),
        work: chapter.work,
        chapter: chapter.number,
        session,
        sourceHash: r.sourceHash as string,
        textHashBefore: before,
        textHashAfter: r.contentHash,
        paragraphs: known,
        remarks: remarks.map((i) => `${i.n} | ${i.severity} | ${i.note}`),
        verdict: passed ? 'passed' : 'failed',
        at: new Date().toISOString(),
      }),
    ]);
  });
  return [
    ...lines,
    ...remarks.map((i) => `Remark on ${i.n || 'the title or note'}, ${i.severity}: ${i.note}`),
    `${name}: ${changes.length} changed places, ${passed ? 'passed' : 'FAILED: a critical or major remark is open'}. $${usage.reduce((sum, u) => sum + u.cost, 0).toFixed(2)} at list price.`,
  ].join('\n');
}
