// qs review start|finding|finish, qs verify start|sample|finding|finish, qs audit start|sample|finding|finish, qs fix
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { eq } from 'drizzle-orm';
import { type Db, type Write, write } from '../../src/db/client';
import {
  alignments,
  CATEGORIES,
  FINDING_STATUSES,
  findings,
  type REVIEW_STAGES,
  reviews,
  SEVERITIES,
  VERDICTS,
} from '../../src/db/schema';
import { endClear, publishedWorks } from '../review/published';
import { blocks, checkProblems, involvedIn, loadRecords, type Records, stateOf } from '../review/state';
import { isGap, isJudged } from '../source/align';
import { readSource, toParagraphs } from '../source/fetch';
import { hashText } from '../store/hash';
import { assertReadable, dataOption, requireSession, requireWork, withDb } from './shared';
import { SOURCES } from './source';

type Stage = (typeof REVIEW_STAGES)[number];
type Finding = Records['findings'][number];

const NAMES: Record<Stage, string> = { review: 'Review', verify: 'Verification', audit: 'Audit' };
// A failed audit reopens a whole batch, so it is only for a fault in the text, never for an audit that was disturbed.
const giveUp = (stage: Stage) =>
  stage === 'audit' ? 'Leave this audit unfinished and use a fresh session.' : 'Finish with --verdict failed.';

const SCORES = ['accuracy', 'completeness', 'msa', 'readability', 'glossary'];
const text = { type: 'string' } as const;
const options = {
  ...dataOption,
  session: text,
  dir: text,
  model: text,
  paragraphs: text,
  id: text,
  paragraph: text,
  category: text,
  severity: text,
  status: text,
  reason: text,
  'source-quote': text,
  before: text,
  after: text,
  verdict: text,
  score: { type: 'string', multiple: true },
} as const;
const parse = (args: string[]) => parseArgs({ args, allowPositionals: true, options });
type Values = ReturnType<typeof parse>['values'];

// Each action takes only its own options, so that a misplaced one is not silently ignored.
const ALLOWED: Record<string, string[]> = {
  start: ['model', 'dir'],
  sample: ['paragraphs'],
  finding: ['id', 'paragraph', 'category', 'severity', 'status', 'reason', 'source-quote', 'before', 'after'],
  finish: ['verdict', 'score', 'paragraphs'],
};

function choice<T extends string>(value: string | undefined, of: readonly T[], option: string): T {
  if (!of.includes(value as T)) throw new Error(`${option} must be one of: ${of.join(', ')}.`);
  return value as T;
}

// "1-12,15" or "all" → paragraph numbers.
export function parseParagraphs(given: string | undefined, count: number): Set<number> {
  if (!given) throw new Error('Say which paragraphs you compared: --paragraphs 1-40, or --paragraphs all.');
  if (given.trim() === 'all') return new Set(Array.from({ length: count }, (_, i) => i + 1));
  const out = new Set<number>();
  for (const part of given.split(',')) {
    const m = /^\s*(\d+)(?:\s*-\s*(\d+))?\s*$/.exec(part);
    const from = Number(m?.[1]);
    const to = Number(m?.[2] ?? from);
    if (!m || from < 1 || to < from || to > count)
      throw new Error(`--paragraphs: "${part.trim()}" is not a range from 1 to ${count}.`);
    for (let i = from; i <= to; i++) out.add(i);
  }
  return out;
}

// For an audit: at least 20% of the paragraphs, never fewer than 10, and all of them in a very short chapter.
export function pickSample(count: number, random = Math.random): number[] {
  const left = Array.from({ length: count }, (_, i) => i + 1);
  const size = Math.min(count, Math.max(10, Math.ceil(count / 5)));
  return Array.from({ length: size }, () => left.splice(Math.floor(random() * left.length), 1)[0]).sort(
    (a, b) => a - b,
  );
}

function parseScores(given: string[] | undefined) {
  if (!given) return undefined;
  return Object.fromEntries(
    given.map((g) => {
      const [name, value] = g.split('=');
      if (!SCORES.includes(name) || !/^[1-5]$/.test(value ?? ''))
        throw new Error(`--score takes <name>=<1 to 5>, with a name from: ${SCORES.join(', ')}.`);
      return [name, Number(value)];
    }),
  );
}

