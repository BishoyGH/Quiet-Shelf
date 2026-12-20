# Protecting `main`

Run once, after the CI workflow has run at least once on GitHub (the required check `check` must exist). Afterwards every change to `main` goes through a pull request with passing CI, for admins too. No approvals are required, since the project has one owner.

In Git Bash:

```sh
gh api -X PUT repos/BishoyGH/Quiet-Shelf/branches/main/protection --input - <<'JSON'
{
  "required_status_checks": { "strict": false, "contexts": ["check"] },
  "enforce_admins": true,
  "required_pull_request_reviews": { "required_approving_review_count": 0 },
  "restrictions": null,
  "allow_force_pushes": false,
  "allow_deletions": false
}
JSON
```

Then confirm that `git push` to `main` is refused, and that a pull request with failing CI cannot be merged. Tick P1.5 in `TASKS.md`.

To undo: `gh api -X DELETE repos/BishoyGH/Quiet-Shelf/branches/main/protection`.
