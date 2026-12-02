# Release readiness

## Orbit-Public source candidate — 2026-12-02

The current worktree resolves the npm and amd64 image blockers from the pre-publication
audit. Both npm audits and the complete advisory gate for the updated images pass.
A reviewed commit and green GitHub checks on that exact commit are still required.
See [publication](PUBLICATION.md) for the remaining owner, CI and visibility gates.

## Historical source-publication candidate — 2026-11-06

The owner authorized an isolated, single-initial-commit private GitHub repository
and delegated the license choice. MIT and a GitHub noreply author identity are
selected; required upstream notices remain. Current candidate evidence and the
authoritative hosted check links are in [publication](PUBLICATION.md).
The reviewed MySQL image and Mailpit updates supersede the old untriaged image gate:
zero unreviewed high/critical matches, with five exact-version vendor-proven FIPS
false positives retained in the raw count and expiring on 2027-02-04. Lower-severity
container and build-only npm findings remain disclosed, not silently suppressed.

Before switching public: require all checks on the exact main commit to pass,
then enable/verify GitHub private vulnerability reporting as part of the visibility
change. GitHub does not expose that endpoint on this private repository.
No stable v1.0, real phone/email acceptance or production deployment is implied.
The following dated audits are historical snapshots.

## Comprehensive pre-publication audit — 2026-11-05

**Public-source publication: NOT READY. Stable v1.0: NOT READY.** These are separate
decisions; local feature completion does not clear either. The new
[comprehensive report](AUDIT_REPORT.md) supersedes older conditional product verdicts
below and retains the original Phase 6 report explicitly as historical evidence.

Ten findings were confirmed: zero P0, three P1, six P2 and one P3. Nine are fixed
locally, including all three P1 findings; the npm advisory finding remains open.
Historical large-open-list and Git/non-Git scanning follow-ups remain separate.
No build/restart of the running installation or publication was made.

Compatible maintenance updates `@fastify/static` to 10.1.10, its lockfile and the
existing exact release-age exception. The isolated frozen install passes; production
dependency audit is **0**, with the three remaining advisories confined to build
dependencies. A temporary automatic root pnpm reconciliation was reverted; the
installed dependency set of the running instance is restored to the initial pin.
The API/worker were not restarted and served files/environment are unchanged.

