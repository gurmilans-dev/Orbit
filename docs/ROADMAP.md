# Roadmap

## Appointment places and directions

Implemented and verified locally on 2026-12-04. The feature branch adds an optional location to appointments, local search and
reviewed calendar imports. DEC-050 covers device preferences and the v1/v2
transition. [Project context](PROJECT_CONTEXT.md) records verification and merge gates.

## Owner request — Orbit-Public publication remediation (2026-12-02)

**Status:** Local npm and container blockers resolved. The hosted checks passed on
`c142147`. Later candidates require their own hosted checks. The visibility change
awaits owner authorization.

DEC-049 updates the dependency and service-image pins from DEC-044, with the same
security thresholds and narrow Oracle exceptions. [Publication](PUBLICATION.md)
owns the remaining source-release gates. Stable release and production deployment
remain separate.

The 2026-12-04 follow-up addresses the 320px Planner regression, SMTP-independent
registration and Argon2 hash encoding on the publication candidate. DEC-051
records the email and password compatibility decisions.

## Owner request — Reviewed ICS invitation import (2026-12-01)

**Status:** Implemented and locally verified (2026-12-01); installed at the owner's
restart request (2026-12-02).

DEC-048 adds a bounded, local file import with explicit preview/selection, duplicate
protection, atomic outbox writes and existing appointment actions. Guest/offline use
and account synchronization retain schema v8/backup v7. All-day events and recurring
series are explicitly unsupported; mailbox connection, RSVP, source subscriptions
and automatic updates remain outside this delivery. [ICS import](ICS_IMPORT.md)
owns behavior and limits; project context owns executed checks and the later authorized
runtime update. Existing configuration and user data remain preserved.

## Owner request — Appointment search and installed start page (2026-11-13)

**Status:** Implemented, locally verified and installed (2026-11-13).

DEC-047 adds device-local title/note search across all cached appointments, period
filters, existing appointment actions and a return to the original calendar view.
The DEC-045 refinement fixes marked/legacy standalone starts without redirecting
manual navigation, notification links or active drafts on resume. No data/schema,
API or backup change. Search in resources/contacts, recurrence, quick duplication/
moving and source publication remain outside this request. Project context owns
executed checks and delivery evidence.
Physical phone icon launch remains a separate confirmation; simulated standalone,
offline, account-isolation and three-engine browser checks are recorded in context.

## Owner request — Month overview and faster navigation (2026-11-12)

**Status:** Implemented, locally verified and subsequently installed at the owner's
request (2026-11-13), within this owner-approved scope.

DEC-045 adds a compact month overview with selected-day details, separate appointment
and open-task counts, month/year navigation, remembered device view and optional
Planner start page. Today remains the default. Date selection survives route changes
within a workspace session; data schemas, sync and backup contracts stay unchanged.
Search, recurrence, quick duplication/moving, email import and new hosting remain
separately scoped. The later owner-authorized frontend update uses the existing
installation/Tailscale origin. [Project context](PROJECT_CONTEXT.md) owns verification
and rollback evidence.

## Owner request — Source-publication preparation (2026-11-06)

The owner authorized a clean private single-commit source candidate and delegated
license choice. MIT/noreply metadata, current container remediation and scoped
vendor-backed triage, automated security/update checks and private GitHub validation
are within scope. [Publication](PUBLICATION.md) owns results and visibility steps.
Existing production data/history/served assets are preserved; stable-v1 acceptance,
hosting and deployment remain separate milestones. No new product phase is started.

The brief names Phase 0 plus Phases 1–7: eight numbered stages, including seven
post-setup phases. This document preserves that numbering. Plans are not features.
Status and evidence here summarize milestones; [Project context](PROJECT_CONTEXT.md)
owns executed checks, actual files, limitations and the handoff.

Advance only after the current phase's scoped deliverables are implemented and
verified, and the owner directs work on the next phase. A partially implemented
phase is not complete. Future evolution is optional and separately scoped.

## Phase 0 — Agent infrastructure and documentation

**Status:** Verified — complete (documentation scope only).

- **Objective:** Make the repository sufficient for continuity across coding agents.
- **Deliverables:** Root AGENTS.md, CLAUDE.md, README and context, design, decisions,
  roadmap documents with distinct ownership and a maintenance/handoff protocol.
