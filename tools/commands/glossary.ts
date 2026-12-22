// qs glossary find|add|set
import { parseArgs } from 'node:util';
import { eq } from 'drizzle-orm';
import { glossary as table } from '../../src/db/schema';
import { assertArabic, assertReadable, clearChecks, dbOption, requireWork, withDb } from './shared';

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
    if (action === 'set') {
      const { english, arabic, notes, work } = values;
      const form = values['original-form'];
      if (work) requireWork(db, work);
      // An empty --notes, --original-form or --work removes it; without a work the entry applies everywhere.
      const change = {
        ...(english !== undefined && { english: assertReadable(english, 'English term') }),
        ...(arabic !== undefined && { arabic: assertArabic(arabic, 'Arabic term') }),
        ...(form !== undefined && { originalForm: form ? assertReadable(form, 'original form') : null }),
        ...(notes !== undefined && { notes: notes ? assertReadable(notes, 'notes') : null }),
        ...(work !== undefined && { work: work || null }),
      };
      if (!Object.keys(change).length)
        throw new Error('Use: qs glossary set <id> with --english, --arabic, --original-form, --notes or --work');
      return db.$client
        .transaction(() => {
          const old = db
            .select()
            .from(table)
            .where(eq(table.id, term ?? ''))
            .get();
          if (!old) throw new Error('No entry with that ID. `qs glossary find` shows the IDs.');
          const now = { ...old, ...change };
          if (!now.english.trim() || !now.arabic.trim()) throw new Error('An entry needs both terms.');
          db.update(table).set(change).where(eq(table.id, old.id)).run();
          // The results of the glossary check looked at the old entry.
          for (const w of old.work && now.work ? new Set([old.work, now.work]) : [undefined])
            clearChecks(db, w, undefined, 'glossary');
          return `Changed ${now.english}.`;
        })
        .immediate();
    }
    throw new Error('Use: qs glossary find|add|set');
  });
}
