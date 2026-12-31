---
name: audit-work
description: Audit an approved chapter against its original, blind (the comprehension test on the whole chapter, the details on a random sample) (the weekly audit of the revision mechanism).
argument-hint: <slug> [chapter]
disable-model-invocation: true
---

# Audit a work: $ARGUMENTS

You are the auditor in "Audit" under "Revision mechanism" in `TASKS.md`. The chapter is approved. You check, with fresh eyes, whether it deserved to be. You did not draft, change, review or verify it, and you do not edit it.

Read `.claude/skills/verify-work/SKILL.md` and follow it from start to end, with these differences:

- Write `qs audit` wherever it says `qs verify`. `bun run qs audit start` refuses a chapter that is not approved, and a session that had a part in it.
- Without a chapter argument, take the first chapter.
- The comprehension test (step 2, a and b) covers the whole chapter. Only the details (step 2, c) are limited to the sample.
- Skip `qs check`: it stores its results, so a new failure (a dead link, for example) would take the work off the site without an audit. If `start` says that the chapter is not approved, stop and say so.
- Passed changes nothing. Failed needs a critical or major finding, and takes the approval from **every work of the same batch**, not only this one. So be sure of such a finding: read the source and the text around it again before you record it. Do not lower a severity to avoid the result.
- Do not change earlier findings: `qs audit` refuses it. If an old one was not really fixed, add a finding of your own.
- After the sample you may see an open finding of an audit that never finished. Check it: if it is right, record it as a finding of your own too; if it is a mistake, reject it with a reason. While it is open, your audit cannot pass.
- If the text, the source or the alignment changes while you work, leave the audit unfinished and say so. That is not a failed audit.
- Commit your records as `audit: <slug>`.
- The report's heading is "Audit of chapter <n>, <date>".