- **Boundaries:** Documentation only; no app features, scaffolding, dependencies,
  license selection, publication or deployment.
- **Acceptance:** Required files exist; claims match the audit; proposals are labeled;
  links, Markdown structure, whitespace and final changes are reviewed; no private
  data is included and no application code changes occur.
- **Evidence:** Empty-repository audit, seven-file inventory, 37 local links/anchors,
  Markdown structure/import checks, Git whitespace checks and final content review
  passed. See project context for commands, contrast checks and verification limits.

## Phase 1 — Foundation

**Status:** Implemented and locally verified — complete within foundation scope.
GitHub-hosted execution remains unverified. Phase 1 evidence below is historical.

- **Objective:** Establish a working, verifiable local-first application foundation.
- **Deliverables:** Minimal project/module structure; compatible tooling and lockfile;
  strict typing, lint/format/test/build scripts; initial versioned database boundary,
  validation/error handling and migration strategy; approved design tokens and
  shared primitives; responsive shell, Today entry route and navigation patterns.
- **Boundaries:** No complete daily-task, Inbox, habit or calendar workflows. There
  is no existing Today implementation; verify any code added since the Phase 0 audit
  before extending it. Use synthetic data only for foundation checks.
- **Acceptance:** Fresh setup, type checking, linting, focused tests and production
  build pass using documented commands. Browser checks cover navigation, both themes,
  responsive layout and keyboard focus. Persistence checks exercise the initial
  schema and an upgrade/failure strategy without deleting user data. Resolve
  DEC-004/005 before permanently adopting their conventions; record schema/version.
- **Evidence:** App/tooling/schema/shell implemented. Strict types, lint, formatting,
  16 unit/component tests, production build and 13 Chromium smoke tests passed.
  Both themes and all five requested widths were checked, with accessible native
  navigation and storage failure feedback. DEC-004/005 are resolved and production
  schema is v1. Hosted Linux CI and other browser engines remain unverified.

## Phase 2 — Today & Inbox

**Status:** Implemented and locally verified — complete within Phase 2 scope.

- **Objective:** Make daily task management, quick capture and personal data recovery reliable.
- **Deliverables:** Task creation/editing/completion/reopening/deletion, dated Top 3,
  overdue handling, date assignment/rescheduling, Inbox capture/archive/restore and
  atomic task conversion. The Phase 2 brief brings JSON backup and confirmed,
  validated transactional replacement restore into this milestone.
- **Boundaries:** No recurring habit engine, weekly calendar, goal hierarchy or rewards.
  Independent tasks remain valid.
- **Acceptance:** Critical task/planning/capture/backup flows pass browser checks;
  records survive reload and tab reopening, failures preserve records/drafts, and
  invalid imports never write. Verify date boundaries, migration, Top 3 concurrency,
  conversion/restore rollback, keyboard access, both themes and responsive states.
- **Evidence:** Strict types, lint, formatting, 43 unit/component/database tests,
  production build and 25 Chromium tests passed. Populated screens/dialogs passed
  reflow and axe checks at all five widths in both themes; screenshots inspected.
  Schema v2 adds dailyPlans without rewriting v1 entities. See project context for
  exact coverage and browser/assistive-technology/hosted CI limits. This evidence records
  Phase 2; Phase 3 adds the separate habit workflow below.

## Phase 3 — Habits & Rituals

**Status:** Implemented and locally verified — complete within Phase 3 scope.

- **Objective:** Support recurring life activities without imposing productivity pressure.
- **Deliverables:** Separate Habit/HabitCompletion models; daily, selected ISO weekday
  and flexible weekly-target schedules; daily completion/undo; Today integration;
  recent history/corrections and weekly counts; edit/archive/restore/confirmed delete;
  schema v3 upgrades and extended JSON backup with Phase 2 compatibility.
- **Boundaries:** No recurring Task generation, schedule revision system, arbitrary
  recurrence language, social streak competition, rewards or scoring of personal routines.
- **Acceptance:** Applicable routines and distinct dated progress persist without
  duplicates; archive/schedule edits preserve history; deletion/restore are atomic;
  legacy records survive migration. Verify week/DST/midnight behavior, failures,
  mobile/keyboard access, both themes and backup compatibility.
