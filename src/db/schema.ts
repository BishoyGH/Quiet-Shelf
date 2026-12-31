// The shape and rules of the catalogue in data/, as tables of the database in memory (client.ts).
// After a change here, run `bun run schema` and commit schema.sql.
import { type SQL, sql } from 'drizzle-orm';
import {
  type AnySQLiteColumn,
  check,
  foreignKey,
  index,
  integer,
  primaryKey,
  real,
  sqliteTable,
  text,
  unique,
} from 'drizzle-orm/sqlite-core';
import { WORK_KINDS } from '../data/site';

export const SOURCE_ROLES = ['original', 'relay'] as const;
export const REVIEW_STAGES = ['review', 'verify', 'audit'] as const;
export const VERDICTS = ['passed', 'failed'] as const;
export const SEVERITIES = ['critical', 'major', 'minor'] as const;
export const FINDING_STATUSES = ['open', 'fixed', 'rejected'] as const;
export const CATEGORIES = [
  'omission',
  'addition',
  'meaning',
  'name',
  'register',
  'dialect',
  'grammar',
  'readability',
  'bug',
] as const;
export const NOTE_KINDS = ['report', 'open-point', 'style'] as const;
// A collection counts as a novel.
export const TARGET_FORMS = ['story', 'novel', 'book'] as const;
export const CHECK_RESULTS = ['pass', 'warn', 'fail'] as const;

// CHECK constraints: a text `enum` only narrows the TypeScript type, SQLite would take anything.
const oneOf = (col: AnySQLiteColumn, values: readonly string[]): SQL =>
  sql`${col} in (${sql.raw(values.map((v) => `'${v}'`).join(', '))})`;
const isHash = (col: AnySQLiteColumn): SQL => sql`length(${col}) = 64 and ${col} not glob '*[^0-9a-f]*'`;
const id = () => text('id').notNull().primaryKey();

export const authors = sqliteTable('authors', {
  name: text('name').notNull().primaryKey(),
});

export const works = sqliteTable(
  'works',
  {
    slug: text('slug').notNull().primaryKey(),
    kind: text('kind', { enum: WORK_KINDS }).notNull(),
    title: text('title').notNull(),
    original: text('original').notNull(),
    byline: text('byline').notNull(), // the credit as shown; each credited person is in work_authors
    bylineOriginal: text('byline_original').notNull(),
    year: text('year').notNull(),
    blurb: text('blurb').notNull(),
    color: text('color').notNull(),
    addedAt: text('added_at').notNull(),
    position: integer('position').notNull().default(0), // catalogue order
    batch: text('batch'), // B01 to B27 (P6 in TASKS.md)
    priority: integer('priority').unique(), // place in the queue (data/queue.json); null: not in it
    translatingSince: text('translating_since'), // a claim, shared by the worktrees (tools/store/claims.ts); not in data/
    clearedReason: text('cleared_reason'), // why its text was removed on purpose (`qs clear`); null again once it is published
  },
  (t) => [check('works_kind', oneOf(t.kind, WORK_KINDS)), check('works_batch', sql`${t.batch} glob 'B[0-9][0-9]'`)],
);

const workRef = () =>
  text('work')
    .notNull()
    .references(() => works.slug);

export const workAuthors = sqliteTable(
  'work_authors',
  {
    work: workRef(),
    author: text('author')
      .notNull()
      .references(() => authors.name),
    position: integer('position').notNull(),
  },
  (t) => [primaryKey({ columns: [t.work, t.author] }), unique().on(t.work, t.position)],
);

export const genres = sqliteTable('genres', {
  name: text('name').notNull().primaryKey(),
  position: integer('position').notNull().unique(),
});

// Works that could be translated one day (`qs candidate`). They are not in the library: `qs work add` with the same
// slug takes a work out of this list.
export const candidates = sqliteTable(
  'candidates',
  {
    slug: text('slug').notNull().primaryKey(),
    title: text('title').notNull(), // a first Arabic title, settled when the work is added
    original: text('original').notNull(),
    byline: text('byline').notNull(),
    bylineOriginal: text('byline_original').notNull(),
    year: text('year').notNull(),
    kind: text('kind', { enum: WORK_KINDS }).notNull(),
    genre: text('genre')
      .notNull()
      .references(() => genres.name),
    blurb: text('blurb').notNull(),
    words: integer('words').notNull(), // of the original
    language: text('language').notNull(),
    url: text('url').notNull(), // of the original; it can be a book that holds several works
    rights: text('rights').notNull(),
  },
  (t) => [check('candidates_kind', oneOf(t.kind, WORK_KINDS)), check('candidates_words', sql`${t.words} > 0`)],
);

