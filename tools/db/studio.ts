// `bun run db:studio`: build the database if there is none, then open Drizzle Studio.
// Extra arguments (for example --port 4984) go to Studio.
import { existsSync } from 'node:fs';
import { restore } from './dump';
import { DB, DUMP } from './paths';

if (!existsSync(DB)) {
  await restore(DB, DUMP);
  console.log(`Restored ${DB} from ${DUMP}/.`);
}
const studio = Bun.spawn([process.execPath, '--bun', 'run', 'drizzle-kit', 'studio', ...Bun.argv.slice(2)], {
  stdio: ['inherit', 'inherit', 'inherit'],
});
process.exit(await studio.exited);
