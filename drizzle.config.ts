import { defineConfig } from 'drizzle-kit';
import { D1_ACCOUNT, D1_DATABASE } from './tools/db/paths';

export default defineConfig({
  dialect: 'sqlite',
  driver: 'd1-http',
  schema: './src/db/schema.ts',
  out: './src/db/migrations',
  // The token comes from `bun run db:studio`; `db:generate` needs none.
  dbCredentials: { accountId: D1_ACCOUNT, databaseId: D1_DATABASE, token: process.env.CLOUDFLARE_API_TOKEN ?? '' },
});