const show = (f: Finding) =>
  [
    `${f.id}  ${f.severity} ${f.category}, ${f.status}${f.paragraph ? `, paragraph ${f.paragraph}` : ''}`,
    f.sourceQuote && `  source: ${f.sourceQuote}`,
    f.arabicBefore && `  before: ${f.arabicBefore}`,
    f.arabicAfter && `  after: ${f.arabicAfter}`,
    f.reason && `  reason: ${f.reason}`,
  ]
    .filter(Boolean)
    .join('\n');
const list = (title: string, all: Finding[]) => (all.length ? `${title}\n${all.map(show).join('\n')}` : '');

function assertChecked(records: Records) {
  const bad = checkProblems(records);
  if (bad.length) throw new Error(`The automatic checks do not pass: ${bad.join(', ')}. Run \`qs check <slug>\`.`);
}

// Without `text`, only the numbers: a whole chapter would not fit in the output of one command.
async function sampleText(db: Db, r: Records, sample: number[], text: boolean) {
  const arabic = toParagraphs(r.chapter.body);
  const rows = (await db.select().from(alignments).where(eq(alignments.work, r.chapter.work)).all()).filter(
    (a) => a.chapter === r.chapter.number && a.chapterHash === r.chapter.bodyHash && a.sourceHash === r.sourceHash,
  );
  const sourceOf = (n: number) => rows.filter((a) => a.arabicParagraphs.includes(n)).flatMap((a) => a.sourceParagraphs);
  if (!text)
    return `Arabic paragraph:source paragraph\n${sample.map((n) => `${n}:${sourceOf(n).join('+') || '-'}`).join(' ')}`;
  return sample
    .map((n) => {
      const source = sourceOf(n);
      return `[${n}]${source.length ? ` source paragraph ${source.join('+')}` : ''}\n${arabic[n - 1]}`;
    })
    .join('\n\n');
}

// The range of the alignment and what sessions decided by hand in it. A wrong range or reason would hide an
// omission, so each stage judges them.
function alignmentText(r: Records, dir: string): string {
  if (!r.aligned || !r.alignment.length) return '';
  const { role, textHash } = r.aligned;
  const used = r.alignment.flatMap((a) => a.sourceParagraphs);
  const range = used.length
    ? `\nThe chapter is aligned with paragraphs ${Math.min(...used)} to ${Math.max(...used)} of the ${role} source. Check that nothing of the chapter lies outside them.`
    : '';
  const judged = r.alignment.filter(isJudged);
  if (!judged.length) return range;
  if (r.alignment.some((a) => a.chapterHash !== r.chapter.bodyHash || a.sourceHash !== textHash))
    return `${range}\nThe alignment is out of date, so its paragraph numbers may be wrong. Align again and judge each decision made by hand:\n${judged.map((a) => `- ${a.reason}`).join('\n')}`;
  const file = join(dir, r.chapter.work, `${role}.txt`);
  const raw = existsSync(file) ? readSource(file) : '';
  const source = hashText(raw) === textHash ? toParagraphs(raw) : undefined;
  const arabic = toParagraphs(r.chapter.body);
  const missing = `(not here: run qs source fetch ${r.chapter.work} --role ${role})`;
  const lines = judged.flatMap((a) => [
    `- ${isGap(a) ? 'No partner' : 'Joined'}: ${a.reason}`,
    ...a.sourceParagraphs.map((n) => `  ${role} ${n}: ${source ? source[n - 1] : missing}`),
    ...a.arabicParagraphs.map((n) => `  arabic ${n}: ${arabic[n - 1]}`),
  ]);
  return `${range}\nDecided by hand in the alignment. Check that each is right; one that hides an omission is a finding:\n${lines.join('\n')}`;
}

type Outcome = string | { out: string; writes: Write[] };