// How many works the library should have of each form and first genre (`qs candidate target`).
export const targets = sqliteTable(
  'targets',
  {
    form: text('form', { enum: TARGET_FORMS }).notNull(),
    genre: text('genre')
      .notNull()
      .references(() => genres.name),
    works: integer('works').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.form, t.genre] }),
    check('targets_form', oneOf(t.form, TARGET_FORMS)),
    check('targets_works', sql`${t.works} > 0`),
  ],
);

export const workGenres = sqliteTable(
  'work_genres',
  {
    work: workRef(),
    genre: text('genre')
      .notNull()
      .references(() => genres.name),
    position: integer('position').notNull(),
  },
  (t) => [primaryKey({ columns: [t.work, t.genre] }), unique().on(t.work, t.position)],
);

export const shelves = sqliteTable('shelves', {
  slug: text('slug').notNull().primaryKey(),
  position: integer('position').notNull().unique(),
  title: text('title').notNull(),
  blurb: text('blurb').notNull(),
  color: text('color').notNull(),
  match: text('match', { mode: 'json' }).$type<{ authors?: string[]; genres?: string[]; slugs?: string[] }>().notNull(),
});

// A story is a work with one chapter.
export const chapters = sqliteTable(
  'chapters',
  {
    work: workRef(),
    number: integer('number').notNull(), // NN in chapter-NN and in the page address
    position: integer('position').notNull(), // reading order
    title: text('title').notNull(),
    note: text('note'),
    body: text('body').notNull(),
    bodyHash: text('body_hash').notNull(),
    draftSession: text('draft_session'),
    // The content hash that was recorded last, when the file was edited after it ('' if it was never recorded).
    // null: the file is as it was saved. `qs save` records an edit.
    editedSince: text('edited_since'),
  },
  (t) => [
    primaryKey({ columns: [t.work, t.number] }),
    unique().on(t.work, t.position),
    check('chapters_number', sql`${t.number} > 0`),
    check('chapters_body_hash', isHash(t.bodyHash)),
  ],
);

// What stays of a chapter whose text was removed, for its next translation. A chapter with an outline and no row in
// `chapters` still has to be translated, and its work is not published without it.
export type Mark = { after: number | null; text: string }; // Markdown that follows this source paragraph; of a footnote only its mark, [^1]
export type Skip = { paragraph: number; reason: string }; // a source paragraph that is not part of the work
export const chapterOutlines = sqliteTable(
  'chapter_outlines',
  {
    work: workRef(),
    number: integer('number').notNull(),
    position: integer('position').notNull(),
    title: text('title').notNull(),
    note: text('note'), // in English: what the reader may need a note about; never the wording of the old note
    sourceFrom: integer('source_from').notNull(), // paragraphs of the original, as `qs source show` numbers them
    sourceTo: integer('source_to').notNull(),
    sourceHash: text('source_hash').notNull(), // of the text that these numbers belong to
    marks: text('marks', { mode: 'json' }).$type<Mark[]>().notNull(), // headings, breaks between scenes and footnotes
    skips: text('skips', { mode: 'json' }).$type<Skip[]>().notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.work, t.number] }),
    unique().on(t.work, t.position),
    check('chapter_outlines_source_hash', isHash(t.sourceHash)),
    check('chapter_outlines_range', sql`${t.sourceFrom} > 0 and ${t.sourceTo} >= ${t.sourceFrom}`),
  ],
);

export const glossary = sqliteTable(
  'glossary',
  {
    id: id(),
    english: text('english').notNull(),
    originalForm: text('original_form'),
    arabic: text('arabic').notNull(),
    notes: text('notes'),
    work: text('work').references(() => works.slug), // null: applies everywhere
  },
  (t) => [index('glossary_english').on(t.english)],
);

export const sources = sqliteTable(
  'sources',
  {
    id: id(),
    work: workRef(),
    role: text('role', { enum: SOURCE_ROLES }).notNull(),
    language: text('language').notNull(),
    url: text('url').notNull(),
    edition: text('edition'),
    rights: text('rights'),
    textHash: text('text_hash'), // null until the text has been fetched
  },
  (t) => [
    unique().on(t.work, t.role),
    check('sources_role', oneOf(t.role, SOURCE_ROLES)),
    check('sources_text_hash', isHash(t.textHash)),
  ],
);

