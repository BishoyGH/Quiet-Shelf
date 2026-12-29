// qs queue [add|remove|start|stop]: the order in which works are translated
import { parseArgs } from 'node:util';
import { eq, inArray, sql } from 'drizzle-orm';
import { type Db, guard, write } from '../../src/db/client';
import { sources, works } from '../../src/db/schema';
import { dbOption, requireWork, withDb } from './shared';
import { approvedWorks, statusOf, table } from './status';

type Work = typeof works.$inferSelect;

const queued = async (db: Db) =>
  (await db.select().from(works).all())
    .filter((w) => w.priority !== null)
    .sort((a, b) => (a.priority as number) - (b.priority as number));

// The places as they are, to tell whether another session changed them.
const places = sql`(select coalesce(group_concat(slug || ':' || priority, ','), '') from (select slug, priority from works where priority is not null order by priority))`;

// Places are 1, 2, 3… without holes. They are unique, so all are emptied first.
function save(db: Db, before: Work[], order: string[]) {
  const seen = before.map((w) => `${w.slug}:${w.priority}`).join(',');
  return write(db, [
    guard(db, sql`${places} = ${seen}`),
    db.update(works).set({ priority: null }),
    ...order.map((slug, i) =>
      db
        .update(works)
        .set({ priority: i + 1 })
        .where(eq(works.slug, slug)),
    ),
  ]);
}

// Only the start of the work is stored: the rest follows from its chapters, so it cannot be out of date.
export function placeOf(status: { work: Work; chapters: unknown[]; missing: number }, published: boolean): string {
  if (published) return 'published';
  if (!status.missing && status.chapters.length) return 'ready to read';
  return status.work.translatingSince || status.chapters.length ? 'being translated' : 'waiting';
}

export async function queue(argv: string[]): Promise<string> {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: { ...dbOption, at: { type: 'string' } },
  });
  const [action, ...slugs] = positionals;
  const use =
    'Use: qs queue, qs queue add <slug>... [--at N], qs queue remove <slug>..., or qs queue start|stop <slug>';
  if (action && (!['add', 'remove', 'start', 'stop'].includes(action) || !slugs.length)) throw new Error(use);
  if (values.at !== undefined && (action !== 'add' || !/^[1-9]\d*$/.test(values.at))) throw new Error(use);
  const run = async (db: Db): Promise<string> => {
    const before = await queued(db);
    const order = before.map((w) => w.slug);
    if (!action) {
      const all = await statusOf(db, await db.select().from(works).all());
      const published = new Set(approvedWorks(all).map((w) => w.work.slug));
      const originals = await db.select().from(sources).where(eq(sources.role, 'original')).all();
      const rows = order.map((slug, i) => {
        const status = all.find((w) => w.work.slug === slug) as (typeof all)[number];
        return [
          i + 1,
          slug,
          placeOf(status, published.has(slug)),
          status.missing + status.chapters.length,
          originals.find((x) => x.work === slug)?.language ?? '?',
          status.work.title,
        ];
      });
      const left = all.filter((w) => w.missing && w.work.priority === null).length;
      return [
        rows.length ? table(['place', 'work', 'state', 'chapters', 'language', 'title'], rows) : 'The queue is empty.',
        ...(left ? [`${left} more works have chapters to translate and no place in the queue.`] : []),
      ].join('\n');
    }
    const chosen = await Promise.all([...new Set(slugs)].map((slug) => requireWork(db, slug)));
    const names = chosen.map((w) => w.slug);
    if (action === 'start' || action === 'stop') {
      const start = action === 'start';
      const taken = start ? chosen.filter((w) => w.translatingSince) : [];
      if (taken.length)
        throw new Error(
          `Already started: ${taken.map((w) => `${w.slug} (${w.translatingSince})`).join(', ')}. ` +
            'Another session may have it; if not, `qs queue stop <slug>` first.',
        );
      const at = start ? new Date().toISOString() : null;
      const free = sql`not exists (select 1 from works where ${inArray(works.slug, names)} and translating_since is not null)`;
      await write(db, [
        ...(start ? [guard(db, free)] : []),
        ...names.map((slug) => db.update(works).set({ translatingSince: at }).where(eq(works.slug, slug))),
      ]);
      return `${action === 'start' ? 'Started' : 'Stopped'}: ${names.join(', ')}.`;
    }
    const rest = order.filter((slug) => !names.includes(slug));
    if (action === 'add') rest.splice(values.at === undefined ? rest.length : Number(values.at) - 1, 0, ...names);
    await save(db, before, rest);
    return `The queue has ${rest.length} works.`;
  };
  return withDb(values.db, run);
}
