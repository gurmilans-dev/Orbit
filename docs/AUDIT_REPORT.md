# Comprehensive pre-publication audit

Historical audit date: **2026-11-05**. Its verdict was **NOT READY** for public-source
publication and separately **NOT READY** for a stable v1.0 release. Local fixes and
passing checks do not approve publication or deployment. The release gates below
remain explicit; no public repository, release, tag, push or deployment was made.

The owner-authorized 2026-11-06 source-candidate work supersedes publication blockers
resolved since this snapshot. See [publication](PUBLICATION.md) for the current
candidate, container triage, licensing and repository/CI boundaries. This report
retains the original audit evidence; it does not describe the later GitHub state.

## Scope, baseline and safeguards

Audited the actual React/TypeScript/Dexie product, optional Fastify/MySQL accounts,
eleven-collection offline synchronization, PWA and Phase 8 appointment reminders.
The request's older account-free/Top 3 descriptions are superseded by accepted
DEC-028/029/031/033. Today has unlimited favourites. No mailbox integration, new
product phase, dependency framework or visual redesign was added.

Baseline: `main`, `a9d19ddca7eedb32517f6f87796f2b7339858231`, seven commits, no Git
remote, with substantial pre-existing uncommitted hardening. Existing changes were
preserved. Windows, Node **24.17.0**, pnpm **12.10.1**. A separate Git-backed source
copy was installed from the frozen lockfile. Browser tests used synthetic IndexedDB;
server tests created and dropped only disposable `orbit_test_*` databases. A separate
temporary Mailpit instance received test mail. The existing Mailpit inbox was not
opened or recreated. No production account, domain record, migration or credential
was changed. Root `dist/` was not rebuilt: the running instance serves that directory.

Raw logs, synthetic screenshots and redacted scanner reports are ignored under
`test-results/comprehensive-audit-20261105/`; they are local evidence, not public
deliverables. Code and regression tests below make the corrections reviewable.

## Confirmed findings and remediation

These counts cover **ten product, engineering and verification findings confirmed in this audit**, including
reconfirmed historical date/copy defects. They do not count advisory package matches
as separate application exploits, or silently count old performance measurements as
fresh observations. Historical carryovers and external publication gates are separate.

| Severity | Confirmed | Fixed locally | Open |
| -------- | --------: | ------------: | ---: |
| P0       |         0 |             0 |    0 |
| P1       |         3 |             3 |    0 |
| P2       |         6 |             5 |    1 |
| P3       |         1 |             1 |    0 |

### QA26-001 — P1: documented production gate could not run

`package.json` exposed `test:produvction`, while CI and documentation called
`pnpm test:production`. Running the documented command failed before any test.
Restored the proper key and added a repository contract test. No dependency or
lockfile change. Evidence: [package scripts](../package.json),
[tooling regression](../tests/tooling/repository.test.mjs).

### QA26-002 — P1: stale login could survive a committed password reset

Argon2 verification occurred before the user-row serialization lock; session
creation did not recheck the verified hash. A deterministic real-MySQL test held
that lock, started an old-password login, changed the hash/revoked sessions, then
committed. The baseline login incorrectly returned 200 and issued a new session.
Session creation now compares the current locked hash with the hash it verified,
returning 401 on a reset race. New-password login still works. No hash algorithm,
session duration or schema change. Evidence: [auth](../server/auth.ts),
[race regressions](../server/tests/auth-races.test.ts), local
`repro-auth-races.log` and `final-auth-races.log`.

### QA26-003 — P2: simultaneous registration returned 500

Two requests could both find an absent email before hashing; one unique insert
then failed. Reproduction returned 202/500. Handle only a duplicate-key failure
whose email now exists with the same generic accepted response; the successful
transaction owns initial delivery. Other failures still surface. The test checks
one complete user/head, generic responses and usable verification/login.
Evidence: the same auth source and race regression above.

### QA26-004 — P2: a historical civil date displayed as the next day

Reconfirmed AUD-007: `2011-12-30` in `Pacific/Apia` displayed December 31 because
local-noon construction normalized a civil day skipped by that timezone. Formatting
now anchors calendar components in UTC, independent of local instant existence.
Stored dates, appointment instants and scheduling conversions are unchanged.
Unit regressions cover exact components, weekday and years below 100; browser
regressions cover creation, reload and the editor's preserved stored date.
Evidence: [date formatter/tests](../src/lib/dates.ts),
[browser regression](../tests/e2e/audit-civil-date.spec.ts), local
`repro-civil-date.log` and `final-civil-date.log`.

### QA26-005 — P1: backup confirmation did not retain the reviewed revision

Signed-in restoration captured a new cloud cursor only after the user confirmed.
Another device's work arriving while the dialog was open could therefore be
silently included in the overwrite. A two-device reproduction showed the old
method accepting a stale reviewed cursor and deleting newer work. The UI now
finishes sync before showing confirmation, retains that revision/account and
rejects a changed workspace. Server-side expected-revision validation remains the
last atomic guard. Failure keeps both the dialog and current data available for a
new review. Guest restore remains local. Existing English/Italian errors are reused.
Evidence: [backup controls](../src/features/settings/BackupControls.tsx),
[engine](../src/sync/engine.ts), [two-device regression](../tests/sync/server-sync.test.ts),
[browser regression](../tests/pwa/accounts.spec.ts), local
`repro-restore-revision.log` and `final-restore-revision.log`.

### QA26-006 — P2, partly mitigated/open: transitive dependency advisories