// Records about one chapter share these columns and this foreign key.
const chapterColumns = () => ({ work: text('work').notNull(), chapter: integer('chapter').notNull() });
const toChapter = (t: { work: AnySQLiteColumn; chapter: AnySQLiteColumn }) =>
  foreignKey({ columns: [t.work, t.chapter], foreignColumns: [chapters.work, chapters.number] });

// Every change to a chapter's text, title or note: a session that made one cannot review or verify it.
export const chapterEdits = sqliteTable(
  'chapter_edits',
  { id: id(), ...chapterColumns(), session: text('session').notNull() },
  (t) => [toChapter(t)],
);

export const alignments = sqliteTable(
  'alignments',
  {
    id: id(),
    ...chapterColumns(),
    sourceId: text('source_id')
      .notNull()
      .references(() => sources.id),
    chapterHash: text('chapter_hash').notNull(),
    sourceHash: text('source_hash').notNull(),
    arabicParagraphs: text('arabic_paragraphs', { mode: 'json' }).$type<number[]>().notNull(),
    sourceParagraphs: text('source_paragraphs', { mode: 'json' }).$type<number[]>().notNull(),
    reason: text('reason'), // why a paragraph has no partner, or that it was joined to one by hand
  },
  (t) => [
    index('alignments_chapter').on(t.work, t.chapter),
    toChapter(t),
    check('alignments_chapter_hash', isHash(t.chapterHash)),
    check('alignments_source_hash', isHash(t.sourceHash)),
    // A paragraph with no match on the other side needs a written reason.
    check(
      'alignments_gap_reason',
      sql`(json_array_length(${t.arabicParagraphs}) > 0 and json_array_length(${t.sourceParagraphs}) > 0) or length(trim(coalesce(${t.reason}, ''))) > 0`,
    ),
  ],
);

// Every change to a chapter's alignment (a new range, a gap explained or joined by hand). The sessions that
// judged the chapter before it did not see it, and the session that made it cannot verify the chapter.
export const alignmentEdits = sqliteTable(
  'alignment_edits',
  {
    id: id(),
    ...chapterColumns(),
    sourceId: text('source_id')
      .notNull()
      .references(() => sources.id),
    session: text('session').notNull(),
    at: text('at').notNull(),
  },
  (t) => [toChapter(t)],
);

export const checks = sqliteTable(
  'checks',
  {
    ...chapterColumns(),
    chapterHash: text('chapter_hash').notNull(),
    name: text('name').notNull(),
    version: integer('version').notNull(),
    result: text('result', { enum: CHECK_RESULTS }).notNull(),
    details: text('details'),
  },
  (t) => [
    primaryKey({ columns: [t.work, t.chapter, t.chapterHash, t.name, t.version] }),
    toChapter(t),
    check('checks_result', oneOf(t.result, CHECK_RESULTS)),
    check('checks_chapter_hash', isHash(t.chapterHash)),
  ],
);

export const reviews = sqliteTable(
  'reviews',
  {
    id: id(),
    ...chapterColumns(),
    stage: text('stage', { enum: REVIEW_STAGES }).notNull(),
    session: text('session').notNull(),
    model: text('model').notNull(),
    sourceHash: text('source_hash').notNull(),
    // Of the title, the reader note and the body together (contentHash in tools/review/state.ts).
    textHashBefore: text('text_hash_before').notNull(),
    textHashAfter: text('text_hash_after'), // null until the session finishes
    coverage: real('coverage'),
    scores: text('scores', { mode: 'json' }).$type<Record<string, number>>(),
    verdict: text('verdict', { enum: VERDICTS }),
    startedAt: text('started_at').notNull(),
    finishedAt: text('finished_at'),
    sample: text('sample', { mode: 'json' }).$type<number[]>(), // verify: the paragraphs the tool picked
    sampleDoneAt: text('sample_done_at'), // null: the earlier findings are still hidden from this session
  },
  (t) => [
    toChapter(t),
    check('reviews_stage', oneOf(t.stage, REVIEW_STAGES)),
    check('reviews_verdict', oneOf(t.verdict, VERDICTS)),
    check('reviews_coverage', sql`${t.coverage} between 0 and 1`),
    check('reviews_source_hash', isHash(t.sourceHash)),
    check('reviews_text_hash_before', isHash(t.textHashBefore)),
    check('reviews_text_hash_after', isHash(t.textHashAfter)),
  ],
);