async function start(db: Db, stage: Stage, r: Records, session: string, v: Values): Promise<Outcome> {
  const { chapter } = r;
  const name = `${chapter.work} chapter ${chapter.number}`;
  const count = toParagraphs(chapter.body).length;
  const dir = v.dir ?? SOURCES;
  const instructions = async (sample: number[]) =>
    [
      `${NAMES[stage]} of ${name}. Compare these ${sample.length} of ${count} paragraphs with the original (data/sources/${chapter.work}/original.txt).`,
      `Do not open the earlier findings or records.json. Then run: qs ${stage} sample ${chapter.work} ${chapter.number} --paragraphs ${sample.join(',')}`,
      '',
      `Title: ${chapter.title}`,
      chapter.note === null ? 'No reader note.' : `Reader note, shown before the text: ${chapter.note}`,
      '',
      await sampleText(db, r, sample, stage !== 'verify'),
      alignmentText(r, dir),
    ].join('\n');

  const own = r.reviews.find((x) => x.session === session);
  if (own && own.stage === stage && !own.verdict) {
    if (stage === 'review') return `This session is already reviewing ${name}.`;
    if (own.textHashBefore !== r.contentHash)
      throw new Error(`The text changed since this session started. ${giveUp(stage)}`);
    return own.sampleDoneAt ? `This session has finished the sample of ${name}.` : instructions(own.sample ?? []);
  }
  if (own) throw new Error(`This session already has a ${own.stage} of ${name}. Use a fresh session.`);
  if (r.editors.has(session))
    throw new Error(`This session drafted or changed ${name}, so it cannot ${stage} it. Use a fresh session.`);
  if (stage !== 'review' && r.alignmentEdits.some((e) => e.session === session))
    throw new Error(`This session changed the alignment of ${name}, so it cannot ${stage} it. Use a fresh session.`);
  if (stage !== 'review' && involvedIn(r).has(session))
    throw new Error(`This session answered a finding about ${name}, so it cannot ${stage} it. Use a fresh session.`);
  if (!r.sourceHash)
    throw new Error(
      `The original source has no recorded text. Run \`qs source fetch ${chapter.work}\` first, or \`qs source record\` for a text saved by hand.`,
    );
  const file = join(dir, chapter.work, 'original.txt');
  if (!existsSync(file) || hashText(readSource(file)) !== r.sourceHash)
    throw new Error(
      `${file} is missing or is not the recorded source text. Run \`qs source fetch ${chapter.work}\` first.`,
    );
  if (stage === 'audit' && stateOf(r) !== 'approved')
    throw new Error(`${name} is not approved. Only approved text is audited.`);
  if (stage === 'verify') {
    assertChecked(r);
    if (stateOf(r) === 'approved') throw new Error(`${name} is already approved.`);
    // Says nothing about which findings are open: this session must not know yet.
    if (r.findings.some(blocks))
      throw new Error(`${name} is not ready: another session has to answer the open findings first (\`qs fix\`).`);
  }
  if (!v.model?.trim()) throw new Error('Say which model this session runs: --model <name>.');
  // A verification compares every paragraph: a literal phrase once passed because the sample left it out.
  const all = Array.from({ length: count }, (_, i) => i + 1);
  const sample = stage === 'review' ? null : stage === 'verify' ? all : pickSample(count);
  const added = db.insert(reviews).values({
    id: Bun.randomUUIDv7(),
    work: chapter.work,
    chapter: chapter.number,
    stage,
    session,
    model: v.model.trim(),
    sourceHash: r.sourceHash,
    textHashBefore: r.contentHash,
    startedAt: new Date().toISOString(),
    sample,
  });
  if (sample) return { out: await instructions(sample), writes: [added] };
  const others = r.reviews.filter((x) => x.stage === 'review' && !x.verdict).length;
  const out = [
    `Review of ${name} started: compare all ${count} paragraphs with the original.`,
    others ? `Note: ${others} other session(s) started a review of it and did not finish.` : '',
    list(
      'Still open from earlier sessions:',
      r.findings.filter((f) => f.status === 'open'),
    ),
    alignmentText(r, dir),
  ]
    .filter(Boolean)
    .join('\n');
  return { out, writes: [added] };
}

function sampleDone(db: Db, r: Records, own: Records['reviews'][number], v: Values): Outcome {
  if (own.textHashBefore !== r.contentHash)
    throw new Error(`The text changed since this session started. ${giveUp(own.stage)}`);
  const done = parseParagraphs(v.paragraphs, toParagraphs(r.chapter.body).length);
  const missing = (own.sample ?? []).filter((n) => !done.has(n));
  if (missing.length) throw new Error(`Still to compare from the sample: ${missing.join(', ')}.`);
  const writes = own.sampleDoneAt
    ? []
    : [db.update(reviews).set({ sampleDoneAt: new Date().toISOString() }).where(eq(reviews.id, own.id))];
  const earlier = r.findings.filter((f) => f.review !== own.id);
  const out = [
    'Sample done. Now check every critical and major finding and its fix.',
    list(
      'Critical and major:',
      earlier.filter((f) => f.severity !== 'minor'),
    ) || 'There are no critical or major findings.',
    list(
      'Minor:',
      earlier.filter((f) => f.severity === 'minor'),
    ),
  ]
    .filter(Boolean)
    .join('\n');
  return { out, writes };
}

