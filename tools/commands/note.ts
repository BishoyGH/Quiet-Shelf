// qs note list|add
import { parseArgs } from 'node:util';
import { NOTE_KINDS, notes, noteWorks } from '../../src/db/schema';
import { assertReadable, dbOption, readUtf8, requireWork, withDb } from './shared';

const text = { type: 'string' } as const;

export function note(argv: string[]): string {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: { ...dbOption, kind: text, heading: text, text, file: text, work: { type: 'string', multiple: true } },
  });
  const [action, slug] = positionals;

  const kind = NOTE_KINDS.find((k) => k === values.kind);
  if (values.kind !== undefined && !kind) throw new Error(`--kind must be one of: ${NOTE_KINDS.join(', ')}`);

  return withDb(values.db, (db) => {
    if (action === 'list') {
      if (slug) requireWork(db, slug);
      const links = db.select().from(noteWorks).all();
      const linked = new Set(links.map((l) => l.note));
      const own = new Set(links.filter((l) => l.work === slug).map((l) => l.note));
      // The work's notes and the ones that apply everywhere. A verifier lists only `--kind style`: reports tell what
      // the review found.
      const found = db
        .select()
        .from(notes)
        .all()
        .filter((n) => (own.has(n.id) || !linked.has(n.id)) && (!kind || n.kind === kind))
        .sort((a, b) => (a.id < b.id ? -1 : 1));
      return JSON.stringify(found, null, 2);
    }
    if (action === 'add') {
      if (!kind) throw new Error(`--kind must be one of: ${NOTE_KINDS.join(', ')}`);
      if ((values.text === undefined) === (values.file === undefined))
        throw new Error('Give the note with --text or with --file.');
      const body =
        values.text === undefined ? assertReadable(readUtf8(values.file), 'text') : assertReadable(values.text, 'text');
      const works = [...new Set(values.work ?? [])];
      for (const w of works) requireWork(db, w);
      const id = Bun.randomUUIDv7();
      const heading = values.heading === undefined ? null : assertReadable(values.heading, 'heading');
      db.$client.transaction(() => {
        db.insert(notes).values({ id, kind, origin: 'qs', heading, text: body }).run();
        for (const work of works) db.insert(noteWorks).values({ note: id, work }).run();
      })();
      return `Added ${kind} note.`;
    }
    throw new Error('Use: qs note list|add');
  });
}
