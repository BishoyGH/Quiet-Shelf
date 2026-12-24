import { expect, test } from 'bun:test';
import { reasonToContinue as decide, type Repo, type StopInput } from '../scripts/stop-hook';

const reasonToContinue = (input: StopInput, repo: Repo, stage = false) => decide(input, repo, stage);

const clean = { branch: 'main', changes: 0, unmerged: 0 };
const dirty = { branch: 'revise/vanka', changes: 2, unmerged: 0 };
const unmerged = { branch: 'revise/vanka', changes: 0, unmerged: 1 };

test('unfinished work sends Claude back', () => {
  expect(reasonToContinue({}, dirty)).toContain('2 uncommitted files');
  expect(reasonToContinue({}, unmerged)).toContain('1 commits that are not in origin/main');
  expect(reasonToContinue({}, { ...clean, changes: 1 })).toContain('uncommitted');
});

test('Claude may stop when nothing is left, and after one reminder', () => {
  expect(reasonToContinue({}, clean)).toBeUndefined();
  expect(reasonToContinue({}, { ...unmerged, unmerged: 0 })).toBeUndefined();
  expect(reasonToContinue({ stop_hook_active: true }, dirty)).toBeUndefined();
});

test('planning and review sessions are left alone', () => {
  expect(reasonToContinue({ permission_mode: 'plan' }, dirty)).toBeUndefined();
  expect(reasonToContinue({}, dirty, true)).toBeUndefined();
});

test('waiting for a command is not stopping, but a running server is no excuse', () => {
  const task = (command: string) => ({ background_tasks: [{ type: 'shell', status: 'running', command }] });
  expect(reasonToContinue(task('gh pr checks 5 --watch'), unmerged)).toBeUndefined();
  expect(reasonToContinue(task('gh pr checks 5 --watch >/dev/null'), unmerged)).toBeUndefined();
  expect(reasonToContinue(task('bun run dev'), unmerged)).toBeDefined();
});

test('a committed batch of translations waits for the owner to read it', () => {
  expect(reasonToContinue({}, { ...unmerged, branch: 'text/vanka' })).toBeUndefined();
  expect(reasonToContinue({}, { ...dirty, branch: 'text/vanka' })).toContain('uncommitted');
});