// The owner's own approval, in place of the verification. Like it, it counts
// only for exactly this text and this source, and only while the automatic checks pass.
export const ownerApprovals = sqliteTable(
  'owner_approvals',
  {
    id: id(),
    ...chapterColumns(),
    session: text('session').notNull(), // that recorded it
    sourceHash: text('source_hash').notNull(),
    textHash: text('text_hash').notNull(), // contentHash in tools/review/state.ts
    reason: text('reason').notNull(), // what the owner read and decided
    at: text('at').notNull(),
  },
  (t) => [
    toChapter(t),
    check('owner_approvals_source_hash', isHash(t.sourceHash)),
    check('owner_approvals_text_hash', isHash(t.textHash)),
    check('owner_approvals_reason', sql`length(trim(${t.reason})) > 0`),
  ],
);

// A correction of an approved text: only its changed paragraphs were compared with the original (`qs correction`).
export const corrections = sqliteTable(
  'corrections',
  {
    id: id(),
    ...chapterColumns(),
    session: text('session').notNull(), // that made it
    sourceHash: text('source_hash').notNull(),
    textHashBefore: text('text_hash_before').notNull(), // contentHash of the approved text
    textHashAfter: text('text_hash_after').notNull(),
    paragraphs: text('paragraphs', { mode: 'json' }).$type<number[]>().notNull(),
    remarks: text('remarks', { mode: 'json' }).$type<string[]>().notNull(),
    verdict: text('verdict', { enum: VERDICTS }).notNull(),
    at: text('at').notNull(),
  },
  (t) => [
    toChapter(t),
    check('corrections_verdict', oneOf(t.verdict, VERDICTS)),
    check('corrections_source_hash', isHash(t.sourceHash)),
    check('corrections_text_hash_before', isHash(t.textHashBefore)),
    check('corrections_text_hash_after', isHash(t.textHashAfter)),
  ],
);

export const findings = sqliteTable(
  'findings',
  {
    id: id(),
    review: text('review')
      .notNull()
      .references(() => reviews.id),
    paragraph: integer('paragraph'), // null: about the chapter or work as a whole
    sourceQuote: text('source_quote'),
    arabicBefore: text('arabic_before'),
    arabicAfter: text('arabic_after'),
    category: text('category', { enum: CATEGORIES }).notNull(),
    severity: text('severity', { enum: SEVERITIES }).notNull(),
    status: text('status', { enum: FINDING_STATUSES }).notNull(),
    reason: text('reason'),
    // The sessions that answered it with `qs fix`, also before it was reopened: none of them can check the chapter.
    settledBy: text('settled_by', { mode: 'json' }).$type<string[]>(),
  },
  (t) => [
    check('findings_category', oneOf(t.category, CATEGORIES)),
    check('findings_severity', oneOf(t.severity, SEVERITIES)),
    check('findings_status', oneOf(t.status, FINDING_STATUSES)),
    check('findings_rejected_reason', sql`${t.status} <> 'rejected' or length(trim(coalesce(${t.reason}, ''))) > 0`),
  ],
);

export const bibleQuotes = sqliteTable(
  'bible_quotes',
  {
    id: id(),
    ...chapterColumns(),
    reference: text('reference').notNull(),
    text: text('text').notNull(),
  },
  (t) => [toChapter(t)],
);

export const allowlist = sqliteTable(
  'allowlist',
  {
    id: id(),
    work: text('work').references(() => works.slug), // null: applies everywhere
    chapter: integer('chapter'),
    check: text('check_name').notNull(),
    value: text('value').notNull(),
    reason: text('reason').notNull(),
  },
  (t) => [check('allowlist_reason', sql`length(trim(${t.reason})) > 0`)],
);

// Free text carried over from Markdown: old revision reports, their open points, and the
// glossary's prose decisions. None of it approves anything.
export const notes = sqliteTable(
  'notes',
  {
    id: id(),
    kind: text('kind', { enum: NOTE_KINDS }).notNull(),
    origin: text('origin').notNull(), // the file it came from, or 'qs'
    heading: text('heading'),
    text: text('text').notNull(),
  },
  (t) => [check('notes_kind', oneOf(t.kind, NOTE_KINDS))],
);

// A note with no row here applies everywhere.
export const noteWorks = sqliteTable(
  'note_works',
  {
    note: text('note')
      .notNull()
      .references(() => notes.id),
    work: workRef(),
  },
  (t) => [primaryKey({ columns: [t.note, t.work] })],
);