// A closed finding says what became of it, and a new wording is really in the text.
function assertAnswered(
  r: Records,
  f: Pick<Finding, 'status' | 'arabicBefore' | 'arabicAfter' | 'reason'>,
  isNew: boolean,
) {
  if (f.status === 'rejected' && !f.reason) throw new Error('A rejected finding needs --reason.');
  if (f.status !== 'fixed') return;
  if (!f.arabicAfter && !f.reason)
    throw new Error('A fixed finding needs --after, or --reason if the fix is not in the text (or removed some).');
  const flat = (t: string) => t.replace(/\s+/g, ' ').trim();
  if (isNew && f.arabicAfter && !flat(r.chapter.body).includes(flat(f.arabicAfter)))
    throw new Error('The --after text is not in the chapter. Save the fix with `qs chapter put` first.');
}

function finding(db: Db, r: Records, own: Records['reviews'][number], v: Values): Outcome {
  const read = (key: 'source-quote' | 'before' | 'after' | 'reason') =>
    v[key] === undefined ? undefined : assertReadable(v[key], `--${key}`);
  const old = v.id === undefined ? undefined : r.findings.find((f) => f.id === v.id);
  const hidden = own.stage !== 'review' && !own.sampleDoneAt;
  if (v.id !== undefined && (!old || (hidden && old.review !== own.id)))
    throw new Error(`No finding ${v.id} that this session can change.`);
  // What an audit that never finished left open is settled by the next one.
  const abandoned =
    own.stage === 'audit' &&
    old?.status === 'open' &&
    r.reviews.some((x) => x.id === old.review && x.id !== own.id && x.stage === 'audit' && !x.verdict);
  if (own.stage === 'audit' && old && old.review !== own.id && !abandoned)
    throw new Error('An audit does not change earlier findings. If one was not fixed, add a finding of your own.');
  const count = toParagraphs(r.chapter.body).length;
  const paragraph = v.paragraph === undefined ? undefined : Number(v.paragraph);
  if (paragraph !== undefined && (!Number.isInteger(paragraph) || paragraph < 1 || paragraph > count))
    throw new Error(`--paragraph must be a number from 1 to ${count}.`);
  const status = choice(v.status ?? old?.status ?? 'open', FINDING_STATUSES, '--status');
  // Closing a finding takes its own explanation: what an earlier session wrote does not count.
  const closing = status !== 'open' && (!old || v.status !== undefined);
  const keep = closing ? undefined : old;
  const row = {
    paragraph: paragraph ?? old?.paragraph ?? null,
    category: choice(v.category ?? old?.category, CATEGORIES, '--category'),
    severity: choice(v.severity ?? old?.severity, SEVERITIES, '--severity'),
    status,
    sourceQuote: read('source-quote') ?? old?.sourceQuote ?? null,
    arabicBefore: read('before') ?? old?.arabicBefore ?? null,
    arabicAfter: read('after') ?? keep?.arabicAfter ?? null,
    reason: read('reason') ?? keep?.reason ?? null,
  };
  if (
    own.stage !== 'review' &&
    old &&
    old.review !== own.id &&
    !abandoned &&
    (row.status !== 'open' || row.severity !== old.severity)
  )
    throw new Error(
      'Only a review, or `qs fix`, closes a finding of an earlier session. This session can only reopen a finding (--status open).',
    );
  // A critical or major problem found by a verification or an audit sends the chapter back, so its finder cannot settle it.
  // Only a mistaken finding can be withdrawn, by rejecting it.
  if (own.stage !== 'review' && (!old || old.review === own.id || abandoned)) {
    if (row.severity !== 'minor' && row.status === 'fixed')
      throw new Error(
        'Only another session can mark a critical or major finding as fixed. Finish with --verdict failed, or reject the finding with a reason if it was a mistake.',
      );
    if (old && old.severity !== 'minor' && row.severity === 'minor')
      throw new Error(
        'A critical or major finding cannot be lowered to minor here. If it was a mistake, reject it with a reason.',
      );
  }
  assertAnswered(r, row, closing || v.after !== undefined);
  if (old) {
    return {
      out: `Changed finding ${old.id} (${row.severity}, ${row.status}).`,
      writes: [db.update(findings).set(row).where(eq(findings.id, old.id))],
    };
  }
  const id = Bun.randomUUIDv7();
  return {
    out: `Added finding ${id} (${row.severity}, ${row.status}).`,
    writes: [db.insert(findings).values({ id, review: own.id, ...row })],
  };
}

