// Cloudflare D1 over its REST API, for `qs`, Studio and local builds.
import { D1_ACCOUNT, D1_DATABASE } from '../../tools/db/paths';

export type Statement = { sql: string; params: unknown[] };
type Result = { results: { rows: unknown[][] }; meta: { changes: number } };
type Reply = { success: boolean; errors?: { message: string }[]; result?: Result[] };

const URL_RAW = `https://api.cloudflare.com/client/v4/accounts/${D1_ACCOUNT}/d1/database/${D1_DATABASE}/raw`;
const TRIES = 3;

let cached: Promise<string> | undefined;

// `bunx wrangler login` once serves every folder and worktree; wrangler renews the token when it is old.
async function readToken(): Promise<string> {
  if (process.env.CLOUDFLARE_API_TOKEN) return process.env.CLOUDFLARE_API_TOKEN;
  const run = Bun.spawn([process.execPath, 'x', 'wrangler', 'auth', 'token', '--json'], {
    stdout: 'pipe',
    stderr: 'pipe',
  });
  const [out, code] = await Promise.all([new Response(run.stdout).text(), run.exited]);
  try {
    const { token } = JSON.parse(out.slice(out.indexOf('{')));
    if (code === 0 && token) return token;
  } catch {}
  throw new Error('No sign-in to Cloudflare. Run `bunx wrangler login`.');
}

export const d1Token = () => {
  cached ??= readToken().catch((e) => {
    cached = undefined;
    throw e;
  });
  return cached;
};

// A write is never sent again after a failure that may have come after it ran.
const onlyReads = (statements: Statement[]) => statements.every((x) => /^\s*select\b/i.test(x.sql));

export async function d1(statements: Statement[]): Promise<Result[]> {
  // A test that forgets --db must not reach the real database.
  if (process.env.NODE_ENV === 'test') throw new Error('Tests must not use D1. Pass --db <file>.');
  if (!statements.length) return []; // the migrator, with nothing to apply
  const body = JSON.stringify(statements.length === 1 ? statements[0] : { batch: statements });
  let renewed = false;
  for (let attempt = 1; ; attempt++) {
    const again = attempt < TRIES && onlyReads(statements);
    let response: Response;
    try {
      response = await fetch(URL_RAW, {
        method: 'POST',
        headers: { Authorization: `Bearer ${await d1Token()}`, 'Content-Type': 'application/json' },
        body,
        signal: AbortSignal.timeout(60_000),
      });
    } catch (e) {
      if (again) continue;
      const doubt = onlyReads(statements) ? '' : ' The write may have been made: look before you run it again.';
      throw new Error(`Cloudflare did not answer: ${(e as Error).message}.${doubt}`);
    }
    // The token ran out: nothing was executed, so it is safe to send again.
    if (response.status === 401 && !renewed) {
      renewed = true;
      cached = undefined;
      attempt--;
      continue;
    }
    if (again && (response.status === 429 || response.status >= 500)) {
      await Bun.sleep(attempt * 1000);
      continue;
    }
    const reply = (await response.json().catch(() => undefined)) as Reply | undefined;
    if (reply?.success && reply.result) return reply.result;
    throw new Error(reply?.errors?.map((e) => e.message).join('; ') || `Cloudflare answered ${response.status}.`);
  }
}
