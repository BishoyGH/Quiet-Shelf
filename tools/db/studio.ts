// `bun run db:studio`: Drizzle Studio on the database in D1. Extra arguments (for example --port 4984) go to Studio.
// Its sign-in lasts about an hour: start it again when queries fail.
import { d1Token } from '../../src/db/d1';

const studio = Bun.spawn([process.execPath, '--bun', 'run', 'drizzle-kit', 'studio', ...Bun.argv.slice(2)], {
  stdio: ['inherit', 'inherit', 'inherit'],
  env: { ...process.env, CLOUDFLARE_API_TOKEN: await d1Token() },
});
process.exit(await studio.exited);