function finish(db: Db, r: Records, own: Records['reviews'][number], v: Values): Outcome {
  const verdict = choice(v.verdict, VERDICTS, '--verdict');
  const scores = parseScores(v.score);
  const count = toParagraphs(r.chapter.body).length;
  const changed = own.textHashBefore !== r.contentHash;
  const open = r.findings.filter((f) => f.status === 'open');
  const unseen = r.alignmentEdits.some(
    (e) => e.at > own.startedAt && (own.stage !== 'review' || e.session !== own.session),
  );
  if (own.stage === 'audit') {
    if (changed || unseen || own.sourceHash !== r.sourceHash)
      throw new Error(`The text, source or alignment changed since this audit started. ${giveUp(own.stage)}`);
    if (!own.sampleDoneAt) throw new Error('Compare the sample first, then run `qs audit sample`.');
  }
  let coverage: number;
  if (own.stage === 'review') {
    const done = v.paragraphs === undefined && verdict === 'failed' ? 0 : parseParagraphs(v.paragraphs, count).size;
    coverage = count ? done / count : 0;
  } else {
    if (v.paragraphs !== undefined) throw new Error(`The paragraphs are reported with \`qs ${own.stage} sample\`.`);
    coverage = own.sampleDoneAt && count ? Math.min(1, (own.sample ?? []).length / count) : 0;
  }

  if (verdict === 'passed') {
    if (own.sourceHash !== r.sourceHash)
      throw new Error(`The source changed since this session started. ${giveUp(own.stage)}`);
    if (unseen)
      throw new Error(
        `The alignment changed after this session started, so the change was not shown to it. ${giveUp(own.stage)} A fresh session takes over.`,
      );
    if (own.stage === 'review') {
      if (coverage < 1)
        throw new Error(`A review covers every paragraph: ${Math.round(coverage * count)} of ${count} were compared.`);
      const other = r.edits.find((e) => e.id > own.id && e.session !== own.session);
      if (other)
        throw new Error(
          `Session ${other.session} changed the chapter during this review. Finish with --verdict failed; a fresh session reviews it.`,
        );
      if (open.length) throw new Error(list('Fix each open finding, or reject it with a reason:', open));
    } else {
      if (!own.sampleDoneAt) throw new Error('Compare the sample first, then report it with the `sample` action.');
      if (changed) throw new Error(`The text changed since this session started. ${giveUp(own.stage)}`);
      if (open.some(blocks)) throw new Error(list('These findings are open:', open.filter(blocks)));
    }
    assertChecked(r);
  } else if (own.stage === 'audit' && !open.some((f) => blocks(f) && f.review === own.id)) {
    throw new Error(
      'A failed audit reopens the whole batch, so it needs a critical or major finding of its own: add it with `qs audit finding`.',
    );
  } else if (own.stage === 'verify' && !changed && !unseen && own.sourceHash === r.sourceHash && !open.some(blocks)) {
    throw new Error('A failed verification needs a critical or major finding: add it with `qs verify finding`.');
  }
  const done = {
    verdict,
    scores: scores ?? null,
    coverage,
    textHashAfter: r.contentHash,
    finishedAt: new Date().toISOString(),
  };
  // The records as they will be, to tell the state before writing.
  const ended = { ...own, ...done };
  const after: Records = {
    ...r,
    reviews: r.reviews.map((x) => (x.id === own.id ? ended : x)),
    failedAudits: own.stage === 'audit' && verdict === 'failed' ? [...r.failedAudits, ended] : r.failedAudits,
  };
  const state = stateOf(after);
  // For example, another verification failed and the chapter was reviewed again in the meantime.
  if (own.stage === 'verify' && verdict === 'passed' && state !== 'approved')
    throw new Error(
      'Another verification or audit failed after this one started, so this one no longer counts. Leave it unfinished and use a fresh session.',
    );
  const batch = own.stage === 'audit' && verdict === 'failed' ? ' Every work of its batch is reopened.' : '';
  const writes: Write[] = [db.update(reviews).set(done).where(eq(reviews.id, own.id))];
  return {
    out: `${NAMES[own.stage]} ${verdict}. ${r.chapter.work} chapter ${r.chapter.number} is now: ${state}.${batch}`,
    writes,
  };
}