- **Evidence:** Strict types, lint, formatting, 66 unit/component/database tests,
  production build and 38 Chromium tests passed. Habits/history/forms/dialogs and
  Today passed responsive/axe checks at all five widths in both themes. An already
  loaded app supports the essential mobile habit workflow offline. v1/v2 upgrades,
  failed-upgrade rollback, uniqueness, deletion/restore rollback and legacy backups
  are covered. This records Phase 3 evidence; Phase 4 extends it below.

## Phase 4 — Planner & Calendar

**Status:** Implemented and locally verified — complete within Phase 4 scope.

- **Objective:** Make weekly commitments and unscheduled activities easy to place.
- **Deliverables:** Monday–Sunday navigation and date jump; seven-day desktop agenda
  and selected-day mobile/tablet agenda; shared task scheduling/unscheduling and Top 3
  cleanup; routine indicators and one flexible weekly summary; independent timed-event
  CRUD, overlaps/multi-day intervals, Today appointments; additive schema v4 and backup
  format v3 with both previous backup formats supported.
- **Boundaries:** No recurrence, all-day event records, drag grid, month view, reminders,
  external calendar synchronization, provider authentication or Phase 5 management.
- **Acceptance:** Verify identity-preserving task/event operations, week/date/timezone
  boundaries, explicit gap/repeated-hour behavior, reload/offline-loaded persistence,
  safe migrations and atomic restore; accessible keyboard flows and responsive themes.
- **Evidence:** Strict types, lint, formatting, 91 unit/component/database tests,
  production build and 58 Chromium tests passed. Affected calendar/layout tests (15)
  passed again after the final validation accessibility adjustment. Five widths and both
  themes passed populated layouts, dialogs, axe/reflow and narrow 200% text sizing.
  v1/v2/v3→v4 preservation, failed-upgrade rollback, eight-store backup rollback,
  both older formats, Rome/New York DST and cross-zone precision are verified.
  DEC-014/015/016 record policy. See context for browser/accessibility/hosting limits.

## Phase 5 — Goals & Projects

**Status:** Implemented and locally verified — complete within Phase 5 scope.

- **Objective:** Connect meaningful ambitions to actionable work where useful.
- **Deliverables:** Independent small/long-term goals, optional civil target dates and
  horizons; goal/project overview/detail/edit, manual completion/reopening, pause and
  archive/restore; existing project/task association and reassignment; shared project
  task CRUD, Today/Planner context, honest task counts and safe parent deletion.
- **Boundaries:** No required hierarchy, compulsory quantification or enterprise
  project-management scope.
- **Acceptance:** Independent and linked activities both work. Linking/unlinking and
  deletion preserve unrelated records and history. Any displayed progress follows
  documented rules with meaningful tests and critical browser-flow verification.
- **Evidence:** Formatting, typed lint, strict TypeScript/build, 106 unit/component/database
  tests and 72 Chromium tests passed. Goal/project workflows and both themes at all five
  widths passed responsive/axe checks; native focus, error/dirty/pending states, narrow
  200% text sizing, archive filters, safe deletion and loaded mobile offline use are covered.
  Foreign-reference validation, serialized reassignment, detachment rollback and all-eight-store
  recovery with both older backup formats are verified. DEC-017/018 record policy;
  schema v4/backup format v3 remain unchanged. See context for exact runs and limits.

## Phase 6 — Rewards, Review & Release

**Status:** Implemented and locally verified — complete within Phase 6 scope.
External release gates remain pending; this is not a fully verified public release.

- **Objective:** Add optional personal incentives and reflection, then assess release readiness.
- **Deliverables:** Habit/goal/project reward conditions; validated availability, confirmed
  redemption and stable period history; current/past weekly summaries and optional saved
  reflections; additive schema v5, complete backup format v4 and three legacy formats;
  product-wide regression, responsive/accessibility, performance/privacy/dependency review
  and accurate release documentation.
- **Boundaries:** No compulsory gamification, fabricated history, extra post-v1 features,
  automatic launch, license selection, publication or deployment.
- **Acceptance:** Source-derived eligibility and summaries, unique claims/reviews, preserved
  notes/history, safe source deletion, migration/backup rollback and existing workflows
  pass applicable local checks. Inspect all modules in both themes/five widths, keyboard,
  available engines and representative performance/privacy. Distinguish local feature
  verification from external real-device, assistive-technology and hosted-CI gates.
