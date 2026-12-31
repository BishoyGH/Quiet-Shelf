// `bun run check:texts`: the files in data/ can be read, keep the rules, and hold no edit that was not saved.
import { isNotNull } from 'drizzle-orm';
import { closeDb, messageOf } from '../../src/db/client';
import { chapters } from '../../src/db/schema';
import { DATA, differing, load, readFiles, render } from './files';

export async function problems(dir: string): Promise<string[]> {
  const files = readFiles(dir);
  let db: Awaited<ReturnType<typeof load>>;
  try {
    db = await load(files);
  } catch (e) {
    return [messageOf(e)];
  }
  try {
    const edited = await db.select().from(chapters).where(isNotNull(chapters.editedSince)).all();
    const own = edited.map((c) => `${c.work} chapter ${c.number} was edited by hand. Run: bun run qs save ${c.work}`);
    // What the next `qs` command would change, for example a field with a wrong name.
    const after = await render(db);
    const other = differing(files, after).filter((path) => !edited.some((c) => path.startsWith(`works/${c.work}/`)));
    const why = (path: string) => {
      if (!files.has(path)) return `${path} is missing. Take it back from git.`;
      const [, slug] = path.endsWith('.md') ? path.split('/') : [];
      return `${path} is not written as \`qs\` writes it. ${slug ? `Run: bun run qs save ${slug}` : 'Change it with `qs`.'}`;
    };
    return [...own, ...other.map(why)];
  } finally {
    closeDb(db);
  }
}

if (import.meta.main) {
  const found = await problems(DATA);
  console.log(found.join('\n') || 'The files are in order.');
  process.exit(found.length ? 1 : 0);
}
