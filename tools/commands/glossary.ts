// qs glossary find|add
import { parseArgs } from 'node:util';
import { glossary as table } from '../../src/db/schema';
import { assertArabic, assertReadable, dbOption, requireWork, withDb } from './shared';

const text = { type: 'string' } as const;

export function glossary(argv: string[]): string {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: { ...dbOption, english: text, arabic: text, 'original-form': text, notes: text, work: text },
  });
  const [action, term] = positionals;

  return withDb(values.db, (db) => {
    if (action === 'find') {
      if (!term) throw new Error('Use: qs glossary find <text> [--work <slug>]');
      const needle = term.toLowerCase();
      // With --work: that work's entries and the ones that apply everywhere.
      const found = db
        .select()
        .from(table)
        .all()
        .filter((r) => !values.work || r.work === null || r.work === values.work)
        .filter((r) => [r.english, r.originalForm, r.arabic].some((v) => v?.toLowerCase().includes(needle)));
      return JSON.stringify(found, null, 2);
    }
    if (action === 'add') {
      const { english, arabic, notes, work } = values;
      if (!english || !arabic) throw new Error('Use: qs glossary add --english <term> --arabic <term>');
      if (work) requireWork(db, work);
      const row = {
        id: Bun.randomUUIDv7(),
        english: assertReadable(english, 'English term'),
        arabic: assertArabic(arabic, 'Arabic term'),
        originalForm: values['original-form'] && assertReadable(values['original-form'], 'original form'),
        notes: notes && assertReadable(notes, 'notes'),
        work,
      };
      db.$client.transaction(() => db.insert(table).values(row).run())();
      return `Added ${english}.`;
    }
    throw new Error('Use: qs glossary find|add');
  });
}