| Gate                                       | Current evidence / requirement                                                                                                                                           |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Local functional/data/security regressions | See the final command ledger in [audit report](AUDIT_REPORT.md#verification-ledger); baseline, repaired and interrupted runs are distinguished.                          |
| Secret/privacy screening                   | Redacted prospective-file/history/all-stored-blob scans found no credential leak; `.env` and real data stay excluded. Scanner absence of findings is not a guarantee.    |
| Npm dependency follow-up                   | Fresh audit: 0 critical/high, 2 moderate, 1 low; controlled build/static uses reviewed. No untested major override.                                                      |
| MySQL image                                | Existing high/critical gate remains open. Fresh Docker Scout scan could not run without login; old advisory counts remain dated evidence.                                |
| Public repository                          | Owner license/material-rights/Git metadata/private-reporting decisions, prospective-commit review and hosted CI remain required. No remote/push/tag/release was created. |
| Stable v1.0                                | Above gates plus real SMTP receipt, physical Android/iOS PWA/push, manual assistive technology and production lifecycle/capacity/backup recovery remain unverified.      |
| Current running installation               | Fresh read-only HTTPS app/worker/API checks returned 200. Audit fixes are local source changes, not deployed behavior or an uptime guarantee.                            |

## Account privacy and budgets — 2026-10-27

DEC-042 addresses the scoped SEC-006/007 findings with a uniform durable recovery
queue and atomic account/request/storage limits. Local verification and known
limitations are owned by [project context](PROJECT_CONTEXT.md#account-hardening-verification-2026-10-27).
Migration 003 must be applied before the API restart; defaults need no new `.env`
values. This does not clear the independent MySQL image, license/rights/disclosure,
host-capacity or real-device/provider publication gates below.

## Public repository audit — 2026-10-26

**RED — publication is not approved.** The fresh repository audit supersedes earlier
conditional local-release language for public-source approval. Safe hardening,
secret/history coverage and verification belong in
[PUBLIC_RELEASE_AUDIT.md](../PUBLIC_RELEASE_AUDIT.md); per-package image results are
in [CONTAINER_AUDIT.md](CONTAINER_AUDIT.md). MySQL's current image still reports
high/critical matches requiring vendor/entry-point triage. Licensing, material rights,
public Git metadata and a monitored private reporting channel also need owner action.
Existing production/physical-device/accessibility gates remain independent.

## Repository engineering cleanup — 2026-10-26

DEC-040 adds native Git/CI policy, staged formatting, recorded-commit inspection
and production distribution checks. `pnpm quality:check` passes, including six
tooling cases and 212 unit/component/database cases. MySQL integration passes
23 server, eight atomic-outbox, ten two-device sync and one production case.
Final-asset PWA checks pass 22 cases with two explicit worker capability skips.
The 292-file prospective commit passes in a temporary index; the actual index and
HEAD remain unchanged. Product regression reconciles 399 distinct latest passes,
133 per engine: the full run had 391 passes/eight harness failures, followed by
14 passing targeted checks. This is combined evidence, not one green full run.
See [repository audit](REPOSITORY_AUDIT.md) for file changes, visual comparison,
commands and remaining toolchain warnings. Existing physical-device, hosted CI,
manual accessibility and unrelated product-audit gates remain pending.

## Reminder quantities and units — 2026-10-25

Quick offsets and custom Minutes/Hours/Days normalize to the existing integer-minute
contract, with equivalent duplicates, invalid custom input and over-three/seven-day
limits rejected. Legacy values, IDs, backup/schema/sync and UTC scheduling remain.
Phone focus scrolling keeps controls above the save footer. Scoped checks pass:
35 unit, 12 backend, 10 sync, 51 distinct latest browser cases (combined runs),
4 final-asset PWA cases with 2 explicit worker capability skips, strict types, lint,
formatting, whitespace and production build. See [commands and scope](PROJECT_CONTEXT.md#reminder-quantities-and-units-verification-2026-10-25).
Push transport/display were simulated; actual phone delivery, its software keyboard
and manual screen readers remain physical gates. No data/schema/environment change.

## Push test recovery and feedback — 2026-10-25

Local test sending renews the browser subscription, diagnoses changed keys, and gives
specific EN/IT provider/session/subscription/transport feedback. Safe provider reason
categories replace silent rejection. Checks pass: 18 unit, 11 MySQL/server, 6 all-engine
feedback cases, 4 PWA cases with 2 explicit worker-evaluation capability skips, strict
types, lint and build. See [evidence and limits](PROJECT_CONTEXT.md#push-test-recovery-verification-2026-10-25).
The private example VAPID contact was corrected using the existing SMTP account,
preserving keys. API/worker restart and real-phone receipt are still required; the
precise reason for earlier 403 responses was not recorded and is not claimed resolved.

## Account email recovery and feedback — 2026-10-25

Registration retries can recover an unverified account's failed email when its
password matches. Explicit progress, persistent completion, retained error inputs,
resend feedback and authentication timeouts are implemented in EN/IT. Scoped server
checks pass 11/11, unit checks 11/11 and feedback browser checks 12/12 across all
three engines, including axe/reflow. Final-asset PWA account/offline checks pass
12/12. Strict types, lint, formatting, whitespace and production build pass.
The owner's Gmail SMTP connection/authentication passes without sending a message;
actual real-inbox receipt still needs verification after restarting the API. See
[scope and commands](PROJECT_CONTEXT.md#account-email-recovery-and-feedback-verification-2026-10-25).
No credentials, personal account records, schema or deployment were changed.

## Compact pages and direct scheduling — 2026-10-25

DEC-039 implements compact desktop/phone headers, on-demand week dates, direct
Inbox/Habits bottom links, heading-first mobile dialogs and one-date appointment
entry with duration-preserving start changes. Scoped checks pass: 52 unit cases,
90 distinct latest browser cases (combined runs), 3 final-asset cold-offline cases,
strict types, lint, build, formatting and whitespace. Phone/desktop light/dark
screenshots were inspected. See [commands and scope](PROJECT_CONTEXT.md#compact-pages-and-direct-scheduling-verification-2026-10-25).
Actual OS keyboard and manual assistive-technology checks remain physical gates;
focus and a reduced viewport are covered by automation. Backend/account/push/full
service-worker-update suites were not rerun for this UI scope.

## Simpler phone Today — 2026-10-23

DEC-037 reduces the phone's default controls to Add, a view picker and on-demand
search/date. Local scoped checks pass: 18 unit tests, 33 task/mobile browser cases,
12 draft/midnight/reflow cases, a final 6-case focus/accessibility rerun, and 3
final-asset cold-offline cases across Chromium, Firefox and WebKit. Strict types,
lint, production build, formatting and whitespace checks pass. Populated phone
screens were inspected in both themes; EN/IT, 200% text and landscape were checked.
See [commands and coverage limits](PROJECT_CONTEXT.md#simpler-phone-today-verification-2026-10-23).
Physical phone and existing external release gates remain pending.

## Compact Today — 2026-10-23

DEC-036 removes the date/week/intro hero and puts a compact Tasks heading and toolbar
directly above task records. Scoped local evidence: 18 unit tests, 48 distinct latest
passing browser cases (42/45 initial with three stale date selectors, then 12/12
focused rerun), all-engine cold offline 3/3, strict types, lint and production build.
Final full formatting and whitespace checks pass.
Both themes, EN/IT, five widths, enlarged text, landscape, axe and stable midnight
drafts were checked. See [commands and limits](PROJECT_CONTEXT.md#compact-today-verification-2026-10-23).
This UI scope does not recertify backend/account/update/push or physical-device gates.

## Planner usability refinement — 2026-10-22

DEC-035 consolidates week controls and gives agenda days direct creation actions,
clear dates/counts and separate appointment/task/routine hierarchy. See the
[scoped evidence](PROJECT_CONTEXT.md#planner-usability-refinement-verification-2026-10-22)
for actual commands, browser outcomes and final offline verification. No data,
backend, migration, deployment or real-device push certification is part of this UI scope.
Local checks pass: 17 Planner/Today unit tests, 72 distinct latest browser cases
(combined initial run and documented targeted reruns), final all-engine 320px/200%
keyboard/axe checks, 3/3 final cold-offline cases, strict types, lint, build, formatting
and whitespace. Both themes, EN/IT, five widths and a narrow landscape were checked.

## Semantic visual refinement — 2026-10-22

DEC-034 adds consistent action icons, labelled priority/deadline/status colors and
clearer error surfaces. Current scoped evidence: 195 unit/component/database tests;
81 distinct latest passing browser cases across Chromium, Firefox and WebKit
(80/81 initial, then 9/9 after a disclosure harness correction); seven populated
destinations in light/dark, mobile/desktop, EN/IT, axe, keyboard and enlarged text.
PWA checks pass 22 cases with two explicit simulated-worker capability skips;
final-asset cold offline reopening passes 3/3. Strict types, lint and production
build, formatting and whitespace checks pass. See [commands and coverage limits](PROJECT_CONTEXT.md#semantic-visual-polish-verification-2026-10-22).
This UI scope does not recertify the historical backend or complete product suite.

Owner follow-up: goal/project details now place Edit/Archive at upper right and
apply green/amber/blue directly to lifecycle actions. The current status uses the
shared badge. See the [follow-up evidence](PROJECT_CONTEXT.md#direction-detail-action-hierarchy-correction-2026-10-22)
for the exact scope and checks, rather than treating the earlier badge-only polish
as verification of the corrected hierarchy.
Fresh follow-up checks pass 24/24 scoped browser cases across all three engines,
15/15 direction/Today unit tests, strict types, lint, build, formatting and whitespace.

## Phase 8 local gates — 2026-10-22

Appointment details, email compose/resources, up to three reminders, device consent,
MySQL scheduling/leased worker, foreground fallback and the custom offline worker
are implemented. IndexedDB v8 and backup v7 preserve existing queues and import
formats 1–6. These gates supersede the historical scope summaries below.

| Gate                                       | Local evidence / remaining requirement                                                                                                                                              |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Domain, migration, backup and device logic | 195/195 in a final complete run; migration/backup/outbox and native-service readiness/permission regressions pass.                                                                  |
| Backend security and reminder reliability  | 17/17 MySQL/Mailpit cases; eight reminder cases include offsets, rollback, conflicts, leases/retry/expiry, concurrent claims and stale subscription races.                          |
| Offline synchronization                    | 4 atomic IndexedDB and 10 two-device MySQL cases pass, including event extras and untouched-field rebasing.                                                                         |
| Product regression                         | 345 distinct latest cases pass (115/engine): initial full run 334/345, final UI 27/27 and disclosure 6/6. Combined evidence, not a single green full run.                           |
| PWA/account lifecycle                      | Final run 22 passed, 2 explicit worker-evaluation capability skips. All-engine offline/update/account flows pass.                                                                   |
| Engineering                                | Strict root/server/worker types, lint, formatting, clean serial production build, frozen-lockfile strict-peer installation and whitespace checks pass. Production serving test 1/1. |
| Actual push delivery                       | Not verified. Sender/subscription/permission/display transport is simulated in automation; physical OS delivery and acceptance/read distinction require real hardware.              |
| Worker operation                           | Implemented and integration-tested. Automated background launch was rejected by execution policy; start with pnpm dev:notifications.                                                |
| External release                           | Hosted CI, production SMTP/HTTPS/backend availability, physical Android/iOS installation/push, manual assistive technologies and deployment remain pending/out of local scope.      |

See [scoped evidence](PROJECT_CONTEXT.md#phase-8-verification-2026-10-22) and
[Phase 8 operations](PHASE8.md). No hosting, publication, commit or push occurred.

## Latest visual refinement — 2026-10-22

DEC-032 removes page-width caps and reduces decorative corners throughout the app.
Build/types, lint, formatting and whitespace checks pass. Isolated Chromium/Firefox/
WebKit review covers nine destinations, both themes, six viewport widths, full-width
geometry, keyboard/dialog/drawer behavior and narrow enlarged text. All 108 checked
axe scans pass. See [scoped evidence](PROJECT_CONTEXT.md#full-width-layout-and-restrained-corners-verification-2026-10-22).
This CSS-only refinement does not rerun the historical full product, backend or PWA suites.

## Today refinement — 2026-10-22

DEC-031 introduces the task workspace, unlimited favourites, compact supporting
context, additive database v7 and portable backup v6. Fresh local evidence: 180 unit/
database tests, 9 backend tests, 4 atomic sync tests, 9 two-device integration cases,
and 138 distinct passing latest browser cases. The bounded browser coverage includes
all three engines, five widths, both themes, EN/IT, keyboard/reflow/axe, task lifecycle,
backups and stable drafts. See [project context](PROJECT_CONTEXT.md#task-first-today-verification-2026-10-22)
for initial failures, corrections and limits. All 21 PWA/account cases pass across
the three engines, including a saved favourite after cold offline reopening. Types, lint, production build, formatting and whitespace checks pass.
The final mobile-filter CSS refinement passes six repeated narrow/enlarged-text
checks across all three engines; all 21 PWA/account cases also pass again against
the final production assets.
This does not rerun or recertify all 333 historical browser cases. External release
checks remain pending, and no hosting, commit, push or deployment occurred.

## Historical Phase 7 local gates — before the Today refinement

The owner approved optional MySQL accounts, offline synchronization and a PWA.
This is a new verification scope; the historical assessment below does not certify it.

| Gate                                    | Current state                | Evidence / remaining work                                                                                                                                                    |
| --------------------------------------- | ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Authentication and isolation            | Passed locally               | 9 MySQL/Mailpit integration cases cover auth/recovery/expiry/CSRF/rate limits, ownership and transaction invariants.                                                         |
| Offline synchronization                 | Passed locally               | 4 atomic IndexedDB cases and 8 two-device MySQL cases, including every collection, retries, conflicts, deletes and in-flight edits.                                          |
| Migration and backup safety             | Passed locally               | 174 unit/component/database tests include v5→v6 rollback and formats 1–4→5. Account replacement is explicit and conditional.                                                 |
| Production serving and dependencies     | Passed locally               | Built assets/API/cache headers/Secure cookies checked; patched static package pinned; zero reported dependency advisories.                                                   |
| PWA/account browser flows               | Passed locally               | Final clean-fixture run: 21/21 across Chromium, Firefox and WebKit; offline reopening, all destinations, account flows, installation states and deferred updates.            |
| Existing regression suite               | Passed latest combined cases | 333 distinct passing latest cases, 111 per engine: full run 329/333, affected 34/36, repaired Planner/five-width final run 24/24. Intermediate failures retained in context. |
| Engineering checks                      | Passed locally               | Strict types, typed lint, formatting, production build, frozen-lockfile strict-peer installation and whitespace/link checks pass.                                            |
| Hosted CI                               | Not verified                 | Workflow now includes MySQL/Mailpit, sync, production serving and per-engine PWA checks; no hosted run occurred.                                                             |
| Physical phone and assistive technology | Not verified                 | Actual Android/iOS installation, notch/keyboard behavior, manual screen readers and native 400% zoom remain external gates.                                                  |
| Hosting, SMTP and HTTPS                 | Deferred by scope            | No deployment or production email configured. Accounts currently use local MySQL/Mailpit.                                                                                    |

See [project context](PROJECT_CONTEXT.md#phase-7-verification-2026-10-22)
and [operations](PHASE7.md). Local implementation does not authorize publication.

## Historical Final Product Audit assessment

Assessment date: **2026-10-20**. Implementation through Phase 6, independently
audited from clean `main` commit `b9d9b37`. Audit repairs are local and uncommitted.
This assesses a prospective v1.0 candidate; package version remains `0.1.0`.
Detailed evidence and eight classified findings belong in the
[audit report](AUDIT_REPORT.md).

**Recommendation: Conditionally ready, with explicitly identified nonblocking
limitations.** This is a local release candidate assessment, not approval to publish
or an assertion of a fully verified stable public release. Two P1 defects were
repaired; no P0 or unresolved P1 was found in the inspected scope. Three P2 issues
and one P3 issue remain, and external checks below are unavailable locally.
Fresh verification reconciles **318 distinct cases with passing latest results**,
106 per engine, from the 312-case full run and the final 165-case affected rerun.
The full run had one WebKit harness timeout; the affected run passed all cases.
This is combined evidence, not a claimed single green full-suite execution.

## Release gates

Passed means the stated, bounded check passed. Failed identifies an observed
exception. Not verified means execution is missing, even where source review or
automation provides partial evidence. None of these gates is silently waived.

| Gate                       | Status           | Evidence and limits                                                                                                                                                                                                                                                                                                                                                                                    |
| -------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Functionality              | **Failed**       | Critical daily and integrated workflows pass targeted checks after AUD-001/002 repairs, but AUD-007 reproducibly labels a skipped historical civil date incorrectly. Stored date remains correct; this limited P2 exception needs correction or explicit acceptance before tagging. Latest full-plus-affected evidence is complete; the remaining date-label exception is not hidden by passing tests. |
| Data integrity             | **Passed**       | Transactional reference/deletion rules, duplicate-intent/claim protection, native older-schema upgrades, failure rollback and current-record preservation tested. No schema change for repairs.                                                                                                                                                                                                        |
| Backup and recovery        | **Passed**       | Eleven-store roundtrip/rollback, invalid imports, formats 1/2/3 normalization into current format 4 and safe cancellation tested. Additional all-store exact comparison survives a full Chromium process restart. This does not cover browser eviction.                                                                                                                                                |
| Security and privacy       | **Passed**       | Local-client source/network/input/history review; zero reported dependency vulnerabilities; hostile text remains literal. No unexpected external requests in checked browser workflows. This is not a penetration-test or future-vulnerability guarantee. Hosting headers remain unverified.                                                                                                           |
| Design consistency         | **Passed**       | Actual screenshots of all nine destinations inspected in both themes, spanning five widths; common tokens, rows, typography and dialog patterns. AUD-005 singular/plural copy remains.                                                                                                                                                                                                                 |
| Mobile responsiveness      | **Passed**       | Browser-emulated 320/375/768/1024/1440 widths, long text, dialogs, navigation, errors and 200% text checks. Physical phones and onscreen-keyboard obstruction are **not verified**.                                                                                                                                                                                                                    |
| Accessibility              | **Not verified** | Axe, semantics/focus/reflow checks and seven independent scripted native keyboard flows provide partial evidence. Hands-on keyboard evaluation, screen readers and native 400% zoom are unavailable; WCAG 2.2 AA conformance is not claimed.                                                                                                                                                           |
| Automated tests            | **Passed**       | 146 unit/component/database tests; strict types/build, lint and format passed. Final affected browser run: 165/165; reconciled fresh coverage: 318 distinct passing latest cases, 106 per engine, no unresolved failure/skip/flaky outcome. Original full-run timeout remains documented.                                                                                                              |
| Cross-browser verification | **Passed**       | Reconciled Chromium/Firefox/WebKit workflows and final affected regressions passed on Windows. This does not establish actual macOS/iOS Safari behavior or Firefox/WebKit process-restart persistence.                                                                                                                                                                                                 |
| Performance                | **Passed**       | Bounded local startup/navigation, weekly-index dataset and export checks completed. AUD-004 records measurable slowdown with 5,000 simultaneously open rows; no physical-mobile or INP/SLA claim. Large Windows WebKit fixture writes are a known environment limit.                                                                                                                                   |
| Documentation              | **Passed**       | Required report/readiness and living docs updated; links/anchors, encoding, privacy inventory, formatting and whitespace checks passed. Fresh-directory frozen install/build used a reused package store; all seven final Git-backed build files match. AUD-006 remains a setup limitation.                                                                                                            |
| GitHub and CI              | **Not verified** | Local commands, workflow structure, permissions, frozen install and official action SHAs examined. No remote is configured and no hosted Actions run exists in this audit. No public repository/release was created.                                                                                                                                                                                   |

## Conditions and prioritized next actions

1. Review the focused audit diff and passing evidence before committing. Preserve
   historical phase evidence and the eight classified findings; no commit was made here.
2. Before v1.0 tagging, correct or explicitly accept **AUD-007** (skipped civil-date
   label), **AUD-004** (large open lists), **AUD-006** (Git-dependent CSS discovery)
   and **AUD-005** (singular/plural copy). Recommended order is date regression,
   deterministic source scanning, measured list budgeting, then copy. Release builds
   should currently use a Git-backed checkout; avoid heavy-list performance promises.
3. Run hosted Linux quality/three-engine CI after the owner selects a remote. Perform
   hands-on keyboard/screen-reader/native-zoom and physical-phone checks, especially
   form inputs, navigation, confirmation and recovery. Address any P0/P1 discovered.
4. Owner decides the public repository, license, hosting/origin, release version and
   whether any documented P2/P3 risk is accepted. Validate the selected host's asset
   paths/privacy/headers and keep a private backup before moving real data between
   origins. Only then authorize publication and tagging separately.

No new feature phase, release version bump, license, commit, push, tag, publication
or deployment was performed. Hosting, real-device and assistive-technology checks
remain release work rather than evidence of an existing failure. The conditional
recommendation must be revisited if those checks expose a blocker.
