# Project context

## Project overview

Orbit is a local-first Personal Life OS. Today combines tasks, appointments and
personal routines; Inbox captures thoughts; Planner places commitments in a week or month.
Activities may stand alone. Personal and spiritual life belong here without compulsory
scores, streaks or productivity pressure.

## Current development phase

**Publication candidate remediation (2026-12-04).** The mobile Planner reserves
room for Search and Import at 320px. Registration queues verification in MySQL
and responds without waiting on SMTP. Signed-in resend retains direct feedback.
Migration 004 leaves the recovery queue intact. Argon2 0.45.2 writes canonical
hashes. The production frontend includes the original MIT notice.

The local candidate passed `pnpm quality:check` (269 app and ten tooling tests),
`pnpm test:server` (48), `pnpm test:sync` (nine client and 17 MySQL),
`pnpm test:e2e --workers=2` (522 across Chromium, Firefox and WebKit),
`pnpm test:production:browser` (six), and `pnpm test:pwa` (40 with two existing
simulated-push skips). The Ubuntu browser probe reproduced the original toolbar
wrap and confirmed the candidate fits at 320px in both languages on all three
engines. Account checks used disposable MySQL and Mailpit.

The candidate requires both hosted workflows on the exact commit before source
publication. The self-hosted instance and physical devices have their own
verification gates. See [Publication](PUBLICATION.md) and DEC-051.

**Mobile Planner toolbar (2026-12-04).** Readable view labels and aligned
actions fit at 320px. The isolated production build and lint passed. Playwright
passed all 60 cases in `planner-month`, `planner-mobile-views` and `planner`
across Chromium, Firefox and WebKit, including 200% text and keyboard use.
Visual checks used 320, 375 and 414px viewports.