async function run(stage: Stage, argv: string[]): Promise<string> {
  const { values, positionals } = parse(argv);
  const [action = '', slug, n] = positionals;
  const actions = stage === 'review' ? ['start', 'finding', 'finish'] : ['start', 'sample', 'finding', 'finish'];
  const number = Number(n);
  if (!actions.includes(action) || !Number.isInteger(number) || number < 1)
    throw new Error(`Use: qs ${stage} ${actions.join('|')} <slug> <chapter>`);
  const extra = Object.keys(values).filter((k) => !['data', 'session', ...ALLOWED[action]].includes(k));
  if (extra.length) throw new Error(`\`${stage} ${action}\` does not take --${extra.join(', --')}.`);
  const session = requireSession(values.session);
  return withDb(values.data, async (db) => {
    const work = (await requireWork(db, slug)).slug;
    const all = [...((await loadRecords(db, work)).get(work)?.values() ?? [])];
    const r = all.find((x) => x.chapter.number === number);
    if (!r) throw new Error(`${work} has no chapter ${number}.`);
    const own = r.reviews.find((x) => x.session === session && x.stage === stage && !x.verdict);
    const act = async (): Promise<Outcome> => {
      if (action === 'start') return start(db, stage, r, session, values);
      if (!own) throw new Error(`This session has no open ${stage} here. Run \`qs ${stage} start\` first.`);
      if (action === 'sample') return sampleDone(db, r, own, values);
      if (action === 'finding') return finding(db, r, own, values);
      return finish(db, r, own, values);
    };
    const result = await act();
    if (typeof result === 'string') return result;
    await write(db, result.writes);
    if (action === 'finish' && (await publishedWorks(db)).has(work)) await endClear(db, work);
    return result.out;
  });
}

// qs fix <slug> <n>: the open findings of a chapter, and the answer of the session that corrects the text. A new
// verification, by a session that had no part in either, then judges the answer.
export async function fix(argv: string[]): Promise<string> {
  const { values: v, positionals } = parse(argv);
  const [slug, n] = positionals;
  const extra = Object.keys(v).filter((k) => !['data', 'session', 'id', 'status', 'after', 'reason'].includes(k));
  if (positionals.length !== 2 || !/^[1-9]\d*$/.test(n) || extra.length)
    throw new Error('Use: qs fix <slug> <chapter> [--id <finding> --after <new wording> | --status rejected --reason]');
  return withDb(v.data, async (db) => {
    const work = (await requireWork(db, slug)).slug;
    const r = (await loadRecords(db, work)).get(work)?.get(Number(n));
    if (!r) throw new Error(`${work} has no chapter ${n}.`);
    const session = requireSession(v.session);
    // An answer would end the approval that rests on such a session, and show it what it must not see yet.
    if (r.reviews.some((x) => x.stage !== 'review' && x.session === session))
      throw new Error('This session checks or checked the chapter, so another one has to answer its findings.');
    const open = r.findings.filter((f) => f.status === 'open');
    if (v.id === undefined) return list('Open findings:', open) || 'No finding is open.';
    const old = open.find((f) => f.id === v.id);
    if (!old) throw new Error(`No open finding ${v.id} in ${work} chapter ${n}.`);
    const status = choice(v.status ?? 'fixed', ['fixed', 'rejected'] as const, '--status');
    const answer = {
      status,
      arabicAfter: v.after === undefined ? null : assertReadable(v.after, '--after'),
      reason: v.reason === undefined ? null : assertReadable(v.reason, '--reason'),
    };
    assertAnswered(r, { ...old, ...answer }, true);
    // The remark stays beside the answer: the next verification reads both.
    const reason = [old.reason, answer.reason && `Answer: ${answer.reason}`].filter(Boolean).join('\n') || null;
    await write(db, [
      db
        .update(findings)
        .set({ ...answer, reason, settledBy: [...new Set([...(old.settledBy ?? []), session])] })
        .where(eq(findings.id, old.id)),
    ]);
    const left = open.filter((f) => f.id !== old.id && blocks(f)).length;
    return `Finding ${old.id} is ${status}. ${left ? `${left} critical or major findings are still open.` : 'No critical or major finding is open.'}`;
  });
}

export const review = (argv: string[]) => run('review', argv);
export const verify = (argv: string[]) => run('verify', argv);
export const auditStage = (argv: string[]) => run('audit', argv);
