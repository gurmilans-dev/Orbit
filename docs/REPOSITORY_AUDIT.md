# Repository engineering audit — 2026-10-26

Scope: repository cleanup and repeatable quality controls, preserving application
behavior, approved design, data, security and authorship. No commit, push or
deployment is authorized by this task.

## Findings and disposition

| Finding                      | Evidence and action                                                                                                                                                                                                                                              |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Obsolete future-phase UI     | All eight destinations have implemented routes. Removed the unreachable ComingLaterPage, phase gating, future navigation group and unused destination descriptions. Preserved the exact not-found screen in its own file.                                        |
| Unused presentation code     | Module-reference analysis plus repository-wide references confirmed EmptyState and its styles were unused. Removed them and the old bottom Capture styles. Active empty states and mobile navigation remain intact.                                              |
| Root diagnostic clutter      | Moved 30 ignored audit/Phase 6/workspace logs to `test-results/history/`; retained their bytes and updated historical audit references. No evidence was discarded.                                                                                               |
| Missing distribution notices | Added original font OFL and Workbox licenses; Vite emits bundled dependency notices. Build inspection verifies required files and unchanged copied notices. No project license or authorship was invented.                                                       |
| No local Git gates           | Added native, explicitly installable hooks, shared policy scripts, hook regression tests and matching CI checks. No new dependency or lockfile change.                                                                                                           |
| Stale browser assertions     | Older tests expected editable-field/Cancel focus, desktop task-view buttons, a duplicated year or a missing static heading on storage failure. Updated the harness to verify the approved mobile controls and actual recovery contract; retained desktop checks. |

No superfluous generator badge, credit, remote font, public debug log or template
metadata was found in the product. No duplicated first-party asset was identified.
No installed dependency was removed: apparent unmatched imports were CLI tools,
types, peers or generated Workbox use, all with concrete consumers.

## Inspection

The initial snapshot covers 362 owned files, including hidden configuration,
ignored root logs and the local environment's hash without exposing its contents.
280 JavaScript/TypeScript modules/configuration/tests were inventoried. Generated
dist, browser reports and test evidence were counted separately. Third-party
packages and Git internals were inspected as dependencies/configuration rather
than edited as application source.

The review combined module/import resolution, reference and asset-hash searches,
source/configuration review, route coverage, existing functional/security tests,
browser inspection and production artifact inspection. Searches alone were not
treated as proof that a file was unused. Exact generator phrases are distinguished
from legal notices, dependency names, CSS cursor properties and operational docs.

The existing tree already contained extensive uncommitted account, PWA, reminder
and design work. The snapshot records that baseline; the cleanup does not claim
those earlier changes. Authentication, sync/domain contracts, SQL migrations,
IndexedDB schema, backups and notification scheduling are unchanged by cleanup.

## Cleanup file map

- Routing/navigation: `src/app/App.tsx`, `src/app/navigation.ts`,
  `src/app/NotFoundPage.tsx`, `src/components/layout/Navigation.tsx`.
- Deleted obsolete modules: `src/app/ComingLaterPage.tsx`,
  `src/components/ui/EmptyState.tsx`.
- Presentation cleanup: `src/styles/index.css`, `src/styles/workspaces.css`,
  `index.html`; only unused rules and a redundant comment were removed.
- Distribution: `vite.config.ts`, `public/licenses/geist-OFL.txt`,
  `public/licenses/bricolage-grotesque-OFL.txt`,
  `public/licenses/workbox-LICENSE.txt`.
- Workflow: `.githooks/{pre-commit,commit-msg,post-commit,pre-push}`,
  `scripts/{repository-policy,repository-check,install-hooks}.mjs`,
  `tests/tooling/repository.test.mjs`, `package.json`, `.github/workflows/ci.yml`.
- Browser harness: `tests/e2e/fixtures.ts`, `direction-layout.spec.ts`,
  `direction-errors.spec.ts`, `habit-helpers.ts`, `habit-layout.spec.ts`,
  `foundation.spec.ts`, `release-helpers.ts`, `release-layout.spec.ts` and
  `audit-draft-recovery.spec.ts`, plus `calendar.spec.ts` and
  `appointments.spec.ts` (all under `tests/e2e/`). No assertion was skipped
  or replaced with a timeout increase. Restore checks await the completed
  confirmation before navigating. The reminder test installs one context clock
  and explicitly models a background tab before advancing to the due time.
- Documentation: `CONTRIBUTING.md`, this report, README, AGENTS, context, roadmap,
  decisions, release gates and the old audit's diagnostic paths.
- Ignored local evidence: 30 root logs relocated into `test-results/history/`;
  current audit evidence under `test-results/cleanup-audit/`.
