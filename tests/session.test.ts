import { expect, test } from 'bun:test';
import { claudeArgs, parse, problems, refusal, reportOf, type Situation } from '../scripts/session';

test('only the three stages, a slug and a chapter number are accepted', () => {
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
  expect(args.join(' ')).toContain('--model opus --effort high');
  expect(args.join(' ')).toContain('--permission-mode auto --permission-prompts none');
  expect(args.join(' ')).not.toContain('skip-permissions');
});

const ready: Situation = { state: 'checked', branch: 'revise/vanka', changes: '', done: 0, failures: 0, open: 0 };

test('a stage starts only on a clean branch and from the right state', () => {
  expect(refusal('review', ready)).toBeUndefined();
  expect(refusal('verify', { ...ready, state: 'reviewed' })).toBeUndefined();
  expect(refusal('review', { ...ready, branch: 'main' })).toContain('branch');
  expect(refusal('review', { ...ready, branch: '' })).toContain('branch');
  expect(refusal('review', { ...ready, changes: ' M TASKS.md' })).toContain('TASKS.md');
  expect(refusal('verify', ready)).toBeUndefined(); // a review is not needed first
  expect(refusal('verify', { ...ready, state: 'draft' })).toContain('draft');
  expect(refusal('verify', { ...ready, open: 2 })).toContain('qs fix');
  expect(refusal('verify', { ...ready, failures: 2 })).toBeUndefined();
  expect(refusal('verify', { ...ready, failures: 3 })).toContain('unpublished');
  expect(refusal('review', { ...ready, state: 'approved' })).toContain('approved');
});

test('a stage succeeded only if its result is committed on the same branch', () => {
  const done: Situation = { ...ready, state: 'reviewed' };
  expect(problems('review', ready, done)).toEqual([]);
  expect(problems('verify', ready, { ...ready, state: 'approved', done: 1 })).toEqual([]);
  expect(problems('review', ready, ready)).toHaveLength(1);
  expect(problems('verify', ready, { ...ready, done: 1 })).toHaveLength(1); // it failed
  expect(problems('verify', ready, ready).join()).toContain('finished no verify');
  expect(problems('review', { ...ready, branch: 'revise/b05' }, done).join()).toContain('revise/b05');
  expect(problems('review', ready, { ...done, changes: '?? x' }).join()).toContain('uncommitted');
});

test('an audit starts from approved text, and counts only if it was recorded', () => {
  const approved: Situation = { ...ready, state: 'approved' };
  expect(refusal('audit', approved)).toBeUndefined();
  expect(refusal('audit', ready)).toContain('approved');
  expect(problems('audit', approved, approved)).toEqual(['The session finished no audit. This is not a failed one.']);
  expect(problems('audit', approved, { ...approved, done: 1 })).toEqual([]);
  expect(problems('audit', approved, { ...ready, done: 1 })).toEqual([]); // it failed: that is a result
});

test('the cost of a session is shown, and an answer in another form is not lost', () => {
  const out = reportOf(JSON.stringify({ result: 'Passed.', total_cost_usd: 0.456, duration_ms: 90_000 }));
  expect(out).toBe('Passed.\n\nCost: $0.46 at list price, 1.5 minutes.');
  const failed = JSON.stringify({
    subtype: 'error_during_execution',
    errors: ['x'],
    total_cost_usd: 1,
    duration_ms: 1,
  });
  expect(reportOf(failed)).toBe(failed);
  expect(reportOf('Error: no sign-in')).toBe('Error: no sign-in');
});
