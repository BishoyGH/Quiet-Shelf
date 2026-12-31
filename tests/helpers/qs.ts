// Runs `qs` as a real process against a temporary data folder.
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export function sandbox() {
  const dir = mkdtempSync(join(tmpdir(), 'qs-cli-'));
  const data = join(dir, 'data');
  mkdirSync(data);
  const qs = (args: string[], stdin?: string | Uint8Array, session = 'test-session') => {
    const run = Bun.spawnSync([process.execPath, 'tools/qs.ts', ...args, '--data', data], {
      stdin: typeof stdin === 'string' ? Buffer.from(stdin) : (stdin ?? 'ignore'),
      env: { ...process.env, CLAUDE_CODE_SESSION_ID: session },
    });
    return { code: run.exitCode, out: run.stdout.toString(), err: run.stderr.toString() };
  };
  return { dir, qs, remove: () => rmSync(dir, { recursive: true, force: true }) };
}

export const addCats = [
  'work',
  'add',
  'the-cats-of-ulthar',
  '--kind',
  'story',
  '--title',
  'قطط أولثار',
  '--original',
  'The Cats of Ulthar',
  '--byline',
  'هـ. ف. لافكرافت',
  '--byline-original',
  'H. P. Lovecraft',
  '--year',
  '1920',
  '--blurb',
  'نبذة قصيرة، مع «علامات».',
  '--color',
  '#123456',
  '--genre',
  'رعب',
  '--source',
  'https://example.org/cats',
  '--source-language',
  'en',
];