- Local Git configuration: only `core.hooksPath=.githooks` installed in
  `.git/config`; identities, index and history were not changed.

## Verification

Initial baseline: all 212 unit/component/database tests and strict TypeScript
checks passed. The final integrated `pnpm quality:check` passed repository policy,
formatting, lint, six tooling cases, 212 unit/component/database cases, strict
root/server/worker types, production build and distribution inspection.
MySQL/Mailpit integration passed 23 server cases, eight atomic-outbox cases,
ten two-device sync cases and one production-serving case. PWA lifecycle passed
22 cases with two explicit simulated-worker capability skips in Firefox/WebKit.
Product browser regression reconciles **399 distinct latest passing cases,
133 per engine**. This is combined evidence: the complete run had 391 passes
and eight harness failures; targeted final reruns passed 4/4 Chromium mobile
layouts, 4/4 Firefox/WebKit mobile direction layouts and 6/6 all-engine
restore/reminder checks. No case remains failing. The earlier exploratory run
was interrupted after identifying stale assertions; its diagnostics are retained.
This is not described as a single green full-suite run.

| Command                                                                                                                                                    | Result                                                    |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| `pnpm exec playwright test --workers=4`                                                                                                                    | 391 passed, eight harness failures subsequently corrected |
| `pnpm exec playwright test tests/e2e/direction-layout.spec.ts tests/e2e/habit-layout.spec.ts --project=chromium --grep 'at (320\|375)px' --workers=2`      | 4/4 passed                                                |
| `pnpm exec playwright test tests/e2e/direction-layout.spec.ts --project=firefox --project=webkit --grep 'at (320\|375)px' --workers=2`                     | 4/4 passed                                                |
| `pnpm exec playwright test tests/e2e/calendar.spec.ts tests/e2e/appointments.spec.ts --grep 'title-only edit preserves\|guest reminders work' --workers=1` | 6/6 passed                                                |

Log/JSON reconciliation is in `test-results/cleanup-audit/browser-reconciliation.json`.
Final root/server/worker type checks and lint of the last changed harness files
also pass. The runtime build was not changed by those test-only corrections.

The reminder harness follows Playwright's documented
[context-wide clock](https://github.com/microsoft/playwright/blob/main/docs/src/api/class-clock.md)
and [headless page activity](https://playwright.dev/docs/pages#multiple-pages).
Reinstalling the clock on another tab and assuming `bringToFront` backgrounds
every sibling made the original test nondeterministic; the application runtime
was not changed to satisfy the test.

The pre-commit checker also passed all 292 prospective changed files in a
temporary Git index. Its staged blobs included the earlier uncommitted work;
the main index's hash remained identical and the temporary index was removed.
Current real index and immutable HEAD checks pass. All 255 local links in the
changed documentation resolve. Environment, lockfile, Compose configuration and the 30 archived
logs match the original SHA-256 snapshot.

The visual comparison covers nine destinations, EN/IT, light/dark and 375/1440px
in Chromium, with an isolated empty guest database and fixed clock. Of 72 pairs,
54 are byte-identical; the other 18 differ by only 3–13 pixels each, with at most
two channel levels of antialiasing variation. No dimensions or layout changed
and no page errors occurred.
Populated layouts, dialogs, keyboard and axe checks are covered by browser regressions.

The hook tests simulate rejected product credits, leaked synthetic credentials,
unwanted files, staged/working-file divergence, formatting and commit-message
failures, pre-push failure and a read-only post-commit rejection. Disposable Git
commits use synthetic identities only inside temporary fixture directories.

## Preserved intentionally and remaining limits

AGENTS/CLAUDE instructions, meaningful comments on security/DST/sync, synthetic
fixtures, phase documentation, existing legal attribution, lockfile, personal
environment and all prior work remain. No blanket word blacklist, telemetry,
new runtime dependency or speculative architectural rewrite was introduced.

Secret detection is heuristic; staged-diff review is still required. Post-commit
inspection is advisory because Git has already recorded the result. Hooks require
installation after clone; CI checks remain independent. See [contributing](../CONTRIBUTING.md).

Physical phone push receipt, manual assistive technologies, hosted Linux CI,
deployment/HTTPS and the existing unrelated product-audit findings remain outside
this cleanup's verification. Local automation does not certify those gates.

Two existing nonblocking build warnings remain visible: the owner's local
`NODE_ENV=production` environment value triggers Vite's dotenv warning, and the
PWA plugin uses Rolldown's deprecated `inlineDynamicImports` option internally.
No warning suppression, dependency upgrade or personal environment change was used.

The actual Orbit HEAD remains `b9d9b37 feat: complete rewards and weekly review`.
The working tree remains dirty with the preexisting changes and this cleanup;
no Orbit commit, push, main-index change or history rewrite was performed.
