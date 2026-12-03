# Contributing to Orbit

Use Node 24 (at least 24.15.0) and pnpm 12.10.1. Read [AGENTS.md](AGENTS.md)
and the [project context](docs/PROJECT_CONTEXT.md) before changing application
behavior. Preserve unrelated work, personal data and the accepted design.

## Local setup

```sh
pnpm install --frozen-lockfile --strict-peer-dependencies
pnpm hooks:install
pnpm dev
```

Hook installation is explicit after each clone; package installation does not
execute a Git configuration change. It sets only the checkout's local
`core.hooksPath` to `.githooks`, makes the scripts executable and refuses to
overwrite another hook setup. Run it from the repository root. Existing custom
hooks require deliberate integration. Git for Windows supplies the shell used
by these hooks; Node and pnpm must be on PATH.

Backend and PWA setup: [Phase 7](docs/PHASE7.md).
Reminder worker and device delivery limits: [Phase 8](docs/PHASE8.md).

## Before committing

```sh
pnpm quality:check
git diff
git diff --cached
pnpm repo:staged
```

`quality:check` scans owned tracked/untracked files, checks formatting and lint,
tests the repository controls, runs unit/component/database tests, checks all
TypeScript projects, builds production assets and inspects the distribution.
Review the actual staged diff for unintended removals, legal attribution and
behavior changes; automated scans cannot make that judgment. Stage only the
intended changes. Formatting never changes the index automatically.

Run affected browser tests after a build. Run backend/sync tests with local
MySQL/Mailpit for account or data changes; PWA tests also require those services.
These use synthetic isolated fixtures. See the README command table and phase
guides for individual commands. A complete local regression is:

```sh
pnpm test:e2e
pnpm test:server
pnpm test:sync
pnpm test:production
pnpm test:pwa
```

Use descriptive English commit subjects, for example
`fix(reminders): preserve existing offsets`. Accepted types are feat, fix,
refactor, chore, docs, test, build, ci, perf, style and revert, with optional scope
and breaking-change marker. Keep the subject within 100 characters. Standard
Git merge, revert, fixup and squash messages remain supported. Preserve truthful
author and committer metadata; never rewrite history to remove tool attribution.

## Automated checks

| Entry point                           | Checks                                                                                                                                                         |
| ------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pre-commit` / `pnpm repo:staged`     | Actual index blobs, forbidden artifacts/private files, common credential patterns, unnecessary product generator credits, staged formatting and Git whitespace |
| `commit-msg`                          | Descriptive commit subject                                                                                                                                     |
| `post-commit` / `pnpm repo:committed` | Files and message actually recorded in HEAD, policy and whitespace; read-only                                                                                  |
| `pre-push` / `pnpm quality:check`     | Complete local engineering and distribution gate                                                                                                               |
| Pull request / main CI                | Same policy/tooling checks plus existing engineering, three-engine browser, backend/sync and PWA jobs                                                          |

The post-commit hook reports problems **after** Git has recorded the commit; it
cannot prevent it and never amends it. Review the report and make an authorized
follow-up change. It does not stage files, reset changes, alter identities or push.
Local hooks can be bypassed; CI remains independent. Hosted CI execution and
branch-protection configuration are separate release checks.

`pnpm test:repository` exercises positive and negative cases, including real hooks
in disposable temporary repositories. It never commits in the Orbit checkout.

## Policy boundaries

Keep generated builds, reports, logs, local environments and real backups out of
Git. `.env.example` may contain empty values and explicit local-only/placeholders;
real credentials stay server-side. The production audit also checks for the
configured database/SMTP/VAPID private values without printing them.

Generator credit detection is limited to product sources and explicit promotional
phrases. Technical names, CSS cursors, dependency metadata, operational agent
instructions, test fixtures and documentation remain legitimate. Legal notices
are exempt from promotional checks. Source symbolic links require explicit review;
the scan never follows them outside the checkout.

These checks detect common mistakes, not every possible secret or regression.
Do not add blanket suppressions to make a failed check pass: correct the source
or narrow a mistaken rule and add a regression case. Review required notices
before removing comments or credits. Orbit's source is covered by the
[MIT License](LICENSE). Keep the bundled notices under `dist/licenses/` when
distributing the app. [Third-party notices](THIRD_PARTY_NOTICES.md)