- **Evidence:** Formatting, typed lint, strict TypeScript/build and 143 unit/component/database
  tests passed. All 282 distinct browser cases have passing final results across Chromium,
  Firefox and WebKit, including targeted reruns after timing/readiness corrections.
  Product-wide themes, five widths, axe/reflow, keyboard, migrations/recovery and a
  representative performance/privacy/dependency review are complete locally.
  See project context for actual commands, initial failures, limits and external gates.
  DEC-019/020/021/022 record Phase 6 policy. No release/publication was performed.

## Phase 7 — MySQL backend, accounts, offline sync and PWA

**Status:** Implemented and locally verified (2026-10-22). External release gates remain pending.

- **Objective:** One optional personal account shares all eleven collections between
  phone and PC, retaining guest use and cached offline work.
- **Deliverables:** Node 24/Fastify 5/MySQL 8.4, Compose MySQL/Mailpit, verified
  email/password accounts and recovery, secure sessions/CSRF/rate limits, account
  isolation, pure shared contracts, isolated IndexedDB namespaces, additive v6 durable
  transaction outbox, revisions/idempotency/change feed/tombstones, reviewed guest
  copying and durable comparison-based conflict decisions. Device preferences remain
  local. Portable backup v5 supports formats 1–4; account replacement is conditional
  and explicitly affects every device. PWA precaches complete assets and defers update
  activation until current windows close. EN/IT account/install/status interfaces.
- **Acceptance:** Authentication/security/isolation and concurrent domain invariants;
  two independent online/offline devices; interrupted pushes/resolutions, in-flight
  edits, deletes and rollback; legacy migrations/backups, switching and copying;
  cold offline reopening, all destinations, installation help and two-version updates
  in Chromium/Firefox/WebKit. Existing regressions, accessibility/reflow, types, lint,
  formatting and production builds must pass. Record actual evidence in context.
- **Boundaries:** Local implementation/testing before hosting. Production SMTP/HTTPS,
  physical phone installation and external release gates remain later steps. No team
  sharing, social login, push notifications, telemetry, publication or deployment.
- **Decisions and commands:** DEC-028/029 and [Phase 7 operations](PHASE7.md).

The preceding final audit, Ink & Sun redesign and workspace refinements remain
historical completed work; their old test counts do not certify this new phase.

## Owner refinement — Task-first Today (2026-10-22)

DEC-031 replaces Top 3 controls with unlimited favourites, searchable task views and
compact supporting appointments/habits. Additive schema v7 and portable format v6
preserve existing local/account records and accept legacy formats 1–5. This extends
the delivered Phase 7 data compatibility boundary; its v6/v5 milestone above is history.
Current verification evidence is recorded in project context.

## Phase 8 — Appointment reminders, email contacts and links

**Status:** Implemented and locally verified (2026-10-22); physical-device delivery remains a release gate.

- **Deliverables:** Optional meeting URL, ten resources, ten email contacts and three
  distinct reminders per event; read-only details and explicit editing; encoded mailto
  compose; EN/IT and per-device notification controls. Shared validation, additive
  IndexedDB v8, portable backup v7/imports 1–6 and existing atomic sync/conflicts.
  Transactional MySQL schedules/attempts, independent leased Web Push worker,
  privacy-safe notification payloads, persistent device deduplication/revocation and
  foreground-only fallback. Custom injectManifest worker retains complete offline
  precaching and deferred updates.
- **Acceptance:** Hostile inputs, limits, CRUD/details, keyboard/mobile/axe/translations;
  v7→v8 queue preservation, backups, offline two-device conflicts/deletes; SQL rollback,
  scheduling/DST/retry/expiry/concurrent workers; expected-account/CSRF/verified-session
  isolation, offline logout; all-engine offline/update regression. Record actual
  evidence and simulated transport boundaries in context.
- **Boundaries:** Implementation/testing stay local. Physical phone delivery, production
  HTTPS/backend availability and hosting are later gates. No automatic emails, mailbox
  access, invitations, RSVP, recurring events or task reminders.
- **Decision and operations:** DEC-033 and [Phase 8 guide](PHASE8.md).

## Owner refinement — Professional visual signals (2026-10-22)