**Appointment locations (2026-12-03).** The feature branch adds an optional
place to the appointment editor, details, reviewed ICS import and local search.
Google Maps and Apple Maps receive a destination only when the user requests
directions. A synthetic two-build test with the c40d374 browser bundle and
the updated server preserved a place across an older client's rename and an
upgrade with offline work pending. [Data compatibility](PHASE7.md#upgrading-devices-that-store-appointment-locations)
and [ICS behavior](ICS_IMPORT.md) cover the operating details. No SQL migration
or new package is required.

Local verification on 2026-12-03/04 used synthetic data. The quality gate
passed 269 unit/component/database and ten repository tests. The server suite
passed 47 cases. Sync passed nine client and 17 MySQL cases, including lost
legacy acknowledgements, explicit field deletion and conflict review. A real
c40d374 client edited a v2 record, upgraded with pending work, and refused a
downgrade on the same profile. The latest client reopened the complete record.
Production serving passed one integration and six browser checks. The PWA
suite passed 40 cases in three engines, with two configured skips for simulated
push injection outside Chromium.

The first complete browser run passed 484 of 513 cases. All 29 remaining cases
subsequently passed across focused runs. A WebKit trace attributed 77 seconds
to inserting the 5,000 synthetic records. Archive setup now has a separate
fixture deadline, preserving the original 90-second search and accessibility
budget. The maps preference test selects the named combobox. All 24 search
and ICS browser cases then passed with one worker. These results span several
runs. Native map-app handoff, the OS clipboard and physical notification delivery
still need a phone. The existing Month screenshot remains representative.

**Source publication recheck (2026-12-03).** The README now covers local setup,
optional sync, backups, and development. Its Month screenshot comes from the
running production preview using a fresh browser context with example records.
The clean Git clone passes frozen strict-peer installation and a Chromium guest
smoke test from `pnpm dev`, including Month and the calendar import control.

The recheck covered the six commits leading to the verified `c142147` baseline,
ten retained GitHub Actions logs, and the six retained browser diagnostic sets.
Redacted secret scans reported no matches. The browser trace archives contain
119 captured requests, all to loopback. npm production and development audits
report zero advisories. This change updates documentation and the screenshot.
Use Actions to verify both workflows on the exact publication candidate.

**Hosted browser follow-up (2026-12-02).** For commit `43c7648`, the GitHub
quality and backend jobs and the separate security workflow passed. Chromium,
Firefox and WebKit failed the Month reflow check at 1024px and 200% text before
reaching the Axe scan. The horizontal overflow was reproduced locally on
Windows and Ubuntu 24.04 with the pinned Playwright browsers.

The Planner command groups now wrap within the available content width.
Notification activation waits for the current account's device binding and shows
the preparation state in both languages. The notification end-to-end test holds
account initialization until it verifies that activation is disabled, then
exercises the original notification error and recovery paths.

`pnpm quality:check` passes with 263 application and ten tooling tests. On
Windows, the 1024px Month check passes in all three engines, including Axe
and keyboard checks. The notification feedback test passes 18 runs (three
engines, two languages, three repetitions), and seven Chromium PWA account
and worker cases pass with synthetic data. All these targeted runs use zero
retries.

The Ubuntu browser run passed 105 targeted cases across the same three engines.
Two pre-push runs timed out in the 5,000-appointment component test. It now counts
rendered result rows directly and scopes filter lookups to the search form. The
record count, pagination assertions and five-second timeout are retained.

**Orbit-Public publication remediation (2026-12-02).** DEC-049 updates the
dependency lockfile, both Compose images, and the security CI pins. The npm full
and production audits report zero advisories. A fresh Grype database confirms
zero blocking amd64 image matches. Five exact MySQL FIPS mismatches and nineteen
medium matches across both images remain visible. [Container audit](CONTAINER_AUDIT.md)

- `pnpm quality:check` passes with 263 unit/component/database and ten tooling
  cases. Lint, format, TypeScript, repository policy and production build checks
  pass. All 29 built files match the browser-tested distribution by SHA-256.
- A clean frozen strict-peer install with the approved Argon2/esbuild lifecycle
  scripts passes on Windows and Linux amd64 with Node 24.17.0 and pnpm 12.10.1.
  Cross-spawn 7.1.0 failed the Windows install. The 7.1.2 release preserves the
  security fix and resolves the Windows batch-shim regression.
- Against disposable MySQL 8.4.13.1 on port 3309 and Mailpit 1.34.1,
  `pnpm db:migrate` passes. `pnpm test:server` passes 47 cases and
  `pnpm test:sync` passes eight IndexedDB/outbox and 15 MySQL cases. One production
  API/static case and six production browser/CSP cases pass.
- A targeted Playwright run passes 63 cases on Chromium, Firefox and WebKit
  without retries. Coverage includes appointment editing/deletion, search,
  iCalendar import, installed entry and mobile Planner through 320px. The
  initial run at a different origin was stopped because the privacy assertions
  require the standard E2E origin. The final run uses the standard origin with
  loopback IPv4 binding.
- The production PWA suite passes 40 cases across Chromium, Firefox and WebKit,
  with two existing worker-evaluation capability skips in Firefox/WebKit.
  The tested production worker precaches all destinations and assets and waits
  for controlled tabs to close before activating an update. Push is simulated.
- Gitleaks reports zero matches on the prospective source tree and reachable Git
  history. CycloneDX reports cover 619 installed dependency components and 136
  production components. Reports and logs remain under ignored
  `test-results/publication-remediation/`.

The candidate needs a reviewed commit and green exact-commit hosted checks. The
full E2E matrix, other image architectures, existing-volume upgrades and physical
phone push remain unverified in this pass. The live installation and private
remote were left in place. [Publication gates](PUBLICATION.md)

**ICS installation and runtime restart — verified (2026-12-02).** The owner requested
restarting the existing installation. Its API/worker and MySQL were stopped; started
the existing MySQL container with `docker compose start --wait mysql`, without image
or volume replacement. Installed this checkout's already-verified `dist` in the
original runtime, preserving all 22 previous hashed assets and a complete local
rollback copy.
All 29 candidate files match live Tailscale SHA-256 checks. Runtime server/shared
sources are identical between checkouts; no migration, dependency installation,
environment, session, Tailscale or Git-index change. API and reminder worker are
running with empty error logs, and local/Tailscale database health returns HTTP 200.
Isolated Chromium contexts at 375px Italian/dark and 1440px English/light verify the
live ICS dialog/preview/cancel with zero page errors; no personal account or record
was accessed or written. The ignored smoke check is `test-results/ics-live-check.mjs`.
Existing PWA windows must close to activate a downloaded update. Physical phone/file
picker and real email/push delivery remain unverified. No commit, push or visibility change.

**Reviewed ICS invitation import — implemented and locally verified (2026-12-01).**
DEC-048 adds Planner Import .ics, local bounded parsing with unmodified ical.js 2.2.1,
EN/IT checkbox preview, UTC/IANA/custom-zone handling, meeting/resources/contacts,
conservative duplicate protection and atomic appointment/outbox writes. File alarms
remain off; unsupported dates/series/cancellations are explicitly explained.
[ICS import](ICS_IMPORT.md) owns exact behavior/limits and source/privacy boundaries.
No schema, backup or API change, mailbox access or live deployment.

Initial targeted parser/repository verification found two issues: image-attribute
URLs were treated as resources (now excluded while retaining inert notes), and a
table-hook outbox failure injector did not reach DBCore (now injects at native IDB).
The corrected targeted run passes 14/14. An initial gate also caught a render-time
ref read and a control-character regex; both were corrected without exclusions.

Executed final checks:

- `pnpm quality:check` passes: 263 unit/component/database and ten tooling tests,
  formatting, zero-warning ESLint, app/server/worker strict types, production build
  and distribution audit. The build retains the pre-existing pre-paint-script and
  Workbox option advisories and now reports a 550.99 kB vendor chunk warning;
  no threshold was raised. Precache contains 28 entries (1407.30 KiB).
- Isolated `MYSQL_PORT=3309 pnpm test:sync` passes eight IndexedDB/outbox and
  15 SQL/two-device cases, including the new ICS import/field-preservation case.
  Those eight unit cases also occur in the full unit suite above. Fixtures use
  disposable MySQL/Mailpit only, with no real email or push delivery.
- `pnpm exec playwright test tests/e2e/ics-import.spec.ts tests/e2e/appointments.spec.ts tests/e2e/planner-mobile-views.spec.ts --workers=2 --retries=0 --reporter=list --output=test-results/ics-browser-final`
  passes 36/36 across Chromium, Firefox and WebKit. Covers preview/cancel/selection,
  unsupported records, inert hostile notes, meeting links/contacts, edit/reload,
  duplicate protection, backup export, failed batch/retry, 50/55-row pagination,
  EN/IT, both themes, phone/desktop, keyboard/focus, 320px/200% reflow and axe.
  The initial 33/36 run exposed a test that reopened import while the intentionally
  retained detail URL still had a modal open. Closing the detail fixes the harness;
  the complete final 36-case run passes without deadline changes or removed assertions.
- `node scripts/pwa-fixtures.mjs`, then `MYSQL_PORT=3309 pnpm exec playwright test --config playwright.pwa.config.ts tests/pwa/ics-import.spec.ts tests/pwa/offline.spec.ts --workers=1 --retries=0 --reporter=list --output=test-results/ics-pwa`
  passes 15/15 across all three engines: cold offline file import/reopen/deduplication,
  full destination/assets/fonts precache, API-cache exclusion, two-version updates
  preserving drafts and installation states. No skipped case.
- Final changed-test formatting/ESLint pass. English/light desktop and Italian/dark
  phone screenshots at normal and 200% text were inspected. The exact upstream MPL
  license matches its distributed copy; bundled notices and source availability exist.
  Synthetic artifacts remain ignored under `test-results/ics-*`.

A separate production dependency audit found seven advisory entries in unchanged
pre-existing packages; none of those paths includes ical.js. This is not a clean
security-audit result. [Publication security boundary](PUBLICATION.md#security-boundary)
owns counts, affected packages and the unresolved update gate; runtime exploitability
was not assessed or remediated in the file-import scope.

Existing source work is preserved. Original runtime, `.env`, user databases and
Tailscale configuration are untouched; no restart, commit, push or deployment.
The temporary test containers/anonymous volume are removed after verification.
Handoff: inspect `src/features/calendar/ics/`,
`src/db/repositories/calendar-import.ts`, `tests/e2e/ics-import.spec.ts` and
`tests/pwa/ics-import.spec.ts`. Physical mail-download/file-picker flow, real provider
invitation files and manual assistive technology remain unverified. Address the
separately recorded dependency findings before claiming publication readiness.

**Appointment search and installed start — implemented, verified and installed (2026-11-13).**
DEC-047 adds transient, device-local appointment search, normalized title/note word
matching, All/Upcoming/Past, 50-row progressive rendering, existing appointment
actions and Show in planner. DEC-045 now resolves marked/legacy standalone entry
once before the router without redirecting browser deep links or foreground resume.
Search subscribes only for nonempty input and reuses its collection while typing;
editors/date/view survive modal interactions. UTC boundary records remain readable;
Show in planner is disabled when the viewing-zone civil day exceeds calendar bounds.
No schema, API, dependency, synchronization contract or backup change.

Verification:

- `pnpm quality:check` passes: 249 unit/component/database and 10 tooling cases,
  formatting, lint, all TypeScript projects, production build and distribution audit.
  Follow-up refinements to browser tests pass their formatting/ESLint checks.
- With isolated `MYSQL_PORT=3309`, `pnpm test:sync` passes 8 unit and 14 SQL cases;
  those 8 unit cases are also included in the 249 above.
- Three-engine browser coverage is 99 unique current cases. The seven-spec
  `playwright test` run (two workers, no retries) passed 98/99; Windows WebKit
  timed out in the new enlarged-text stress case's repeated 50-row axe scan.
  The refined stress case retains 5000 records, read-error retry, 50/100-row
  paging and 50-row reflow at 200%, then audits a focused result at 200% with all
  axe rules. Its three-engine follow-up passes without increasing the 90s budget.
  This reconciles 96 unchanged passes plus three current stress passes, not one
  all-passing 99-case command. Other cases cover both themes/languages, 320–1440px,
  month navigation, keyboard/focus, stable drafts, appointment actions and cross-tab reads.
- Current PWA coverage is 37 passes and two existing CDP push-simulation capability
  skips across 39 unique cases. The initial 36-case run had 30 passes, two skips,
  three new standalone tests expecting browser-only readiness copy and one inherited
  WebKit account-case timeout. Standalone tests now await the actual active worker;
  all three pass. Trace inspection located the cumulative 60s account deadline at
  the final return-to-account synchronization; Windows WebKit also logged internal
  network errors during cleanup. Connectivity/date/isolation and returning to saved
  work are now separate cases with all assertions retained, explicit foreground
  interaction and unchanged 60s budgets; all six cases pass on three engines.
  Cold legacy/marked offline launches, search, cloud updates, active-query clearing
  on account switch, API-cache exclusion and conservative two-version updates pass.

Synthetic reports/screenshots remain ignored under `test-results/search-regressions/`,
`search-stress-final/`, `search-pwa/`, `search-pwa-final/`, `search-account-split-final/`
and `runtime-deployment/`. Mobile Italian/dark and desktop English/light search
screenshots were inspected. The disposable MySQL/Mailpit containers, volume and
network were removed; both existing MySQL services remain healthy.

Installed the verified frontend in the existing checkout and restarted only its API.
All 27 new distribution files match live Tailscale SHA-256 checks; all 19 previous
hashed assets remain served for open clients. Local/Tailscale database health passes;
API/reminder worker remain active with empty error logs. Live isolated Chromium
contexts at 375px Italian/dark and 1440px English/light verify saved startup choice,
legacy standalone/browser-link precedence, search/details/deletion and cold offline
search, with zero page errors. No personal workspace was opened or edited.
The previous distribution is retained locally for rollback.
No backend source, environment, database, session, Tailscale configuration, Git index,
commit or push change. Existing PWA windows must close to activate the downloaded update.
Physical phone icon launch, system keyboard/manual assistive technology and actual
push delivery remain unverified; simulated standalone startup is not a phone claim.
Handoff: inspect `src/app/initial-entry.ts`, `src/features/planner/AppointmentSearch.tsx`
and `appointment-search-rules.ts`; confirm cold icon launch on the owner's phone.

**Delete from appointment details — implemented and installed (2026-11-13).**
The owner explicitly requested Delete in the detail opened from Calendar. Added
the existing red/trash Delete action alongside Close/Edit in
`src/features/calendar/AppointmentRoute.tsx`, reusing `ConfirmDialog`, translated
labels and `deleteCalendarEvent`. Cancel/Escape restores focus to Delete; failures
retain the record for retry; success closes the detail and clears its URL parameters.
The existing row-menu action and data/sync/schema contracts are unchanged.

`pnpm quality:check` passes (227 unit/component/database and 10 tooling checks,
formatting, lint, all TypeScript projects, production build and distribution audit).
The initial scoped three-engine browser run had 15 passes and three Italian cases
blocked at backup export by an English-only test-helper selector. The localized
helper now accepts the Italian label while preserving its English default; its
follow-up formatting/ESLint checks pass. The corrected
`pnpm exec playwright test tests/e2e/appointment-detail-delete.spec.ts --retries=0 --workers=1 --reporter=list --output=test-results/detail-delete-final`
passes all six new cases across Chromium/Firefox/WebKit, without changing deadlines
or removing assertions. Together with the 12 passing existing resource/Italian UI/
CRUD/deletion-error cases from the initial run, this covers 18 unique current cases.
New cases verify desktop canvas and phone detail entry, confirmation/cancel/Escape,
focus, 44px targets, axe, failed writes/retry, reload and backup absence after deletion.
Synthetic mobile/dark/Italian and desktop/light/English screenshots were inspected.

Installed only the verified frontend and restarted the existing API. Local/Tailscale
health passes; all 27 new distribution files match SHA-256 and all 18 previous hashed
assets remain served. Live isolated Chromium guest contexts verify creation, detail
deletion/cancel/focus and reload at 375px Italian/dark and 1440px English/light,
with zero page errors. No personal workspace was opened or edited. API/reminder worker
remain active with empty error logs. The rollback distribution is retained locally.
Ignored live checks/screenshots are in `test-results/runtime-deployment/`.
Existing PWA windows must close to activate the downloaded update. No backend,
environment, database, session, source commit or push change. Physical phone,
manual assistive technology, real push and the full PWA/sync suites were not rerun.

**Distinct mobile Planner views — fixed and installed (2026-11-13).** The owner
reported identical Calendar/Agenda behavior on the phone. DEC-046 revises the
responsive day-row selector: below 1024px, Agenda/Elenco displays every day of the
week; Calendar retains its selected-day fallback and Month its selected-day detail.
Existing selection/focus, counts and command-bar editors remain; desktop, data and
sync behavior are unchanged. Source: `src/styles/planner.css`; behavioral coverage:
`tests/e2e/planner-mobile-views.spec.ts`.

`pnpm quality:check` passes (227 unit/component/database and 10 tooling checks,
formatting, lint, all TypeScript projects, production build and distribution audit).
`pnpm exec playwright test tests/e2e/planner-mobile-views.spec.ts tests/e2e/planner.spec.ts --retries=0 --workers=1 --reporter=list --output=test-results/mobile-views`
passes all 27 cases across Chromium/Firefox/WebKit: four new viewport/language/theme
variants per engine plus five existing Planner regressions. Coverage includes 320px
at 200% text, 375px phone, 768px landscape and 1023px; selection/focus, creation,
view persistence, counts, task records, month switching, reflow and axe checks pass.
Synthetic 375px/light/Italian and 320px/enlarged/dark screenshots were inspected.

Deployed the verified frontend to the existing installation and retained the previous
distribution locally for rollback.
Local/Tailscale database health passes; all 27 new distribution files match their
SHA-256 hashes and all 16 previous hashed assets remain available. Live isolated
Chromium contexts verify distinct views, Month/preferences and offline reload at
375px Italian/dark and 1440px English/light, with zero page errors. API/reminder
worker run with empty error logs. No database, environment, backend, session,
Tailscale configuration, source commit or push change. PWA updates still wait for
all existing Orbit windows to close. Physical-phone/manual-AT/push delivery were
not tested; the full three-engine PWA suite was not repeated for this CSS-only fix.

**Installed frontend update — owner-authorized and verified (2026-11-13).**
The owner subsequently requested the new changes in the existing installation.
Built this checkout with `pnpm build`; all TypeScript projects and the production
build pass, as does `pnpm build:audit`. Replaced only the original checkout's
served `dist` and restarted its API. Runtime server/shared source files match
between checkouts; no backend source, dependency, environment, SQL migration,
database, session or Tailscale configuration was changed. The existing reminder
worker remains running with an empty error log.

Live local and Tailscale health checks pass. SHA-256 comparisons confirm all 27
new distribution files are served exactly; all 14 previous hashed assets remain
available for older open clients (two needed retention alongside the new build).
Isolated Chromium guest contexts at 375px Italian/dark and 1440px English/light
pass Month rendering, keyboard selection, remembered view after reload, start-page
settings and horizontal-overflow checks, with zero page errors. Both screenshots
were inspected. The ignored smoke script/artifacts are in
`test-results/runtime-deployment/`; no personal workspace was opened or edited.

The complete previous distribution, file hashes and deployment logs are retained
locally for rollback.
Existing PWA windows retain their current version until all Orbit windows close;
no forced reload, storage clearing or service-worker removal was performed.
Physical-phone behavior and real email/push delivery remain unverified.
No source commit, GitHub push or repository visibility change was performed.

**Month overview and navigation — implemented and locally verified (2026-11-13).**
Owner approved DEC-045: Month joins Calendar/Agenda with full-grid appointment/open-task
counts and existing selected-day rows/editors. Month/year jump replaces only Planner's
native date jump. Device-only start/view preferences preserve Today defaults, deep
links and session-only date selection scoped to the active workspace. No schema,
backend, backup or dependency change. Implementation/testing were confined to
`Orbit-Public`; the separately authorized installed frontend update is recorded above.

Handoff: inspect `src/features/planner/PlannerPage.tsx`, `MonthCalendar.tsx`,
`month-rules.ts` and `src/app/providers/NavigationPreferencesProvider.tsx`.
Verification (2026-11-13):

- `pnpm quality:check`: 227 unit/component/database tests and 10 repository/tooling
  checks pass, including formatting, lint, all TypeScript projects, production build
  and distribution audit. New date/preference/query tests also pass on Linux (14).
- With `MYSQL_PORT=3309`, `pnpm test:sync`: 8 unit and 14 isolated MySQL integration
  cases pass; those 8 unit cases are also included in the 227 above.
- Linux Node 24.17.0 frozen/strict-peer installation and production build pass.
  Current browser coverage is reconciled across two three-engine runs: 108 passing
  Calendar/Planner/month/layout cases, plus 18 passing compact-page/appointment-draft
  cases. The 117-case initial run had 116 passes and a Firefox timeout in the old
  combined compact-page case; the latter is superseded by the passing cases split
  by theme. Both Planner layouts and compact-page checks retain all assertions and
  existing deadlines, with each theme isolated in a fresh case. This is 126 unique
  current cases across Chromium, Firefox and WebKit, not one 126-case command.
- `playwright test --config playwright.pwa.config.ts --retries=0`: 28 pass, with
  the existing two Chromium-CDP push-simulation capability skips in Firefox/WebKit.
  Cold offline opening, all destinations/assets/fonts, API-cache exclusion,
  root start preference, account/date isolation and two-version draft preservation
  pass on all three engines. Push transport remains simulated.

Scoped browser commands used `playwright test` with the five `calendar`,
`compact-experience`, `planner`, `planner-layout` and `planner-month` spec files
(two workers, no retries), followed by `compact-experience` plus
`audit-draft-recovery` filtered to mobile shortcuts, one-date entry, compact pages
and appointment edits (one worker, no retries). Reports/screenshots are synthetic,
ignored artifacts under `test-results/agenda-linux/results/`. Phone dark/Italian
and desktop light/month screenshots were visually inspected. Read failures, stale
periods, shorter months, years 1/9999, DST/midnight overlap, date-prefilled creation,
in-flight editor ownership, invalid/blocked preferences and cross-tab behavior
have explicit regressions. The PWA manifest now enters the bare route so installation
respects the device start preference; explicit deep links still win.

Initial simultaneous Windows browser jobs were interrupted after existing time
budgets were exceeded; an isolated 320px legacy-layout rerun passed. Final browser
results above use the isolated Linux runner without changing assertion deadlines.
Temporary SQL/SMTP/browser containers, their test volume/network and the owned
verification image were removed after reports were copied. The original MySQL
volume is preserved. Runtime/hosting and source publication remain separate gates.

Physical phone installation, system keyboard/assistive-technology checks and actual
push delivery remain unverified. Before the separately authorized update above,
implementation performed no deployment/commit/push, and the original served index
retained its 2026-10-28 modification time. This is historical preservation evidence.

**Source-publication preparation — 2026-11-06.** Owner authorized completing the
publication work, including a clean private repository with one initial commit,
and delegated the license choice. The isolated checkout is `Orbit-Public`, with
canonical remote `https://github.com/gurmilans-dev/Orbit`, MIT and GitHub noreply
commit identity. The original checkout/index/history, served assets, environment
and existing MySQL volume are preserved. See [publication](PUBLICATION.md) for
the candidate verification and hosted status links. MySQL 8.4.13 is digest-pinned
and removes unused MySQL Shell/Python; Mailpit is pinned to 1.33.0. Full Grype
reports retain five vendor-proven FIPS false positives; exact-version expiring
exceptions reject new high/critical findings. Scheduled source/container scanning
and Dependabot maintain this boundary. Backend integration files run serially to
avoid the previously observed fixture contention. No app/domain/design change.

Handoff: use the new checkout for the clean source candidate. Inspect
`docs/PUBLICATION.md`, `docker/mysql/Dockerfile`, `security/container-exceptions.json`,
`scripts/check-container-audit.mjs` and `.github/workflows/`. Hosted Actions owns
the exact main-commit result. Public visibility and its private-reporting activation
remain deliberate publication steps; stable-v1 and deployment gates stay open.
The following status snapshots are historical and superseded where stated.

**Comprehensive pre-publication audit — completed (2026-11-05).** Current verdict: NOT READY for
public-source publication and separately NOT READY for stable v1.0; see the current
[audit report](AUDIT_REPORT.md) and [release gates](RELEASE_READINESS.md). This audit
preserves the pre-existing dirty tree at `a9d19dd` and the running production assets.
It fixes a password-reset/login race, concurrent-registration 500, stale reviewed
account-backup replacement, historical skipped-civil-date formatting, English singular
project copy, the misspelled production-test script, failed-fixture cleanup and a
transient Retry-button race in the recovery regression and background-page account
test interactions.
DEC-043 records the existing invariants enforced by these repairs. No domain/schema,
backup format, approved design, environment, personal data or deployment change.
A compatible `@fastify/static` patch to 10.1.10 and its lockfile remove the affected
runtime dependency paths; the existing exact release-age exception targets this
reviewed version only. Frozen strict-peer install passes in the isolated copy;
runtime audit has zero advisories, with two moderate/one low build-only advisories.
The running installation's dependency set is restored to its initial pin after a
temporary automatic pnpm reconciliation; the tested patch is installed only in the
isolated copy. The
high/critical MySQL image gate remains, with a fresh Scout scan unavailable
without login. License/rights/metadata/private-reporting decisions and hosted CI,
real phone/push/email/manual-accessibility checks remain external gates.

Handoff: inspect `server/auth.ts`, `src/sync/engine.ts`,
`src/features/settings/BackupControls.tsx`, `src/lib/dates.ts`, their regression tests
and the [audit verification ledger](AUDIT_REPORT.md#verification-ledger). Local synthetic verification ran in an isolated
Git-backed copy under ignored `test-results/comprehensive-audit-20261105/`; no root
build/restart, actual account action, public remote or Orbit commit was performed.
Keep further verification isolated while the API serves root `dist/`. Root pnpm
commands may automatically reconcile changed manifests; use direct Node tool entry
points for read-only/format checks there. Applying the reviewed patch later needs
an explicitly authorized frozen install, build and process restart.

**Operational recovery (2026-10-30).** A fresh check found the Tailscale frontend
reachable but API health returning 500, Docker Desktop's Linux engine stopped and
no reminder worker. Started Docker Desktop and the existing `orbit-local-mysql-1`
with `docker compose start --wait mysql`; no image/container/volume replacement.
The already-running production API reconnected and HTTPS health returned 200.
SQL migrations 001–003 were already present; no migration was executed. Started
the existing reminder worker hidden, using the current root `.env`, with logs in
ignored `node_modules/.cache/orbit-runtime/`. No environment/domain-source change,
rebuild, account action, test push/email or automatic-login task was performed.
This records a dated runtime check, not guaranteed continuous availability. See
[configuration](CONFIGURATION.md#restart-an-existing-windows-installation) for restart commands.

**Account privacy and resource budgets — implemented, verification recorded below (2026-10-27).**
Owner-requested DEC-042 closes the scoped SEC-006/007 follow-up: anonymous recovery
uses uniform durable enqueue and an API-managed retry worker; authenticated sync and
notification requests have shared pre-body budgets. Bulk/hash admission, database
waiters, live data/identities, sync history, conflicts, sessions and push devices are
bounded. Quota errors roll back the full SQL transaction and retain local outbox
groups and exact operation requests. Existing conflicts remain resolvable at the conflict-count limit.
No IndexedDB/backup format or approved layout changed; EN/IT feedback is added.
Apply additive SQL migration 003 before restarting the API. The actual workspace
database and `.env` were not changed; only disposable synthetic databases were migrated.
No new dependency, real recipient/push, commit, deployment or publication occurred.
See [configuration](CONFIGURATION.md) and [verification](#account-hardening-verification-2026-10-27).

**Public repository audit — completed, publication blocked (2026-10-26).**
The clean baseline is commit `a9d19dd`; implementation described below was committed
there. Older “uncommitted” labels describe their original verification snapshots.
The present audit changes remain local and uncommitted. See
[PUBLIC_RELEASE_AUDIT.md](../PUBLIC_RELEASE_AUDIT.md) for coverage, applied hardening,
actual commands and outstanding publication decisions; container details are in
[CONTAINER_AUDIT.md](CONTAINER_AUDIT.md). The current publication gate is RED because
the official MySQL image still has high/critical package matches requiring triage.
No credential leak was detected in current/history/all-object/build scans. Project
licensing, material rights, public Git identity and private reporting remain owner
decisions. No publication, history rewrite, real email/push or replacement of existing data volumes.
Final local checks pass: 212 unit, 6 tooling, 25 backend, 18 sync, 1 production
API/static, 6 production-browser and 22 PWA cases with 2 explicit capability skips.
The full run had 398/399 passes and one build-overlap MIME failure; an 18-case rerun
reconciles that case. This is combined snapshot evidence, not one green final full
run. Jitless/CSP final assets were separately checked; no secret match in final scans.
The no-env Git-backed build reproduces every generated file byte for byte.

### Historical implementation snapshots

**Narrow Planner day summary — implemented and locally verified (2026-10-26), uncommitted.**
Below 1024px, the selected-day header shows quiet appointment/open-task counts
instead of duplicate creation icons. The command bar remains the creation entry
point and uses the selected date; desktop keeps per-day creation. Zero counts and
EN/IT accessible descriptions reuse the week-strip semantics; very narrow counts
stack to preserve date space. Scheduling, persistence and editor ownership remain.
See the DEC-035 owner follow-up and scoped verification below.

**Repository engineering cleanup — implemented and locally verified (2026-10-26), uncommitted.**
DEC-040 adds native Git hooks, staged/committed policy checks, hook regression tests
and a complete engineering/distribution gate in local pre-push and CI. Verified
obsolete routing/presentation code and 30 root diagnostic logs are cleaned up;
distribution includes original font/Workbox notices and bundled dependency licenses.
Approved design, domains, data formats, accounts and scheduling are preserved.
See [repository audit](REPOSITORY_AUDIT.md) and [contributing](../CONTRIBUTING.md).
The prior dirty tree is preserved; no Orbit commit, push or deployment was made.

Verification details: [repository cleanup](#repository-engineering-cleanup-verification-2026-10-26).

**Reminder quantities and units — implemented and locally verified (2026-10-25), uncommitted.**
Appointments offer the requested five quick offsets and custom Minutes/Hours/Days.
Shared pure conversion keeps canonical integer minutes, stable UUIDs and existing
schema/backup/sync formats. Custom zero/invalid/out-of-range values and equivalent
duplicates are blocked. Existing offsets reopen exactly; whole hours/days use readable
units. Focused phone controls scroll clear of the save footer. Scoped verification
is recorded below; physical phone push delivery remains an independent pending gate.

**Push test recovery and diagnostic feedback — implemented and locally verified (2026-10-25), uncommitted.**
Testing renews the existing device subscription before sending, detects exposed key
mismatches, and distinguishes provider authentication, subscription, session and
transport errors. Safe provider diagnostics replace silent rejection. The ignored
VAPID contact placeholder was replaced with the already-configured SMTP account;
the key pair is unchanged. API and worker need restarting. Real phone receipt remains
unverified; see the latest scoped evidence and [troubleshooting](PHASE8.md#troubleshooting-a-failed-test-notification).

**Account email recovery and feedback — implemented and locally verified (2026-10-25), uncommitted.**
Registration/recovery keep an explicit email result dialog; authentication and resend
show progress and actionable SMTP/timeout errors. A registration retry with the correct
password resends verification for an existing unverified account. See the latest
verification entry below and [email troubleshooting](PHASE7.md#account-email-troubleshooting).
The owner's current Gmail connection/authentication passed a no-send check; delivery
to a real inbox remains unverified. The running production API needs restarting to
load this backend fix. No personal account, credential or domain data was changed.

**Compact pages and direct scheduling — implemented and locally verified (2026-10-25), uncommitted.**
DEC-039 reduces all page headers, shares compact week/calendar controls between
Planner and Review, and uses five ordinary phone links: Today, Planner, Inbox,
Habits, Settings. Phone dialogs focus their heading and keep save actions accessible.
Appointments need one date and a start-time change; the end follows the selected
duration, defaulting to one hour. Another end date is optional. Meaningful record
status stays visible. Verification and remaining physical-device limits follow below.
The earlier bottom Capture/large-header/phone-sheet arrangements below are superseded.

**Balanced mobile navigation — implemented and locally verified (2026-10-24), uncommitted.**
The DEC-038 follow-up restores a centred Capture action between two shortcuts on
each side: Today/Planner and Inbox/Settings. The menu stays at the top left.
The Italian Settings shortcut uses “Opzioni” to avoid truncating normal-size labels.

**Mobile drawer opener — implemented and locally verified (2026-10-23), uncommitted.**
DEC-038 moves the drawer menu button to the top-left header before the Orbit logo.
Its original four-shortcut bottom bar is revised by the 2026-10-24 follow-up above.
Native drawer behavior, EN/IT labels,
keyboard dismissal and focus return remain. Scoped verification follows below.

**Simpler phone Today — implemented and locally verified (2026-10-23), uncommitted.**
DEC-037 gives phones a flat task list and one Add/view/search toolbar. Search and
the date picker open on demand; applied filters remain removable when closed.
The weekday strip and separate view buttons are desktop controls. Redundant
same-day planned labels are omitted. Scoped verification follows below.

**Compact task-first Today — implemented and locally verified (2026-10-23), uncommitted.**
DEC-036 removes the Today/date/week/intro hero, keeps a compact Tasks h1 and groups
Add task, date, small weekday buttons and search inside the task surface. Task views
and records follow immediately; supporting context stays collapsed. Data, accounts,
environment, synchronization and server behavior are unchanged.

**Planner usability refinement — implemented and locally verified (2026-10-22), uncommitted.**
DEC-035 replaces scattered week controls with a compact command bar, day counts,
date-led agenda rows and direct per-day task/appointment creation. Appointments/tasks
can share columns on wide screens, with routines in a quiet strip. Existing scheduling,
offline/account data, exact instants and editor ownership remain. Evidence follows below.

**Professional visual polish — implemented and locally verified (2026-10-22), uncommitted.**
The owner's follow-up corrects the goal/project detail action hierarchy: upper-right
Edit/Archive, green Achieve/Complete, amber Pause, blue Resume/Reopen/Restore and
the current status badge. Scoped follow-up verification is recorded below.
DEC-034 adds semantic priority/deadline/lifecycle/sync/permission labels, coherent
Lucide action icons and clearer validation surfaces. Local/offline storage remains
neutral, and completed tasks retain priority without urgency emphasis. Full width,
restrained corners, existing fonts and all data/contracts remain. See the scoped
verification entry below; Phase 8 evidence remains historical to this visual change.

**Phase 8 — Appointment reminders, email contacts and links: implemented and locally
verified (2026-10-22), uncommitted.**
DEC-033 adds optional event resources/contacts and three distinct reminders, read-only
details with explicit editing, EN/IT device notification settings, a leased MySQL Web
Push worker and foreground-only fallback. Schema v8/portable format v7 accept older
records and formats 1–6 without rewriting pending operations. Device subscriptions,
permission/binding, receipts and pending revocations stay outside domain sync/backups.
The custom injectManifest worker preserves complete precaching and deferred updates.
See [Phase 8 operations](PHASE8.md) and its verification entry below. Private VAPID
keys were generated only in ignored .env; SQL migration 002 is applied locally and
the API restarted. Background worker startup was rejected by execution policy;
`pnpm dev:notifications` is available. Real phone push, hosting/HTTPS and production
configuration remain later gates. No actual external push was sent by the tests.

**Phase 7 — MySQL backend, accounts, offline sync and PWA: implemented and locally verified (2026-10-22), uncommitted.**
DEC-028/029 supersede the original backend-free boundary. Guest data remains in
`orbit`; accounts use isolated `orbit-account-<uuid>` databases. Shared pure validation,
Fastify/MySQL migrations, verification/recovery/session endpoints, transaction change
feed, durable local outbox, conflict decisions and production precaching are implemented
locally. Executed checks and their limits are recorded in the Phase 7 verification
entry below. Docker was started; MySQL is bound to 127.0.0.1:3308 (3307 was occupied),
Mailpit 1025/8025, and the local API 3001.
No hosting or production email is configured. Earlier audit evidence below describes
the earlier product and does not certify Phase 7. See `server/`, `shared/`, `src/sync/`
and `src/features/account/`. External release gates remain pending.

**Full-width layout and restrained corners — implemented and locally verified (2026-10-22), uncommitted.**
DEC-032 applies the owner's request throughout the app: page columns and footers
fill the main area; shared 2px/4px/6px tokens replace large panel, control and modal
corners. Functional circles and native radio choices retain their meaning. The
change is CSS only; earlier width/radius conventions are superseded. Validation
is recorded separately below; no data, schema, dependency or backend changed.

**Task-first Today — implemented and locally verified (2026-10-22), uncommitted.**
DEC-031 replaces Top 3 controls with unlimited task favourites and Today/All tasks/
Favourites/Completed views with search. Appointments, habits and Inbox sit under
closed Also today. Optional favourite metadata survives task edits, completion,
backup and account sync. Additive schema v7 preserves v6 records/queues and legacy
plans. Portable backup v6/schema v7 imports formats 1–5. Earlier Top 3 descriptions
below are historical; legacy dailyPlans remain validated and synchronized.

**Collapsible navigation — implemented and locally verified (2026-10-22), uncommitted.**
The owner's desktop sidebar can switch between the full menu and a compact icon
rail using the plain arrow beside the logo (DEC-030, owner-corrected placement).
Hover/focus labels, accessible names, active
destinations, capture and theme controls remain available. The per-device
`orbit.sidebarCollapsed` preference survives refresh; a failed preference write
retains the layout for the session and shows feedback. The current page stays
mounted, preserving drafts. Phone/tablet navigation uses the full labelled drawer.

**Final Product Audit — complete within the available local environment; conditionally ready as a release candidate.**
Phase 6 implementation and Phases 0–5 are complete. Functional completion and public-release verification are separate.
Hosted CI, real smartphone hardware and manual assistive technologies remain pending.

The independent audit began on clean `main` at owner commit `b9d9b37`, which contains
the previously local Phase 6 implementation. Its current findings and release gates
are owned by [AUDIT_REPORT.md](AUDIT_REPORT.md) and
[RELEASE_READINESS.md](RELEASE_READINESS.md). Two P1 repairs preserve completion
timestamps for repeated intents and keep active drafts outside reactive row/query
lifetimes, including appointment day/week changes and unrelated Today task-query
errors. No schema, backup format, dependency or lockfile changed. Audit changes
remain local and uncommitted; no publication, deployment or license change occurred.

**UI/UX redesign — implemented and locally verified (2026-10-20), uncommitted.**
The owner commissioned a complete redesign with full creative delegation. Orbit now
uses the “Ink & Sun” system and three-orbit navigation
([DEC-024](DECISIONS.md#dec-024--ink--sun-visual-system-and-three-orbit-navigation),
[DEC-025](DECISIONS.md#dec-025--bundled-open-licence-typefaces),
[Design system](DESIGN_SYSTEM.md)). All nine destinations, dialogs, empty/loading/error
states and both themes were restyled; Today gained a day track, numbered Top 3 cards and
a wide-screen rail; global capture (sidebar, phone tab, `N`) reuses the Inbox form.
On 2026-10-21 Today's inline quick-add form was replaced, at the owner's request,
by an “Add task” button opening the shared TaskEditor dialog (QuickAddTask removed;
unit/e2e tests moved to a `tests/e2e/task-helpers.ts` helper). A reflow bug at 320px
with 200% text (long weekday names, phone tab labels) was fixed at the same time.
No schema, backup format, repository write, route or business rule changed. The work
was applied on top of the uncommitted audit changes, which it preserves.

**English/Italian interface — implemented and locally verified (2026-10-21), uncommitted.**
At the owner's request Settings gained a Language choice (System, English, Italiano;
[DEC-026](DECISIONS.md#dec-026--english-and-italian-interface)). All screens, dialogs,
rule labels, feedback, accessible names and dates are translated through typed
per-feature bundles (`src/features/*/*-messages.ts`, `src/i18n/`); repository and
validation errors stay English in code and are translated at display. No dependency,
schema, backup format, route or business rule changed. Small visible changes: priority
labels are sentence case (“High priority”), and theme save feedback is now worded at
display time.

**Workspace refinement — implemented and locally verified (2026-10-21), uncommitted.**
The owner requested a fuller UI/UX across the product ([DEC-027](DECISIONS.md#dec-027--workspaces-and-actionable-scheduling)).
Today has compact priorities, civil-day selection, an actionable next appointment
and an optional timeline. Planner has a desktop weekly calendar, editable event blocks,
calendar/agenda selection and day-to-agenda focus/scroll. Collections gain search;
habit rows show recorded dates; Inbox, Review and Settings have dedicated responsive
layouts. No schema, repository logic, backup, route or dependency change. Existing
uncommitted audit, redesign and language work is preserved. See the latest verification
entry below for executed results and limits. README screenshots show the
inspected workspaces with isolated synthetic records.

Status vocabulary: Planned = scoped, not started; In progress = active work;
Implemented = present in files; Verified = executed checks with stated limits;
Blocked = a named obstacle prevents the scoped next action.

Historical Phase 6 implementation verification began at clean owner commit `891426c` (goals and projects).
Permanent instructions, actual modules, schema v4/backup v3, CI and Git state were read.
The owner committed Phase 5 after its earlier handoff. Baseline formatting, lint,
strict types/build and 106 unit/component/database tests passed. The initial browser run
had 71 passes and one deletion-redirect synchronization timeout; the test now waits for
the actual destination, and that workflow passed again. That phase was subsequently
committed by the owner as `b9d9b37`; no audit push, publication, deployment, release
tag or license selection occurred.

## Implemented functionality

- Responsive shell, native modal navigation, persisted light/dark/system appearance
  and English/Italian/system interface language,
  storage opening/retry/error feedback and rendering error boundary.
- Today “Add task” dialog, shared editor, confirmed deletion, completion/reopening,
  date navigation, search and Today/All tasks/Favourites/Completed views. Unlimited
  favourites survive rescheduling and completion. Scheduling and deadlines stay independent;
  legacy daily plans remain historical data. Compact supporting context is optional.
- Inbox capture, archive/restore, confirmed deletion and atomic task conversion.
  Processed originals remain without bidirectional synchronization.
- Habits with daily, selected ISO weekdays and flexible 1–7-days-per-week schedules;
  reversible dated completion, edit/archive/restore and confirmed permanent deletion.
  Today Daily Rituals and a 14-day correction/history view share operations. Actual
  distinct dates count, including extra days beyond a weekly target. Habits generate
  no tasks, appointments, penalties, scores or mandatory streaks.
- Planner: Monday–Sunday navigation, current week and date jump, date-range heading,
  Today cue, desktop calendar/agenda and a selected-day agenda on smaller screens.
  Calendar blocks open the existing appointment editor; day selection reaches its agenda.
  Add/edit/reschedule/unschedule/complete/reopen the same tasks as Today. Unscheduled
  stays accessible. Daily/weekday habits show read-only schedule/completion context;
  weekly targets appear once in Flexible this week with actual recorded counts.
- Appointments: create/edit/confirmed delete from Planner and Today, positive duration,
  explicit endpoint dates, chronological overlapping rows and cross-day/week visibility.
  Loading/read retry/save failure states never invent successful records. Editors
  retain drafts, prevent duplicate submission and confirm dirty dismissal.
- Goals: independent small intentions or long-term direction, optional horizon/target
  date, detail/edit, manual achieve/reopen, pause/resume, archive/restore and confirmed
  permanent deletion. Details show supporting projects and concrete open activities.
- Projects: independent or goal-linked, overview/detail/edit, completion/reopening,
  pause/resume and archive/restore. Associate/reassign/detach existing projects/tasks.
  Shared task creation starts unscheduled; transparent counts describe task completion.
- Today/Planner task rows show project context; the shared task editor can change or
  clear it. Parent status never hides child work. Parent deletion detaches surviving
  children atomically, preserving task dates, completion and Top 3.
- Optional Rewards: habit milestones of 1–7 distinct days in the current Monday–Sunday
  week, manually achieved goals or completed projects. Create/edit/archive/restore,
  Active/Available/Redeemed/Archived filters, confirmed Mark as enjoyed and stable history.
  A claim snapshots the title/condition/source and never creates habit completions.
- Review: current/past local weeks, date jump, indexed actual task-completion summaries,
  distinct habit dates/current targets and explicitly current goal/project context.
  Optional wins/challenges/next-week focus save per week without creating tasks. Open
  drafts retain their original week at midnight; stale cross-tab saves cannot overwrite notes.
- Settings exports/reviews confirmed replacement of eleven collections. Strict supported
  Phase 2/3/4–5 backups normalize absent stores to empty with explicit clearing warnings.
- All nine destinations use the same shell, tokens, typography, rows, native dialogs and
  themes. Final visual review corrected inherited bold form values, missing stacked-field
  spacing and unstable textarea labels. Long confirmation details now scroll independently
  between a visible heading and actions, with persistent errors kept visible; initial
  Cancel no longer scrolls the restore warning away. (Superseded visually by the
  2026-10-20 redesign; behaviour and markup contracts were kept.)
- Redesign additions: grouped sidebar with Inbox count, phone bottom bar, global
  capture dialog with discard confirmation, Today day track and next-appointment
  summary, Inbox glance, derived project progress bars and highlighted available rewards.

## Architecture and relevant files

Phase 7 extends the historical architecture below. Current additions are documented
in [PHASE7.md](PHASE7.md): shared pure contracts, the separate server application,
account-injected IndexedDB, durable sync and PWA installation/update lifecycle.

[src/app](../src/app/App.tsx) owns routes/providers; components contains shared shell
and native UI primitives. Features separate Today, Tasks, Inbox, Habits, Planner,
Calendar, Direction, Rewards, Review and Settings. [Domain schemas](../src/types/domain.ts) validate boundaries;
[src/db](../src/db/db.ts) owns declarations and repositories. UI calls operations
instead of embedding transactions. Exact pinned versions belong in package.json/lockfile.

[PlannerPage](../src/features/planner/PlannerPage.tsx), WeekControls and PlannerDay
compose the agenda; [planner-rules](../src/features/planner/planner-rules.ts) projects
existing tasks/events. Shared TaskRow/TaskEditor and task/planning repositories retain
identity, links, deadlines, completion and atomic Top 3 cleanup. Habit indicators
reuse [habit-rules](../src/features/habits/habit-rules.ts) and the same habit data hook.

[Calendar repository](../src/db/repositories/calendar-events.ts) validates event CRUD,
merged partial updates and indexed interval queries. [event-time](../src/lib/event-time.ts)
owns timezone conversion/day boundaries/labels; [event-form](../src/features/calendar/event-form.ts)
preserves unchanged endpoints and builds changed-field patches. EventEditor and
CalendarEventRow serve both pages. [DayAppointments](../src/features/calendar/DayAppointments.tsx)
uses the same interval query on Today. Focus/visibility refreshes the viewing zone.

Dexie liveQuery exposes loading/error/retry/data through useDatabaseQuery; small
feature hooks share queries. Domain reads use live queries; the account sync engine
separately polls for server changes every ten seconds while visible. No state library
was added. Success follows commit. Hash routing and relative assets support static hosting.
Phases 0–6 added no backend or authentication; Phase 7 now supplies optional accounts
and synchronization. No deployment has occurred.

[Direction overviews](../src/features/direction/DirectionOverview.tsx), GoalDetailPage,
ProjectDetailPage, DirectionEditor, AssociationDialog and DirectionActions compose
Goals & Projects from existing primitives. [Goal](../src/db/repositories/goals.ts) and
[project](../src/db/repositories/projects.ts) repositories own lifecycle/link/deletion
transactions; [direction reads](../src/db/repositories/direction.ts) validate consistent
graph snapshots. [Rules](../src/features/direction/direction-rules.ts) define lifecycle
guards, labels and honest task counts. TaskProjectLink reads a linked project by primary
key; TaskEditor shares validated project choices and preserves changed-field patch semantics.
Phase 5 added no dependency, schema/index change, serialized field or backup format; Phase 6 extends persistence below.

Phase 4 adds only `@js-temporal/polyfill` 0.5.1 (and transitive jsbi) for explicit DST
conversion, with its own types and no global replacement. Verified with Node 24.
Its static production chunk is about 159 kB raw / 46 kB gzip; existing vendor separation
remains. All feature code loads up front for offline navigation in a loaded app.
CI separates engineering checks, backend integration and a three-engine browser/PWA
matrix. The production app now precaches offline assets; physical phone and hosted-CI
verification remain pending.

[Rewards](../src/features/rewards/RewardsPage.tsx) reuse native editor/confirmation
components. [Reward rules](../src/features/rewards/reward-rules.ts) are pure; the
[repository](../src/db/repositories/rewards.ts) owns reference checks, serialized
eligibility/redemption and history. Source-deletion guards lock rewards with the
source and existing child cleanup. Editor source snapshots preserve drafts through a
failed/background query; writes revalidate current references.

[Review](../src/features/review/ReviewPage.tsx), ReflectionEditor and
[summary rules](../src/features/review/review-rules.ts) separate display/calculation
from the [repository](../src/db/repositories/weekly-reviews.ts). Reuse civil week
arithmetic, viewing-zone boundaries, local-day refresh and existing habit schedules.
No task/habit copies, persisted statistics, event log, polling, new dependency or state
framework was added. Indexed task/history queries bound new weekly reads.

## Database and migrations

Guest database: `orbit`. Current Dexie schema: **version 7**. Accounts use isolated
namespaces. In addition to the eleven domain stores below, v6 adds syncOutbox,
syncVersions, syncMeta and syncConflicts without rewriting v1–v5 records. The v5→v6
failure-injection test verifies rollback and preservation before a successful retry.
The additive v7 compatibility boundary preserves v6 tasks, plans, outbox and cursor
without rewriting records (DEC-031).

| Store             | Relationship / purpose                                                             |
| ----------------- | ---------------------------------------------------------------------------------- |
| goals             | Independent objectives                                                             |
| projects          | Optional goalId                                                                    |
| tasks             | Optional projectId; independent scheduledDate/dueDate                              |
| inboxItems        | Unprocessed, archived or processed captures                                        |
| dailyPlans        | Civil date key; at most three selected task IDs                                    |
| habits            | Active/archived routine with discriminated schedule                                |
| habitCompletions  | Existing habitId, civil date, recording instant; unique habit/date pair            |
| calendarEvents    | Independent timed commitment; endsAt index for interval queries                    |
| rewards           | Strict habit/goal/project condition; live source reference, active/archive         |
| rewardRedemptions | Existing rewardId; unique reward/period, preserved title/source/condition snapshot |
| weeklyReviews     | Unique Monday weekStartDate; optional wins/challenges/nextFocus                    |

Entities use UUIDs; civil dates remain validated YYYY-MM-DD strings. CalendarEvent
contains id, title, optional description, startsAt, endsAt, timeZone, createdAt and
updatedAt. Start/end must be canonical UTC ISO millisecond instants, UTC years 1–9999,
with end strictly later than start. timeZone is a runtime-supported named IANA zone.
Exact fields/indexes remain source-owned. No speculative future stores or seed data.
Phase 5 reused the original Goal/Project/Task shapes; Phase 6 preserves those fields.
Append-only v5 adds the three new stores plus task completedAt and habit-completion
date indexes. Old records are not rewritten, seeded or deleted. Unique reward/period
and review-week indexes protect duplicate intents beyond UI guards.

Existing v1/v2/v3 migration tests now target v5; a populated released v4 fixture verifies
all eight original collections with every stored field unchanged plus new reads/writes. Fake IndexedDB
also injects failure during v5 store creation, reopens unchanged v4 records, then retries
successfully. Native browser upgrade scenarios cover v1–v4 and new reward/reflection
writes. Existing v4-abort coverage remains; the unsupported-future boundary is now v8.
Never reset storage or edit released declarations to recover from an error.

The unique habit/date index and serialized completion intents still prevent duplicates.
Archive retains history; restore invents no missed dates. Permanent habit/history
deletion is atomic and rolls back on failure. Event updates merge changed fields in
a transaction and validate the merged duration.

## Goals, projects and relationships

Goal completion is labeled Achieved and remains manual/reversible, including with
unfinished supporting projects/tasks. Project completion is also manual. Related items
never change status automatically. Paused items appear in Active views with a Paused label.
Archive retains links and child work; Restore as active explicitly returns Active.
There is no separate achievement timestamp or prior-status history; updatedAt is the
latest mutation, not an achievement timeline. Goal target dates remain civil strings
and never change status when passed.

One project may have zero/one goal; one task may have zero/one project. Any valid
lifecycle status can be associated explicitly. Reassignment moves the existing child.
New project tasks default to unscheduled. Shared TaskEditor permits changing/clearing
projectId. Today/Planner links lead through project detail toward its optional goal.

Permanent deletion is confirmed after archiving. Phase 6 first blocks live dependent
rewards, including archived definitions, with reassignment/removal guidance. Delete-goal detaches project.goalId;
delete-project detaches task.projectId. Transactions preserve all children and all other
task fields/Top 3 selections, updating only the link and child updatedAt. Failed cleanup
or parent deletion rolls back completely; assignment/deletion serialize across connections.

Project progress counts completed non-cancelled tasks against non-cancelled linked tasks,
with cancellations separately labeled. No tasks is not 100%. Goal detail project counts
and up to five open activities are context, never a goal-achievement percentage.
An optional Habit-to-Goal association was evaluated and deferred under DEC-017; routines
and their history remain unchanged.

## Calendar and timezone semantics

Civil arithmetic is timezone-independent. ISO weekdays run Monday 1–Sunday 7.
Tasks appear by scheduledDate, never by dueDate alone; dates do not shift with timezone.
Today follows the device-local day and updates at midnight/focus/visibility. Current
week follows Today unless explicitly browsing. Week/day selection is transient.
The date jump and edge navigation allow complete weeks within years 1–9999.

Appointment input/display use the current device timezone. Show the viewing zone
and label a different origin zone. Save UTC instants plus the scheduling zone.
Title/description-only edits preserve both exact endpoints and origin zone, including
imported second/millisecond precision. Changing one endpoint keeps the other exact
and records the current viewing zone. The editor captures its opening zone; changing
times after a device-zone change requires reopening rather than reinterpreting input.

Temporal conversion rejects nonexistent local clock times. Repeated times require
First/Second occurrence with an offset for each ambiguous endpoint. Existing events
retain their occurrence. Time labels distinguish repeated/clock-change hours with
offsets. End date is explicit for overnight/multi-day appointments.

Local day/week queries use [start, end) boundaries, including 23/25-hour and skipped
days. An event appears on every overlapping day; an end exactly at midnight does not
appear on the following day. Events starting before the week remain visible. Overlaps
stay separate, sorted by start/end/ID. These rows refer to one stored record.

Habit indicators explicitly use current schedules. Historical schedules/archive
intervals are not versioned. Recent history permits extra past dates and dates before
creation; new completions cannot be future-dated. Older history remains exportable
beyond the 14-day UI. There is no historical compliance reconstruction.

## Rewards and reflection semantics

See DEC-019/020 for policy. Weekly reward periods are Monday dates, claimable only in
the current week; goal/project conditions share the per-definition `once` key. Active
rewards require a non-archived source and currently met condition. No auto-redemption.
Confirmations recheck source data and the captured period/revision in the write lock.
Corrections can withdraw unclaimed availability but never revoke historical enjoyment.

Redemption snapshots are historical values, not live source foreign keys. Reward edits
may reassign a source or condition without altering snapshots or clearing occupied
period keys. Changing kind follows the new kind’s period. Claimed definitions cannot
be permanently removed; archive or reassign them. Unused archived rewards may be
removed, releasing source deletion. A dependent source can always stay archived.

One optional plain-text reflection belongs to each local Monday. Save retains identity
and creation time. Compare the opening record/fields before saving to protect newer
tab/restore notes, including same-millisecond writes. Failures keep drafts with focus.
Week changes or query retries do not remount an open editor. Next-week focus is a note.

Task summaries are current completed records whose actual completion instant falls in
[start of local Monday, start of next Monday). Display the viewing timezone, with DST
and year transitions covered. Reopening/deleting changes the summary; there is no
repeated-completion or postponement audit trail. Habit counts use distinct civil dates,
actual extra days and current schedules/targets, never reconstructed missed-day history.
Goal/project context explicitly shows current statuses because no achievement timestamps
exist. Future week navigation is disabled; no history or reflection is fabricated.

## Backup and restore contract

[backup-format](../src/lib/backup-format.ts) exports **formatVersion 6/schemaVersion 7**
with eleven collections, excluding credentials and sync machinery. Strict formats
1/schema 2, 2/schema 3, 3/schema 4, 4/schema 5 and 5/schema 6 remain supported. Reward/history/review
stores normalize to empty for formats before 4;
formats 1/2 also clear missing events; format 1 clears missing habits/history. Settings
reviews all counts and explicitly warns about clearing missing collections. No merge
or inferred records; appearance/transient UI remain outside the backup.

Validate strict records/conditions, IDs, all live references, unique habit/date,
reward/period and review/week keys, valid Mondays, canonical new instants, event zones/
durations and existing completion/archive consistency. Reject unknown fields/version
pairs, future habit dates and input/output above 20 MiB UTF-8 before writes. Historical
redemption snapshots remain valid after correction/reassignment; current eligibility is
not required to restore a past claim. Production operations use the current local day;
the pure validator also accepts an as-of date for deterministic simulated-clock tests.

[Backup operations](../src/db/backup.ts) export a consistent snapshot and validate/clone
before clearing/inserting all eleven stores in one transaction. Cancel/invalid input
writes nothing. Failure in the final weeklyReviews insertion rolls back the whole
previous dataset. Empty replacement requires the same confirmation. Files remain
unencrypted, private and excluded from Git. Device date/zone changes can temporarily
block future-completion validation; stored records are never silently removed.
Signed-in replacement instead passes a completed sync check, explicit account-wide
confirmation and an expected server cursor to an atomic MySQL transaction. Guest
restoration remains entirely local.

## Verification status

### Full-width layout and restrained corners verification (2026-10-22)

- `pnpm build` (strict frontend/backend types), `pnpm lint`, `pnpm format:check`
  and `git diff --check` pass. Production precaches 27 entries (1212.33 KiB).
- Isolated, synthetic browser review passes in Chromium, Firefox and WebKit:
  all nine destinations in both themes at 320px and 1920px, plus Today/Planner at
  375/768/1024/1440px. Page-column/footer widths equal the available main area;
  no horizontal page overflow. All 108 axe scans in the checked destination/theme/
  engine states report no violations. These are three parameterized review cases,
  not a rerun of the complete product regression suite.
- Keyboard dialog opening, initial focus, retained draft after Keep editing,
  dismissal, mobile drawer/Escape/focus restoration, 320px at 200% text and desktop
  compact-sidebar expansion of the main area pass in each engine. Computed control
  corners are at most 4px and dialog corners 6px. The first Chromium review wrongly
  included native radio circles in the decorative-control assertion; excluding native
  radio/checkbox shapes corrected the harness, and Chromium then passed completely.
- Actual Today light/dark desktop, Settings dark desktop, phone Today and phone Inbox,
  and the full-width weekly Planner screenshots were inspected. All five README
  screenshots now use fresh synthetic Chromium captures of this visual refinement.
- This CSS-only request changes no data, schema, dependencies or backend behavior.
  Unit/database/backend/sync/PWA suites were not repeated for it; earlier evidence
  below is historical. Physical-device and manual assistive-technology gates remain.

### Task-first Today verification (2026-10-22)

- `pnpm test`: **180/180** unit/component/database cases. New coverage verifies
  five unlimited favourites, view/search semantics, no-op writes, failed-write/outbox
  rollback, exact v6→v7 preservation (including queued work/cursor), format 6 roundtrip,
  format 5 import and rejection of new metadata disguised as an older format.
- `pnpm test:server`: **9/9** with real local MySQL/Mailpit. `pnpm test:sync`:
  **4/4** atomic IndexedDB plus **9/9** two-device MySQL cases. The new case checks
  unlimited favourites, offline conflict rebasing with unrelated field preservation,
  rescheduling and completion. The local API was restarted with shared validation;
  direct 3001 and Vite-proxied 5173 health checks pass.
- Bounded browser regression: **138 distinct cases have passing final results**.
  Initial Chromium task/Planner/backup/foundation run: 30/31; supporting context,
  relationship, backup and draft-recovery run: 33/42. Updated obsolete Top 3,
  unscheduled/completed selectors and historical backup fixtures to reflect separate
  task views while retaining legacy daily-plan coverage. Corrected affected rerun:
  **11/11**, including the original stale-completion preservation check.
- Firefox/WebKit task/Planner/backup/foundation run: **58/62** initially; three
  Firefox multi-screen axe/screenshot cases exhausted their 60-second whole-test
  budget under concurrent machine load. All three passed separately with the same
  240-second budget used for WebKit. The WebKit midnight fixture crossed its initial
  one-second boundary during startup; pausing the clock before navigation made that
  test deterministic, and it passed. No product integrity assertion was removed.
- Fresh checks cover both themes, widths 320/375/768/1024/1440, narrow 200% text,
  EN/IT, native keyboard focus after filtering/completion, persistence, offline loaded
  work, compact context and stable drafts. Inspected desktop light/dark and phone
  screenshots replace the three Today images in README. No axe violations in the
  checked states. This scoped run does not replace the historical 333-case full suite.
- Additional Chromium 320px layouts: **3/3** for long project tasks, actual appointments
  and rituals in both themes, including expanded supporting context. Screenshot review
  caught a mid-word Favourites wrap that generic reflow checks did not detect; narrower
  filter gaps/padding and word-preserving labels repair it. Final narrow/enlarged-text
  checks pass **6/6** across all three engines after this CSS refinement.
- `pnpm test:pwa`: **21/21** across Chromium, Firefox and WebKit. The cold offline
  case now saves a starred task before closing the app, finds its persisted star
  after reopening offline and completes it without connectivity. Account flows,
  all destinations, API-cache exclusion, installation states and deferred two-version
  updates also pass. The entire 21-case suite passed again after the final filter CSS
  refinement. Production build precaches 27 entries (1211.89 KiB).
- Types, lint, production build, formatting and `git diff --check` pass. Real phone installation and manual assistive technologies,
  hosted CI, hosting/HTTPS and production SMTP remain outside this local refinement.

### Collapsible navigation verification (2026-10-22)

- `pnpm build` (including strict frontend/backend types), `pnpm lint`, formatting
  and `git diff --check` pass. The production PWA precaches 27 entries (1207.43 KiB).
- Existing foundation navigation, mobile drawer and narrow/enlarged-text regressions:
  **9/9** across Chromium, Firefox and WebKit. The targeted run used an isolated
  output directory and a frozen production build.
- Isolated browser review in all three engines checks 224px↔80px toggling, refresh
  persistence, current-route and unsaved Inbox draft retention, keyboard activation,
  hoverable/focus labels and Escape dismissal, English/Italian and both themes.
  Widths 320/375/768/1024/1440, short-height scrolling and desktop 200% text pass;
  the compact desktop choice does not compress the mobile drawer. Axe reports no
  violations in the checked compact/settings and open mobile-drawer states.
- Synthetic preference-write denial was checked in Chromium: the rail still opens
  and a visible status explains that the preference could not be saved. Initial
  mobile label/name mismatches were corrected by deriving expanded names from the
  visible text and using explicit labels for compact icons. Group heading IDs are
  unique between the desktop and mobile navigation instances.
- Actual expanded/compact Day, compact Italian Night and mobile screenshots were
  inspected. Disposable review scripts/screenshots and the nine-case report remain
  under ignored `test-results/`. Earlier domain/backend/full-suite counts below are
  historical evidence, not claimed as fresh runs for this view-only refinement.
- Owner correction: replaced the initial floating panel button with a borderless
  chevron in the logo row, pointing left to collapse and right to expand. The
  corrected production build and isolated three-engine browser review pass,
  including persistence, focus, drafts, five widths, both themes and axe. Expanded
  and compact screenshots of the corrected logo/arrow row were inspected.

### Phase 7 verification (2026-10-22)

Windows, Node 24.17.0, pnpm 12.10.1, Docker MySQL 8.4/Mailpit and three desktop engines.
Baseline: 168 existing unit tests and strict types passed before edits. Current:

- `pnpm test`: 174/174, 33 files, including v5→v6 upgrade/abort preservation, portable
  v5 and formats 1–4, domain/outbox failure rollback and existing domain regressions.
- `pnpm test:server`: 9/9 real MySQL/Mailpit cases. Verification/recovery tokens,
  hashed secrets, revocation/expiry, cookies/CSRF/origin/rate limits, isolation,
  operation retries, transaction feed boundaries, tombstones, concurrent priority/
  completion/review constraints, natural-key conflict decisions, conditional restore,
  injected SQL rollback and counter precision beyond JavaScript integers are covered.
- `pnpm test:sync`: 4/4 IndexedDB tests plus 8/8 independent two-device MySQL cases.
  All eleven collections retain relationships/precision/history; interruptions,
  in-flight edits, later queued-operation rebasing, offline/session expiry, guest
  copy idempotency, independent changes and cross-device/retried resolutions pass.
- Account/PWA browsers: 21/21 in a complete final-build run across Chromium/Firefox/
  WebKit using clean A/B fixtures. An earlier WebKit action timed out with another tab active; interaction
  helpers now foreground their page. Cold offline reopening/all destinations,
  precached fonts/icons, API cache exclusion, synthetic installation states,
  two-version/two-window deferred activation,
  cross-tab switching/sign-out, offline unsent work, conflict comparison, account
  replacement and Italian 320px/200% text/both-theme axe/reflow are exercised.
- Production serving smoke/integration: HTML/SW/manifest revalidate, API is no-store,
  missing API paths return JSON, icons/MIME types and Secure cookies pass. A dependency
  audit caught advisories in initial @fastify/static 8; 10.1.7 is now pinned and its
  changed header API is verified. `pnpm audit --json`: zero reported advisories.
- Strict types, typed lint, formatting and a frozen-lockfile strict-peer installation
  passed. Final production build precaches 27 entries (1202.53 KiB), with entry
  `index-CJEFF6jM.js` and stylesheet `index-DXzJOl_5.css`. `tsx` is a production
  dependency because `start` and SQL migrations execute the TypeScript server.
- The full 333-case regression finished with 329 passes and four Firefox failures:
  Planner scheduling, two release layouts and a local review boundary. The layout
  failures happened during trace cleanup after a concurrent targeted run reused the
  report directory; their product assertions had completed. Planner passed three
  isolated repeats, and its test now verifies the chosen date before creating work.
  The isolated 36-case confirmation passed 34 cases, including the review boundary
  and all release layouts, but reproduced a Planner disclosure race in Firefox and
  WebKit. Native `toggle` events were deferred past a live-query render, restoring
  a stale controlled `open` value. Summary clicks now update React state directly;
  its regression also checks Space/Enter opening and closing. The final Planner
  workflow/five-width accessibility run passed **24/24**, with no skips or retries.
  JSON ID reconciliation across the full run, 36-case confirmation and final Planner
  run yields **333 distinct passing latest cases, 111 per engine**, no unresolved
  failures. This is combined evidence, not a claimed single green 333-case run.
- Final documentation links/anchors, formatting and `git diff --check` pass.
  Generated reports, local service logs and synthetic browser screenshots remain
  ignored. No personal dataset, real credentials or backup was committed.

Intermediate failures were repaired rather than omitted: native Promise context in
DBCore, stale in-memory queued groups after acknowledgement, email-link navigation
within the same Settings route, keyboard access to conflict scrolling and production
static-library API compatibility. Harness repairs: port 4190 is browser-restricted,
so PWA uses 4179; cache keys include revision query strings; radio labels receive
pointer actions; independent output directories prevent report/fixture cleanup races.
PWA fixture generation now removes only its checked A/B artifact directories before
copying the frozen build, so older hashed assets cannot inflate or mask its precache.
An intermediate Chromium regression run passed 109/111; rebuilding its live dist
directory caused worker-script MIME failures in two otherwise completed habit flows.
Subsequent runs use frozen builds and isolated reports. No production hosting/email
or actual phone installation has been performed.

### Workspace refinement verification (2026-10-21)

Windows, Node 24.17.0, pnpm 12.10.1 and the installed Playwright engines.
Baseline strict types and 163 tests passed before this refinement.

- Final strict `pnpm build` passes: index-_2Jz-zHp.js (235.44 kB / 62.33 kB gzip),
  index-Cilkk44t.css (72.80 / 13.91 kB gzip). No new dependencies or bundle-size warning.
- `pnpm test`: 31 files / 168 tests pass. Five new calendar projection cases cover
  clipped cross-day boundaries, overlapping lanes, 23/25-hour days and a skipped day;
  spring-forward ticks explicitly omit a nonexistent 02:00 label.
- An initial full browser attempt was stopped after two desktop axe failures exposed
  a labelled generic scroll element and a 320px enlarged-text failure exposed Settings
  storage-row overflow. Explicit group semantics and wrapping storage rows corrected
  both; eight focused Chromium cases then passed.
- `pnpm test:e2e --output=test-results/workspaces-verified --reporter=list,html,json`
  completed all 333 cases: 327 passed, six failed. Each engine found the same two
  cases: the habit week strip overflowed at 320px / 200% text, and the old Top 3 test
  counted every pressed button, including the newly selected civil day. No skip,
  retry or flaky result. This preceding build was index-Bla0Pspw.js / index-CE_8C0SZ.css.
- The final source makes the phone habit strip shrink to its grid, scopes priority
  counts to `.priority-toggle`, labels local clock-change hours and applies existing
  task priority ordering to the calendar strip. The final-build affected run passed
  **27/27 cases** across the three engines: habit layouts at 320/375px, calendar
  layouts at 1024/1440px, Top 3 persistence and all four new workspace workflows.
  The command uses the habit-layout, planner-layout, tasks and workspaces specs with
  the matching title filter and `--output=test-results/workspaces-final-affected`.
  JSON reconciliation confirms **333 distinct passing latest cases, 111 per engine**,
  with zero unresolved failures, skips or flaky outcomes. This combines the full run
  and the final affected rerun; it is not a claimed single clean 333-case run.
  Local JSON/HTML reports remain ignored.
- Final `pnpm lint`, `pnpm format:check`, UTF-8/local-link/private-pattern checks and
  `git diff --check` pass. Source, fixture and documentation changes remain local.
- Scripted Chromium previews with isolated synthetic records reached all nine ready
  destinations without alerts, page errors or horizontal overflow. Desktop and phone
  screenshots in both themes were inspected; README images were refreshed from the
  final build. These are viewport captures, not a claim of full-page manual review.
  A populated 320px / 200% text probe on the final build covered all nine destinations
  in English and Italian, with no page overflow or errors and no injected stylesheet.
- Validation uses native headless browsers and scripted keyboard checks. Hands-on
  phones, manual screen readers, native 400% zoom and hosted CI remain unverified.
  No real records, commit, publication or deployment were touched.

### UI redesign verification (2026-10-20)

Environment: Linux container, Node 24.22.0, pnpm 12.10.1, Playwright 1.64.1 driving the
preinstalled Chromium build 1194 (Firefox/WebKit unavailable there; Windows not used).
Baseline before changes: typecheck, lint and 146 unit tests passed.

- `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm build`: pass.
- `pnpm test`: 29 files, 154 tests pass (new: day-track projection incl. DST and
  overlaps, capture shortcut and dialog discard flow, Inbox summary query, project ratio).
- Full Chromium e2e (106 cases incl. axe WCAG 2.2 AA scans at 320–1440px, both themes):
  94 passed. 11 failures reproduce identically on the unchanged baseline build in this
  environment: old-Chromium ICU formats “Tuesday 20 October 2026” without the comma the
  tests expect (7 calendar/planner cases) and `/orbit.svg` opened as a document requests
  a missing `/favicon.ico` (4 backup-upgrade cases). With only those environment
  differences adjusted in a scratch copy of the tests, all 18 affected cases passed.
  One `audit-draft-recovery` overview case is intermittently flaky under load on both
  baseline (1/8) and redesign (0/8 in an equal repeat).
- Offline-after-load: favicon inlined and Latin font files requested at start-up; the
  offline habits/goals workflows pass.
- Visual review of Today, Inbox, Planner, Habits, Review, Goals, Projects, Rewards,
  Settings and capture/discard dialogs at 390, 768, 1024 and 1440px in both themes,
  with synthetic data. Real phones, Firefox/WebKit and manual screen readers were not
  exercised for the redesign; rerun the full three-engine suite on Windows/CI.

Follow-up 2026-10-21 (Today Add task dialog, reflow fix): typecheck, lint, format and
build pass; `pnpm test` 29 files / 155 tests pass. Full Chromium e2e: 98/106 passed;
the 7 ICU date-comma cases (environment, see above) passed 13/13 in the adjusted
scratch copy, and one `audit-draft-recovery` read-failure case failed intermittently
and passed on repeat (known harness race, also seen on the baseline).

Follow-up 2026-10-21 (English/Italian interface): see the i18n entry below.

### Interface language verification (2026-10-21)

Same environment as above. `pnpm typecheck`, `pnpm lint`, `pnpm format:check` and
`pnpm build` pass. `pnpm test`: 30 files / 163 tests pass (new `src/i18n/i18n.test.tsx`:
device detection, in-place switching that keeps component state, persistence and the
blocked-storage path, Italian dates/rule labels, error translation incl. backup
patterns). Playwright now pins `locale: 'en-GB'`; the theme test scopes to the
Appearance region (Settings has two radio groups), and a new foundation test switches
to Italian by keyboard, checks focus is kept, `<html lang>`, title, persistence after
reload, adding a task in Italian and axe/reflow at 1440 and 320px. Full Chromium e2e (107 cases): 95 passed; the 11 known environment failures
(7 ICU date-comma, 4 `/favicon.ico`) passed in the adjusted scratch copy (22/22 with
the related specs), and the new Italian test, fixed for its own locator, passed with the
whole foundation spec (14/14).
Italian screens (Today, Settings, Planner, Habits, Rewards, Review, Goals; 320–1440px,
both themes) were reviewed visually with synthetic data. Not verified: a native Italian
speaker's review of every string, real devices and screen readers in Italian.

### Final Product Audit verification

The independent Final Product Audit uses Node 24.17.0 / pnpm 12.10.1 on Windows.
Fresh results: baseline 143 tests, repaired 146 tests; strict production build passed.
The full browser run completed 311/312 passes with one WebKit reload-before-commit
harness timeout. The corrected mobile workflow passed in all engines. The appointment
extension adds two cases per engine. The final frozen-build affected rerun passed
**165/165 cases**. Full-plus-affected reconciliation confirms **318 distinct passing
latest cases, 106 per engine**, with no unresolved failure, skip or flaky outcome.
This is combined evidence, not a claimed single clean 318-case run. Final format,
lint, strict types/build, 146 tests and documentation/repository checks passed.
An isolated Git-backed source copy produced the same seven production files.
See the [audit execution record](AUDIT_REPORT.md#checks-executed-after-repairs) for
current commands, red/green regressions, interrupted runs and final counts.
An additional synthetic eleven-store dataset survived exact export comparison before
and after a full Chromium process restart. Other engines' process restart remains
unverified. Scripted native keyboard checks are automated evidence, not hands-on AT.

### Historical Phase 6 verification

The following records the earlier Phase 6 work, not newly executed audit evidence.
Executed on 2026-10-20 with Node 24.17.0 and pnpm 12.10.1. Its local checks completed.
Browser counts below reconcile full execution and targeted reruns; the full run was
not green on its first attempt. No interrupted or pending run is counted as a pass.

| Check                    | Current evidence and limits                                                                                                                                                  |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Baseline                 | Clean owner 891426c; format/lint/strict build and 106 tests passed; 71/72 Chromium baseline with one test redirect race, corrected and rerun                                 |
| Frozen install           | `pnpm install --frozen-lockfile --strict-peer-dependencies` passed; no dependency/lockfile change                                                                            |
| Engineering              | `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test` and `pnpm build` passed; 143 unit/component/database tests in 27 files                                       |
| Browser                  | All 282 distinct cases have passing final results: 94 each in Chromium, Firefox and WebKit, reconciled across full execution and targeted reruns                             |
| Database                 | v1–v4 preservation, aborted v5 upgrade/retry, unique claims/reviews, cross-connection source/reference locks, corrections and failed writes covered                          |
| Recovery                 | Eleven-store roundtrip/final-store rollback, strict three-format legacy normalization and native browser upgrades/recovery passed                                            |
| Responsive/accessibility | All five widths and both themes passed; actual screenshots inspected alongside axe/reflow, native keyboard, labels/focus, error/draft states and reduced motion              |
| Privacy/dependencies     | `pnpm audit --json`: zero known vulnerabilities; no new packages. Source scan has no runtime network client, HTML injection or console logging; only theme uses localStorage |
| Hosted CI                | Engineering plus independent three-engine matrix configured; YAML and command/pinned-action review passed; 45-minute browser allowance; no remote or hosted run              |

Browser execution evidence:

- `pnpm test:e2e --reporter=list,html,json` executed all 282 cases: 269 passed,
  13 WebKit failures. Twelve reached overall deadlines during long multi-state
  layout/axe tests; one Inbox fixture was filled before navigation focus settled.
  Chromium and Firefox each passed all 94 cases in that run. All three large-data
  profiles and the new reward/review/recovery workflows passed.
- `pnpm exec playwright test tests/e2e/foundation.spec.ts tests/e2e/habit-layout.spec.ts tests/e2e/planner-layout.spec.ts tests/e2e/direction-layout.spec.ts --project=webkit`
  reran 28 cases after engine-specific layout allowances and a navigation-readiness
  check: 23 passed, including all 15 direction/habit/planner layouts. Five Foundation
  cases exposed an overstrict new helper assumption when reselecting the current page.
- `pnpm exec playwright test tests/e2e/foundation.spec.ts` then passed all **39**
  cases across the three engines after restricting heading-focus readiness to actual
  route changes. Drawer closure and destination visibility remain asserted. No
  application code or accessibility assertions were removed for these harness fixes.
- Reconciliation by file, suite, case and engine confirms **282 distinct cases**,
  **94 passing latest results per engine**, zero remaining failures, skips or flaky
  outcomes in these final reports. This is combined evidence, not a claimed clean
  single 282-case run. Local retries were disabled. Reports remain ignored.

The Windows WebKit portion of the full run took about 31 minutes. CI browser jobs
allow 45 minutes; the actual hosted Linux environment still needs execution.

Reports, screenshots, performance fixtures and dist remain ignored. All application
fixtures are synthetic, inside isolated browser contexts. Early test typing, controlled
checkbox timing, failure-injection navigation and host/browser simulated-date differences
were corrected. Explicit reflection labels fixed the unstable textarea locator/name.
An earlier full regression was intentionally stopped after visual review found the
long restore dialog’s heading/warning scrolling out of view. The shared confirmation
layout was corrected, independently verified at 320×812 with keyboard scrolling/axe,
and verification restarted against the new build. No interrupted run is a full pass.
WebKit also exposed pointer-trigger focus restoration: action buttons now establish
focus before invoking their handler. A component regression and the actual WebKit
appointment/drawer checks passed; the full browser run was restarted against that fix.
A native dialog may move focus to browser chrome/body at the tab boundary; background
application controls remain inert. No failed or unexecuted check is a final pass.

Manual screenshot review covered Today, Inbox, Habits, Planner, Goals, Projects,
Rewards, Review and Settings, including representative dialogs, validation and
persistence errors in both themes. Samples span 320, 375, 768, 1024 and 1440 CSS
pixels; the automated matrix covers every required width. Screenshots were opened
and inspected, not treated as visual proof merely because capture succeeded.

## Performance and privacy review

This section preserves historical Phase 6 measurements. Current independent profiles,
open-list findings and security/dependency checks belong in [the audit](AUDIT_REPORT.md).

An independent unclocked, empty Chromium context returned HTTP 200, reached Today’s
ready content in 240 ms and reported DOMContentLoaded around 90 ms on the local preview.
A fresh 375px dark context also created/redeemed a goal reward and saved a reflection
while already loaded offline; notes/history survived online reload, without page errors
or horizontal overflow. These are local observations, not cold offline support.

A local full-suite profile populated 10,000 tasks (100 completed in the selected week),
100 goals/projects/habits/rewards and 1,500 completion dates. It verified that Review
shows exactly the selected 100 tasks/100 habit rows. New indexed weekly reads exclude
unrelated task/history rows; existing Today/Planner/Direction still read whole task
collections. Under a two-worker desktop run, navigation-to-ready measurements were
133–396 ms in Chromium and 179–485 ms in Firefox across Review, Rewards, Projects,
Planner and Today. Fixture writes took 1,028/1,638 ms respectively. These include automation
overhead, are environment-specific observations, and are not a mobile performance SLA.
Windows WebKit’s same bulk fixture passed with a longer preparation allowance: writes
took 255,789 ms, while sampled navigation-to-ready was 507–758 ms. This observed bulk-write
cost limits this Windows WebKit verification environment; it does not establish
Safari hardware performance.
Earlier 60/180-second preparation timeouts did not measure navigation failures.

The historical Phase 6 production build had about 146.8 kB raw / 36.1 kB gzip application code,
447.99/140.18 kB vendor code and 159.09/45.70 kB Temporal code, with no chunk warning or
new dependency. All modules remain statically available in a loaded app; there is no
cold offline asset cache. No cache/state framework or speculative rendering rewrite.

Runtime source review found no network client, HTML injection, eval or sensitive console
logging. Only appearance uses localStorage. A test verifies HTML-like reward/reflection
text renders literally; every browser test rejects external-origin runtime requests.
Synthetic fixtures and local reports stay outside Git. `pnpm audit --json` reported zero
known vulnerabilities for the unchanged dependency graph. Hosted CI is not implied.
The Git/doc audit passed 168 deliverable files and 165 local links/anchors with UTF-8,
credential/private-path patterns, generated-output exclusion and whitespace checks.

## Known limitations

- Language: native date/time pickers and file inputs follow the browser's language,
  not Orbit's. Unknown future error texts fall back to English until mapped.
- Redesign: the desktop calendar opens existing appointments; it has no drag scheduling.
  Very short or densely overlapping blocks can truncate; the full agenda remains available.
  Day-track labels truncate
  for short or adjacent appointments; overlaps beyond two lanes share the second lane.
  The `N` shortcut is not configurable. Font licence notices ship in the npm packages;
  keep them with any redistributed build.

- Browser deletion/eviction, origin changes or restrictions can make data unavailable.
  No device-data encryption or external calendar connection is included. Verified
  account synchronization and production cold offline assets are now implemented;
  first login/switching requires connectivity, and guest data needs private backups.
- Three desktop engines were exercised on Windows. Real mobile hardware and manual
  screen readers remain unverified. Chromium process restart is now verified with
  synthetic data; Firefox/WebKit restart is not. Axe is not WCAG conformance.
  Native 400% zoom is unverified; narrow reflow and 200% text sizing are exercised.
- Runtime timezone data depends on browser Intl. Event inputs edit minutes; unchanged
  seconds/milliseconds stay exact. No recurring/all-day events, drag grid, month view,
  reminders, travel-zone picker or provider integration is part of Phase 4.
- Historical habit schedules/archive intervals are not versioned. Recent correction UI
  is 14 days; older records stay stored. Current-schedule labels provide context.
- A representative 10,000-task synthetic dataset was profiled in all three engines. Windows WebKit bulk writes were much slower; see measurements above. Event queries use an endsAt index plus start filtering;
  existing task/plan, direction graph and habit queries still read whole collections. New weekly summaries index completion time and civil dates.
  Backups are limited to 20 MiB. There is no separate derived scheduling cache.
- Hosted CI, license, hosting/release policy and separate-agent instruction loading
  remain unverified or pending. Publication/push/deployment need explicit direction.
- Goals/projects have no separate achievement timeline or prior-status history. Optional
  habit-to-goal links and advanced metrics are deferred; see DEC-017.
- Final audit open findings: AUD-004 large open-list latency, AUD-006 CSS discovery
  differs outside Git metadata, AUD-007 historical skipped-day date labels, and
  AUD-005 plural copy. Details and priority remain in the audit report. Ordinary
  Rome/New York checks do not establish every historical zone/date combination.

## Release readiness

The authoritative current gate table is [release readiness](RELEASE_READINESS.md).
Its conditional recommendation distinguishes the limited P2 civil-date display failure
from tested data integrity/recovery and the unavailable external checks. No host or
license has been selected. The product must not be called fully release-verified or
publicly launched on the strength of local automation alone.

## Decisions and agent handoff

Repository cleanup handoff: DEC-040; `scripts/repository-*.mjs`, `.githooks/`,
`tests/tooling/`, `CONTRIBUTING.md` and [audit evidence](REPOSITORY_AUDIT.md).
Hooks are installed locally; other clones need `pnpm hooks:install`. Preserve
legitimate agent instructions and third-party notices. Review the combined dirty
tree before any separately authorized commit; the cleanup did not stage prior work.

Today handoff: DEC-031; `TaskWorkspace.tsx`, `task-workspace.ts`, `today.css`,
shared task validation, `setTaskFavorite`, schema v7 and backup format v6. Keep
legacy dailyPlans as history; never silently convert them into permanent stars.
Existing guest/account records and queues are preserved. See scoped evidence above.

Navigation handoff: DEC-030; `src/components/layout/AppShell.tsx`,
`src/components/layout/Navigation.tsx` and the compact-rail rules in
`src/styles/workspaces.css`. The requested refinement and its bounded browser
verification are complete. The choice is local and excluded from sync/backups.

Phase 7 handoff: inspect [PHASE7.md](PHASE7.md), `server/`, `shared/`,
`src/db/outbox.ts`, `src/sync/engine.ts`, `src/features/account/` and PWA configuration.
The existing dirty audit/design work is preserved. Scoped local implementation and
verification are complete; see the current evidence above and release gates.
Local API 3001 and Compose MySQL/Mailpit are running, and the Vite 5173 API proxy
passes its health check. Hosting, HTTPS, production email, hosted CI and real
phone/assistive-technology checks remain later work. Review historical open audit
findings before a public release. No commit, push or deployment was performed.

DEC-014/015 retain timezone and shared scheduling policy; DEC-017/018 retain manual
direction and child preservation, extended by the source-dependency guard in DEC-019.
[DEC-019](DECISIONS.md#dec-019--optional-rewards-and-stable-redemption-history) defines
eligibility, periods, stable snapshots and deletion dependencies.
[DEC-020](DECISIONS.md#dec-020--weekly-reflections-and-honest-activity-summaries) defines
optional notes, stale-save protection and honest summaries.
[DEC-021](DECISIONS.md#dec-021--schema-v5-and-backup-format-v4) defines additive indexes,
eleven-store recovery and all three legacy formats.
[DEC-022](DECISIONS.md#dec-022--functional-completion-and-release-verification) separates
feature completion from release gates and owner publication/licensing decisions.

[DEC-023](DECISIONS.md#dec-023--draft-ownership-across-reactive-view-changes) records
the audit's stable editor ownership and opening reference snapshots. Drafts survive
in-page row/query transitions, not refresh or navigation; saves validate current records.

Language handoff: [DEC-026](DECISIONS.md#dec-026--english-and-italian-interface); start
with `src/i18n/` (active.ts, LanguageProvider, errors.ts) and any feature's
`*-messages.ts`. New copy must be added to both languages; a changed English error in
a repository must also be mapped in `src/i18n/errors.ts`.

Redesign handoff: start with [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md), then
[index.css](../src/styles/index.css) (tokens/shared controls) and
[workspaces.css](../src/styles/workspaces.css) (layout refinement),
[AppShell](../src/components/layout/AppShell.tsx), Navigation, MobileTabBar,
[TodayPage](../src/features/today/TodayPage.tsx) with DayTrack/day-track, and
DaySwitcher; PlannerPage/WeekCanvas/week-canvas own the new scheduling presentation.
CollectionSearch is shared by five collection screens. The latest verification entry
above records the completed local regression. Remaining: hosted CI, real-device and
screen-reader checks, owner review and committing the combined work.

Audit handoff: inspect the audit findings/release gates, task completion repository,
TaskEditorScope, direction/appointment form ownership and their new regressions first.
The audit is complete; final source build is index-XSTF-pMW.js. AUD-008 records the
corrected reload-before-commit test harness. Remaining release work is
the four open findings, external smartphone/assistive-technology/hosted-CI validation
and owner licensing, hosting and publication decisions. No post-v1 feature work began.
Preserve historical evidence and explicit verification limits.

## Phase 8 verification (2026-10-22)

- Domain/data: shared strict URL/contact/reminder schemas, optional extras, additive
  database v8 and portable backup v7/imports 1–6. Native v7 fixtures preserve records,
  server metadata and queued operations. Extra-field outbox failures roll back the
  domain transaction. Final complete run: **195/195 across 39 files**, using
  `pnpm exec vitest run --maxWorkers=2`. An earlier 194/195 run exposed a Today
  harness assertion before its asynchronous query completed; waiting for the actual
  empty state repaired it (targeted rerun 4/4, then the complete green run).
- Backend: `pnpm test:server` passed 17/17 on isolated real MySQL/Mailpit. Eight reminder
  cases cover verified sessions/CSRF/expected ownership, hostile destinations,
  transaction rollback/idempotency, unchanged content generations, concurrent workers,
  recoverable leases, interrupted requests, expiry, 410/replacement races, conflicts
  guarded restores, three independent offsets and an actual-record recheck before
  sending. An initial real InnoDB deadlock between claimants was fixed
  by retrying the complete rolled-back transaction, never the external send.
- Sync: `pnpm test:sync` passed 4 atomic IndexedDB and 10 independent-device MySQL
  cases. New event extras retain links/contacts/reminders through offline conflicts,
  preserve untouched fields/exact instants and honor deletion tombstones.
- Browser: the focused appointment/workspace run passed 24/24 across Chromium,
  Firefox and WebKit: CRUD, mailto encoding, no resource prefetch, hostile inputs,
  duplicate offsets, persistence/restoration, expected-account deep links, foreground
  deduplication across tabs, keyboard and 320px IT/both-theme axe checks. Initial
  stale selectors and detail-vs-editor assumptions were corrected. Opening details
  now retains the current Today/Planner page. The full three-engine regression ran
  345 cases: 334 passed and 11 failed initially (six stale calendar title selectors,
  four disclosure-opening assumptions and one real auxiliary-storage denial issue).
  Notification storage initialization now runs only after the workspace is ready,
  using the account-change lock and a persisted-identity check. Final UI rerun:
  27/27, including all six calendar failures and storage denial on every engine.
  The habit harness now checks disclosure state and opens it from the keyboard;
  its final Firefox/WebKit rerun passed 6/6 across 320/375/1024px. Reconciling by
  project, file and complete suite/title path confirms **345 distinct latest passing
  cases (115 per engine)**, with no remaining failures.
  Results are retained in ignored phase8-regression.json, phase8-final-ui.json
  and phase8-final-habits.json; this is combined evidence, not a single green full run.
- PWA: actual custom worker fixtures replace the previous generateSW test substitute.
  The Chromium handler test passes using real worker code/IDB with simulated
  subscription, permission, display and click opening. Headless Windows Chromium
  reports notification permission denied despite a granted automation query; this is
  not native push/display evidence. This single worker-evaluation case is explicitly
  skipped in Firefox/WebKit. The final production run passed 22/22 executed cases
  with those two explicit capability skips, covering all-engine cold offline, every
  destination, assets/API cache exclusion, updates and account workflows. A WebKit
  native push cleanup hang discovered during account login is
  addressed by avoiding unsupported/inactive native services and bounding cleanup.
- Engineering/operations: strict root/server/worker types and production build passed;
  the custom worker precached 27 assets, including fonts. Local migration 002 and
  safe key generation succeeded, API health/configuration is available. No push
  subscriptions existed in the main local database. Automatic background worker
  startup was rejected (“blocked by policy”); use the documented foreground command.
  Final serial production build/typecheck, typed lint, formatting, whitespace and
  frozen-lockfile strict-peer installation pass. One intermediate overlapping build
  attempt failed to rename the worker artifact; a clean serial rebuild passed.
  Production same-origin serving/MIME/cache/Secure cookies passed 1/1. Local key
  overwrite refusal was verified without printing keys. Final asset is
  index-9lcfcDvZ.js; precache contains 27 entries (1239.02 KiB).

Phase 8 handoff: start with `shared/appointments.ts`, `shared/notifications.ts`,
`src/features/calendar/AppointmentRoute.tsx`, `src/notifications/`,
`server/notification-schedules.ts`, `server/notification-worker.ts` and
`service-worker/sw.ts`. Existing stable editor ownership and account/database
isolation remain binding. See PHASE8.md for commands and the later real-device gate.

## Semantic visual polish verification (2026-10-22)

The owner requested more professional iconography, colors and severity. The existing
UI was inspected with synthetic high/medium/low-priority tasks and distinct deadlines.
Priority and date metadata previously blended together; a generic footer dot did not
express sync states distinctly. Shared StatusBadge, PriorityBadge and SyncIndicator,
optional Button icon props and semantics.css now encode these meanings consistently.
Task, appointment, Inbox, habit and direction action controls reuse the existing
Lucide family. Account/permission/lifecycle labels and error surfaces are updated.
No domain schema, database, backup, repository, server or sync behavior changed.

Design research used ui-ux-pro-max's local design-system and UX searches. Existing
Orbit typography, Lucide, layout and interaction decisions take precedence over
unrelated generated landing-page/font suggestions. DEC-034/DESIGN_SYSTEM own the
implemented vocabulary. Initial type/lint checks caught an icon prop placed outside
the task-filter loop; it was corrected before the production build. A new browser
case now waits for the committed task row removal rather than using Playwright's
immediate checkbox-state check on an asynchronously removed controlled row.

- `pnpm exec vitest run --maxWorkers=2`: 195/195 across 39 files.
- Strict root/server/worker types, typed lint and production build passed. Custom
  worker precache: 27 entries, 1255.65 KiB. Final current build: index-tRRNtlMT.js.
- The scoped semantic/task/appointment/Inbox/direction/habit browser run passed
  80/81. Firefox's remaining failure was a test disclosure-opening assumption;
  the Today-context helper now checks its state and opens it using the keyboard.
  The final semantic/mobile-habit rerun passed 9/9 across Chromium, Firefox and
  WebKit. These are 81 distinct latest passing cases, combining the runs rather
  than claiming a single green complete run.
- New semantic coverage checks stored priority after completion, neutral local
  status, decorative action icons, distinct priority/deadline meanings, seven
  populated destinations at 320/1440px in both themes, EN/IT, axe, validation focus,
  200% text and landscape. Synthetic desktop/mobile screenshots were inspected.
- The custom-worker PWA suite passed 22 cases, with two explicit simulated worker
  capability skips in Firefox/WebKit. After the last CSS refinement, cold offline
  reopening passed again in all three engines (3/3). This is not physical push proof.
- Final `pnpm format:check` and `git diff --check` pass.
  Backend/data behavior is unchanged; historical Phase 8 backend evidence was not
  rerun or recertified by this visual scope.

Start with src/styles/semantics.css, components/ui/StatusBadge.tsx and Button.tsx,
features/tasks/PriorityBadge.tsx, features/account/SyncIndicator.tsx and
tests/e2e/semantic-ui.spec.ts. Pending external phone/assistive-technology/hosting gates
remain as documented; no release, commit, push or deployment was performed.

## Direction detail action hierarchy correction (2026-10-22)

The owner clarified with the goal detail screenshot that status badges alone did
not address the request. Goal/project headers now group Edit/Archive at upper right
and lifecycle actions below the title: solid green achievement/completion, amber
pause and blue resume/reopen/restore. Narrow layouts stack in keyboard order.
Current status reuses WorkStatus. Active-record archive prose is removed; archived
data-preservation/deletion guidance, error recovery and deletion confirmation remain.
The shared PageHeader accepts ReactNode descriptions for the existing status badge.
DEC-034/DESIGN_SYSTEM record the correction. No domain or persistence changes.

Strict root/server/worker types (`pnpm build`), typed lint and production build pass.
The final CSS hover correction was rebuilt serially with `pnpm exec vite build`.
`pnpm exec vitest run src/features/direction src/features/today --maxWorkers=2`
passes 15/15 across five files. The scoped Playwright command below passes 24/24
across Chromium, Firefox and WebKit. It covers goal/project lifecycle persistence,
linked tasks, archive/deletion, failed writes and retry, offline mobile operations,
plus both themes and axe checks at 320/1440px for details, editors and confirmations:

```sh
pnpm exec playwright test tests/e2e/direction.spec.ts tests/e2e/direction-errors.spec.ts tests/e2e/direction-layout.spec.ts --grep '320px|1440px|small independent|project tasks share|existing projects|archiving preserves|failed status/edit|mobile goals' --workers 2
```

Synthetic
screenshots confirm desktop placement and stable green/white hover colors, both
themes, mobile layout and no horizontal overflow at 375px with 200% text in EN/IT.
Italian landscape at 812×375 and Enter-to-open Edit also pass. Full formatting and
whitespace checks pass. Final asset index-DId8tUTd.js, 27 precache entries
(1257.36 KiB). Start with DirectionActions.tsx, GoalDetailPage.tsx,
ProjectDetailPage.tsx and the direction-detail-header rules in semantics.css.
The broader product/backend/PWA suites were not rerun for this focused UI correction.

## Planner usability refinement verification (2026-10-22)

The owner requested a more usable/professional Planner with an agenda screenshot.
DEC-035 replaces the scattered controls with one wrapping command bar, compact
week arrows/range/date/view/create controls and a single timezone label. Agenda
day selectors show appointment/open-task counts with accessible descriptions.
Date-led day rows have direct, named task/appointment creation controls for their
own civil date; editors remain owned outside reactive rows. Wide appointments/tasks
use two columns when both exist. Routines stay separate with explicit completion
words and success/neutral icons. Sparse/empty days remain available. The existing
weekly grid, selected-day mobile navigation, DST/overlap rules, record identity,
unscheduled tasks, favourites, backup and synchronization are unchanged.

Research used ui-ux-pro-max's local design-system and accessibility searches, retaining
Orbit's authoritative fonts, Lucide and tokens instead of generated marketing-page
or remote-font suggestions. Files: PlannerPage.tsx, PlannerDay.tsx, WeekControls.tsx,
planner-messages.ts, planner.css and main.tsx. No dependencies or schema changes.

Verification:

- `pnpm build` passes strict root/server/worker types and production build.
- `pnpm lint` passes; targeted Planner/Today unit tests pass 17/17 across four files.
- Isolated Chromium synthetic EN/IT review checks both views/themes, narrow mobile,
  keyboard labels and 375px/200% text; initial light and dark-phone axe scans pass.
  Visual review caught day-action flex children stretching to tall rows; align-self
  now keeps them compact at the upper right; final rebuilt screenshots confirm it.
- A new day-action browser case verifies exact-date task/event creation, persisted
  identity/counts, next-week mobile creation and keyboard focus restoration. Its
  initial selector assumed a comma that Intl omits without a year; the test was
  corrected, along with returning from backup settings before further navigation.
  The 69-case initial run passed 67 cases; Chromium/Firefox retained the initial
  selector and failed, while WebKit used the corrected version and passed. The
  final day-action/1440px rerun passed 6/6 across all engines, giving 69 distinct
  latest passing cases. This is combined evidence, not one green complete run.
- Final visual review found that no-overflow alone hid poor 200% date wrapping.
  Mobile week controls now wrap with flex, day cells have a locally scrolling
  minimum width and date headings/creation actions have readable wrap bases.
  The 320px layout/dialog/axe rerun passed 3/3 across engines; the final button-wrap
  refinement also gets an enlarged-text keyboard/off-screen-day creation test.
  The new 320px/200% keyboard case passes 3/3 across Chromium, Firefox and WebKit:
  native focus reveals Sunday, Enter selects/focuses its actual agenda, creation
  uses Sunday and cancellation retains the selected date; page reflow and axe pass.
  Combined scoped evidence now covers 72 distinct latest passing browser cases.
- Final strict root/server/worker types, lint and production build pass; current
  asset is index-DipzlmnF.js and the custom worker precaches 27 entries (1265.98 KiB).
  Synthetic final light/dark agenda/calendar/phone screenshots were inspected;
  Italian light/dark-phone axe scans, 375px/200% page reflow and 812×375 landscape
  reflow/axe pass. `pnpm format:check` and `git diff --check` pass.
- The final production custom-worker cold-offline suite passes 3/3, one per engine:
  all destinations/fonts/assets/icons reopen with API responses excluded from cache.
  Full account/update/backend/push suites were not rerun for this scoped UI change.

Executed browser commands:

```sh
pnpm exec playwright test tests/e2e/planner.spec.ts tests/e2e/planner-layout.spec.ts tests/e2e/workspaces.spec.ts tests/e2e/calendar.spec.ts --workers 2
pnpm exec playwright test tests/e2e/planner.spec.ts tests/e2e/planner-layout.spec.ts --grep 'day actions create|1440px' --workers 2 --output test-results/planner-final --reporter list
pnpm exec playwright test tests/e2e/planner-layout.spec.ts --grep '320px' --workers 2 --output test-results/planner-reflow-final --reporter list
pnpm exec playwright test tests/e2e/planner.spec.ts --grep 'enlarged narrow' --workers 2 --output test-results/planner-keyboard-final --reporter list
node scripts/pwa-fixtures.mjs
pnpm exec playwright test --config playwright.pwa.config.ts --grep 'cold offline reopening' --workers 1 --output test-results/planner-offline-current --reporter list
```

Start with src/styles/planner.css and the three planner components above. Physical
phone/assistive-technology/deployment gates remain as documented. No publication.

## Compact Today verification (2026-10-23)

The owner requested minimal top chrome so task records are the main content.
DEC-036 removes the large weekday/date, Today label, week number and introduction.
A compact Tasks h1 remains the stable route-focus target; the single task surface
contains a wrapping Add task/date/small weekday/search toolbar, compact view filters,
feedback and records. Per-view help remains accessible without a visible paragraph.
Appointments/routines/Inbox remain collapsed below. The native date picker and every
task view/action remain. No domain, persistence, account, environment or server changes.

Files: TodayPage.tsx, TaskWorkspace.tsx and today.css. Existing foundation, cold-offline
and midnight draft checks now assert Tasks/date-input state instead of the removed
hero; this changes test selectors, not midnight or editor behavior. Design research
used the local ui-ux-pro-max database and retained Orbit's tokens/fonts/Lucide.

- `pnpm exec vitest run src/features/today src/features/tasks --maxWorkers=2`:
  18/18 across five files. Strict root/server/worker types, lint and production build
  pass. Final asset index-CgzA6QuQ.js; custom worker precaches 27 entries (1267.38 KiB).
- The scoped initial browser run passed 42/45; three engines' task-midnight draft
  checks still searched for the removed large date. They now inspect the date input.
  The final focused run passes 12/12, including task and appointment midnight edits,
  external writes, mobile capture and enlarged-text/landscape checks. Combined:
  48 distinct latest passing browser cases, not a single green complete run.
- Isolated synthetic visual review covers 320/375/768/1440/1820px, both themes,
  EN/IT, 200% text and narrow landscape. Light/dark axe scans and page reflow pass.
  The desktop first record begins at y=200px, with a 46px control row at 1820×982.
  Initial visual review caught split weekday words and squeezed task text at 200%;
  nowrap labels and a narrow-container layout move row actions below the title.
  Final desktop/mobile/enlarged screenshots were inspected.
- Final custom-worker cold offline suite passes 3/3, one per engine, reopening every
  destination/assets/fonts/icons with API responses excluded. The heading assertion
  now follows Tasks. Full backend/account/update/push suites were not rerun for this UI scope.

```sh
pnpm exec playwright test tests/e2e/tasks.spec.ts tests/e2e/foundation.spec.ts tests/e2e/workspaces.spec.ts tests/e2e/audit-draft-recovery.spec.ts --grep 'tasks.spec|navigation, static|Italian can|Today advances|narrow screens|Today opens|task edits survive midnight|today appointment' --workers 2 --output test-results/today-compact-regression --reporter list
pnpm exec playwright test tests/e2e/audit-draft-recovery.spec.ts tests/e2e/foundation.spec.ts tests/e2e/tasks.spec.ts --grep 'task edits survive midnight|appointment edits in today|narrow screens|mobile task' --workers 2 --output test-results/today-compact-final --reporter list
node scripts/pwa-fixtures.mjs
pnpm exec playwright test --config playwright.pwa.config.ts --grep 'cold offline reopening' --workers 1 --output test-results/today-compact-offline-final --reporter list
```

Final strict root/server/worker types, typed lint, full formatting and whitespace
checks pass after the documentation changes. One formatting check caught the
edited midnight assertion; formatting was corrected and the complete check passed.
Start with TodayPage.tsx, TaskWorkspace.tsx and today.css. Physical phone and manual
assistive-technology gates remain as documented. No commit, push or deployment.

## Simpler phone Today verification (2026-10-23)

DEC-037 replaces the crowded phone toolbar with Add, a native view picker/count and
an on-demand search/date panel. Remove the enclosing phone card and redundant
same-day planned labels; retain priorities, deadlines, favourites and actions.
Applied query/date controls remain visible and removable. Escape and filter removal
restore useful focus; completing the last row focuses the visible view picker.
Desktop controls, editor ownership, data and settings remain unchanged.

- Today/tasks unit tests pass 18/18 across five files. Strict root/server/worker
  types, lint and production build pass. Final asset index-hrxJediC.js; custom worker
  precaches 27 entries (1270.75 KiB).
- Task/mobile regression passes 33/33 across Chromium, Firefox and WebKit. Draft,
  midnight and enlarged-text regressions pass 12/12. After the final focus-return
  refinement, mobile interaction/accessibility cases pass 6/6 again. These cover
  search/date disclosure and removal, view switching, completion/favourites,
  persistence, touch editing, keyboard focus and stable task/appointment drafts.
- Initial checks exposed native Escape clearing search before panel closure; the
  mobile handler now prevents that default. New asynchronous checkbox tests use
  click plus persisted-state assertions rather than immediate check assertions.
  An early asset 404 occurred while rebuilding during an active test; the final
  build and browser runs were serialized. Final scoped runs have no failures.
- Automated light/dark axe and reflow checks cover 320/375/600px in Italian, 200%
  text at 320px and 667px landscape in all three engines. Isolated populated visual
  review also covers EN/IT, 768/1440/1820px and both themes. Final phone and expanded
  controls screenshots were inspected. At 375×812 the toolbar is 57px tall and the
  first record starts at y=177px. The README phone screenshot uses synthetic data.
- Final-asset cold offline reopening passes 3/3. Each engine closes the online page,
  reopens offline at 375px, switches phone views, completes a persisted favourite and
  visits every destination. Fonts/assets/icons are cached; API responses are excluded.

```sh
pnpm exec vitest run src/features/today src/features/tasks --maxWorkers=2
pnpm exec playwright test tests/e2e/tasks.spec.ts tests/e2e/today-mobile.spec.ts --workers=2 --output test-results/today-phone-regression-final --reporter list
pnpm exec playwright test tests/e2e/audit-draft-recovery.spec.ts tests/e2e/foundation.spec.ts --grep 'task edits survive midnight|appointment edits in today|Today advances|narrow screens' --workers=2 --output test-results/today-phone-drafts-final --reporter list
pnpm exec playwright test tests/e2e/today-mobile.spec.ts --workers=2 --output test-results/today-phone-focus-final --reporter list
pnpm build
node scripts/pwa-fixtures.mjs
pnpm exec playwright test --config playwright.pwa.config.ts --grep 'cold offline reopening' --workers=1 --output test-results/today-phone-cold-final --reporter list
pnpm lint
pnpm format:check
git diff --check
```

This is scoped browser/viewport verification, not physical phone or manual screen
reader certification. Backend/account/push and full update suites were not rerun;
their existing release gates remain. Start with TaskWorkspace.tsx, today.css and
today-mobile.spec.ts. No environment changes, commit, push or deployment.

## Mobile drawer header verification (2026-10-23)

DEC-038 moves the existing opener to the mobile header before the brand and removes
the bottom-bar duplicate. Four equal bottom shortcuts remain. The drawer still
uses its native dialog and the same EN/IT names. The existing dismissal test now
also checks that the only opener belongs to the header, not Quick access.

Scoped browser verification passes 18 distinct latest cases across Chromium,
Firefox and WebKit: 15/18 initially, then 3/3 after updating a stale Italian
workspace assertion for DEC-037's on-demand date picker instead of the removed
phone weekday strip. Navigation/history, drawer Escape/focus return, task/capture
flows, both themes, Italian, axe, 320px reflow, enlarged text and landscape pass.
The 375px populated phone screenshot was inspected and the README image refreshed.
Strict root/server/worker types, full lint, scoped final lint, production build,
formatting and whitespace checks pass. No new unit tests were needed for placement.

```sh
pnpm exec playwright test tests/e2e/foundation.spec.ts tests/e2e/workspaces.spec.ts tests/e2e/tasks.spec.ts --grep 'navigation, static|Italian can|mobile drawer|narrow screens|Italian phone|mobile task' --workers=2 --output test-results/mobile-drawer-header --reporter list
pnpm exec playwright test tests/e2e/workspaces.spec.ts --grep 'Italian phone' --workers=2 --output test-results/mobile-drawer-workspaces-final --reporter list
```

No data, environment, server, desktop behavior or deployment change. Offline/update
and backend suites were not rerun for this placement-only change; physical device
and manual assistive-technology release gates remain. Start with AppShell.tsx,
MobileTabBar.tsx and index.css.

## Balanced mobile bar verification (2026-10-24)

The DEC-038 follow-up corrects the off-centre Capture action left by the four-item
bar. Five equal columns now contain Today, Planner, Capture, Inbox and Settings;
Capture has two shortcuts on either side. The drawer opener remains at the top
left. Italian uses “Opzioni” for the Settings shortcut, retaining its full title
on hover, so normal-size labels remain complete on small phones.

Scoped drawer/Settings navigation, enlarged-text/landscape and Italian workspace
checks pass 9/9 across Chromium, Firefox and WebKit. After shortening the Italian
tab label, the final Italian workspace/reflow/axe cases pass 3/3 again. A separate
browser check verifies Capture's exact horizontal centre, complete ordinary-size
labels, no page overflow and the Settings link in all three engines, EN/IT and
320/375/430/667px widths. Final populated light/dark phone screenshots were
inspected and the README phone image updated.

Strict root/server/worker types, full lint and final scoped lint, production build,
formatting and whitespace checks pass. No unit tests added for this small layout
change. Final asset index-Cv2ZPy6L.js; custom worker precaches 27 entries (1271.27 KiB).

```sh
pnpm exec playwright test tests/e2e/foundation.spec.ts tests/e2e/workspaces.spec.ts --grep 'mobile drawer|narrow screens|Italian phone' --workers=2 --output test-results/mobile-bar-balance --reporter list
pnpm exec playwright test tests/e2e/workspaces.spec.ts --grep 'Italian phone' --workers=2 --output test-results/mobile-bar-balance-final --reporter list
```

No data, backend, environment or desktop change. Offline/update and backend suites
were not rerun for this refinement. Physical phone/manual assistive-technology
release gates remain. No commit, push or deployment.

## Compact pages and direct scheduling verification (2026-10-25)

DEC-039 implements the owner's six UI corrections. PageHeader uses a small UI-font
title and keeps generic intros out of visible flow; goal/project lifecycle badges
explicitly remain visible. Planner/Review use DateJump, one compact week range,
and a return-to-current-week action only when away. The native labelled date input
is disclosed by a named calendar button and supports Escape/focus return.

The phone bar is Today/Planner/Inbox/Habits/Settings with no circular Capture action.
Capture remains available through the drawer/sidebar and N. Dialogs focus a heading
on narrow/coarse-pointer layouts, use a centred bounded surface and keep form actions
sticky. Tests verify a single field tap begins editing and the save action remains
visible at a reduced 375×420 viewport; desktop first-field focus remains.

Appointment entry presents Title, one date and a two-column start/end range before
notes. Moving the start preserves elapsed duration; editing the end changes it.
The end-date input is available only for cross-day ranges or explicit opt-in.
Pure helpers retain invalid input and require a choice for repeated start times;
unchanged saved precision, origin zone, DST validation and untouched-field patches
remain. No schema, backup, outbox, backend, account or environment changes.

- Unit/component checks pass 52/52 across 12 files, including tomorrow-at-three,
  a custom duration crossing midnight, DST gaps/repeated occurrences, precision,
  timezone drift, stable task forms and unsaved Capture behavior.
- The initial scoped browser run passed 63/66. Three new tomorrow-at-three cases
  matched both calendar and agenda titles; the assertion now names the actual
  appointment link. The final compact/Planner/Review/extras/draft run passes 54/54.
  Final goal/project status and lifecycle checks pass 6/6. Combined with 30 calendar
  cases from the initial run: 90 distinct latest passing cases across Chromium,
  Firefox and WebKit, not a single full green 90-case run.
- Coverage includes appointment CRUD, cross-midnight/week, both Rome/New York DST,
  failed writes/retry, exact imported instants, backup extras, reminders while open,
  midpoint/weekly boundaries and external-write draft preservation. Accessibility
  and reflow cover eight Italian destinations in both themes, 320px/200% text,
  narrow landscape, date disclosure/focus and direct bottom-link navigation.
- Populated Today and empty Planner/Review/Goals were visually inspected at phone
  and desktop sizes. Final 375px/1440px screenshots were inspected in light/dark;
  the appointment screenshot confirms non-editable opening focus. New scoped phone
  preview images are under docs/screenshots/compact-*.png.
- Final-asset cold offline reopening passes 3/3, one per engine, including phone
  views/completion and every destination/fonts/icons, with API responses excluded.
- Strict root/server/worker types, full lint, formatting and whitespace checks pass.
  Production build passes: index-DWh3C9TH.js, 27 precache entries (1276.38 KiB).
  Vite reports the existing NODE_ENV=production-in-.env advisory and the existing
  inlineDynamicImports deprecation; the build completes. The owner's .env is untouched.

```sh
pnpm exec vitest run src/features/calendar src/lib/event-time.test.ts src/lib/dates.test.ts src/components/layout src/features/tasks src/features/today --maxWorkers=2
pnpm exec playwright test tests/e2e/compact-experience.spec.ts tests/e2e/calendar.spec.ts tests/e2e/planner.spec.ts tests/e2e/review.spec.ts --workers=2 --output test-results/compact-experience-regression --reporter list
pnpm exec playwright test tests/e2e/compact-experience.spec.ts tests/e2e/planner.spec.ts tests/e2e/review.spec.ts tests/e2e/appointments.spec.ts tests/e2e/audit-draft-recovery.spec.ts --grep 'compact-experience|planner.spec|review.spec|appointments.spec|task edits survive midnight|appointment edits in today' --workers=2 --output test-results/compact-experience-final --reporter list
pnpm exec playwright test tests/e2e/direction.spec.ts --grep 'small independent|project tasks share' --workers=2 --output test-results/compact-detail-status --reporter list
node scripts/pwa-fixtures.mjs
pnpm exec playwright test --config playwright.pwa.config.ts --grep 'cold offline reopening' --workers=1 --output test-results/compact-pages-offline-final --reporter list
pnpm lint
pnpm format:check
git diff --check
```

The actual phone's OS keyboard behavior and manual screen readers remain physical
validation gates: automation verifies focus targets and a reduced viewport, not a
real software keyboard. Full account/MySQL/sync/push/update suites were not rerun.
Start with compact.css, PageHeader/Dialog/DateJump, EventEditor/event-form, WeekControls
and ReviewPage. No commit, push, environment editing or new deployment setup.

## Account email recovery and feedback verification (2026-10-25)

The owner reported missing registration mail and insufficient feedback. A no-send
Nodemailer `verify()` using the current ignored `.env` successfully connected and
authenticated to Gmail. This does not certify message delivery. The running API was
healthy and had started after the last `.env` save. No credentials were printed or
changed, and no real registration, recovery or external email was sent.

Inspection found that repeating registration for an existing account returned 202
without sending mail, including after the first email failed. `server/auth.ts` now
retries verification only for an unverified account whose password matches. Existing
verified accounts and mismatching passwords retain generic responses and receive no
mail. Accounts/tokens commit before delivery, preserving recovery without duplicate
accounts. `server/mail.ts` bounds SMTP waits, maps failures to `email_delivery_failed`,
and logs allowlisted error categories without raw SMTP responses or personal data.

AccountControls and its EN/IT messages show labelled busy states, retain failed
inputs, and keep an explicit email-result dialog open after registration/recovery.
Heading focus, entered address, spam guidance and sign-in/recovery actions make the
next step visible. Resend has progress/success/error feedback. ApiClient applies a
45-second authentication deadline while preserving cancellation and sync timing.
No schema, backup, domain record or dependency changes were needed.

Executed checks:

- `pnpm exec tsx --test server/tests/account-email.test.ts server/tests/phase7.test.ts`
  passes 11/11: simulated SMTP authentication/timeouts and retry recovery, plus real
  Mailpit verification, one-use recovery, CSRF, rate limits, ownership, conflict/feed
  consistency, concurrency and rollback. The final two new email cases pass again.
- `pnpm exec vitest run src/sync/api.test.ts src/i18n/i18n.test.tsx --maxWorkers=2`
  passes 11/11. A test-stub abort mismatch introduced during lint cleanup was corrected;
  the final run passes authentication timeout, original cancellation and no sync deadline.
- `pnpm exec playwright test tests/e2e/account-feedback.spec.ts --workers=2 --output test-results/account-feedback-final --reporter list`
  passes 12/12 in Chromium/Firefox/WebKit: delayed submission, disabled duplicates,
  retained SMTP failure input, successful retry, recovery, resend, EN/IT, heading focus,
  375px dark screenshots, reflow and axe. These route-mocked failures send no messages.
- Strict root/server/worker types and production build pass. Final bundle is
  `index-DkmOnSK9.js`, 27 precache entries (1280.50 KiB). Existing Vite `.env` NODE_ENV
  and inlineDynamicImports advisories remain; build completes.
- Final-asset PWA checks pass 12/12: nine real Mailpit/MySQL account workflows
  (registration/verification, switching, guest copying, offline access, cross-tab
  sign-out, conflicts and guarded replacement), plus three cold-offline reopening
  cases across Chromium/Firefox/WebKit. Run after `node scripts/pwa-fixtures.mjs`:
  `pnpm exec playwright test --config playwright.pwa.config.ts tests/pwa/accounts.spec.ts tests/pwa/offline.spec.ts --grep 'account switching|registration, verified login|offline conflict comparison|cold offline reopening' --workers=1 --output test-results/account-email-pwa-final --reporter list`.
- Final lint, formatting and whitespace checks pass. Inspected synthetic phone
  screenshots are in `test-results/account-feedback-final/`; no real account is shown.

The production API process was not restarted by the agent; restart `pnpm start` to
load the fix, then update/reopen the PWA. Retry the same registration credentials or
sign in and resend verification. Actual inbox receipt, physical phone keyboard,
manual screen readers and real push delivery remain outside this scoped evidence.
First files: server/auth.ts, server/mail.ts, src/features/account/AccountControls.tsx,
account-messages.ts, src/sync/api.ts and docs/PHASE7.md. No commit or deployment.

## Push test recovery verification (2026-10-25)

The owner reported a generic settings error when sending a test from an installed,
permission-enabled phone. Read-only aggregate inspection found zero current server
subscriptions and two earlier worker attempts rejected with HTTP 403. Their provider
reason was not retained, so their exact cause cannot be proven. Current VAPID keys
match; the local clock agrees with the push provider's public HTTP date. Public-root
HEAD requests confirmed TLS connectivity without sending notifications or tokens.

The VAPID subject still used the example contact. Only that ignored `.env` field was
replaced with a mailto URI using the existing SMTP account; no credential, VAPID key,
account record or domain data changed. Both long-running processes must restart to
load it. No real notification was sent by the agent, and actual phone receipt remains
pending. This does not claim that replacing the placeholder alone resolves the 403.

`testNotifications` renews the native subscription before a test, without requesting
permission, and checks account/binding/permission/current-key state. Explicit enabling
can replace a browser subscription using an older application-server key. Notifications
have a 20-second API deadline; auth keeps 45 seconds and sync keeps its existing timing.
Settings uses EN/IT progress and actionable distinct error messages, rather than one
generic save error. API tests distinguish provider authentication/rejection, gone
subscriptions, rate limits, outages and network errors. Conditional stale-endpoint
cleanup preserves a replacement. The checked HTTPS transport inspects at most 2048
failure-body bytes and logs only known provider categories/statuses or allowlisted
connection codes, preserving private response/endpoint/key/content boundaries.

Executed checks:

- `pnpm exec vitest run src/notifications src/sync/api.test.ts --maxWorkers=2`: 18/18
  across four files, including re-registration before test, key mismatch/explicit
  replacement, denied consent, offline revocation, timeout/cancellation and translations.
- `pnpm exec tsx --test server/tests/notifications.test.ts server/tests/push-feedback.test.ts`:
  11/11, with simulated push providers, real isolated MySQL and Mailpit. Covers 401/403,
  404/410 cleanup, network errors, 429/5xx, stale-response protection, privacy categories,
  verified/CSRF/account isolation, scheduling, worker leases/retries/concurrency and conflicts.
- `pnpm exec playwright test tests/e2e/notification-feedback.spec.ts --workers=2 --output test-results/notification-feedback-final --reporter list`:
  6/6 across Chromium/Firefox/WebKit, EN/IT, 375px dark, axe/reflow, progress, semantic
  errors, disable/re-enable and retry success. Initial three harness failures checked
  request counts before the async renewal arrived; a polling assertion fixes the race.
  These tests simulate permission, native subscriptions and API responses.
- After `node scripts/pwa-fixtures.mjs`,
  `pnpm exec playwright test --config playwright.pwa.config.ts tests/pwa/notifications.spec.ts tests/pwa/offline.spec.ts --grep 'custom production worker|cold offline reopening' --workers=1 --output test-results/push-recovery-pwa --reporter list`:
  4 pass, 2 explicit capability skips. Chromium exercises the production worker with
  simulated push/display, diagnostic recovery, deduplication and immediate offline
  logout privacy. All three engines pass final-asset cold-offline reopening. The worker
  evaluation case remains skipped in Firefox/WebKit; no physical OS delivery is certified.
- Root/server/worker strict types, lint and production build pass: `index-CqfxTjUu.js`,
  27 precache entries (1287.70 KiB). Existing Vite NODE_ENV/inlineDynamicImports advisories
  remain. Phone screenshots in `test-results/notification-feedback-final/` were inspected.

First files: server/notifications.ts, server/push-transport.ts, notifications/client.ts,
error-feedback.ts, messages.ts, settings/NotificationControls.tsx and docs/PHASE8.md.
After restarting API/worker and updating the PWA, re-enable and test on the real phone.
If rejected again, retain the new safe provider category to identify the remaining cause.
No key rotation, schema change, new dependency, commit or hosting/deployment setup.

## Reminder quantities and units verification (2026-10-25)

The owner requested minute/hour/day quantities, five quick offsets plus Custom,
equivalent-unit duplicate protection, positive custom values, legacy compatibility
and verification through notification scheduling. `shared/reminders.ts` provides
pure positive-duration conversion with whole-minute precision, a shared seven-day
limit and exact legacy display conversion. `shared/appointments.ts` consumes the
same limit without changing its canonical schema. ReminderFields adds translated
quick/custom controls; AppointmentExtrasFields keeps UUID ownership and normalized
minute values in the existing stable event draft. No units are persisted or synced.
Quick choices are start, 15/30 minutes, 1 hour, 1 day and Custom. Fractions of hours
or days work if they normalize to whole minutes. Zero is only an explicit start
choice; blank, negative, nonfinite, sub-minute and over-limit custom input cannot
be saved. Shared validation rejects duplicates after conversion and a fourth entry.

Code/visual review found a pre-existing phone-flow issue: the sticky save footer
could cover focused reminder controls. Focus scrolling and phone scroll margins now
keep the quantity, unit and Remove action above it, without changing the layout.
Existing styling/tokens, appointment times, exact saved timestamps, elapsed-day DST
semantics, schema v8, backup format v7/import compatibility, outbox and worker protocol
remain. No environment, user data, VAPID, dependency, backend production code or
notification permission was changed in this scope.

Executed evidence:

- `pnpm exec vitest run src/features/calendar src/db/phase8.test.ts src/notifications --maxWorkers=2`:
  35/35 across eight files. New tests roundtrip **every** allowed positive legacy
  minute value (1–10080), normalize units/fractions, reject invalid durations and
  equivalent duplicates, preserve IDs/untouched patches and check exact DST offsets.
  Existing appointment extras, timezone/duration, database upgrade/backup and device
  permission/revocation cases remain green.
- `pnpm exec tsx --test server/tests/notifications.test.ts server/tests/push-feedback.test.ts tests/sync/server-sync.test.ts`:
  initially 21/22; the new invariant assertion incorrectly expected HTTP 400 instead
  of the existing durable-conflict response. It now checks a fresh expected revision,
  `relationships_changed` conflict and unchanged active schedules. The final
  `pnpm exec tsx --test server/tests/notifications.test.ts server/tests/push-feedback.test.ts`
  passes **12/12**, plus **10/10** sync cases from the combined run. These are combined
  results, not one final green 22-case run. Real isolated MySQL/Mailpit verify minute,
  hour/day due instants across Rome DST, delivery IDs, rescheduling, invalid-group
  rejection, concurrent leases/retries/expiry, account isolation, stale subscriptions,
  offline conflicts, deletion tombstones and in-flight acknowledgement preservation.
- Initial browser run passed 48/51:
  `pnpm exec playwright test tests/e2e/reminder-units.spec.ts tests/e2e/appointments.spec.ts tests/e2e/calendar.spec.ts --workers=2 --output test-results/reminder-units --reporter list`.
  Three legacy-load assertions used a multiselect matcher for multiple inputs; the
  matcher now checks each field. The focused units/extras rerun passes **21/21**:
  `pnpm exec playwright test tests/e2e/reminder-units.spec.ts tests/e2e/appointments.spec.ts --workers=2 --output test-results/reminder-units-final-focus --reporter list`.
  The final control-focus refinement passes **9/9**:
  `pnpm exec playwright test tests/e2e/reminder-units.spec.ts --workers=2 --output test-results/reminder-units-verified --reporter list`.
  With the earlier 30 calendar cases: **51 distinct latest passing browser cases**
  across Chromium/Firefox/WebKit, combined runs. Includes create/edit/reload/restore,
  old 5/10-minute offsets, units, duplicates, invalid/max/fractional values, stable
  deletion ownership, resources/contacts, guest reminder deduplication, DST/timezone
  precision, failed writes, 320px Italian dark keyboard/axe/reflow. Final phone images
  under `test-results/reminder-units-verified/` supplement the inspected focus screenshots.
- Final production PWA checks, after `node scripts/pwa-fixtures.mjs`:
  `pnpm exec playwright test --config playwright.pwa.config.ts tests/pwa/notifications.spec.ts tests/pwa/offline.spec.ts --grep 'custom production worker|cold offline reopening' --workers=1 --output test-results/reminder-units-pwa-verified --reporter list`:
  **4 pass, 2 explicit capability skips**. Three engines reopen all destinations/assets
  offline; Chromium checks the actual production worker's deduplication, diagnostics
  and offline-logout privacy with simulated permission/subscription/display/transport.
  Worker evaluation remains unavailable in Firefox/WebKit. No real push was sent.
- `pnpm build`, root/server/worker strict types, `pnpm lint`, `pnpm format:check` and
  `git diff --check` pass. Final assets: `index-RoR51EFm.js`, 27 precache entries
  (1291.04 KiB). Existing Vite NODE_ENV and inlineDynamicImports advisories remain.

Actual phone keyboard/display, real push receipt and manual screen readers remain
physical checks, including the earlier unconfirmed provider rejection diagnosis.
Production assets are built; the installed PWA must download and activate its update.
First files: shared/reminders.ts, shared/appointments.ts, ReminderFields.tsx,
AppointmentExtrasFields.tsx, appointment-messages.ts and styles/appointments.css.
Tests: reminders.test.ts, reminder-units.spec.ts, appointments.spec.ts and
server/tests/notifications.test.ts. Operations/design/decision/release docs are updated.
No commit, restart, account mutation, real email or deployment action.

## Repository engineering cleanup verification (2026-10-26)

Owner scope: audit all owned code/configuration/assets and production output,
remove verified clutter and establish repeatable Git/CI gates. DEC-040 and
[contributing](../CONTRIBUTING.md) define the ongoing workflow; the
[repository audit](REPOSITORY_AUDIT.md) owns the findings and exact file map.

- Baseline: 362 owned files, 280 JS/TS files; 212/212 unit/component/database
  tests and strict TypeScript checks passed before cleanup.
- `pnpm quality:check`: passed repository scan, formatting, zero-warning ESLint,
  six policy/native-hook cases, 212 unit/component/database cases, root/server/worker
  type checking, production build and distribution inspection.
- `pnpm test:server`: 23/23 isolated MySQL/Mailpit cases. No real email/push sent.
- `pnpm test:sync`: eight IndexedDB/outbox cases and ten two-device MySQL cases.
- `pnpm exec tsx --test tests/production/*.test.ts`: 1/1 production-serving case
  against the final runtime sources and a production build.
- `node scripts/pwa-fixtures.mjs` then `pnpm exec playwright test --config
playwright.pwa.config.ts`: 22 passed, two explicit Firefox/WebKit simulated-worker
  capability skips. All-engine cold offline, conservative updates, installation
  states and account switching/conflicts pass on the final production assets.
- `pnpm exec playwright test --workers=4`: 391 passed, eight obsolete/racy harness
  failures. Final targeted reruns pass 4/4 Chromium mobile layouts, 4/4
  Firefox/WebKit mobile direction layouts and 6/6 all-engine reminder/restore
  cases. Reconciliation gives 399 distinct latest passing cases, 133 per engine,
  with no unresolved failure. This is combined evidence, not a single green full
  run. Initial exploratory diagnostics remain archived. Commands and details are
  in the repository audit. No skipped assertion or timeout increase was added.
- Final root/server/worker types and changed-test ESLint pass after the harness
  corrections. Runtime sources and production assets remain the already-tested build.
- Seventy-two before/after screenshots cover every destination, both languages,
  both themes and 375/1440px. Fifty-four are byte-identical; eighteen differ by
  3-13 pixels with at most two channel levels of antialiasing variation. Dimensions
  and layout are unchanged; no page errors. Browser regressions cover populated
  layouts, dialogs, keyboard, enlarged text and axe.
- `pnpm hooks:install`, `pnpm repo:staged`, `pnpm repo:committed`: passed.
  The 292 prospective changed files also passed staged checks in an isolated Git
  index. Main-index SHA-256 and HEAD are unchanged; no actual staging/commit/push.
- SHA-256 preservation checks pass for `.env`, `pnpm-lock.yaml`, `compose.yaml`
  and all 30 diagnostic logs archived under `test-results/history/`.
  All 255 local links in the changed documentation resolve. Local evidence is ignored under
  `test-results/cleanup-audit/`; it contains synthetic data and file hashes only.

No runtime dependencies changed. Required third-party notices are distributed;
agent instructions and meaningful security/date/sync comments are retained.
The approved UI and all domain, migration, backup, auth and reminder semantics
remain. Existing Vite dotenv/PWA Rolldown deprecation warnings remain visible;
no suppression or private environment change was used. Hosted Linux CI, physical
phone/OS push delivery, manual assistive technologies and the historical unrelated
product-audit findings are still separate release gates.

## Narrow Planner day summary verification (2026-10-26)

The DEC-035 follow-up replaces per-day creation icons with appointment/open-task
counts below 1024px. Desktop keeps its direct-add controls. Existing EN/IT count
messages provide accessible descriptions, zero counts wait for ready data and
sub-360px counters stack. Command-bar actions preserve selected dates and focus
return. No database, sync, account, backup or appointment scheduling changes.

Files: `src/features/planner/PlannerDay.tsx`, `src/styles/planner.css` and the
existing Planner browser regression; design rules, decision follow-up and README
reflect the responsive distinction.

- Final `pnpm build`: root/server/worker strict types and production/PWA build pass;
  `pnpm build:audit`, targeted ESLint, formatting and whitespace checks pass.
- `pnpm exec vitest run src/lib/event-time.test.ts src/features/planner/week-canvas.test.ts`:
  15/15 pass, preserving civil-date/UTC/overlap rules and the calendar model.
- Planner behavior and 320/375/1024px layout/axe checks cover 24 distinct latest
  passing cases, eight per engine. Initial scoped run: 21/24. The new completion
  assertion used `check()` against the asynchronous controlled checkbox; using the
  existing click-and-await-persistence pattern fixes that harness. Final rerun of
  all affected flows plus 320px layout/enlarged text: 9/9 across Chromium, Firefox
  and WebKit. Combined evidence, not a single green full run.
- Synthetic Italian visual inspection: eleven final-asset screenshots in light/dark
  at 320/375/768/1024/1440px, plus 320px/200% text. Date/counters reflow without
  horizontal page scrolling, desktop icons remain, mobile counters replace them,
  and both 375px themes pass axe with no page errors.
- Local evidence: ignored `test-results/planner-counts-*` logs, screenshots and
  attachments. No commit/push/deployment or physical-phone test; previous full-product
  audit evidence remains historical to this small UI change.

## Account hardening verification (2026-10-27)

Scope: owner-requested recovery privacy and account resource budgets, DEC-042.
Inspect `server/recovery.ts`, `server/account-budgets.ts`, `server/auth.ts`,
`server/app.ts`, `server/sync.ts`, migration 003, `src/sync/engine.ts` and
[configuration](CONFIGURATION.md) first. Existing audit changes were preserved.

The anonymous recovery request performs no user lookup or SMTP and uniformly
returns 202 after durable enqueue. Tests block/fail the synthetic sender to prove
responses finish independently; delivery retries stay private. Requests survive a
new service instance, leases serialize/recover workers, the fifth abandoned attempt
cannot become a sixth send, expired/exhausted jobs clear recipient addresses, and
queue/cooldown/hour budgets hold under concurrent requests. Existing token expiry,
single use, hashed storage, session revocation and signed-in resend feedback remain.
SMTP may deliver twice after an uncertain result/crash; the latest token is authoritative.

Persistent account requests are limited before bulk parsing, with separate per-process
body/hash admission and bounded DB waiters. Tests cover concurrent IP/device requests,
unfinished HTTP uploads and abort-slot release; exact UTF-8 boundaries; live/key/history/
conflict/session/device quotas; retained deletion markers; replay at capacity; complete
rollback after reminder writes; legacy SQL upgrade/restart and lazy existing-history
initialization. A 5,001-record synthetic guest import, account replacement and idempotent
retry pass (1,495,367-byte group; observed import 9.04–23.24 seconds across local runs
with varying parallel test load, not a host capacity guarantee). Ordinary pushes of
that size are rejected by the 5,000-mutation default. Configured upper ceilings were
not subjected to a destructive load test.

Two-device IndexedDB/MySQL cases prove quota rejection survives reopen with the exact
operation request intact. Existing conflicts remain resolvable at the conflict cap,
and independent same-device deletions can free data capacity while an upload pauses.
Subsequent sync converges without dropping local edits. All eleven collections,
backup compatibility, reminder reconciliation, dates and pending requests remain.
The shared graph uses indexed lookups for priorities/reward source/history checks;
conflict comparison/resolution also avoids nested scans of bulk record lists.

Final executed checks:

- `pnpm test:server`: final full run 44/44, including migration preservation, restart,
  privacy/outage/retry/crash and quota cases. Only synthetic Mailpit/injected sends.
- `pnpm test:sync`: 8 atomic outbox + 13 real two-device cases pass on current code.
- `pnpm quality:check`: final full gate passes repository policy, formatting, lint,
  six tooling/hook tests, 212 unit/component/DB cases, strict app/server/worker types,
  production build and distribution/secret/notices audit. Existing Vite environment/
  pre-paint-script and upstream Workbox option warnings remain nonfatal; no environment
  value was changed to hide them.
- `pnpm exec tsx --test tests/production/*.test.ts`: 1/1 passes, including early
  unauthenticated rejection and authenticated small-body versus bulk limits.
- Account feedback/limit browser tests: 18/18 pass across Chromium/Firefox/WebKit,
  including EN/IT phone draft persistence, exact request replay after reload, axe and reflow.
  An initial WebKit reload failure came from its controlling service worker bypassing
  mocked API routes; mock-only quota tests now explicitly block workers. The separate
  real-backend PWA suite is independently rerun on the final production assets.
- `node scripts/pwa-fixtures.mjs` + `pnpm exec playwright test --config playwright.pwa.config.ts --workers=1`: final assets pass 22/24; two explicit pre-existing Firefox/WebKit worker-evaluation capability skips. Cold offline reopening, all destinations, account switching/copy/conflicts, updates and Chromium simulated push privacy pass. No real provider push was sent.

The full 399-case product browser regression was not rerun for this scoped change;
the final 18-case account browser run and 22-case PWA run are recorded above.
No real email/push recipient, physical phone, hosted capacity, deployment or production
migration was exercised. Real `.env`, existing domain data and running containers were
not changed. Migration 003 is additive and must be applied deliberately to the real
workspace before API restart; defaults need no additional `.env` values. Publication
remains blocked by independent MySQL image and owner licensing/disclosure decisions.