Initial `pnpm audit --json`: **0 critical, 0 high, 2 moderate, 1 low**, including
runtime glob/minimatch paths through the pinned static-server plugin. Registry and
[upstream release](https://github.com/fastify/fastify-static/releases/tag/v10.1.10)
review found a compatible parent patch: **`@fastify/static` 10.1.7 → 10.1.10**.
Its declared range resolves glob **14.0.3** and minimatch **11.0.4**, removing those
affected runtime paths without forcing transitive major overrides. The existing
exact package release-age exception is retargeted to this reviewed pin, removing
the unused older exception; build permissions are preserved, with no global bypass.

After the patch, **`pnpm audit --prod --json` reports zero advisories**. Full audit
still reports two moderate/one low, now **all development/build-only**: the
[glob](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) and
[minimatch](https://github.com/advisories/GHSA-g3hv-75wg-m249) paths retained by current
Workbox 7.4.1, plus
[deepmerge](https://github.com/advisories/GHSA-gcqx-w48m-w2h4), whose latest release
4.3.1 remains unpatched. Controlled build patterns/configuration are involved;
no hostile pattern input or deepmerge-based domain import was established. Registry
severity is not a demonstrated Orbit exploit. Track compatible upstream fixes,
without blanket advisory exclusions. Local evidence: `dependency-baseline.json`,
`dependency-patched.json`, `dependency-runtime-final.json`, `dependency-patch.log`.

### QA26-007 — P3: English singular supporting-project copy

Reconfirmed the remaining direction part of AUD-005: one project was labelled
“1 supporting projects”. English now selects the singular; Italian already did.
Habit singular copy was already corrected before this audit. No design convention
changed. Evidence: [messages](../src/features/direction/direction-messages.ts) and
the goal/project workflow regression in `audit-civil-date.spec.ts`.

### QA26-008 — P2: failed test setup leaked disposable resources

The server fixture opened an admin connection and pool before migration/app
initialization, with no cleanup if setup rejected. A parallel loaded run stalled
with idle synthetic connections; the exact initiating failure was not emitted,
so that stall is not claimed to prove a production migration bug. Added failure
cleanup and a forced unknown-database regression verifying that the generated
temporary database is removed and the runner exits normally. Repeat server checks
serially to avoid competing fixture migrations on the same local MySQL host.
Evidence: [fixture](../server/tests/helpers.ts),
[failure regression](../server/tests/fixture-lifecycle.test.ts).

### QA26-009 — P2: recovery regression waited for a control already removed

The draft-recovery spec checked whether Retry was visible, then clicked it.
Automatic live-query recovery could remove it between those operations. An isolated
WebKit run timed out after 180 seconds despite the recovered page; its action log
explicitly records the detached retry button. The test now requires successful
recovery within a bounded retried assertion, allowing either explicit retry or
automatic data invalidation to win. No application assertion is removed or forced
click added. The same scenario then passes in 8.6 seconds. This is a test defect,
not evidence that the product lost a draft. Evidence:
[regression spec](../tests/e2e/audit-draft-recovery.spec.ts), local
`final-webkit-first.log` and `final-recovery-harness.log`.

### QA26-010 — P2: account-isolation test clicked an inactive page

The existing multi-tab account-switch case opened a sibling, then attempted Sign in
on the background page. WebKit waited for actionability and timed out at the click,
before switching accounts. Explicitly foreground the intended page before offline
login, as a user would; also foreground the PC page before the existing two-device
file restore. All connectivity, cross-tab identity and absence-of-foreign-data
assertions remain. The switching case then passes in WebKit in 13.8 seconds.
This corrects verification setup, not a demonstrated account data leak.
Evidence: [account browser tests](../tests/pwa/accounts.spec.ts), retained
`pwa-first-run-artifacts` and `final-pwa-rerun.log`.

## Functional and data coverage

| Area                 | Executed/reviewed behavior and principal evidence                                                                                                                                                                                                                                                      |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Today/tasks          | Create, edit, completion/reopen, timestamps, planned/deadline separation, unscheduled/overdue, unlimited favourites, views/search, midnight and retained drafts. `tasks`, `today`, `planner`, `audit-draft-recovery` browser specs; repository tests.                                                  |
| Inbox                | Capture, edit, archive/restore, conversion without duplication, cancelled/failed actions and persistence. `inbox` and related task specs.                                                                                                                                                              |
| Planner/appointments | Weekly calendar/agenda, selected mobile day, rescheduling, cross-day/overlap events, duration-preserving entry, detail versus explicit edit, meeting/resources/mailto, invalid URLs/emails and reminder limits/units. `calendar`, `planner`, `appointment-extras` specs; shared domain tests.          |
| Habits               | Daily/weekdays/weekly targets, unique dated completion, histories, pause/archive, drafts and parent removal. `habits`/`habit-backups` specs and DB tests.                                                                                                                                              |
| Goals/projects       | Independent records, optional relationships/horizons/targets, manual status, associations, detach/delete safety, archive/restore, task editors and failed-write recovery. `direction*` specs; QA26-004/007.                                                                                            |
| Rewards              | Eligibility, historical snapshots, unique claims, repeat attempts and source deletion. `rewards`/`review-rewards` specs and repository tests.                                                                                                                                                          |
| Review               | Week summaries, dated completions, optional reflection, history, cross-tab stale writes and midnight editor ownership. `review-rewards`, `release-quality` specs.                                                                                                                                      |
| Settings             | Per-device EN/IT and theme, export/validated replacement, cancellation/error recovery and account/device controls. Backup and foundation specs; QA26-005.                                                                                                                                              |
| Accounts             | Verified email, generic recovery, SMTP failure handling, single-use token expiry, CSRF/origin/session/isolation, request/storage budgets, session expiry and reset/registration races. `server/tests/*`; account-feedback/limits and PWA specs.                                                        |
| Offline/sync         | Atomic domain+outbox groups, idempotent retries, in-flight edits, rebasing, durable conflicts/dependencies, tombstones, guest copy, account namespaces/switches/logout and concurrent replacement. Sync/DB and PWA suites.                                                                             |
| Push/PWA             | Complete precache, cold reopening, deferred two-version update, API exclusion, permission/account binding, generic payload, deduplication, deletion, schedule transaction/lease/retry/expiry and unsafe endpoint rejection. Worker/notification and PWA suites. Transport/OS display remain simulated. |

Current formats remain **IndexedDB v8 / portable backup v7**, importing formats
1–6. Tests exercise additive upgrades, eleven-collection exports, legacy conversion,
malformed input/relationships and forced transaction rollback; this audit introduces
no migration or backup-format bump. SQL migrations are tested on new synthetic
databases, including restart-safe additive upgrade preserving users, tokens, sessions,
domain rows and idempotent history. No production migration or real backup restore
was attempted. Date-only formatting is separate from UTC/DST appointment conversion.

## Files changed by this audit

The task-start hash comparison identifies **24 changed/new files**, separate from
the pre-existing dirty tree:

- Runtime: `server/auth.ts`, `src/sync/engine.ts`,
  `src/features/settings/BackupControls.tsx`, `src/lib/dates.ts`,
  `src/features/direction/direction-messages.ts`.
- Commands/dependency maintenance: `package.json`, `pnpm-lock.yaml`,
  `pnpm-workspace.yaml`.
- Regressions/harness: `server/tests/helpers.ts`,
  `server/tests/auth-races.test.ts`, `server/tests/fixture-lifecycle.test.ts`,
  `src/lib/dates.test.ts`, `tests/sync/server-sync.test.ts`,
  `tests/pwa/accounts.spec.ts`, `tests/e2e/audit-civil-date.spec.ts`,
  `tests/e2e/audit-draft-recovery.spec.ts`, `tests/tooling/repository.test.mjs`.
  `tests/production/static.test.ts` also checks that traversal handling cannot
  become a server error or expose a non-app response through a successful fallback.
- Memory/status: `README.md`, `docs/AUDIT_REPORT.md`, `docs/RELEASE_READINESS.md`,
  `docs/PROJECT_CONTEXT.md`, `docs/ROADMAP.md`, `docs/DECISIONS.md`.

The lockfile changes only for the compatible static-server patch and its resolved
dependencies. No environment, approved stylesheet, running production distribution
or migration changed. New test data and scan artifacts stay ignored.

## Security, privacy and repository inspection

- Gitleaks **8.30.1** redacted scans of the prospective public files, all seven
  reachable commits and **1,150 accessible stored Git blobs** initially returned no findings.
  After external staging, the later snapshot includes **1,175 blobs** and 366
  staged files; final scans cover it as well as current working files.
  All-object coverage includes reachable/unreachable blobs, not unavailable remote
  objects, previous file-system copies or guaranteed detection of every secret.
- Candidate files were checked for private Tailnet hostnames, personal email address
  patterns and private-key headers. Root `.env` is ignored and excluded. Generated
  fixtures/logs/screenshots stay ignored; public screenshots contain synthetic data.
  Existing Git author metadata has one identity and still needs the owner's explicit
  public-disclosure review; no identity/history rewrite occurred.
  Exact nonempty configured database/SMTP/VAPID private values and private
  origin/provider identifiers also matched **zero** candidate, production-build or
  exported stored-blob bytes. Values are never included in public evidence.
- Reviewed parameterized SQL, Zod boundaries, Argon2id, hashed expiring tokens,
  revocable cookie sessions, verified-account checks, expected account, CSRF/origin,
  body/hash/account quotas, logging and push endpoint validation. The race in
  QA26-002 required repair despite the prior green auth suite. No telemetry,
  automatic URL preview, mailbox access or automatic user email was introduced.
  Offline account caches and downloaded JSON backups remain unencrypted by design;
  sign-out hides a workspace and retains unsent work rather than erasing a device.
  Credentials and synchronization/device machinery are excluded from portable backups.
- Fresh read-only HTTPS checks of the existing private instance returned **200** for
  `/`, `/sw.js` and `/api/v1/health`; HTML/worker use `no-cache`, API `no-store`, with
  same-origin script CSP, `nosniff` and `no-referrer`. HSTS was absent: final public
  HTTPS/proxy policy remains a deployment review item, not an inferred exploit.
  This is dated reachability evidence, not continuous uptime or deployment of fixes.
- CI actions are pinned, token permissions are read-only, checkout does not retain
  credentials, and there is no deploy job. The production command defect is fixed.
  No remote exists, so hosted CI, branch protections and public disclosure routing
  were not exercised. Native hook/repository tests run locally without an Orbit commit.
- Fresh Docker Scout inspection was **blocked by its login requirement**; no current
  SARIF report was produced. The existing MySQL image advisory gate in
  [CONTAINER_AUDIT.md](CONTAINER_AUDIT.md) remains open. Its October counts are
  historical and are not represented as a new scan. No image/volume replacement,
  scanner-login attempt or blanket advisory suppression was performed.

Project license/material rights, a monitored private security channel and publication
of author metadata remain owner decisions. Required bundled font/Workbox/dependency
notices are retained. Absence of a project license is not permission to select one.

## Design, accessibility, performance and architecture

Preserved the accepted Ink & Sun v2.8 system: compact task-first Today, full width,
restrained corners, semantic labelled status/icons, top-left phone drawer and five
bottom destinations. Fresh synthetic screenshots from all nine destinations were
visually inspected in light/dark phone/desktop samples. Automated layout/axe checks
exercise **320, 375, 768, 1024 and 1440 px**, keyboard focus/closing/return, long
content, enlarged text and EN/IT across Chromium, Firefox and WebKit. Automated
checks do not establish manual screen-reader or real soft-keyboard compliance.

Observed hierarchy is compact and core actions remain distinguishable without
color alone. Settings and Review are long with expanded sections; that observation
alone does not justify a redesign. Corrected the concrete singular-copy defect.
No new design tokens or interaction convention were adopted.

Production precache measured **28 entries / approximately 1,292 KiB**. Representative
profile tests use 10,000 completed tasks, 100 habits, 1,500 completions and 100 each
of goals/projects/rewards. They verify scoped weekly queries; results include local
automation/resource contention and are not phone performance budgets. Historical
AUD-004's thousands-of-open-rows risk remains: lists are still unbounded. Historical
AUD-006's Git/non-Git Tailwind scanning difference was not reprofiled in this audit;
release builds were deliberately Git-backed. Do not present those old timings as
fresh measurements or claim arbitrary source-export reproducibility.

The final WebKit profile's actual navigation-to-ready samples were Review **719 ms**,
Rewards **339 ms**, Projects **574 ms**, Planner **659 ms** and Today **497 ms**.
Creating its synthetic fixture took **183,428 ms**; that is separate from navigation
and is not an end-to-end Orbit import measurement. The initial navigation entry was
`null`, so no cold-start timing is claimed. Evidence: the retained WebKit HTML report
and local `performance-final-webkit.json`. This completed-task dataset does not
establish rendering responsiveness for thousands of simultaneously open tasks.

Presentation, domain validation and persistence remain separate; shared contracts
contain no browser presentation imports. No unjustified abstraction, `any`, new
direct runtime dependency, framework swap or broad refactor was needed. Build warnings
about the external theme bootstrap and Workbox options remain toolchain follow-ups.

## Verification ledger

Commands ran in the isolated Git-backed source copy, with no real `.env`. Application
data were synthetic. Baseline, repaired and interrupted snapshots are distinguished.

| Executed command / snapshot                                                               | Actual result                                                                                                                                                            |
| ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `pnpm install --frozen-lockfile --strict-peer-dependencies` — initial and patched         | PASS both times. The later lock change is the reviewed static-server maintenance patch.                                                                                  |
| `pnpm quality:check` — baseline                                                           | PASS: 6 tooling and 212 unit/component/DB cases, format/lint/types/build/output policy.                                                                                  |
| `pnpm test:server` / `pnpm test:sync` — baseline                                          | PASS: 44 server, 8 atomic-outbox and 13 two-device cases.                                                                                                                |
| `pnpm test:production` — baseline                                                         | FAIL: misspelled script key, QA26-001.                                                                                                                                   |
| Targeted pre-repair race/date/replacement regressions                                     | Failed as expected: stale login 200, registration 500, shifted civil label and accepted stale replacement. Retained `repro-*.log`; corresponding fixed regressions pass. |
| `pnpm add @fastify/static@10.1.10 --save-exact --strict-peer-dependencies`                | PASS in isolated copy; only the compatible parent and its resolved branch updated. Narrow existing age exception retargeted.                                             |
| `pnpm quality:check` — repaired, repeated after dependency patch                          | PASS: **7 tooling, 213 tests in 42 files**, strict application/server/worker types, zero-warning lint, formatting, production build and build-policy inspection.         |
| `pnpm exec tsx --test --test-concurrency=1 server/tests/*.test.ts` — repaired and patched | PASS **47/47** in both final serial runs.                                                                                                                                |
| `pnpm exec vitest run --config vitest.sync.config.ts --maxWorkers=1`                      | PASS **8/8** atomic-outbox/API cases.                                                                                                                                    |
| `pnpm exec tsx --test --test-concurrency=1 tests/sync/*.test.ts`                          | PASS **14/14** real two-device cases.                                                                                                                                    |
| `pnpm test:production` — dependency-patched final build                                   | PASS **1/1**, including traversal/fallback non-disclosure and non-500 response, MIME/cache/security headers and secure cookie flags.                                     |
| `pnpm licenses list --json` — repeated after patch                                        | PASS inventory: **13** declared groups, no unknown group. This is not a legal compatibility clearance.                                                                   |
| `pnpm audit --prod --json` — patched                                                      | PASS, **zero** runtime advisories.                                                                                                                                       |
| `pnpm audit --json` / `pnpm audit --audit-level=high`                                     | Full inventory: **2 moderate, 1 low**, all build-only after patch; no high/critical. High-severity threshold exits 0, not an advisory-free audit.                        |
| Redacted Gitleaks candidate/staged/history/all-object/build scans                         | No findings: 366 working files, 366 staged files, 7 commits and the later 1,175-blob snapshot; exact configured-value checks also match zero.                            |
| `docker scout cves --format sarif --output ../mysql-scout.sarif local://mysql:8.4`        | UNAVAILABLE: login required; no fresh SARIF report.                                                                                                                      |

Final production frontend output is **byte-identical across all 27 files** before
and after the server dependency patch (`frontend-patch-equivalence.json`). Browser
coverage of that UI therefore remains applicable. Final precache: 28 entries /
1,291.54 KiB; entry JS 335.80 kB / 93.47 kB gzip, vendor JS 472.85 / 148.13 kB,
event-time JS 159.09 / 45.70 kB and main CSS 102.01 / 18.95 kB.

### Browser, PWA and production-browser commands

Each command below completed with one worker and no retries. Tracing was disabled
and the default allowance was 180 seconds; existing spec-specific budgets remain.
Functional, keyboard, axe, reflow, persistence and console/network assertions remain.

```powershell
pnpm exec playwright test --project=webkit --workers=1 --retries=0 --trace=off --timeout=180000 --output=test-results/final-webkit-fixed
pnpm exec playwright test tests/e2e/direction-layout.spec.ts tests/e2e/direction.spec.ts tests/e2e/habit-layout.spec.ts tests/e2e/planner-layout.spec.ts tests/e2e/workspaces.spec.ts tests/e2e/audit-civil-date.spec.ts tests/e2e/audit-draft-recovery.spec.ts --project=firefox --workers=1 --retries=0 --trace=off --timeout=180000 --grep 'Goals and Projects layouts|project tasks share identity|habit layouts|Planner layouts|Italian phone workspaces|a stored civil target|a goal overview|keeps its draft and choices' --output=test-results/final-firefox
pnpm exec playwright test tests/e2e/audit-civil-date.spec.ts tests/e2e/audit-draft-recovery.spec.ts --project=chromium --workers=1 --retries=0 --trace=off --timeout=180000 --grep 'a stored civil target|a goal overview|keeps its draft and choices' --output=test-results/final-chromium
node scripts/pwa-fixtures.mjs
pnpm exec playwright test --config playwright.pwa.config.ts --workers=1 --retries=0 --trace=off --timeout=180000
pnpm exec playwright test --config playwright.production.config.ts --workers=1 --retries=0 --trace=off --timeout=180000
```

| Final run                                            | Result                                                                                                                                      |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Complete repaired WebKit suite                       | **137/137 PASS**, 47 minutes including repeated axe scans and fixture seeding.                                                              |
| Firefox affected layouts/workflows/new regressions   | **27/27 PASS**, including all 17 original Firefox failures.                                                                                 |
| Chromium new date/copy and modified recovery harness | **10/10 PASS**.                                                                                                                             |
| Reconciled product regression                        | **411 distinct latest passes**, 137/engine; combined baseline/repaired snapshots, not a single green full default run.                      |
| Full final PWA/account/offline/update suite          | **25 PASS, 2 explicit capability skips**: synthetic worker evaluation unavailable in Firefox/WebKit. Closed-app OS push remains unverified. |
| Production CSP browser suite                         | **6/6 PASS**: all nine routes, dark theme and validated persistence at 375/1440px in all three engines.                                     |

Case-by-case reconciliation is in local `browser-reconciliation.json`; final HTML
reports and screenshots are retained locally. Representative WebKit profile values
are recorded in the performance section, not inferred from total suite duration.

### Failed and interrupted attempts retained

The original 405-case browser run was interrupted after **263 passes, 34 failures
and 108 without a completed result**: Chromium 135 passes; Firefox 118 passes/17
failures; WebKit 10 passes/17 failures. A trace-disabled Firefox probe also timed
out under concurrent load. These are not relabelled as a full-run pass. Later
isolated execution exposed the concrete Retry race in QA26-009; the fixed case
passed in 8.6 seconds, followed by the full successful WebKit run.

An early parallel repaired server run stalled with idle synthetic fixture connections
and was stopped; the exact initiating failure was not emitted. Another sync attempt
failed before collection with two Vitest fork-start timeouts. An additional
pre-build engineering attempt passed policy/format/lint/tooling, then was interrupted
while its serial Vitest worker stalled. Final complete quality/server/sync results
above are actual later passes; the initial failures/logs remain.

The focused restore-browser attempt initially passed Chromium but timed out in
Firefox/WebKit; foreground selection and the bounded two-device allowance produced
3/3 later passes. The first full patched PWA run had **24 passes, 2 skips, 1 failure**
on inactive-page Sign in. QA26-010 then passed, followed by the complete final
**25-pass/2-skip** PWA run. No force-click, removed assertion or blanket skip was used.

### Preservation and operational correction

Root **HEAD, `.env` and all 27 served files** remain unchanged. The manifest/lock and exact release-age entry intentionally record the
reviewed patch. The installed root dependency set is restored to its initial pin.

A root `pnpm exec` formatting call automatically reconciled the changed manifest
and temporarily installed the patch there. This unintended side effect was reverted
with a controlled offline frozen install against saved initial manifest/lock/config,
then the reviewed source manifests were restored. Root installed static-server
version is again **10.1.7**; isolated tested version is **10.1.10**. API/worker PIDs
were not restarted; app/worker/API read-only requests returned 200 before and after.
No personal record, production migration, distribution rebuild or public operation
was performed. Logs: `restore-installed-baseline.log`, `preservation.json`,
`live-headers.json`. Further root formatting uses the direct Node entry point.

During the final user continuation, the index changed externally: **68 files are
now staged**. The audit preserves that selection and created no commit. Read-only
staged policy reports one finding: the staged `docs/AUDIT_REPORT.md` needs formatting
and re-staging; its current working copy is formatted and contains this final
handoff. Other staged contents are preserved. Both staged and working snapshots are
screened for secrets. Update the report's staged entry after reviewing the final
document before committing; the audit does not overwrite the user's index.

Final working-tree policy, formatting, zero-warning lint and all three type checks
pass. Relative Markdown links and whitespace are reviewed; final privacy reports
cover candidate/staged files, stored objects and built assets. No application build
is needed for the subsequent documentation-only updates.

## Remaining gates and handoff

1. Resolve or specifically triage the existing MySQL high/critical image gate with
   fresh authenticated/vendor evidence. Complete owner license/rights, Git identity
   and monitored private-reporting decisions before public-source approval.
2. Review the actual prospective commit, run hosted Linux CI after an explicitly
   authorized repository setup, and retain notices. No source publication is implied.
3. Before stable v1: verify actual Gmail verification/recovery receipt, physical
   Android/iOS installation and closed-app push, manual assistive technology,
   production lifecycle/HTTPS/capacity and recovery/backup operations. Test transport
   acceptance is not proof of OS display, user reading or reliable uptime.
4. Follow up QA26-006 and historical AUD-004/006 without arbitrary major overrides
   or a design rewrite. The prior local measurements remain useful bounded evidence.
5. Local fixes require a separately authorized production rebuild/restart later.
   This audit preserves the currently served assets, credentials and personal data.

See [release readiness](RELEASE_READINESS.md) for the active publication/release
gates and [project context](PROJECT_CONTEXT.md) for the short engineering handoff.

---

## Historical Phase 6 audit — 2026-10-20

Everything below is the original dated snapshot, retained for finding IDs and
measurement provenance. It does **not** describe the current account-enabled product
or override the 2026-11-05 results above. AUD-007 is now fixed by QA26-004; the remaining
direction singular-copy part of AUD-005 is fixed by QA26-007. AUD-004/006 remain
historical open follow-ups; earlier status/count/test statements apply only to that
snapshot.

### Original final product audit

Audit date: 2026-10-20. Scope: the implemented local-first Orbit product through
Phase 6, including all nine destinations, engineering boundaries, data recovery,
security/privacy, accessibility, responsive layouts, performance, tests and docs.
No feature expansion, publication, deployment or licensing change is authorized.

## Baseline and method

The audit started on `main` at `b9d9b37` with a clean working tree. All permanent
project documents were read. The recorded Phase 6 results are historical evidence;
the results below are fresh audit execution. Node 24.17.0 / pnpm 12.10.1 on Windows.

| Fresh check                            | Result                                                                                                                                    |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Frozen strict-peer install             | Passed; lockfile unchanged, existing installation reused                                                                                  |
| Formatting and typed lint              | Passed                                                                                                                                    |
| Strict TypeScript and production build | Passed; application JS 146.85 kB raw / 36.11 kB gzip                                                                                      |
| Unit/component/database tests          | 143 passed in 27 files                                                                                                                    |
| Browser regression                     | Initial run stopped after 94 Chromium passes and partial Firefox execution to repair independently reproduced P1 defects; not a full pass |

The existing Playwright suite uses isolated browser contexts and synthetic records.
Additional diagnostic probes use a separate preview origin and fresh contexts.
No destructive recovery scenario uses a personal database. Live computer-use browser
inventory is empty; direct hands-on browser/physical keyboard evaluation is unavailable.
Scripted keyboard checks and actual screenshot inspection are reported separately.

## Initial prioritized findings

AUD-001/002 were recorded before their corresponding production repairs. Later
review added the remaining findings. P2/P3 recommendations are not automatically
implemented; their scope and impact are recorded explicitly.

### AUD-001 — P1: duplicate task completion rewrites completion history

- **Area:** Task persistence and Weekly Review accuracy.
- **Reproduce:** Complete a task on Sunday. A stale client still displays it as open
  and submits the same completed intent on Tuesday, without reopening in between.
- **Actual:** `setTaskCompleted` overwrites `completedAt` with Tuesday. Weekly Review
  moves the task from the earlier week to the current week.
- **Expected:** Repeating an already-satisfied completion intent preserves the original
  completion instant; an explicit reopen then completion may set a new instant.
- **Evidence:** [Task writes](../src/db/repositories/tasks.ts),
  [Review calculation](../src/features/review/review-rules.ts). A fresh Chromium
  diagnostic used a synthetic stale-reader simulation and observed
  `2026-10-18T19:00:00.000Z` replaced by `2026-10-20T10:00:00.000Z` without reopening.
- **Correction:** Check current persisted status inside the existing write transaction
  before writing; add cross-connection, week-boundary and reopen regressions.
- **Status:** Fixed inside the existing transaction. Two new database regressions
  failed before the repair and pass afterward; the native browser regression passed
  in all three engines. Explicit reopen/recompletion and cancelled-record reopening
  remain supported. The fix prevents new duplicate writes; older overwritten
  timestamps cannot be reconstructed without history the application does not store.

### AUD-002 — P1: routine row movement and query errors discard unsaved drafts

- **Area:** Task editor lifetime, Goals/Projects and recovery UX.
- **Reproduce:** Open Project details → Add task; enter title and description. Inject
  a project-read failure, then create a goal in another tab to invalidate the live
  query. Restore reads and choose Try loading again. Independently, edit a task
  just before local midnight and let Today advance while the draft is open.
- **Actual:** The open modal is removed during the query error; retry reopens it with
  empty title and description. At midnight the task moves into Overdue and its
  row-owned editor disappears, losing the draft without any storage failure.
  No dirty-dismissal confirmation is shown.
- **Expected:** Keep the draft mounted with its opening reference snapshot and show
  a recoverable read error; revalidate references when the user saves.
- **Evidence:** Fresh two-tab Chromium diagnostic returned zero dialogs during the
  error and empty fields after retry. Editors in
  [Project details](../src/features/direction/ProjectDetailPage.tsx),
  [Goal details](../src/features/direction/GoalDetailPage.tsx) and
  [Direction overview](../src/features/direction/DirectionOverview.tsx) are nested
  inside their query-success branch. The native probe directly verified Project task
  creation; the other sites are code-review findings. Task-row editing has a related
  unmount risk when its containing list disappears. A separate fresh Chromium
  midnight probe observed zero editors after the row moved into Overdue; only the
  original saved title remained. This ordinary automatic transition elevates the
  issue from the initial P2 recovery finding to P1.
- **Repair plan recorded before changes:** Give shared task-row editing an owner at
  the containing route's content scope, independent of individual row lifetimes.
  Keep Goal/Project forms outside query-success branches, with opening choice
  snapshots. Reuse the existing TaskEditor, repositories, native dialogs and changed-field
  patches. No draft database, new storage, state library or schema change is proposed.
  Add midnight, two-tab row movement and failed-read/retry regressions.
- **Late scope check before appointment changes:** The same independent midnight
  probe on appointment editing returned zero editors after Today advanced. Code
  inspection found EventEditor owned by CalendarEventRow in Today and Planner.
  Extend the same P1 finding to appointments: move opening event/zone snapshots
  into stable DayAppointments/WeeklyPlanner owners, reuse EventEditor and its
  changed-field save, and add Today/Planner midnight plus stale-movement regressions.
  The existing full run was kept frozen until completion; it could not prove this
  newly reproduced case. Today also nested appointments inside task-query success:
  a native injected task-read failure independently reproduced that lost draft.
  DayAppointments now stays mounted outside that unrelated query branch. Both
  appointment cases failed on their old builds before the corresponding corrections.
- **Status:** Fixed with [TaskEditorScope](../src/features/tasks/TaskEditorScope.tsx)
  and opening snapshots outside direction query-success branches. A component
  regression verifies row removal and failed-save draft retention. Eleven new browser
  scenarios cover task/appointment midnight, failed unrelated task reads, external
  completion/time movement and all eight affected direction forms. Appointment edits
  belong to stable DayAppointments/WeeklyPlanner snapshots; changed-field saves
  preserve another tab's time changes. Final cross-engine evidence is recorded below.

### AUD-003 — P3: stale uncommitted-work statement in project memory

- **Area:** Documentation and handoff accuracy.
- **Reproduce:** Compare the opening Phase 6 audit paragraph in project context with
  `git log -1` and the clean baseline status.
- **Actual:** Context says the Phase 6 changes remain uncommitted, but commit
  `b9d9b37` contains them.
- **Expected:** Preserve historical verification while identifying the committed
  implementation and the current audit's local changes accurately.
- **Evidence:** [Project context](PROJECT_CONTEXT.md#current-development-phase).
- **Recommendation:** Correct the handoff statement with the final audit update.
- **Status:** Fixed in the final context/README/roadmap handoff. Phase 6 evidence is
  explicitly historical; this audit's local repairs and external release gates are separate.

### AUD-004 — P2: unbounded open lists have measurable interaction cost

- **Area:** Today rendering and large-data performance.
- **Reproduce:** In separate fresh Chromium contexts, populate 100, 1,000 and 5,000
  open tasks scheduled on the viewed day, reload Today, then enter a quick-add draft.
- **Actual:** On the task/direction repair build before the appointment extension, ready times were 99/353/1,238 ms; automation
  fill-and-value verification took 27/136/500 ms. All rows are mounted together.
  Settings navigation plus export took 239/227/540 ms for 31,261/310,261/1,554,261-byte
  files; exported task counts matched every fixture.
- **Expected:** Normal-sized daily lists remain responsive. Larger lists should have
  an explicit rendering budget before promising heavy-dataset performance.
- **Evidence:** [Today](../src/features/today/TodayPage.tsx),
  [Whole-collection planning read](../src/db/repositories/daily-plans.ts),
  [Task rows](../src/features/tasks/TaskRow.tsx). The earlier 10,000-task suite profile
  uses completed tasks and only 100 selected-week rows, so it does not establish
  responsiveness for thousands of simultaneously open rows.
- **Recommendation:** First bound displayed rows or offer incremental disclosure,
  then profile realistic devices. Introduce virtualization only if those measurements
  justify it; no framework or rendering rewrite is applied by this audit.
- **Status:** Measured, open and nonblocking for ordinary personal lists. Samples
  include automation overhead and concurrent two-worker regression load; these are
  local observations, not mobile or browser-wide performance guarantees.

### AUD-005 — P3: singular counts use plural labels

- **Area:** Goals overview and habit-progress microcopy.
- **Reproduce:** Create one project under a goal and open Goals.
- **Actual:** The goal row reads “1 supporting projects”; a habit with one completion
  reads “1 days recorded this week”.
- **Expected:** “1 supporting project” and “1 day recorded this week”; zero/multiple
  retain the plural. Counts themselves are accurate.
- **Evidence:** [Goal rows](../src/features/direction/DirectionRows.tsx) and
  [habit progress](../src/features/habits/habit-rules.ts); directly
  inspected final-build 1440px Goals and 375px Habits screenshots in both themes.
- **Recommendation:** Apply count-aware singular/plural copy in a focused follow-up.
- **Status:** Confirmed, open, nonblocking; left unchanged under the audit's P3 policy.

### AUD-006 — P2: CSS source discovery depends on checkout context

- **Area:** Reproducible builds and source-export setup.
- **Reproduce:** Copy the same deliverable sources into a fresh isolated directory,
  install from the frozen lockfile and build without local Git metadata. Initialize
  a local Git repository there and rebuild; disable only that temporary metadata
  and build once more.
- **Actual:** Non-Git builds emitted 70.32/70.53 kB CSS (13.60 kB gzip); the Git-backed
  build emitted the same 32.74 kB CSS (7.06 kB gzip) and exact asset hashes as the
  working checkout. Source code, package manifest and lockfile were unchanged.
  Both build modes succeeded. No visible app failure was established from this difference.
- **Expected:** Build source discovery should be explicitly bounded, or setup should
  clearly require a Git-backed checkout rather than imply equivalent source exports.
- **Evidence:** [Stylesheet](../src/styles/index.css), [Vite configuration](../vite.config.ts).
  This is a controlled checkout-context observation, not a claim about every machine.
  Tailwind documents default source scanning and explicit source boundaries in its
  [source-detection reference](https://tailwindcss.com/docs/detecting-classes-in-source-files).
- **Recommendation:** Keep release builds in a Git-backed checkout now; consider
  explicit Tailwind source paths and compare Git/non-Git artifacts before changing CSS.
- **Status:** Reproduced, open, nonblocking for the tested Git-backed workflow.
  No CSS/source-scanner repair was applied during this audit.

### AUD-007 — P2: a skipped civil day can render with the following day's label

- **Area:** Civil-date display in historical/timezone edge cases.
- **Reproduce:** Use a fresh browser context in `Pacific/Apia`; create a goal with
  target date `2011-12-30` and inspect its overview label and exported record.
- **Actual:** Export retains `2011-12-30`, while the goal row displays “Target
  31 Dec 2011”. The local-noon `Date` construction normalizes that skipped civil day.
- **Expected:** A civil-date label should show the stored calendar components,
  independent of whether a corresponding local instant exists.
- **Evidence:** Fresh native Chromium goal creation/export and directly inspected
  UI text; [formatCalendarDate](../src/lib/dates.ts), used by
  [goal timeframe](../src/features/direction/DirectionRows.tsx).
- **Recommendation:** Format civil components in a timezone-independent calendar
  representation; add the skipped-day regression alongside Rome/New York cases.
  Keep appointment-instant conversion separate and preserve stored dates.
- **Status:** Reproduced, open, nonblocking for the tested ordinary Rome/New York
  workflows. This is a display defect in a specific historical zone/date combination;
  no stored-date mutation was observed. No P2 date repair was applied automatically.

### AUD-008 — P3: mobile persistence test reloads before confirming the write

- **Area:** Browser regression reliability.
- **Reproduce:** Run the existing mobile task/Inbox scenario in the full Windows
  WebKit suite. It clicks Complete and immediately reloads, then expects Reopen.
- **Actual:** One fresh full run timed out with the persisted task still open;
  the test never established that completion had committed before navigating away.
- **Expected:** Establish the application's committed-state feedback, then reload
  and assert the same persisted state. Test timing must not imply success on click.
- **Evidence:** [Mobile scenario](../tests/e2e/tasks.spec.ts), full-run JSON and
  `test-results/audit-final/tasks-mobile-task-and-Inbo-a765e-e-with-touch-sized-controls-webkit/error-context.md`
  plus its inspected screenshot. This is an observed missing synchronization point,
  not a claim that every possible persistence failure is disproved.
- **Correction:** Await the selected Top 3 button state and the checked Reopen
  control before reload. Keep the reload, reopen, edit, delete and conversion checks.
- **Status:** Fixed to make the required audit verification reliable. The corrected
  whole workflow passed in all three engines; final affected evidence is below.
  No sleep, retry allowance or weakened persistence assertion was introduced.

## Checks executed after repairs

| Check                                                                       | Fresh result                                                                                                                  |
| --------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `pnpm test`                                                                 | **146 tests passed, 27 files**; three added unit/component regressions                                                        |
| `pnpm build`                                                                | Passed strict TypeScript and Vite; assets below                                                                               |
| `pnpm lint`, `pnpm typecheck`, `pnpm format:check`                          | Passed after source/test repairs; final documentation formatting is checked again at handoff                                  |
| Duplicate-completion browser regression                                     | Three engines passed after reproducing the original failure                                                                   |
| Draft recovery targeted run                                                 | Nine Chromium cases passed                                                                                                    |
| `pnpm test:e2e --output=test-results/audit-final --reporter=list,html,json` | 312 executed: 311 passed, one WebKit harness timeout; resolved mobile workflow passed in targeted three-engine checks         |
| `pnpm audit --json`                                                         | Zero reported vulnerabilities at every severity; graph total 319                                                              |
| Fresh-directory install/build                                               | Passed using the frozen lockfile, existing pnpm content store and initially absent node_modules; Git-backed artifacts matched |

The final affected rerun executes eight specifications (draft recovery, calendar,
calendar backups, foundation, planner, planner layout, tasks and release quality):
**165 cases, 55 per engine**, against the final frozen build. **All 165 passed** in
12.0 minutes, with zero failures, skips or flaky results. Reconciliation by file,
nested suite, case and engine with the preceding full run confirms **318 distinct
cases with passing latest results: 106 per engine**, zero unresolved failures/skips/
flaky outcomes and one attempt per final case. This is combined full-plus-affected
evidence, **not a single green 318-case full execution**. The full run took 36.7 minutes;
it retains its original one-time WebKit failure in the report. Local retries were disabled.

Final application chunk: `index-XSTF-pMW.js`, **147.68 kB raw / 36.33 kB gzip**.
CSS remains **32.74 / 7.06 kB**, vendor **447.99 / 140.18 kB** and Temporal
**159.09 / 45.70 kB**. No dependency, lockfile, schema or backup-format change.

The completion regression first failed on the original timestamp overwrite, including
two database cases and one Chromium browser case, then passed after repair. Early
draft-test execution exposed an unconditional retry assumption: a successful save can
already recover the query. The test now retries only when the retry control remains
visible, retaining failure injection, draft, save and reload assertions. Initial RTL
query-option type errors and a native-method lint annotation were corrected before
the final build. Final format, lint, strict types/build, unit tests, YAML structure,
local links/anchors, UTF-8/credential/private-path inventory and Git whitespace checks
passed. Interrupted diagnostic/baseline runs are not reported as passes.

The full 312-case run completed with **311 passes and one WebKit timeout**: the
mobile task/Inbox test reloaded immediately after clicking Complete, without waiting
for committed UI state. The error snapshot showed the task still open. Its harness
now asserts the selected Top 3 state and persisted completion label/checked state
before reload; the complete mobile workflow then passed in all three engines.
No persistence assertion or reload was removed. This is not a claimed green full run.

The first appointment post-fix check passed midnight retention but used an unstable
implicit-textarea label locator after React rerender. The accessibility snapshot
still showed the saved draft and a textbox named Description. Selecting that native
textbox by role/name retained the value assertion and passed. The later unrelated
task-read regression was separately red before its correction. These intermediate
failures remain distinguished from final passing evidence.

## Functional and integration review

The following are fresh production-browser workflows backed by the corresponding
[browser specifications](../tests/e2e). They verify shared record identity rather
than treating each page as an independent data silo.

| Destination           | Examined behavior and evidence                                                                                                                                                                                                                                               |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Today                 | Task create/edit/complete/reopen/delete; scheduling versus deadlines; overdue/unscheduled; Top 3 limit and cleanup; project links; routines/appointments; midnight and reload. `tasks`, `planner`, `calendar`, `habits`, `audit-draft-recovery` specs. AUD-001/002 repaired. |
| Inbox                 | Validation, archive/restore/delete, guarded conversion and original retention on failed task insertion. `inbox` and `backups` specs; transactional repository tests.                                                                                                         |
| Habits                | Daily/weekday/weekly-target schedules, completion/undo, distinct-day progress, history correction, archive/restore/delete and independent Today integration. `habits`, `habit-backups` specs and repository tests.                                                           |
| Planner               | Monday weeks/date navigation, shared task rescheduling/unscheduling, retained project identity, separate routine context and unscheduled disclosure. `planner`/`direction` specs.                                                                                            |
| Calendar appointments | CRUD, overlapping/cross-day events, explicit timezone policy, DST gaps/repeated hours, exact unchanged endpoints and Today integration. `calendar`/`calendar-backups` specs and event-time tests.                                                                            |
| Goals                 | Independent goals, optional horizons/targets, manual achievement/reopening, pause/archive/restore, safe deletion and project association. `direction`, `direction-errors` and `direction-backups` specs. AUD-007 remains.                                                    |
| Projects              | Independent/goal-linked projects, manual lifecycle, transparent task counts, association/reassignment/detachment, shared tasks and parent deletion preserving children. Same direction specifications.                                                                       |
| Rewards               | Three source conditions, derived eligibility, explicit confirmation, unique period claims, archive/source-deletion guards and immutable redemption snapshots. `rewards` and `release-backups` specs. No purchases or automatic fulfillment.                                  |
| Weekly Review         | Actual completion-time weeks, distinct recorded habit dates, honest current direction context, empty/past weeks, optional notes/focus, stale-save protection and midnight draft ownership. `review`/`release-backups` specs.                                                 |
| Settings              | System/explicit appearance, failed preference saving, all-store export, preview/confirmation, invalid import and atomic replacement. Foundation and backup specifications.                                                                                                   |

Task/habit civil dates remain distinct from appointment instants. Source and tests
cover leap/year/month boundaries, Monday weeks, Europe/Rome and America/New_York
offset/DST behavior, midnight rollover and cross-zone event viewing. The independent
Pacific/Apia probe identified AUD-007; this prevents a claim that every historical
civil-date label is correct. Goal/project achievement history and habit schedule
revisions are intentionally absent and are not inferred by Review.

## Data integrity, migrations and recovery

[Database declarations](../src/db/db.ts), [repositories](../src/db/repositories),
[backup transaction](../src/db/backup.ts) and
[import validation](../src/lib/backup-format.ts) were examined. Schema **5** has
eleven stores. Unique compound indexes protect habit/date completions, reward/period
claims and week-keyed reviews. Repositories validate live references and serialize
conflicting writes within transactions; parent deletion detaches child work, while
claimed rewards retain history and source dependencies block unsafe deletion.

Fresh unit/browser coverage includes v1/v2/v3/v4 upgrades to v5, failed-upgrade
rollback/retry, duplicate intent/claim prevention, cross-connection operations,
failed conversion, foreign references and rollback of linked deletions. Native
browser IndexedDB supplements fake-indexeddb unit checks.

Format **4/schema 5** backup covers all eleven collections. Tested older pairs are
**1/2, 2/3 and 3/4** only. Validation rejects malformed/unknown structures,
duplicates, invalid civil dates/instants and invalid live references before writes.
Files over **20 MiB** are rejected. Preview warns which newer collections legacy
replacement clears. Cancel writes nothing. Failure at the final weeklyReviews insert
rolls back the entire prior dataset; browser tests compare exported records after
roundtrip, mutation/replacement and injected failure.

An additional isolated Chromium persistent-profile probe restored a synthetic backup
with **every store nonempty**, exported and deep-compared all eleven arrays, closed
the whole browser process, reopened the same test profile and repeated the exact
comparison. Saved reflection and redeemed history were also visible. Firefox/WebKit
process-restart persistence is not claimed. No real profile/database was opened,
cleared or replaced. Browser eviction/origin changes still require independent
private backups; storage is unencrypted and is not itself a backup.

## Design, responsiveness and accessibility

Actual final-build screenshots were opened and inspected for **all nine destinations
in both themes**, with samples spanning **320, 375, 768, 1024 and 1440 CSS pixels**.
The automated matrix covers all five widths, long synthetic text, populated/empty
states, forms, dialogs, menus and read/write errors. Representative inspected samples:
Today 1440, Inbox 768, Habits 375, Planner 320, Goals 1440, Project details 320,
Rewards 375, Review 768 and Settings 1024; additional narrow reflection-error and
destructive-confirmation captures were inspected. This is sampled visual review,
not a claim that every captured state received manual inspection.

Shared semantic tokens, system typography, restrained green accents, flat lists,
consistent button variants and native dialogs match the
[design system](DESIGN_SYSTEM.md). Long text wraps; action groups remain available
on narrow screens. Planner separates appointments/tasks/routines, while desktop
navigation becomes a dismissible mobile drawer. No decorative gradients/glow,
statistic-card grid, charts, glass effects or motivational slogans obscure daily
actions. Task/habit completion is directly available; secondary actions use named
menus, and potentially destructive actions explain consequences and initially focus
Cancel. There is no objective basis for a broad aesthetic redesign. AUD-005 is a
concrete copy inconsistency; AUD-002 was the substantial interaction defect.

Axe checks, reflow assertions, labels/names, headings, focus restoration, native
dialog containment, error/status semantics, non-color state labels, target sizing,
reduced-motion emulation and narrow 200% text sizing are exercised in browser tests.
Source review includes shared Dialog/ConfirmDialog, fields, navigation and feedback.
No observed automated violation establishes full WCAG 2.2 AA conformance.

An independent **scripted native Chromium keyboard** probe completed task creation,
habit creation/editing, appointment creation with valid default times, goal detail
navigation/achievement, reward redemption, narrow reflection save/reload and a dark
375px destructive-dialog cancellation. It used native Tab/typing/Enter/Escape;
reward-source setup used pointer actions. Cancel focus, Escape cancellation, retained
task and saved reflection were asserted. These are automated keyboard workflows,
**not hands-on human keyboard or screen-reader evaluation**. Computer-use reported
no available browser; physical phone/onscreen keyboard, screen readers and native
400% zoom remain unverified. Emulation is not hardware testing.

## Architecture and maintainability

Runtime schemas and date/domain rules are independent of React; feature UI calls
repository operations, and Dexie owns transaction boundaries. No presentation-layer
database mutations, new global state framework or redundant persistence layer were
introduced. An installed-TypeScript AST scan found **92 runtime source files and
zero static runtime import cycles**, excluding type-only imports. This does not
claim dynamic-cycle or whole-program dead-code proof.

The largest reviewed feature pages are about 300–355 lines (Review, Rewards and
Planner). Size alone did not justify extracting abstractions. Query hooks expose
loading/error/retry; forms apply changed-field patches rather than replacing stale
entities. AUD-002 required a small stable page-content task-editor scope and opening
choice snapshots, recorded in [DEC-023](DECISIONS.md#dec-023--draft-ownership-across-reactive-view-changes).
Current references are revalidated on save; deleted entities are not resurrected.
Draft survival is limited to the active page lifetime, not refresh/navigation storage.

## Security, privacy and repository review

React text rendering, Zod boundaries and strict import validation were examined.
The native browser malicious-text case renders HTML/script-like reward and reflection
content literally without DOM execution or external requests. Runtime source scans
found no fetch/XMLHttpRequest/WebSocket client, unsafe HTML sink, eval or console
logging; theme is the only localStorage value. Every browser fixture fails on
unexpected external-origin requests or page/console errors. No analytics, remote
fonts, authentication, backend or third-party runtime service was added.

`pnpm audit --json` found zero known vulnerabilities in this unchanged dependency
graph on the audit date; it is not a guarantee against unknown vulnerabilities.
All **six baseline commits** and current deliverables were scanned for credential
patterns, private keys, personal exports and generated files; none were found in the
inspected material. Ignored reports/profiles contain synthetic fixtures only.
Git has no configured remote. No commit, push, tag, license, publication or deployment
was performed during this audit.

[CI configuration](../.github/workflows/ci.yml) separates quality checks from three
browser jobs, uses the frozen lockfile, read-only contents and non-persisted checkout
credentials. Its six action references are pinned. The three unique SHAs were
independently resolved through the public GitHub API to official
[checkout](https://github.com/actions/checkout/commit/3d3c42e5aac5ba805825da76410c181273ba90b1),
[setup-node](https://github.com/actions/setup-node/commit/949feb2413d6458794dcd2491c4babbbce0c15c1)
and [pnpm/action-setup](https://github.com/pnpm/action-setup/commit/ea17c68df8912ef543352723c149a84f56e3d413)
commits. Structural YAML/command review is local evidence; **hosted CI is not verified**.
Deployment-origin headers and hosting behavior cannot be assessed without a selected
host. Backend authorization requirements are not applicable to this client-only scope.

## Performance and coverage assessment

AUD-004 records the additional open-list/export measurements, and AUD-006 records
the clean-directory build discrepancy. A fresh real-clock Chromium context on the final build returned HTTP 200, reached
Today in **268 ms** and recorded DOMContentLoaded at **95 ms**. This is a local empty
context sample under concurrent regression load. The affected suite also profiles 10,000 tasks,
100 each of goals/projects/habits/rewards and 1,500 habit dates. It asserts exactly
100 selected-week completed tasks and 100 habit summaries, exercising indexed weekly
reads. That dataset consists of completed tasks, so it cannot substitute for the
open-list diagnostic. Measurements include automation and concurrent desktop load;
none establishes INP, physical-mobile speed or a production SLA.

Final frozen-build profile measurements (milliseconds):

| Engine         | Fixture write | Review | Rewards | Projects | Planner | Today |
| -------------- | ------------- | ------ | ------- | -------- | ------- | ----- |
| Chromium       | 725           | 118    | 74      | 275      | 147     | 169   |
| Firefox        | 1,391         | 209    | 208     | 221      | 188     | 204   |
| Windows WebKit | 149,828       | 359    | 243     | 269      | 254     | 385   |

The long WebKit figure is bulk fixture preparation, not a navigation timeout or a
measurement of iPhone Safari. Older phase measurements remain explicitly historical
in project context.

Coverage is strong around transactional rules, failure/rollback, responsive states
and cross-module record identity. Twelve added browser cases per engine and three added
unit/component cases directly address defects missed by the original suite.
Remaining gaps include full real-device/AT use, maximum-size backup responsiveness,
Firefox/WebKit process restart, historic skipped-date coverage and large open-list
rendering budgets. No speculative lazy loading, memoization, cache or virtualization
was added without a measured justification.

## Findings disposition and evidence locations

| Severity | Identified | Fixed | Open |
| -------- | ---------- | ----- | ---- |
| P0       | 0          | 0     | 0    |
| P1       | 2          | 2     | 0    |
| P2       | 3          | 0     | 3    |
| P3       | 3          | 2     | 1    |
| Total    | 8          | 4     | 4    |

Applied fixes are AUD-001, AUD-002, AUD-003 and AUD-008. The P3 documentation and
harness corrections are necessary for an accurate handoff and reproducible audit,
not a general cleanup of low-priority findings. The remaining recommendations are
AUD-004/006/007 and the AUD-005 copy correction; they have not been silently resolved
or turned into unrelated feature work. README, context and roadmap distinguish this
independent audit from historical phase verification. Setup was exercised in a new
directory with no node_modules using the existing package store, not on a clean OS
or an empty network cache. Git-backed checkout is the current build mitigation. After the last source repair,
the isolated Git-backed source copy was refreshed and rebuilt: SHA-256 comparison
matched all **seven final production files** exactly, including index-XSTF-pMW.js.

Local, ignored evidence includes `test-results/history/audit-final-e2e.log`,
`test-results/history/audit-affected-final.log` and
`test-results/history/audit-reconciled.log` (JSON), `playwright-report`,
`test-results/audit-final` screenshots/attachments, `test-results/history/audit-*.log` diagnostic
outputs and scripts under `test-results` for completion, midnight, draft failure,
skipped day, keyboard, browser restart and open-list performance. Diagnostics are synthetic audit evidence;
the permanent regression sources are included in this local change under src and
tests/e2e. Artifacts were not published. The release-gate decision is owned by
[release readiness](RELEASE_READINESS.md), including unavailable checks and next actions.
