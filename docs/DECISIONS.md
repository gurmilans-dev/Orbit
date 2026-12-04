# Decisions

Entries distinguish agreed direction from implementation. Accepted entries below
identify their source in the relevant phase; their date is the recording date, not a
claim of earlier approval. Proposed entries require explicit acceptance or revision
before permanent adoption. Update status when resolved; never silently rewrite an
accepted choice. Mark replaced entries Superseded and link a new stable ID in both
directions. Do not recycle IDs or log routine implementation details.

## Decision index

| ID                                                                              | Subject                                            | Status                |
| ------------------------------------------------------------------------------- | -------------------------------------------------- | --------------------- |
| [DEC-001](#dec-001--local-first-storage)                                        | Local-first storage                                | Accepted              |
| [DEC-002](#dec-002--client-stack-and-tooling)                                   | Client stack and tooling                           | Accepted              |
| [DEC-003](#dec-003--independent-activities-and-optional-links)                  | Independent activities and optional links          | Accepted              |
| [DEC-004](#dec-004--civil-dates-and-timestamps)                                 | Civil dates and timestamps                         | Accepted              |
| [DEC-005](#dec-005--initial-visual-system)                                      | Initial visual system                              | Superseded by DEC-024 |
| [DEC-006](#dec-006--repository-owned-project-memory)                            | Repository-owned project memory                    | Accepted              |
| [DEC-007](#dec-007--initial-schema-and-safe-version-boundaries)                 | Initial schema and safe version boundaries         | Accepted              |
| [DEC-008](#dec-008--static-hosting-compatible-routing)                          | Static-hosting-compatible routing                  | Accepted              |
| [DEC-009](#dec-009--dated-daily-priorities-and-schema-v2)                       | Dated daily priorities and schema v2               | Accepted              |
| [DEC-010](#dec-010--atomic-inbox-conversion)                                    | Atomic Inbox conversion                            | Accepted              |
| [DEC-011](#dec-011--versioned-backups-and-confirmed-replacement)                | Versioned backups and confirmed replacement        | Superseded by DEC-013 |
| [DEC-012](#dec-012--habit-schedules-and-dated-completion-history)               | Habit schedules and dated completion history       | Accepted              |
| [DEC-013](#dec-013--backup-format-v2-and-phase-2-compatibility)                 | Backup format v2 and Phase 2 compatibility         | Superseded by DEC-016 |
| [DEC-014](#dec-014--timed-events-and-timezone-policy)                           | Timed events and timezone policy                   | Accepted              |
| [DEC-015](#dec-015--weekly-agenda-and-shared-scheduling)                        | Weekly agenda and shared scheduling                | Accepted              |
| [DEC-016](#dec-016--backup-format-v3-and-calendar-compatibility)                | Backup format v3 and calendar compatibility        | Superseded by DEC-021 |
| [DEC-017](#dec-017--manual-goal-and-project-lifecycle)                          | Manual goal and project lifecycle                  | Accepted              |
| [DEC-018](#dec-018--optional-direction-links-and-safe-parent-deletion)          | Optional direction links and safe parent deletion  | Accepted              |
| [DEC-019](#dec-019--optional-rewards-and-stable-redemption-history)             | Optional rewards and stable redemption history     | Accepted              |
| [DEC-020](#dec-020--weekly-reflections-and-honest-activity-summaries)           | Weekly reflections and honest activity summaries   | Accepted              |
| [DEC-021](#dec-021--schema-v5-and-backup-format-v4)                             | Schema v5 and backup format v4                     | Accepted              |
| [DEC-022](#dec-022--functional-completion-and-release-verification)             | Functional completion and release verification     | Accepted              |
| [DEC-023](#dec-023--draft-ownership-across-reactive-view-changes)               | Draft ownership across reactive view changes       | Accepted              |
| [DEC-024](#dec-024--ink--sun-visual-system-and-three-orbit-navigation)          | Ink & Sun visual system and three-orbit navigation | Accepted              |
| [DEC-025](#dec-025--bundled-open-licence-typefaces)                             | Bundled open-licence typefaces                     | Accepted              |
| [DEC-026](#dec-026--english-and-italian-interface)                              | English and Italian interface                      | Accepted              |
| [DEC-027](#dec-027--workspaces-and-actionable-scheduling)                       | Workspaces and actionable scheduling               | Accepted              |
| [DEC-028](#dec-028--personal-accounts-mysql-and-transaction-synchronization)    | Personal accounts, MySQL and transaction sync      | Accepted              |
| [DEC-029](#dec-029--installable-offline-application-and-conservative-updates)   | Offline PWA and conservative updates               | Accepted              |
| [DEC-030](#dec-030--collapsible-desktop-navigation)                             | Collapsible desktop navigation                     | Accepted              |
| [DEC-031](#dec-031--task-first-today-and-unlimited-favourites)                  | Task-first Today and unlimited favourites          | Accepted              |
| [DEC-032](#dec-032--full-width-pages-and-restrained-corners)                    | Full-width pages and restrained corners            | Accepted              |
| [DEC-033](#dec-033--appointment-resources-and-consent-based-reminders)          | Appointment resources and consent-based reminders  | Accepted              |
| [DEC-034](#dec-034--semantic-status-and-action-iconography)                     | Semantic status and action iconography             | Accepted              |
| [DEC-035](#dec-035--compact-planner-and-actionable-day-agenda)                  | Compact Planner and actionable day agenda          | Accepted              |
| [DEC-036](#dec-036--compact-task-first-today-header)                            | Compact task-first Today header                    | Accepted              |
| [DEC-037](#dec-037--phone-today-with-progressive-controls)                      | Phone Today with progressive controls              | Accepted              |
| [DEC-038](#dec-038--top-left-mobile-drawer-opener)                              | Top-left mobile drawer opener                      | Accepted              |
| [DEC-039](#dec-039--compact-pages-and-direct-scheduling)                        | Compact pages and direct scheduling                | Accepted              |
| [DEC-040](#dec-040--native-git-quality-controls)                                | Native Git quality controls                        | Accepted              |
| [DEC-041](#dec-041--public-release-audit-hardening-and-evidence)                | Public-release audit hardening and evidence        | Accepted              |
| [DEC-042](#dec-042--private-recovery-queue-and-bounded-account-synchronization) | Private recovery and account budgets               | Accepted              |
| [DEC-043](#dec-043--preserve-reviewed-revisions-and-reset-session-ordering)     | Reviewed revisions and reset-session ordering      | Accepted              |
| [DEC-044](#dec-044--clean-source-publication-candidate)                         | Clean source publication candidate                 | Accepted              |
| [DEC-048](#dec-048--reviewed-local-icalendar-import)                            | Reviewed local iCalendar import                    | Accepted              |
| [DEC-049](#dec-049--publication-dependency-remediation)                         | Publication dependency remediation                 | Accepted              |
| [DEC-050](#dec-050--appointment-places-and-directions)                          | Appointment places and directions                  | Accepted              |
| [DEC-051](#dec-051--private-registration-delivery-and-password-compatibility)   | Private registration and password compatibility    | Accepted              |

## DEC-001 — Local-first storage

Status: Accepted

Date: 2026-10-19

### Context

The initial product must serve daily personal use without an account or dedicated backend.

### Decision

Use browser-local IndexedDB with Dexie. The initial backend-free boundary is
superseded by DEC-028: optional accounts and MySQL synchronization are now separately
authorized Phase 7 work. Guest use remains local-first; external integrations remain
outside this phase.

### Rationale

This follows the agreed direction and keeps initial operations independent of a server.

### Consequences

Schema changes must preserve existing data and failures must be recoverable.
Browser-local data does not imply durable backup, encryption or synchronization.
Define schema, migrations and recovery behavior in foundation work; none exists yet.

Phase 1 implementation note: the sentence above records the Phase 0 baseline.
Schema v1 now exists under DEC-007; current implementation evidence belongs in project context.

### Related files

[Project context](PROJECT_CONTEXT.md#database-and-migrations), [Roadmap](ROADMAP.md#phase-1--foundation).

## DEC-002 — Client stack and tooling

Status: Accepted

Date: 2026-10-19

### Context

Different agents need one technology direction without pretending it is already installed.

### Decision

Use React, strict TypeScript, Vite, Tailwind CSS v4, selective shadcn/ui, Lucide
React and React Router. Use IndexedDB/Dexie, Zod, and dexie-react-hooks/date-fns
when useful. Verification direction: Vitest, React Testing Library, Playwright
for critical browser flows, ESLint and Prettier. Install dependencies only when
needed; choose supported compatible versions and a package manager in Phase 1.

### Rationale

The owner's brief supplies this direction. Selective adoption limits dependencies
and avoids building infrastructure ahead of its use.

### Consequences

There are no manifests, versions or commands yet. Foundation must establish a
lockfile, runtime requirements, scripts and checks. This does not authorize a
different framework or require installing every optional tool immediately.

Phase 1 implementation note: package.json and pnpm-lock.yaml now pin the installed
versions. Node 24 LTS and pnpm 12.10.1 are the runtime/package-manager baseline.
TypeScript 6.0.3 was selected because typescript-eslint 8.71.2 supports TypeScript
below 6.1, rather than the available TypeScript 7. The Vite/Tailwind integration
uses the official Vite plugin. Native controls suffice for current UI; shadcn/ui,
date-fns and dexie-react-hooks are not installed because no current need warrants them.

Compatibility was checked against publisher package metadata and official
[Vite](https://vite.dev/guide/), [Tailwind](https://tailwindcss.com/docs/installation/using-vite),
[Node](https://nodejs.org/en/about/previous-releases) and [pnpm](https://pnpm.io/installation)
documentation before installation. CI runs the same local checks, with read-only
repository permissions and pinned action commits; hosted execution is unverified.

### Related files

[Roadmap](ROADMAP.md#phase-1--foundation), [README](../README.md#development).

## DEC-003 — Independent activities and optional links

Status: Accepted

Date: 2026-10-19

### Context

Life includes responsibilities and rituals that do not belong to formal projects
or measurable objectives.

### Decision

Allow activities to stand alone or optionally contribute to goals/projects.
Do not require quantified progress, rewards or a complete goal/project hierarchy.

### Rationale

This preserves the product's personal scope instead of imposing a work-only model.

### Consequences

Future forms and validation must permit independent records. Exact entity links,
deletion behavior and progress calculation are undecided. Separating recurring
habit definitions and dated completion history from one-off tasks is a proposal
to evaluate before Phase 3, not an accepted schema or existing implementation.

Phase 3 resolution: [DEC-012](#dec-012--habit-schedules-and-dated-completion-history)
accepts and implements separate habits/history under the explicit Phase 3 brief.

Phase 5 resolution: [DEC-017](#dec-017--manual-goal-and-project-lifecycle) and
[DEC-018](#dec-018--optional-direction-links-and-safe-parent-deletion) establish
manual achievement, optional cardinality, transparent task counts and safe detachment.

### Related files

[Project context](PROJECT_CONTEXT.md#project-overview), [Roadmap](ROADMAP.md#phase-5--goals--projects).

## DEC-004 — Civil dates and timestamps

Status: Accepted

Date: 2026-10-19

Resolution: the Phase 1 brief explicitly requires these formats. The original
Phase 0 proposal is retained below; its representation is now implemented.

### Context

Timezone-safe calendar dates are required. A daily task's intended day and an
event's instant represent different concepts; their storage formats are not agreed.

### Decision

Propose validated `YYYY-MM-DD` strings for civil dates and UTC ISO 8601 timestamps
for instants such as creation/completion. Do not turn a civil date into UTC midnight
and then derive its display day through timezone conversion. Model appointment
timezone and all-day behavior explicitly before Planner implementation.

### Rationale

Separate representations avoid shifting a chosen calendar day when timezone changes.

### Consequences

Acceptance requires documenting Today boundary/travel behavior and examples across
timezones and daylight-saving changes. Add meaningful checks when date logic is
implemented. Phase 1 uses the current device timezone for Today, updates at local
midnight and rechecks on focus/visibility changes. Date arithmetic uses civil
components rather than adding 24-hour timestamps. Scheduled dates and deadlines
remain independent. Tests cover local midnight and daylight-saving transitions.
Recurrence timezone policy remains open at the end of Phase 1; DEC-012 resolves
the Phase 3 device-local scheduling policy.

### Related files

[Project context](PROJECT_CONTEXT.md#database-and-migrations), [Roadmap](ROADMAP.md#phase-4--planner--calendar).

## DEC-005 — Initial visual system

Status: Superseded by [DEC-024](#dec-024--ink--sun-visual-system-and-three-orbit-navigation)
(2026-10-20). Kept as history.

Date: 2026-10-19

Resolution: adopted as the Phase 1 implementation baseline under the brief's
delegation of pragmatic design choices. The original proposal below is preserved;
this is not a separate owner sign-off of rendered screens.

### Context

Orbit needs a cohesive UI specification before separate agents build its screens.

### Decision

Propose the warm neutral/green light and dark palettes, system typography, spacing,
page composition and component behavior in the design system. Preserve the brief's
calm, accessible and respectful interaction requirements.

### Rationale

A compact common vocabulary gives Today and later modules one visual identity.

### Consequences

The owner should accept or revise the proposal before Phase 1 adopts permanent
tokens. No mockup or implemented screen has been approved. Contrast checks do not
replace responsive, keyboard and assistive-technology verification of future UI.

Phase 1 implementation note: tokens and the currently needed components are now
implemented. Desktop/mobile light/dark screenshots were inspected, with keyboard,
responsive and automated accessibility checks. Future component conventions remain
specifications. See project context for exact evidence and accessibility limits.

### Related files

[Design system](DESIGN_SYSTEM.md), [Roadmap](ROADMAP.md#phase-1--foundation).

## DEC-006 — Repository-owned project memory

Status: Accepted

Date: 2026-10-19

### Context

Development must continue across agents and conversations without hidden memory.

### Decision

Keep durable rules in root AGENTS.md, imported by CLAUDE.md. Give current state,
design, decisions and milestones distinct owner documents. Maintain necessary
documentation with meaningful implementation changes and leave an evidence-based handoff.

### Rationale

One owner per subject reduces contradictory instructions and duplicated updates.

### Consequences

Agents must explicitly read required documents; a link is not automatic loading.
Verify status against files and behavior. Keep the context concise rather than
creating chat archives or a parallel task database.

### Related files

[Agent rules](../AGENTS.md), [Document map and loading references](../README.md#documentation-map).

## DEC-007 — Initial schema and safe version boundaries

Status: Accepted

Date: 2026-10-19

### Context

The Phase 1 audit found no existing application or schema. Future phases need a
small persistent model with a clear upgrade boundary.

### Decision

Start Dexie schema v1 with goals, projects, tasks and inboxItems. Use UUID keys,
explicit status enums and optional project→goal/task→project links. Runtime
schemas and exact fields live in [domain.ts](../src/types/domain.ts); indexes
live in [db.ts](../src/db/db.ts). Keep scheduledDate separate from dueDate.
Do not add future habit, event or reward stores yet.

### Rationale

This establishes the requested model without implementing future feature workflows.
Dexie's installed source retries VersionError with an unversioned open. Orbit
requires versioned opens so an older app cannot silently use a newer schema.

### Consequences

Append explicit schema versions and transactional transformations for future changes.
Never reset storage on error. The task repository validates writes/reads and checks
optional project existence in its write transaction. There is no task editing or
deletion UI yet; relationship deletion rules remain future work. Test-only v2
fixtures exercise index upgrades and downgrade refusal; production remains v1
at the end of Phase 1.

Phase 2 implementation note: the v1 declaration and version boundary are preserved.
[DEC-009](#dec-009--dated-daily-priorities-and-schema-v2) records the additive v2
extension; task editing/deletion and their relationship cleanup are now implemented.
At the end of Phase 2, migration/downgrade tests cover production v1→v2 and a
test-only v3 boundary. Phase 3 appends v3 habit stores, tests v1/v2→v3 preservation
and aborted-upgrade rollback, and moves the test-only future boundary to v4.

### Related files

[Database tests](../src/db/db.test.ts), [Task boundary](../src/db/repositories/tasks.ts),
[Project context](PROJECT_CONTEXT.md#database-and-migrations).

## DEC-008 — Static-hosting-compatible routing

Status: Accepted

Date: 2026-10-19

### Context

Orbit needs navigation before a static hosting provider or URL rewrite policy is selected.

### Decision

Use React Router's HashRouter and Vite's relative asset base. Today is the default
route. Keep destinations in one configuration; clearly label unimplemented routes.

### Rationale

The URL fragment is not sent to the server, so direct routes and reloads work on
static hosts without fallback rewrite rules. See the [official HashRouter reference](https://reactrouter.com/api/declarative-routers/HashRouter).

### Consequences

URLs include `#/today` or another route. A later move to path-based URLs requires
a hosting decision and testing old links. No hosting/deployment is configured.

### Related files

[App](../src/app/App.tsx), [Navigation](../src/app/navigation.ts), [Vite config](../vite.config.ts).

## DEC-009 — Dated daily priorities and schema v2

Status: Accepted for historical data. The Top 3 interface is superseded by
[DEC-031](#dec-031--task-first-today-and-unlimited-favourites).

Date: 2026-10-19

### Context

The Phase 2 brief requires daily Top 3 to belong to explicit local dates, independent
of general task priority, while preserving existing Phase 1 records.

### Decision

Append Dexie v2 with dailyPlans keyed by local calendar date, containing at most
three unique task IDs and updatedAt. Retain the v1 declaration unchanged; no existing
record transformation is required. Selected tasks must be scheduled on the matching
day. Serialize selections in a tasks/dailyPlans write transaction to enforce the
limit across connections. Read validated plans/tasks through Dexie liveQuery.

Completion keeps its selected slot, preserving the day's chosen priorities. Removing
the selection frees it. Rescheduling removes old membership without selecting the
task on its new day; deletion removes its memberships. These related changes are
atomic and never alter unrelated choices. New selections require an open task.

Overdue means an open activity scheduled before local today. A passed dueDate is
displayed separately; neither condition automatically reschedules anything.

### Rationale

One dated record keeps the small limit and date semantics explicit without global
task flags or redundant selection state. Completion history remains visible in Top 3.
An additive store upgrade preserves all four original collections unchanged.

### Consequences

Moving a selected task intentionally frees its old place; the form explains this.
Completed selected tasks still count toward three until deselected. Migration tests
preserve legacy fields/relationships; concurrent-connection and rollback tests protect
planning consistency. Any future cancellation write must remove daily membership.

### Related files

[Database](../src/db/db.ts), [Planning repository](../src/db/repositories/daily-plans.ts),
[Task repository](../src/db/repositories/tasks.ts), [Today](../src/features/today/TodayPage.tsx).

## DEC-010 — Atomic Inbox conversion

Status: Accepted

Date: 2026-10-19

### Context

The Phase 2 brief requires quick capture, reversible archiving and conversion that
does not lose the original or duplicate tasks after repeated submissions.

### Decision

Extend the existing Inbox status enum with archived; keep unprocessed and processed
compatible. Archive/restore applies to unprocessed/archived items. Conversion uses
one transaction to create the task and mark its original capture processed. Only
unprocessed items may convert, with the status checked inside that transaction.

Keep original content in the Processed view. Do not reactivate processed sources
or synchronize subsequent edits with the task. Deleting a source is confirmed and
does not delete its created task. Prefill the task title from the first line; retain
full long or multiline content in its description rather than silently truncating it.

### Rationale

A retained source gives users an inspectable result without a bidirectional note/task
model. Transaction serialization enforces one conversion per capture across connections.
Existing statuses need no record rewrite or additional schema index.

### Consequences

Failed task creation or source update rolls back the whole conversion and preserves
the edited form. Processed is a terminal capture state, including for legacy processed
records without a task link. A user may deliberately capture the same text again.

### Related files

[Inbox repository](../src/db/repositories/inbox.ts), [Inbox](../src/features/inbox/InboxPage.tsx),
[Prefill rules](../src/features/inbox/inbox-rules.ts), [Database tests](../src/db/repositories/inbox.test.ts).

## DEC-011 — Versioned backups and confirmed replacement

Status: Superseded by [DEC-013](#dec-013--backup-format-v2-and-phase-2-compatibility) for version/collection scope. The confirmed replacement policy is retained.

Date: 2026-10-19

### Context

The Phase 2 brief brings backup/restore forward and prefers explicit replacement
to ambiguous merging. Browser-local storage cannot guarantee personal data recovery.

### Decision

Export a consistent snapshot of all five collections with app identity, formatVersion
1, schemaVersion 2 and exportedAt. Exclude appearance preferences and transient UI.
Accept only that supported format, up to 20 MiB UTF-8, with strict record/metadata
schemas, unique keys, valid calendar/completion states and complete relationships.
Reject unknown fields/versions rather than silently discarding unsupported information.

Validate before any write. Review filename, export time and collection counts, explain
replacement, and require explicit confirmation with Cancel initially focused. Revalidate
and clone at the data boundary, then clear and insert all five stores in one write
transaction. Cancellation or invalid input writes nothing; write failure rolls back
the previous dataset. Empty valid backups are permitted after the same confirmation.

### Rationale

Replacement has one reviewable outcome and preserves referential consistency without
inventing conflict resolution. Version metadata makes compatibility explicit. The
file limit bounds the initial JSON workflow; export uses the same limit to avoid
producing files this version cannot import.

### Consequences

Restore cannot be undone in the app; users are advised to export current data first.
Files are private, unencrypted personal data and must stay outside Git. Future schema
changes need explicit backup compatibility/validation updates. No earlier Orbit backup
format exists; a raw Phase 1 database dump is not a supported backup file. UI preferences
remain unchanged by restore. Large-dataset streaming and merge are outside this phase.

### Related files

[Backup format](../src/lib/backup-format.ts), [Backup transactions](../src/db/backup.ts),
[Settings controls](../src/features/settings/BackupControls.tsx), [Rollback tests](../src/db/backup.test.ts).

## DEC-012 — Habit schedules and dated completion history

Status: Accepted

Date: 2026-10-19

### Context

The Phase 3 brief explicitly separates repeating personal routines from one-off tasks,
requires daily/weekday/weekly-target schedules, and preserves actual completion history.

### Decision

Add independent Habit and HabitCompletion entities in additive Dexie schema v3.
Keep v1/v2 declarations unchanged. Habits have a validated title, optional description,
discriminated schedule, active/archived status and modification/archive timestamps.
Completions use UUIDs, habitId, a civil date and the actual recording instant.
Never generate tasks from habits or couple their completion states.

ISO weekdays are Monday 1 through Sunday 7; weeks run Monday–Sunday. A weekly target
is 1–7 distinct days. Count actual recorded dates, including extra days; reaching a
target does not disable further completion. Daily/weekday progress reports recorded
days without claiming compliance with schedules the app does not retain.

Use the current device-local day and pure Gregorian civil arithmetic. Stored dates
do not shift when the timezone changes. Daily/weekday applicability follows the
current schedule; weekly targets remain available all week. The existing midnight/
focus hook updates Today. New completions cannot be in the future. A 14-day history
list supports corrections, including extra unscheduled dates, through the same repository.
There is no before-creation date restriction, so users can record recent actual activity
when first adopting Orbit. Today’s date picker also exposes applicable past dates.

Enforce uniqueness with `&[habitId+date]` and serialize intent-based completion writes
with habit existence/status checks. Repeating “complete” is idempotent and preserves
the first recording instant; undo removes that date only. Archive preserves history
and makes it read-only until restored. Permanent deletion is offered in Archived,
confirmed explicitly, and removes the habit and completions in one transaction.

### Rationale

Separate dated records preserve history without generating repetitive tasks. A unique
[Dexie compound index](<https://dexie.org/docs/Version/Version.stores()>) protects the
constraint beyond UI guards. Plain counts and rows fit a calm personal routine tool.

### Consequences

Schedule changes preserve every completion and govern ongoing applicability. Past
schedule configurations and archive intervals are not versioned; history displays
current-schedule context explicitly and does not reconstruct historic compliance.
Corrections can include voluntary extra dates. No streaks, scores, quotas on extra
activity, per-habit timezone, schedule revision store or statistics cache are added.
All records remain exportable, including history older than the recent UI window.

### Related files

[Domain](../src/types/domain.ts), [Schema](../src/db/db.ts),
[Habit repository](../src/db/repositories/habits.ts), [Calendar rules](../src/features/habits/habit-rules.ts),
[Habits](../src/features/habits/HabitsPage.tsx), [History](../src/features/habits/HabitHistory.tsx).

## DEC-013 — Backup format v2 and Phase 2 compatibility

Status: Superseded by [DEC-016](#dec-016--backup-format-v3-and-calendar-compatibility)
for version/collection scope. Previously superseded [DEC-011](#dec-011--versioned-backups-and-confirmed-replacement)
for version/collection scope; retains its explicit transactional replacement policy.

Date: 2026-10-19

### Context

Phase 3 adds two persisted collections. Backup format identity and Dexie schema
version represent different contracts; older supported files should remain usable.

### Decision

Export formatVersion 2/schemaVersion 3 with all seven collections. Continue accepting
strict Phase 2 formatVersion 1/schemaVersion 2 files, normalize their absent habit
collections to empty arrays, and validate all references before writes. Reject
other version pairs or unknown fields rather than dropping unsupported information.
The review shows all seven counts and explains that backups without habits clear
current habit data as part of replacement. Do not merge or fabricate history.

Extend validation with Habit/Schedule/Completion schemas, unique IDs and habit/date
pairs, existing-habit references and no future completion dates relative to the
current local day. Retain the 20 MiB UTF-8 limit. Replace all seven stores in one
transaction; a failure anywhere rolls back clears and inserts. Appearance remains
outside the backup. UI reviews and confirms before any replacement write.

### Rationale

An explicit new format protects older apps from silently stripping habit data.
Normalization gives older valid backups one unambiguous replacement meaning while
keeping the existing Settings flow. No parallel backup mechanism is necessary.

### Consequences

Restoring a Phase 2 file intentionally removes current habits/history after the
same explicit confirmation. Phase 2 app versions reject new format v2 files.
Device date accuracy matters for future-date validation; stored records are never
silently removed when clocks/timezones change. Backups remain unencrypted and private.
Future persistent entities need explicit format compatibility and rollback checks.

### Related files

[Format validation](../src/lib/backup-format.ts), [Atomic backup operations](../src/db/backup.ts),
[Settings review](../src/features/settings/BackupControls.tsx), [Backup tests](../src/db/backup.test.ts).

## DEC-014 — Timed events and timezone policy

Status: Accepted — Phase 4 requirements and implementation choice; extends DEC-004.

Date: 2026-10-19

### Context

Appointments represent instants; tasks and habits retain their independent civil dates.
The Phase 4 brief requires explicit DST behavior and preservation of existing records.

### Decision

Add CalendarEvent with UUID, required trimmed title, optional description, startsAt,
endsAt, timeZone, createdAt and updatedAt. Start/end are canonical UTC ISO strings
with millisecond precision, UTC years 1–9999, and strictly positive duration. timeZone
is a runtime-supported named IANA identifier recording the scheduling zone, not an offset.
Schema v4 adds only calendarEvents with an endsAt index for overlap queries; retain
the released v1/v2/v3 declarations unchanged. There are no task, habit or event copies.

Input/display use the current browser timezone. Show it in Planner/Today and name the
origin zone when different. Reactively recheck timezone on focus/visibility; Today also
updates at local midnight. An editor captures its opening timezone. If the system zone
changes, changing times requires reopening the form; descriptive edits remain safe.
Send only changed fields. Unchanged time fields retain exact instants, including
seconds/milliseconds, and a title/description-only edit retains the original timeZone.
A changed endpoint records the viewing zone; the unchanged endpoint stays exact.

Use explicit start and end dates, even for overnight events. Detect gaps by round-trip
wall-time conversion and reject them. On repeated local times require First/Second
occurrence with UTC offset, separately for each ambiguous endpoint. Existing ambiguous
times select their saved occurrence. Display offsets when needed to distinguish a
repeated hour or a same-day interval crossing a clock change.

Use half-open intervals [start, end): an event appears on each local day it overlaps,
including events starting before the viewed week. An end exactly at midnight does not
create a following-day entry. Derive day boundaries in the viewing zone, including
23/25-hour and skipped days. Sort by start, then end, then ID; retain overlapping rows.

### Rationale

The pinned [Temporal polyfill](https://github.com/js-temporal/temporal-polyfill)
`@js-temporal/polyfill` 0.5.1 supplies explicit timezone disambiguation. Existing civil
utilities do not map wall times to instants; native Date silently normalizes gaps.
This avoids maintaining a custom offset-search algorithm. The library imports as a
module, with its types and jsbi dependency, without replacing browser globals.
It works with the installed Node 24 toolchain; runtime timezone data comes from Intl.

### Consequences

The dependency adds about 159 kB raw / 46 kB gzip in its own static production chunk.
All feature code is loaded up front so later navigation works in an already loaded
offline app. No cold offline cache is introduced. Named-zone availability depends on
the browser's timezone database. Events are timed commitments, with no all-day flag,
recurrence, fixed-origin-zone display setting, external calendar or travel-zone selector.

### Related files

[Time conversion](../src/lib/event-time.ts), [Domain](../src/types/domain.ts),
[Repository](../src/db/repositories/calendar-events.ts), [Editor rules](../src/features/calendar/event-form.ts),
[Time tests](../src/lib/event-time.test.ts), [Schema](../src/db/db.ts).

## DEC-015 — Weekly agenda and shared scheduling

Status: Accepted — Phase 4 allows an accessible agenda and requires shared domain rules.

Date: 2026-10-19

### Decision

Show seven consecutive Monday–Sunday days with previous/next/current week and a
date jump. Desktop (1024px and wider) shows all seven as a flat vertical agenda;
smaller screens show a compact wrapping day selector and selected-day agenda.
One DOM/data path serves both. Selection is transient; reload opens the current week.
Use existing surfaces, accent tokens, spacing, typography, row actions and native dialogs.

Tasks appear only by scheduledDate; a deadline alone never schedules an activity.
Reuse TaskRow, TaskEditor and task/planning repositories. Rescheduling preserves ID,
relationships and deadlines, and atomically removes any old Top 3 selection without
selecting the new day. Clearing the date moves the same task into the always-available
Unscheduled disclosure. Open/completed/cancelled states use existing operations.

Daily/weekday routines use existing applicability/history rules as read-only day
indicators. Weekly targets appear once in Flexible this week with actual distinct-day
counts, without invented daily requirements. Record completion in Today or Habits.
Explain that indicators use current schedules. Do not create tasks/events from habits.

Today adds a small Appointments section for its displayed date, using the same indexed
event query, row actions and editor as Planner. Existing Top 3, activities and rituals
keep their own meanings. Success follows commit; read failures offer retry and never
appear as an empty dataset. Dirty dismissal and confirmed deletion reuse native modals.

### Consequences

There is no time-positioned grid, drag operation, month view or scheduling engine.
Overlaps remain individually readable and editable. Cross-day rows show the full
interval on every overlapping day but refer to one stored event. Complete weeks and
the date jump stay within supported civil years 1–9999; edge navigation is disabled.

### Related files

[Planner](../src/features/planner/PlannerPage.tsx), [Week controls](../src/features/planner/WeekControls.tsx),
[Day rules](../src/features/planner/planner-rules.ts), [Shared appointments](../src/features/calendar/DayAppointments.tsx),
[Task rows](../src/features/tasks/TaskRow.tsx).

## DEC-016 — Backup format v3 and calendar compatibility

Status: Superseded by [DEC-021](#dec-021--schema-v5-and-backup-format-v4) for version/collection scope. Previously superseded [DEC-013](#dec-013--backup-format-v2-and-phase-2-compatibility)
for version/collection scope; retains confirmed, validated transactional replacement.

Date: 2026-10-19

### Decision

Export formatVersion 3/schemaVersion 4 with all eight collections. Strictly support
format 1/schema 2 and format 2/schema 3 as well. Normalize missing habits/history in
format 1 and missing calendar events in both older formats to empty collections.
The review shows eight counts and explicitly warns that restoring a file without
these collections clears the current ones. Cancellation writes nothing. No merge,
inferred appointments or fabricated history is performed.

Validate event IDs, canonical instants, named timezone, positive duration and unknown
fields alongside existing entity/reference/history constraints, before any writes.
Retain the 20 MiB UTF-8 input/output limit. Consistent export and replacement cover
all eight stores in one transaction. A failure in the final calendarEvents insertion
rolls back every clear and insertion. Appearance and transient selection stay outside.

### Consequences

Older apps reject format 3 rather than dropping appointments. Restoring an older
supported backup intentionally clears current events after confirmation; format 1
also clears habits/history. Existing privacy, unencrypted-file and device-date limits
continue. Future entities require another explicit compatibility decision.

### Related files

[Validation](../src/lib/backup-format.ts), [Transactions](../src/db/backup.ts),
[Review](../src/features/settings/BackupControls.tsx), [Rollback tests](../src/db/backup.test.ts),
[Native browser backup checks](../tests/e2e/calendar-backups.spec.ts).

## DEC-017 — Manual goal and project lifecycle

Status: Accepted — Phase 5 requirements and implementation choice.

Date: 2026-10-19

### Context

The existing Goal and Project models already have active/paused/completed/archived
statuses. Small personal goals must work independently, without deadlines or metrics.
The Phase 5 brief separates personal achievement from completion of supporting work.

### Decision

Reuse the existing entities and serialized fields. Goals accept a required title,
optional description, optional short-term/long-term horizon and optional civil target
date. Target dates never drive lifecycle transitions. Projects accept a title,
optional description and optional goalId. Creation starts Active; no hierarchy is required.

Goal completed is labeled Achieved. Both achievement and project completion are explicit,
reversible actions. Completing all tasks never completes a project or goal. Completing
a project leaves tasks and its goal unchanged; an achieved goal may have unfinished work.
Pause/Resume use the existing paused state, shown with Active items and labeled Paused.
Repeated status intent is idempotent. Reopen returns completed to Active.

Archive preserves the item and all child relationships; it does not archive, complete
or hide child work. Restore is explicitly labeled Restore as active. It returns Active,
including after archiving an achieved/completed item; no prior-status history is inferred.
Archived items must be restored before achievement/completion/pause transitions.
Ordinary management offers Archive; confirmed permanent deletion is available after
archiving. Existing archived descriptions remain editable.

Use existing createdAt/updatedAt metadata. Do not add a separate achievement timestamp,
archive timestamp, lifecycle history store or automatic progress metric in this phase.
updatedAt records the latest mutation and must not be presented as achievement history.

### UI and progress

Goals and Projects use existing shell destinations, compact status filters, flat linked
rows and readable detail pages. Goal details show supporting project counts by actual
status and up to five open activities, with project navigation. A goal without projects
is valid. Project details reuse TaskRow and TaskEditor; new tasks default to unscheduled.
Task association can be edited from the shared editor, preserving untouched fields.

Project activity reports completed tasks out of all non-cancelled linked tasks, with
the cancelled count separately labeled. No tasks reads No tasks yet; a zero denominator
never produces 100%. No percentage represents goal achievement or total project success.
Today and Planner use a compact project link that leads to the project's goal context.

### Consequences

No schema/index change or record rewrite is needed: Dexie remains v4. The JSON record
shape is unchanged, so backup format 3/schema 4 and supported formats 1/2 remain valid.
No new dependency is needed. Detail/overview queries read a consistent goals/projects/tasks
snapshot; linked task rows query the project by primary key. Large datasets are not profiled.

An optional Habit-to-Goal link was evaluated after the core workflows passed and is
deferred. Adding it would extend the serialized habit contract, deletion cleanup and
habit-management UX. Existing routines/history remain independent; no many-to-many
infrastructure or automatic goal achievement is introduced. Revisit only with explicit scope.

### Related files

[Models](../src/types/domain.ts), [Lifecycle/progress rules](../src/features/direction/direction-rules.ts),
[Overviews](../src/features/direction/DirectionOverview.tsx), [Goal details](../src/features/direction/GoalDetailPage.tsx),
[Project details](../src/features/direction/ProjectDetailPage.tsx), [Shared task editor](../src/features/tasks/TaskEditor.tsx).

## DEC-018 — Optional direction links and safe parent deletion

Status: Accepted — resolves the Phase 5 relationship/deletion policies left open in DEC-003/007.

Date: 2026-10-19

### Decision

Use the existing optional project.goalId and task.projectId links: each child has zero
or one parent, and a parent can have many children. Independent goals, projects and
tasks remain valid. All existing lifecycle statuses may be associated explicitly;
controls label their status and explain that reassignment moves the same record.
Associating or removing a link never duplicates records or changes scheduling/status.

Goal/project repositories validate drafts, changed-field patches and lifecycle intents.
Project writes validate their selected goal within the same goals/projects transaction.
Task creation/updates validate the selected project within existing task transactions.
Shared-store locking serializes assignment with parent deletion across connections.
Reactive graph reads reject corrupt or orphaned records visibly without modifying them.

Deleting a goal detaches goalId from each surviving project and deletes only the goal,
in one goals/projects transaction. Deleting a project detaches projectId from its tasks
and deletes only the project, in one projects/tasks transaction. Child updatedAt reflects
the link change; IDs, creation times, descriptions, task completion timestamps, priorities,
scheduled dates and deadlines remain intact. Daily Top 3 memberships are unchanged.
Any failed child update or parent deletion rolls back every detachment.

Normal task operations continue through the existing repository. Project detail reuses
the shared editor/rows; removing a project link is a task patch, not task deletion.
Rescheduling still removes an old Top 3 selection atomically and preserves projectId.
Changed-field forms merge with the latest stored record rather than overwriting untouched
relationships or dates from a stale editor snapshot.

### Backup and preservation

Continue the existing eight-store, validated transactional replacement contract.
Strict Goal/Project/Task schemas, unique IDs and foreign-reference validation apply to
all supported backup versions. Invalid input writes nothing; restore rollback preserves
the full previous dataset, including habits/history and appointments. No format or
database version increment is justified by these management workflows alone.

### Related files

[Goals](../src/db/repositories/goals.ts), [Projects](../src/db/repositories/projects.ts),
[Tasks](../src/db/repositories/tasks.ts), [Consistent reads](../src/db/repositories/direction.ts),
[Integrity tests](../src/db/repositories/direction.test.ts), [Browser recovery](../tests/e2e/direction-errors.spec.ts),
[Backup workflows](../tests/e2e/direction-backups.spec.ts).

## DEC-019 — Optional rewards and stable redemption history

Status: Accepted — Phase 6 requirements and implementation choices.

Date: 2026-10-20

### Decision

Rewards are optional personal incentives. A strict condition union supports a habit
milestone of 1–7 distinct civil dates within the current Monday–Sunday week, an achieved
goal, or a completed project. No points, monetary values, automatic suggestions or
special treatment of spiritual activities. An active reward with an unarchived source
is available only when current persisted data satisfies its condition. Paused/active
goals and projects are not completed. No historical weekly back-claim UI is added.

Availability never writes a redemption. A safe-initial-Cancel confirmation explicitly
records enjoyment, without purchasing or delivering anything. Redemption rechecks the
current source, period and optional editor revision inside a write transaction covering
rewards, history and source stores. A unique reward/period index and serialized intent
prevent duplicate claims across tabs. Weekly periods are Monday dates; goal/project
conditions share the one-time `once` period per reward definition. Reopening a goal
never creates a new one-time entitlement.

Each redemption saves the reward title, source title and condition as they were at
claim time. The condition inside that snapshot is historical information, not a live
foreign key. Edits, source corrections, archive and later reassignment never rewrite
or revoke saved redemptions. Eligibility for unclaimed periods follows current data.
Reward edits may change the source, target or kind, but never clear occupied period
keys: changing kind uses the new kind’s weekly or one-time period. A new reward with
its own ID is a deliberate new definition, not an automatic reset.

Reward archive preserves all history and live references; restore makes it active.
Permanent reward removal is offered only for archived definitions without history.
Claimed definitions stay archived or can be reassigned. Source deletion locks the
rewards store and refuses dependent definitions, including archived ones, before any
child cleanup. The confirmation and error explain how to reassign/remove a reward or
keep the source archived. This extends DEC-018’s safe deletion policy; its child
preservation and transactional detachment rules remain unchanged. History cannot be
silently deleted to bypass a dependency.

### Related files

[Reward rules](../src/features/rewards/reward-rules.ts), [Repository](../src/db/repositories/rewards.ts),
[Dependency guard](../src/db/repositories/reward-references.ts), [Rewards UI](../src/features/rewards/RewardsPage.tsx).

## DEC-020 — Weekly reflections and honest activity summaries

Status: Accepted — Phase 6 requirements and implementation choices.

Date: 2026-10-20

### Decision

One WeeklyReview per local Monday has optional plain-text wins, challenges and
nextFocus, UUID and creation/update instants. A unique week index and transactional
upsert preserve identity and prevent rapid/cross-tab duplicate records. The UI saves
explicitly, including incomplete or empty reflections. A stale editor cannot overwrite
newer notes; compare identity, modification time and field contents, even if two writes
share a millisecond. Failed saves retain drafts with a focused error.

Reuse native modal editing, dirty dismissal and pending guards. An open editor keeps
its opening week and notes across midnight, timezone/query changes or background
refreshes. Next-week focus is text only; it does not create or reschedule tasks. Week
navigation supports current/past weeks and a civil-date jump; future weeks are disabled.

Task summaries use current completed records and their actual completion instants in
the selected device-local Monday–Sunday interval, with explicit timezone and half-open
boundaries. Indexed completion reads avoid loading unrelated task history. Scheduled
or due dates are never completion evidence. Reopen/delete intentionally changes the
summary; repeated completion transitions are not an audit log.

Habit summaries reuse dated records and current schedules. Count distinct recorded
dates; weekly targets show actual count and current target. Extra unscheduled activity
is labeled without invented misses or historical compliance. Archived habits with
records remain visible; habits created after an empty past week are omitted.

Goals/projects retain DEC-017’s current statuses without achievement timestamps. Show
relevant linked projects plus currently achieved/completed direction in a separately
labeled current-context section. Never attribute their status changes to the selected
week or infer postponement counts. No scores, charts or generated reflections.

### Related files

[Review rules](../src/features/review/review-rules.ts), [Repository](../src/db/repositories/weekly-reviews.ts),
[Review UI](../src/features/review/ReviewPage.tsx), [Reflection editor](../src/features/review/ReflectionEditor.tsx).

## DEC-021 — Schema v5 and backup format v4

Status: Accepted — supersedes [DEC-016](#dec-016--backup-format-v3-and-calendar-compatibility)
for version/collection scope, retaining confirmed atomic replacement.

Date: 2026-10-20

### Decision

Append Dexie v5 without changing released v1–v4 declarations or rewriting old records.
Add rewards, rewardRedemptions and weeklyReviews; unique compound reward/period and
unique week indexes enforce period constraints. Add tasks.completedAt and
habitCompletions.date indexes for bounded weekly reads. Other collections remain intact.
The versioned-open protection continues to reject newer unsupported schemas.

Export formatVersion 4/schemaVersion 5 with eleven collections. Strict formats 1/2/3
with schemas 2/3/4 remain supported. Normalize absent newer collections to empty arrays,
never fabricated records. Settings reviews all eleven counts and explicitly warns
that older backups clear absent rewards, redemption history and reflections, alongside
existing habit/event warnings. Appearance remains outside the backup.

Strict runtime validation covers every record, live source and reward reference,
identifier uniqueness, Monday keys, reward/period uniqueness, conditions and canonical
new timestamps. Redemption snapshots do not require the original source to remain a
live record after reassignment. Current eligibility is not a requirement for importing
past enjoyment. Retain the 20 MiB UTF-8 limit, future habit-date check and all previous
integrity checks. Date validation may receive an explicit as-of civil day for deterministic
verification; production export/restore always use the actual device-local day.

Validate/clone before mutation. Consistent export and replacement lock all eleven
stores. Any write failure, including the final weeklyReviews insertion, rolls back
every clear/write. Never reset a browser database to resolve migration or restore errors.
Migration, uniqueness, legacy normalization and forced rollback need executable tests.

### Related files

[Schema](../src/db/db.ts), [Models](../src/types/domain.ts), [Backup validation](../src/lib/backup-format.ts),
[Transactions](../src/db/backup.ts), [Migration/recovery tests](../src/db/phase6-data.test.ts).

## DEC-022 — Functional completion and release verification

Status: Accepted — Phase 6 release gates.

Date: 2026-10-20

### Decision

Report implemented features, locally verified behavior and external release gates
separately. Production-browser tests cover all available engines, both themes, five
required widths, keyboard/dialog behavior, automated accessibility and regressions.
Use synthetic data in isolated contexts. Add a bounded local large-data profile and
review bundle/query behavior; optimize demonstrated problems rather than adding caches.
Automated scans do not prove WCAG conformance or manual screen-reader compatibility.

Review validation, safe text rendering, network requests, dependencies, backup recovery,
Git exclusions and public docs. No telemetry, remote runtime assets or external services.
No license choice, release tag, publication or deployment is authorized by this phase.
No PWA or cloud promises: browser storage can be lost and cold offline loading is not
cached. Preserve the existing design system and reuse its rows/forms/native dialogs.

CI separates local engineering checks from per-engine browser jobs, with pinned actions,
read-only permissions and no persisted checkout credentials. Hosted runs, real smartphone
hardware, assistive technologies and host-specific release behavior require their own
actual evidence; mark unavailable checks pending. The absence of a remote or device is
an external verification gap, not a reason to misreport local feature completion.

### Related files

[CI](../.github/workflows/ci.yml), [Browser projects](../playwright.config.ts),
[Release checks](../tests/e2e/release-quality.spec.ts), [Current evidence and handoff](PROJECT_CONTEXT.md#verification-status).

## DEC-023 — Draft ownership across reactive view changes

Status: Accepted — targeted reliability correction under the Final Product Audit.

Date: 2026-10-20

### Context

The audit reproduced lost task edits at midnight when a row moved into Overdue,
and lost direction drafts when a background read failed. The editor's lifetime
was tied to a derived list row or query-success branch rather than the user's edit.

### Decision

Own shared task-row editing in a small TaskEditorScope around the containing
Today, Planner or Project content. It retains the opening task snapshot while
rows move or disappear. Reuse the existing TaskEditor, native Dialog, dirty-close
and pending guards. Changed-field saves still merge with the latest stored task;
completion state and untouched links/dates are not copied back from the snapshot.

Keep Goal/Project creation, editing and association dialogs outside query-success
branches. Snapshot their opening choices rather than clearing a draft when a live
query fails. Repository writes revalidate current IDs and relationships; a missing
source produces an error and retains input, never an invented replacement record.

Appointment edits follow the same rule: DayAppointments and WeeklyPlanner own the
opening event/zone snapshot outside CalendarEventRow and derived day/week lists.
Reuse EventEditor and its changed-field patches so another tab's time changes are
preserved when the retained draft changes only text. Test both daily and weekly
midnight rollover; do not leave appointment drafts tied to a disappearing row.

### Consequences

No draft database, global state framework, new dependency, schema change or new
product flow is added. Ownership is bounded by the containing page; actual route
changes, closing a tab or hard reload are not an unsaved-draft persistence feature.
Native modal focus and the established visual system remain unchanged. Regression
coverage must include midnight, external completion, failed reads/retry and failed
saves after row removal. See the audit for measured results and remaining limits.

### Related files

[Task editor scope](../src/features/tasks/TaskEditorScope.tsx),
[Task row](../src/features/tasks/TaskRow.tsx),
[Direction overview](../src/features/direction/DirectionOverview.tsx),
[Recovery regressions](../tests/e2e/audit-draft-recovery.spec.ts),
[Audit findings](AUDIT_REPORT.md).

## DEC-024 — Ink & Sun visual system and three-orbit navigation

Status: Accepted — owner-commissioned redesign with full creative delegation.

Date: 2026-10-20

Supersedes: [DEC-005](#dec-005--initial-visual-system).

### Context

The owner judged the functional Phase 1–6 interface visually weak and asked for a
complete UI/UX redesign with full creative ownership, while preserving every
workflow, business rule and stored record. The previous system (warm neutral
canvas, green accent, system fonts, flat rows) gave Orbit no distinct identity,
listed eight equal destinations in one column and made Today a long single list.

### Decision

Adopt the “Ink & Sun” system documented in [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md):

- Near-black ink carries primary actions, completion and selection; one warm
  “sun” orange is reserved for now, next and items needing a decision; a cool
  “lunar” blue marks timed appointments only. Day (light) and Night (dark)
  themes share one token set under the existing `--orbit-*` names.
- Display type uses Bricolage Grotesque, interface text uses Geist (DEC-025).
- Tasks use circular checks; habits use rounded-square checks.
- Navigation groups destinations into three orbits by visit frequency: Day
  (Today, Inbox), Week (Planner, Habits, Review), Horizon (Goals, Projects,
  Rewards), with Settings apart. Review moves from last place into Week.
- Capture to Inbox is global: a sidebar control, a central phone tab and the
  `N` shortcut (ignored while typing, with modifiers or inside another dialog).
  It reuses the existing Inbox capture form and repository; unsaved text asks
  before being discarded.
- Below 1024px a bottom bar holds Today, Planner, Capture, Inbox and the full
  navigation drawer; the drawer remains the complete, labelled destination list.
- Today emphasises the date, adds a read-only day track (elapsed time, the
  day's appointments, “now”) with a textual next-appointment summary, numbered
  Top 3 cards, and from 1280px a side rail for Appointments, Daily Rituals and an
  Inbox glance. Other screens restyle existing markup; segmented filters,
  card rows, and derived project progress bars paired with the literal counts.

### Rationale

One signal colour keeps attention on time-sensitive information; grouping by
rhythm shortens the path to daily destinations; global capture serves the most
frequent quick interaction from every screen. Restyling through shared classes
kept the accessible markup, test contracts and domain code intact.

### Consequences

No schema, backup format, repository write, business rule or route changed.
New read-only code: an Inbox summary query, day-track projection (timezone- and
DST-aware) and project completion ratio. Product rules still hold: no streaks,
scores or pressure on rituals; progress visuals always repeat the literal count
and are hidden from assistive technology. The planner keeps its weekly agenda
rather than a seven-column time grid (cramped with task actions). The favicon is
now inline so offline navigation makes no request. Any later visual convention
extends DESIGN_SYSTEM.md rather than adding a parallel palette.

Follow-up (2026-10-21, owner request): Today no longer has an inline quick-add
form. A compact “Add task” button opens the same TaskEditor dialog used by Planner
and Projects, so creation can also set a project. QuickAddTask was removed.

### Related files

[Design system](DESIGN_SYSTEM.md), [Stylesheet](../src/styles/index.css),
[Shell](../src/components/layout/AppShell.tsx),
[Navigation](../src/components/layout/Navigation.tsx),
[Phone bar](../src/components/layout/MobileTabBar.tsx),
[Today](../src/features/today/TodayPage.tsx),
[Day track rules](../src/features/today/day-track.ts).

## DEC-025 — Bundled open-licence typefaces

Status: Accepted

Date: 2026-10-20

### Context

The previous system used device fonts to avoid licences and remote requests.
The redesign needs a characterful display face and a precise UI face, while
AGENTS.md forbids remotely loaded assets that introduce network calls.

### Decision

Add exact-pinned `@fontsource-variable/bricolage-grotesque` 5.3.0 and
`@fontsource-variable/geist` 5.3.0 (both SIL OFL 1.1). Vite bundles the variable
WOFF2 files as same-origin assets; unicode-range subsets load on demand and the
Latin files are requested at start-up so screens opened later render offline.
System fonts remain the fallback stack.

### Consequences

No third-party request, telemetry or CDN. Build output grows by the font assets
(Latin subsets about 30 kB Geist + 77 kB Bricolage); other subsets download only
for matching characters. Licence texts ship inside the packages; publishing the
app should keep the OFL notices with distributed font files.

### Related files

[Entry point](../src/main.tsx), [package.json](../package.json),
[Design system](DESIGN_SYSTEM.md#typography).

## DEC-026 — English and Italian interface

Status: Accepted

Date: 2026-10-21

### Context

The owner speaks Italian and asked for a language choice in Settings. Orbit was
English-only, with copy inlined in components and English messages raised by
validation, persistence and backup code. AGENTS.md asks for no unjustified
dependencies and no external transfers.

### Decision

- Two interface languages, English (source) and Italian, plus **System**, which picks
  Italian when the browser's first preferred language is Italian and English otherwise.
  The choice is a per-device preference in `localStorage` (`orbit.language`), like the
  theme; it is not stored in IndexedDB or backups.
- No i18n library. Each feature keeps a typed bundle beside its screen
  (`*-messages.ts`) created with `defineMessages(en, it)`; the Italian object must have
  exactly the English shape (strings or functions for interpolation and plurals), so a
  missing key is a type error. Shared words live in `src/i18n/common.ts`.
- `LanguageProvider` (outermost provider) holds the choice, sets `<html lang>` and
  updates an active-language module during render. Components call
  `useMessages(bundle)`; rule helpers and formatters outside React use `pick(bundle)`
  and `dateLocale()`. Changing language re-renders in place: no remount, so focus,
  drafts and open dialogs survive.
- Dates and times use `en-GB` or `it-IT` through `Intl`. Locale weekday/date headings
  are capitalised at display (`capitalize`).
- Repositories, schemas and backup validation keep English messages (tests, logs and
  backup files depend on them). The interface translates them at display time through
  `translateMessage` (exact map plus a few patterns); unknown text falls back to English.
- People's own titles, notes and synthetic data are never translated.

### Consequences

Every new user-facing string needs both languages in the feature bundle. Native
controls (date/time pickers, file inputs) follow the browser's own language, not
Orbit's. Error translation is a lookup: a changed English repository message must also
update `src/i18n/errors.ts`. Playwright pins `locale: 'en-GB'` so tests stay English on
any machine; one test opts into Italian.

### Related files

[Active language](../src/i18n/active.ts), [Provider](../src/i18n/LanguageProvider.tsx),
[Error translation](../src/i18n/errors.ts), [Settings](../src/features/settings/SettingsPage.tsx),
[Design system](DESIGN_SYSTEM.md#content-and-microcopy).

## DEC-027 — Workspaces and actionable scheduling

Status: Accepted — owner-requested product-wide UI/UX refinement.
The Today Top 3/rail presentation is superseded by [DEC-031](#dec-031--task-first-today-and-unlimited-favourites);
Planner and other workspace conventions remain accepted.

Date: 2026-10-21

### Decision

Refine DEC-024 layout while retaining Ink & Sun tokens, bundled fonts, English/Italian
and all existing data/workflow contracts. Today becomes a compact workspace with a
day switcher, priority list and actionable next appointment. Planner gains an editable
weekly calendar alongside its accessible agenda; day selection moves to the actual
agenda content. Collection pages share search and action toolbars, clearer content
surfaces and responsive density. Phone capture is visibly labelled. Habit weekly
context represents recorded dates only. Reflection and preferences receive distinct
layouts rather than undifferentiated full-width lists.

No integrations, notification promises, schema, backup format or persistent domain
fields are introduced. Editor ownership and changed-field writes from DEC-023 remain
mandatory. Calendar projections clip exact instants to local-day boundaries and must
handle overlaps/DST; the textual agenda remains available. Verify populated/empty/error
states, both themes, both languages and five widths before claiming completion.

## DEC-028 — Personal accounts, MySQL and transaction synchronization

Status: Accepted — explicitly requested Phase 7 implementation.

Date: 2026-10-21

The owner-approved Phase 7 supersedes the initial backend-free boundary. Keep the
guest database and add isolated account databases, an additive IndexedDB v6 outbox,
pure shared Zod contracts and a Node 24/Fastify 5/MySQL 8.4 backend. Only verified
accounts synchronize. Sessions are revocable, opaque HttpOnly cookies; secrets stay
server-side. Each server mutation is owned by its session and pins the expected
account. Parameterized SQL and an account lock serialize revision assignment.

All eleven collections synchronize in atomic transaction groups. Operation UUIDs
make retries idempotent; revisions detect stale writes and tombstones survive
deletion. Preserve both candidates in durable conflicts and pause dependent work.
Resolution revalidates the current graph and applies changed fields to the current
revision. Device preferences never synchronize. Guest copying is reviewed and
idempotent; replacement restores require a connected, synchronized account and
explicit cross-device confirmation. Portable backup v5 excludes sync/auth state.

Local MySQL and Mailpit are authorized for implementation and verification. Hosting,
production email, publication, team sharing, social login and push remain outside
scope. Evidence belongs in project context; implementation is not a release claim.

## DEC-029 — Installable offline application and conservative updates

Status: Accepted — owner-approved Phase 7.

Date: 2026-10-21

Precache the production application, bundled fonts and assets using vite-plugin-pwa.
Never cache API responses. Reuse Orbit's mark for standard, maskable and Apple icons.
Download new workers in the background with skipWaiting and clientsClaim disabled:
activation waits for existing controlled windows to close. Do not force reloads.
Provide English/Italian installation help and honest offline/sync status. HTTPS
hosting and hands-on phone installation remain later external release gates.

## DEC-030 — Collapsible desktop navigation

Status: Accepted — owner-requested navigation refinement.

Date: 2026-10-22

At desktop widths, let the owner switch between the existing 14rem sidebar and a
5rem icon rail using a simple chevron beside the logo. The owner explicitly replaced
the initial floating panel button with this inline arrow on 2026-10-22. Its desktop
target is 32×44px; navigation targets remain 44px. Retain every destination,
Capture, Settings and theme switching, with accessible names and
hover/focus labels for compact navigation. This extends DEC-024's visible-label
convention only for the explicitly selected compact desktop mode. Preserve the
full labelled mobile drawer. Store the choice per device as `orbit.sidebarCollapsed`;
it does not enter backups or synchronization. Changing layout must not remount
the current page or discard editor drafts.

## DEC-031 — Task-first Today and unlimited favourites

Status: Accepted — owner-requested Today redesign, replacing the Top 3 interface.

Date: 2026-10-22

Make Today a single task workspace with date navigation, search and Today/All tasks/
Favourites/Completed views. Favourites are unlimited task-level stars, independent
of dates, deadlines and priority. Add optional boolean `favorite` task metadata;
omission means false. A star survives rescheduling and completion, synchronizes
through the existing task collection and is portable in backups. Preserve legacy
dailyPlans and their historical validation without showing Top 3 controls. Do not
reinterpret past daily selections as permanent favourites.

Use additive IndexedDB schema v7 as a data compatibility boundary for older clients,
without rewriting records or queues. Portable format v6/schema v7 preserves the new
metadata and imports formats 1–5. Existing MySQL JSON storage needs no SQL migration;
shared strict validation recognizes the new task field. New records sent to an older
server are rejected rather than silently stripped. Keep editors outside reactive
rows and restore keyboard focus when completion or filtering removes a row.

Supporting appointments, rituals and Inbox remain available in a collapsed
“Also today” disclosure while the task list is the primary workspace.

## DEC-032 — Full-width pages and restrained corners

Status: Accepted — explicit owner request to remove page max-width and reduce rounding throughout Orbit.

Date: 2026-10-22

Page columns and footers fill the available main area at every viewport, retaining
responsive gutters and sidebar space. This supersedes the page-width caps in DEC-024,
DEC-027 and DEC-031. Text measures, viewport safety constraints and modal sizing
remain contextual rather than setting a page-width limit.

Use a restrained shared radius scale: 2px cells/badges, 4px controls/rows/surfaces,
and 6px dialogs (including mobile sheet top corners). Replace decorative pill shapes
and hardcoded large radii across navigation, collections, scheduling, settings and
account UI. Keep circles only where they communicate task completion, capture,
brand or status, and for native radio choices; routine checkboxes use 2px corners. This supersedes the earlier
8–22px rounded-container convention without changing spacing, touch targets or data.

## DEC-033 — Appointment resources and consent-based reminders

Status: Accepted — owner explicitly approved Phase 8 implementation.

Date: 2026-10-22

Extend appointments with a meeting URL, up to ten named links, ten email contacts
and three distinct reminder offsets (0–10080 minutes). Mail actions only open the
user's email application. No invitations, mailbox access or automatic email delivery.
Use optional fields, stable item UUIDs, schema v8 and portable format v7; import
formats 1–6 without rewriting existing records or synchronization queues.

Verified accounts may opt each installation into Web Push. A separate Node worker
uses transactional MySQL schedules and recoverable leases; push is best effort with
a five-minute expiry. Generic notifications contain no appointment title or resources.
Consent, active-account binding, deduplication and pending revocations are device
state, excluded from backups and cloud domain collections. Guest/non-push reminders
are foreground-only. Offline edits do not change the server schedule until synced.
Custom service-worker code retains conservative updates and complete precaching.

Owner refinement, 2026-10-25: quick reminder choices are start, 15/30 minutes,
1 hour, 1 day and Custom with a positive quantity and Minutes/Hours/Days. Canonical
integer minutes, stable identifiers, the three-reminder/seven-day limits and elapsed
24-hour day semantics remain. Equivalent unit amounts are duplicates. Zero is an
explicit start option, never an empty/custom zero. Existing offsets, schemas, backups
and schedules are unchanged; this supersedes only the minute-only editor presentation.

Owner refinement, 2026-11-13: include an explicit danger-styled Delete/Elimina
button in appointment details, including those opened from the calendar canvas.
Reuse the existing confirmation, translations and repository deletion path;
cancel restores focus, errors preserve the record for retry, and success closes
the detail. Existing row-menu deletion remains available.

Implementation/testing remain local. Real phone push delivery needs later HTTPS
hosting and hands-on verification. No production delivery or deployment is authorized.

## DEC-034 — Semantic status and action iconography

Status: Accepted — owner-requested professional polish for icons, colors and severity.

Date: 2026-10-22

Retain Ink & Sun, the existing bundled fonts, full-width pages, restrained corners
and plain sidebar chevron. Extend the existing palette with explicit informational,
success, warning, danger and neutral foreground/surface/border tokens in each theme.
Brand orange remains a navigation/now/favourite signal. This supersedes the older
sun-colored high-priority presentation in DEC-024: high priority uses red signal
bars, medium uses amber and low uses neutral. Existing priority values remain unchanged.

Separate priority, due date and system reliability. An open overdue task uses a
labelled danger clock/alert; a deadline today uses amber. Completing or cancelling
work removes urgency emphasis without changing its stored priority/date. No score,
new severity field, automated task reordering or domain schema is introduced.

Reuse Lucide throughout: 14px metadata/status, 16px labelled actions, existing 18–20px
navigation/standalone controls. Icons supplement visible labels and are decorative
to assistive technology. Shared StatusBadge and optional Button icon props keep
size, stroke, spacing and disabled/focus behavior consistent. Action menus distinguish
editing, scheduling, archiving/restoring, unlinking and deletion; destructive actions
keep the existing confirmation behavior.

Local save/offline is neutral, active sync informational, confirmed sync/completion
successful, conflicts/sign-in/verification requests warnings and actual failures
errors. A guest workspace no longer uses a green synced-looking dot in the footer.
Direction lifecycle and notification permission indicators follow the same vocabulary.
Error surfaces keep their messages, focus and retry actions and add a restrained icon
and tinted border/surface. Color never replaces words or icon shape. Reduced motion
stops the sync rotation. No dependency, persistence, backup, synchronization or server
behavior changes. Verify both themes, EN/IT, keyboard, small screens and contrast.

Owner correction, 2026-10-22: semantic treatment must include the actions themselves.
Goal/project details put Edit and Archive at the upper right beside the title;
Achieve/Complete is a filled green action and Pause uses amber below the title.
Reopen/Resume/Restore uses blue. The current lifecycle is a labelled status badge.
On narrow screens management controls wrap below the heading before lifecycle
actions, following DOM/focus order. Archive stays neutral; permanent deletion stays
red, available only after archiving with its existing confirmation. Remove the
always-visible archive explanation from active records to keep the header focused;
retain the archived preservation/deletion explanation. No lifecycle rules change.

## DEC-035 — Compact Planner and actionable day agenda

Status: Accepted — owner-requested more usable and professional Planner.

Date: 2026-10-22

Consolidate week navigation, range, date input, view switch and creation actions in
one wrapping command bar. Previous/next are named 44px arrow controls; Current week
stays visible. Display the timezone once. Agenda day selection has compact dates
and honest appointment/open-task counts. Distinguish today from selection using
words, markers and the existing Ink & Sun tokens.

Give each agenda day a recognizable date column and direct creation controls that
open the stable existing task/appointment editors for that exact civil date. On wide
screens appointments and tasks may sit side by side; routines use a quieter strip
with explicit completion words/icons. Empty days remain available. Calendar keeps
the weekly time grid, exact instants, DST handling and the complete textual agenda;
phones retain selected-day agenda navigation. Preserve offline, account sync, all
existing event/detail/Join/task controls, keyboard focus and EN/IT. No new scheduling
model, drag-only workflow, database, preference or API is introduced.
At narrow widths/enlarged text, controls wrap without compressing date labels into
letter columns. Day cells keep readable minimum widths in a local scroll strip;
native keyboard focus reveals off-screen dates. Creation buttons can stack in full
rows. Page-level horizontal scrolling remains prohibited.

Owner follow-up, 2026-10-26: below 1024px, the selected-day agenda uses the command
bar's Add appointment/Add task actions only. Replace the two duplicate per-day
buttons with noninteractive appointment/open-task counts and their existing
calendar/list icons. Show zero after loading, preserve EN/IT descriptions and
selected-date creation/focus return. Desktop per-day creation remains unchanged.

## DEC-036 — Compact task-first Today header

Status: Accepted — owner explicitly requests tasks first and minimal secondary controls.
Phone presentation superseded by DEC-037; desktop arrangement retained.

Date: 2026-10-23

Remove the Today/large weekday-date/week-number/intro hero. The route keeps its
Today navigation name and document title, with a compact Tasks h1 as the stable
focus target. One task surface contains Add task, a labelled date picker, small
44px weekday/date buttons and search in a wrapping toolbar, followed by the task
views and records. Remove the duplicate Tasks heading and keep per-view explanatory
text available to assistive technology without taking visible space. Feedback sits
inside the task surface. Supporting appointments/habits/Inbox remain collapsed below.

This supersedes the Today display-header arrangement in DEC-027/031. Preserve
all views, date semantics/midnight rollover, favourites, search, editor ownership,
keyboard focus, hit targets, EN/IT, offline and data behavior. On narrow/enlarged
layouts controls wrap and the compact day strip scrolls locally as needed. No schema,
dependency, synchronization, account, environment or server change.

## DEC-037 — Phone Today with progressive controls

Status: Accepted — owner requests a simpler Today experience on phones.

Date: 2026-10-23

Below 768px, show one compact task toolbar: Add, a labelled native view selector
with counts, and a named Search and date disclosure button. The four separate view
buttons and weekday strip are desktop controls. Reveal the shared native date input
and search field only on demand; Escape closes this panel and restores focus without
clearing the query. Active search and non-today date remain visible as removable
controls when the panel closes. Completing the last visible task focuses the mobile
view selector. Keep task editor ownership outside reactive rows.

Remove the phone task surface's enclosing border and padding. Keep the small Tasks
h1, readable task rows, semantic priorities/deadlines, favourites and explicit action
menus. Suppress redundant planned dates for records on the viewed day; retain dates
for earlier-day records and in cross-date views. Supporting context stays closed.
Controls retain 44px targets and wrap for enlarged text. Preserve desktop controls,
all views, scheduling, EN/IT, offline and persistence behavior. This supersedes only
the narrow-layout portion of DEC-036. No data, API, preference or dependency change.

## DEC-038 — Top-left mobile drawer opener

Status: Accepted — explicit owner placement correction, 2026-10-23.

Below 1024px, put the navigation drawer opener in the top-left header, before the
Orbit brand. Remove its duplicate from the bottom bar and give the four remaining
shortcuts equal width. Retain the native drawer, keyboard dismissal, focus return,
44px targets and EN/IT names. This supersedes only the bottom-bar drawer opener
placement in DEC-024; desktop navigation remains unchanged.

Owner follow-up, 2026-10-24: the four-shortcut arrangement leaves the prominent
Capture action off-centre and is visually unbalanced. Replace that arrangement
with five equal columns: Today, Planner, Capture, Inbox and Settings. Capture is
centred with two shortcuts on either side; Settings opens its existing destination
directly. Keep the drawer opener solely at the top left. This revises only the
four-shortcut arrangement above, retaining the drawer placement and behavior.

## DEC-039 — Compact pages and direct scheduling

Status: Accepted — explicit owner corrections, 2026-10-25.

Use compact 1.25rem UI-font page titles on desktop and phone, with reduced top
spacing. Generic introductory copy/eyebrows stay available to assistive technology
without occupying visible header space. Meaningful goal/project status badges
remain visible below their title. Planner and Review share an icon-triggered,
labelled native date field; show the week range once, omitting the duplicate year
within one year. Current week is a return action only when browsing another week.
Calendar controls keep 44px targets, Escape/focus return and keyboard entry.

The phone bottom bar has five ordinary links: Today, Planner, Inbox, Habits,
Settings. Remove Capture and its circular treatment. Global Capture remains in the
drawer/sidebar and via the N shortcut; Inbox retains its inline capture form.
The drawer opener stays at the top left.

Phone/coarse-pointer dialogs focus their heading rather than an editable field,
so opening one does not request a software keyboard. Desktop keyboard layouts
retain first-field focus. Phone dialogs use a bounded centred surface, scrolling
content and sticky form actions; tapping a field starts editing directly.

Appointment entry shows one civil date and a start/end time range before notes.
New appointments visibly default to one hour. Changing the start preserves the
chosen elapsed duration and updates the end; changing the end adjusts that duration.
Show an end-date field only for another-day appointments or by explicit opt-in.
Keep invalid input for existing validation, require explicit ambiguous start times,
and preserve unchanged saved instants, origin zone and untouched fields. No new
event type, point-event semantics, schema, backup, sync or backend change.

This supersedes the large page headers/phone bottom sheets in DEC-024/027, the
always-visible date/current-week controls in DEC-035 and the bottom shortcuts in
DEC-038. Existing scheduling, completion, offline and stable editor ownership remain.

## DEC-040 — Native Git quality controls

Status: Accepted — owner-requested repository cleanup and continuous protection,
2026-10-26.

Use repository-owned native Git hooks and Node scripts, with explicit local
installation after clone. No hook manager or new dependency is necessary.
Pre-commit reads staged blobs and checks policy, formatting and whitespace;
commit-msg checks the subject; post-commit reads immutable HEAD and never amends
history. Pre-push runs the full engineering/build gate; CI repeats the policy and
hook tests alongside existing browser/backend/PWA checks.

Limit promotional generator-credit detection to explicit product phrases, preserving
required legal notices, dependency names and operational documentation. Keep common
credential/artifact checks and inspect production output, without printing secret
values. Automated checks supplement staged-diff review and cannot guarantee absence
of every secret or regression. Preserve existing hook setups during installation.
No identity changes, automatic staging, project licensing or publication are implied.

Commands and boundaries: [contributing](../CONTRIBUTING.md).
Actual results: [repository audit](REPOSITORY_AUDIT.md).

## DEC-041 — Public-release audit hardening and evidence

Status: Accepted within the owner-requested repository audit, 2026-10-26.

Keep publication approval separate from feature completion and successful builds.
Audit current files, all accessible Git blobs, dependencies, containers and rights;
record limitations and leave manual decisions explicit. Do not rewrite history,
rotate secrets, select a project license or publish under an audit instruction.

Reject empty/development production database passwords and noncanonical origins;
bound ports and small auth/notification request bodies. Require production SMTP
TLS. Serve a self-hosted pre-paint theme bootstrap so a same-origin script CSP can
remain compatible with existing appearance; preserve necessary inline positioning
styles. Initialize Zod's supported jitless mode before browser/worker schemas so
its optional eval capability probe does not violate the policy; backend validation
keeps its existing runtime configuration. These changes do not alter domain data
or approved design.

Apply the compatible transitive dependency patch and tested Mailpit minor upgrade,
pinning the latter to an immutable multi-platform digest. Do not replace existing
containers/data automatically. Distinguish scanner severity, vendor severity,
package presence, proven false positives and application exploitability. Current
MySQL package matches remain a release blocker until specifically resolved or
demonstrably inapplicable; never use blanket exclusions to manufacture a green scan.

Scope, exact findings and verification: [public release audit](../PUBLIC_RELEASE_AUDIT.md).

## DEC-042 — Private recovery queue and bounded account synchronization

Status: Accepted through the owner's account-hardening request, 2026-10-27.

Supersede anonymous recovery's synchronous SMTP feedback from the 2026-10-25 fix.
All valid recovery addresses use the same durable enqueue path and generic accepted
response. The API worker performs lookup/delivery asynchronously with bounded queue,
coalescing, shared address cooldown, expiring jobs, retry backoff and recoverable
leases. Store reset tokens hashed; remove temporary delivery addresses promptly.
Retain actionable signed-in verification resend errors and safe private diagnostics.
Do not infer actual inbox receipt from an accepted request or SMTP response.

Use persistent per-account request budgets before parsing large bodies, per-process
upload/Argon2 admission and bounded database waiters. Limit ordinary group size,
bulk bodies, live records/bytes, retained identities, unresolved conflicts and sync
history, preserving reviewed offline imports within their larger allowance. Reserve
history and validate projected state under the existing account lock. Quota failure
rolls back the complete transaction, including reminders, while retaining local
outbox groups and operation IDs. Existing acknowledgements remain retryable at quota.
Never prune idempotency history or deletion markers to reclaim budget automatically.
Keep conflict resolution accessible when more conflicting uploads are paused.
Bound active sessions and push devices without evicting existing active devices.

This is application hardening within existing accounts/sync, not a new product phase,
data-format change, hosted capacity certification or publication approval. Defaults,
operator recovery, limitations and verification commands belong in
[server configuration](CONFIGURATION.md#account-and-upload-budgets).

## DEC-043 — Preserve reviewed revisions and reset-session ordering

Status: Accepted within the owner-requested comprehensive audit, 2026-11-05.

Enforce the existing Phase 7 replacement guarantee across the confirmation boundary:
finish synchronization before presenting a signed-in backup review, retain its account
and cursor, and reject replacement if either changes. Recheck the expected revision
inside the server's existing atomic account transaction. Reuse actionable EN/IT
workspace-changed feedback and preserve the selected file/dialog for a new review;
guest restoration remains local. No backup/schema change or automatic merge.

Password verification and session issuance must refer to the same password revision.
After Argon2 verification, compare its hash with the current user hash under the
same row lock used by password reset before inserting a session. A reset that wins
the lock invalidates the stale login. Preserve generic concurrent-registration
responses without swallowing unrelated database failures.

Civil dates are formatted from calendar components using a timezone-independent UTC
anchor, including dates skipped locally; this is not a change to appointment instants
or the scheduling timezone rules. These are targeted correctness repairs within the
approved product. They introduce no design convention, migration, integration,
deployment or publication approval. Compatible maintenance also pins
`@fastify/static` 10.1.10 and its resolved dependencies to remove the affected runtime
glob/minimatch paths. Retarget the existing exact release-age exception to this
reviewed pin only, preserving build permissions and avoiding global overrides or
advisory suppression. No new direct dependency or framework. Evidence:
[audit](AUDIT_REPORT.md).

## DEC-044 — Clean source publication candidate

Status: Accepted through owner direction and delegated license choice, 2026-11-06.

Prepare a separate private `gurmilans-dev/Orbit` repository with one initial source
commit, MIT for Orbit-owned work and the authenticated owner's GitHub noreply
metadata. Preserve the original checkout/history/index and live installation.
Never import environments, runtime data, backups, scanner traces or old Git objects.
Retain upstream notices and distinguish source publication from stable-v1/deployment.

Pin official MySQL 8.4.13 by multi-platform digest and remove unused MySQL Shell,
including its Python cache. Preserve the official server, clients and entrypoint.
Pin compatible Mailpit 1.33.0; test both using disposable services. Record complete
scanner counts; only exact advisory/package/installed/fixed-version FIPS mismatches
with Oracle evidence may pass expiring exceptions. New high/critical findings block.
Do not hide lower-severity advisories or force unsupported npm dependency majors.
Use scheduled full source/container/dependency checks and Dependabot alerts. Routine
version PRs remain paused for initial publication; future MySQL major changes need
owner direction. Hosted Actions validates
the exact source commit; enable private vulnerability reporting during the later
public visibility change because GitHub rejects that feature on the private repo.

Use Ubuntu 24.04 for hosted verification and retain synthetic browser diagnostics.
CI end-to-end traces run on the existing first retry; individual assertions and
deadlines remain. Date-name tests anchor the complete civil date while tolerating
Intl punctuation/whitespace differences between Windows and Linux WebKit. Product
formatting, dates, data, design and runtime code remain unchanged by this preparation.

## DEC-045 — Month overview and device navigation preferences

Status: Accepted — owner-approved implementation plan, 2026-11-12.

Add Month alongside weekly Calendar and Agenda. Monday-first civil-date grids use
four to six rows with selectable adjacent dates, independent appointment/open-task
counts and the existing selected-day agenda. Date-only tasks do not imply busy time
or guaranteed availability. Distinguish unavailable counts from zero; preserve UTC
instants, DST, editors, reminders and sync. Query the full visible range.

Phone details sit below the grid; desktop (1024px+) places them alongside. Reuse
Ink & Sun tokens, compact controls and 44px targets. Month selection retains grid
focus; weekly selection retains agenda-region focus. A month/year dialog supersedes
only Planner's native date jump in DEC-039. Clamp the selected day for shorter
months. Keep Today/current-week returns and avoid duplicate Month creation buttons.

Today remains the default start route. Settings optionally selects Planner for the
bare entry only; preserve explicit routes and notification links. The manifest starts
at the bare entry to honor this preference, retaining its existing identity and scope.
Validated device keys `orbit.start-page` and `orbit.planner-view` are excluded from account data and
backups. Failed writes retain an explicit unsaved session fallback. Active tabs do
not reposition when another tab changes the saved preference; subsequent entries
read the latest saved value. The selected civil date lives only in the workspace's
memory above routes, resetting on reload/account change. No database migration,
backend contract, dependency or deployment is introduced.

Owner refinement, 2026-11-13: resolve installed entry once before the router. Keep
manifest identity/scope but mark new launches with `./?launch=pwa`, removing only
that marker after resolution. In standalone only, a parameter-free legacy
`#/today` document entry uses the saved start page. This narrowly supersedes the
explicit-route rule above for that legacy launcher; browser URLs, parameterized
deep links and notifications retain their destinations. Manual navigation and
foreground resume never trigger this resolver. Failed preference writes retain
the existing explicit session-only feedback. Physical installed-phone startup
must be verified separately from simulated browser display modes.

## DEC-046 — Distinct mobile Planner views

Status: Implemented — correction of owner-reported indistinguishable views, 2026-11-13.

Below 1024px, Calendar's existing responsive fallback shows the selected day;
Agenda/Elenco shows all days of the current week in chronological order. Month
retains its selected-day detail. This revises the selected-day-only restriction
in DEC-035 for Agenda, preserving Calendar's fallback and all desktop behavior.
The week strip still selects and focuses a day and prefills the command-bar
editors. Mobile day rows retain counts without duplicate creation actions.
Reuse existing day components, tokens, query scope and stored view preference;
no data, sync, schema or navigation contract changes.

## DEC-047 — Local appointment search

Status: Accepted — owner-approved implementation plan, 2026-11-13.

Search is an independent transient Planner mode, available from Calendar/Agenda/
Month through a compact command. Preserve the mounted workspace's date/view and
editor ownership. Search all locally cached appointments in the active namespace,
subscribing only for a nonempty query and reusing the collection between keystrokes.
Normalize case, diacritics and whitespace; require every word in title/notes,
debounce by 200ms, and exclude contact/resource fields from matching. Default All
groups ongoing/upcoming first (ascending start), then past (descending end), with
UUID tie-breaks. End equals now is past; refresh classification every visible minute
and on foreground return. Render 50 rows, expanding by 50; query/filter changes
reset that limit. Existing detail, join, edit and confirmed deletion remain.
Show in planner selects the start's viewing-zone civil date in the original view.
Keep text/filter/results through modal interactions, never through page/account
changes or reload. No query in URLs, telemetry, synchronization or backups; no
API/schema/dependency change. Reuse current tokens, native controls and 44px targets.
UTC boundary records remain searchable/readable even when the viewing-zone date
falls outside the civil editor's supported years; disable Show in planner for that
date without changing the stored instant or widening calendar bounds.

## DEC-048 — Reviewed local iCalendar import

Status: Accepted — owner requested adding calendar-file import, 2026-12-01.

Add Import .ics to the compact Planner command bar. Parse a bounded UTF-8 file
locally with pinned ical.js 2.2.1, preview every supported/unsupported entry and
require selection/confirmation before an atomic, duplicate-checked addition.
Existing native dialogs, device focus behavior, 44px controls and EN/IT copy remain.
No mailbox access, AI transfer, automatic URL/attachment requests, RSVP, calendar
subscription or automatic source updates. File reminders remain off.

Preserve current timed CalendarEvent/UTC/IANA semantics. All-day records and
recurring series/exceptions are explicitly unavailable, rather than approximated.
Resolve embedded custom zones locally; reject unresolved/nonexistent times and
show conversion/first-fold warnings. Never silently truncate titles or notes.
UUIDv5 based on source UID (content fallback) provides stable identity without
persisting the original UID/file; it grants no ownership. Also compare normalized
title/start/end to existing records. Recheck within the transaction, preserve
existing edits and commit one outbox group with the whole batch. Retain the
existing server revision/tombstone/conflict protections. No schema/API/backup
format change; schema v8 and format v7 remain. Source/license notices accompany
the unmodified MPL dependency. [ICS import](ICS_IMPORT.md) owns detailed limits;
project context owns verification and physical-phone limitations.

## DEC-049 — Publication dependency remediation

Status: Accepted through owner authorization of Orbit-Public remediation, 2026-12-02.

Refresh the pinned MySQL 8.4 and Mailpit images. Apply signed SQLite, OpenSSL and
BusyBox package fixes at exact versions while the upstream images lag. The
Compose stack and security workflow build and verify the same service images.
Keep the narrow Oracle FIPS exception policy and its original expiry. Review
the pinned packages when upstream images include the fixes.

Resolve current npm advisories with compatible React Router and lint upgrades
and scoped overrides. Cross-spawn 7.1.2 keeps the advisory fix and restores
Windows PATH resolution for pnpm batch shims. Workbox 7.4.1 calls globSync with
cwd, follow and ignore.
All three options remain supported by patched glob 14 on Node 24. Verify precache,
cold offline use and updates across the browser engines. Remove the override when
Workbox ships a patched dependency.

This updates DEC-044's versions and leaves publication contingent on the exact
commit passing hosted checks. Local validation covers disposable services.

## DEC-050 — Appointment places and directions

Accepted 2026-12-03. Calendar events may have one physical place of up to 160
Unicode code points. Text is normalized to NFC and whitespace is collapsed.
Directions send the destination to a fixed HTTPS map service on explicit request.
Google Maps is the default. Apple Maps can be selected per device.

IndexedDB v9 protects the workspace from older writers. Backup format 8 carries
places and imports formats 1–7. The sync server keeps revisioned JSON records
and serves two protocol versions. Legacy reads omit location. A matching legacy
edit inherits the stored location inside the account transaction. A v2 edit with
a location in its before-image can clear the field. Old whole-workspace restores
and conflict choices involving hidden places require an updated client. Operation
identity is computed before enriching a legacy request. On upgrade, the client
refreshes its server snapshot, replays its cursor and keeps its pending operations.
See [sync operations](PHASE7.md) and [calendar import](ICS_IMPORT.md).

## DEC-051 — Private registration delivery and password compatibility

Accepted 2026-12-04 through the owner's final publication remediation request.
Extend the queued SMTP policy of DEC-042 to registration verification. The API
returns a generic accepted response after the database work. Migration 004
keeps verification work separate from the existing recovery queue. First account
creation and its pending verification share a database transaction when capacity
is available. A response floor covers normal registration database latency.
A signed-in resend keeps direct delivery feedback.

Pin Argon2 0.45.2 for canonical PHC output. Existing Orbit hashes keep their
parameters and remain valid. Registration and password resets generate the new
encoding. Apply the migration before starting the updated API. [Account email
operations](CONFIGURATION.md#private-password-recovery) describe the queue limits.
