import { expect, test } from 'bun:test';
import { claudeArgs, parse, problems, refusal, type Situation } from '../scripts/session';

test('only the two stages, a slug and a chapter number are accepted', () => {
  expect(parse(['review', 'vanka', '1'])).toEqual({ stage: 'review', slug: 'vanka', chapter: 1 });
  for (const argv of [
    [],
    ['review', 'vanka'],
    ['merge', 'vanka', '1'],
    ['toString', 'vanka', '1'],
    ['review', '--model', '1'],
    ['review', 'vanka; rm', '1'],
    ['verify', 'vanka', '0'],
    ['verify', 'vanka', '1', 'the reviewer changed paragraph 3'],
  ])
    expect(() => parse(argv)).toThrow();
});

test('a session gets only the work and the chapter, and never bypasses permissions', () => {
  const args = claudeArgs('verify', 'vanka', 1);
  expect(args.slice(0, 2)).toEqual(['-p', '/verify-work vanka 1']);
  expect(args.join(' ')).toContain('--permission-mode auto --permission-prompts none');
  expect(args.join(' ')).not.toContain('skip-permissions');
});

const ready: Situation = { state: 'checked', branch: 'revise/vanka', changes: '', undumped: [] };

test('a stage starts only on a clean, dumped branch and from the right state', () => {
  expect(refusal('review', ready)).toBeUndefined();
  expect(refusal('verify', { ...ready, state: 'reviewed' })).toBeUndefined();
  expect(refusal('review', { ...ready, branch: 'main' })).toContain('branch');
  expect(refusal('review', { ...ready, branch: '' })).toContain('branch');
  expect(refusal('review', { ...ready, changes: ' M TASKS.md' })).toContain('TASKS.md');
  expect(refusal('review', { ...ready, undumped: ['works/vanka/work.json'] })).toContain('qs dump');
  expect(refusal('verify', ready)).toContain('checked');
  expect(refusal('review', { ...ready, state: 'approved' })).toContain('approved');
});

test('a stage succeeded only if its result is committed on the same branch', () => {
  const done: Situation = { ...ready, state: 'reviewed' };
  expect(problems('review', ready.branch, done)).toEqual([]);
  expect(problems('verify', ready.branch, { ...ready, state: 'approved' })).toEqual([]);
  expect(problems('review', ready.branch, ready)).toHaveLength(1);
  expect(problems('verify', ready.branch, done)).toHaveLength(1);
  expect(problems('review', 'revise/b05', done).join()).toContain('revise/b05');
  expect(problems('review', ready.branch, { ...done, changes: '?? x' }).join()).toContain('uncommitted');
  expect(problems('review', ready.branch, { ...done, undumped: ['works/x'] }).join()).toContain('works/x');
});