**Status:** Implemented and locally verified. DEC-034 defines consistent Lucide
action icons and labelled semantic colors for priority, deadlines, lifecycle,
synchronization, permissions and errors. Full-width layout and restrained corners
remain. No data or contract changes. See the [scoped verification](PROJECT_CONTEXT.md#semantic-visual-polish-verification-2026-10-22)
for browser, accessibility, offline and engineering evidence.

## Owner refinement — Usable Planner (2026-10-22)

DEC-035 consolidates week controls, adds compact day counts and date-led agenda
rows, separates appointments/tasks from routine indicators and provides direct
task/appointment creation for each day. Existing scheduling, offline data and stable
editors remain. Scoped verification is recorded in project context.

## Owner refinement — Compact task-first Today (2026-10-23)

DEC-036 removes the large date/week/introduction hero and duplicate task heading.
Tasks come first with a compact date/day/search/add toolbar; supporting activities
remain collapsed. Existing task/date/offline behavior is preserved. See project
context for scoped verification.

## Owner refinement — Simpler phone Today (2026-10-23)

DEC-037 replaces the phone's always-visible date, weekdays, search and four filters
with one Add/view/search toolbar and on-demand search/date controls. A flat task list
comes first; applied filters remain clear and removable. Existing desktop controls,
task behavior and offline use remain. See project context for scoped evidence.

## Owner refinement — Compact pages and direct scheduling (2026-10-25)

DEC-039 compacts page headers on desktop and phone, shares an on-demand week-date
control between Planner and Review, replaces bottom Capture with Inbox/Habits links,
and prevents automatic mobile text focus. Appointment entry uses one date and a time
range whose end follows the chosen duration. Existing domain/schema/account behavior
remains. Scoped verification and physical-device limits are recorded in context.

## Owner refinement — Repository engineering cleanup (2026-10-26)

**Status:** Implemented and locally verified; external release gates remain pending.

Remove verified obsolete code and diagnostic clutter while preserving the approved
product. DEC-040 adds native Git hooks, reproducible policy/hook tests, distribution
license checks and CI enforcement without new dependencies. Scope, exact changes
and actual verification belong in the [repository audit](REPOSITORY_AUDIT.md).
This does not add a product phase or complete external release gates.

## Owner request — Public repository readiness audit (2026-10-26)

Repository-wide inventory, secret/privacy/history screening, dependency/container
review and targeted safe hardening are recorded in
[PUBLIC_RELEASE_AUDIT.md](../PUBLIC_RELEASE_AUDIT.md), with DEC-041 and a separate
container advisory inventory. Feature completion does not approve publication.
MySQL image findings, license/rights and disclosure decisions remain open gates.
No new product phase, deployment or public repository was created.

## Owner refinement — Account privacy and resource budgets (2026-10-27)

DEC-042 replaces anonymous synchronous password-recovery delivery with a bounded
durable queue and uniform response. It adds shared account request budgets and atomic
sync/domain/history/conflict budgets, upload/hash admission, bounded sessions/devices
and EN/IT local-preservation feedback. Existing formats, guest use and offline outbox
semantics remain. Commands, defaults and limits belong in [configuration](CONFIGURATION.md);
actual verification belongs in project context. MySQL image/publication and physical
phone gates remain separate.

## Owner request — Comprehensive pre-publication audit (2026-11-05)

**Status:** Audit and scoped safe remediation completed; local evidence is recorded
in the audit report. Public-source and stable-v1 gates remain open.

The current [audit report](AUDIT_REPORT.md) covers the actual account-enabled product,
all nine destinations, data/sync/backup failure paths, browser/PWA/accessibility,
security/privacy/history, dependencies and repository gates. DEC-043 preserves the
reviewed backup revision and password-reset session boundary; scoped repairs also
address registration concurrency, civil-date display, copy and verification tooling.
No new product phase or design change. Public-source and stable-v1 decisions remain
NOT READY pending the explicit [release gates](RELEASE_READINESS.md). Execution
evidence and limits belong in the report and project context, not optimistic phase
completion claims.

Compatible audit maintenance pins `@fastify/static` 10.1.10, clearing the affected
runtime dependency paths; build-only advisories and the MySQL image gate remain.
No retained live dependency update, build/restart or deployment is performed. The
audit report records and verifies reversal of a temporary pnpm auto-reconciliation.
