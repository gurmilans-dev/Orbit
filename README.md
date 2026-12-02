# Orbit — Your Personal Life OS

A calm, intentional and personal system for organizing everyday life while
progressing toward meaningful goals.

Orbit brings together Today, Inbox, Planner, Habits, Goals, Projects, optional Rewards
and Weekly Review. Activities can stand alone; everyday
responsibilities and rituals belong alongside professional ambitions.

## Current status

Orbit uses the [MIT license](LICENSE). Publication depends
on passing GitHub checks for the exact candidate commit. See the
[publication checklist](docs/PUBLICATION.md) and the
[GitHub Actions dashboard](https://github.com/gurmilans-dev/Orbit/actions).
Stable v1.0 and production deployment have separate release gates. See the historical
[comprehensive audit](docs/AUDIT_REPORT.md), [release gates](docs/RELEASE_READINESS.md),
[public release security audit](PUBLIC_RELEASE_AUDIT.md),
[security policy](SECURITY.md) and [third-party notices](THIRD_PARTY_NOTICES.md).
Server variables are documented in [configuration](docs/CONFIGURATION.md).

Phase 8 adds appointment details, meeting/resource links, email compose actions and
up to three reminders. Device push is opt-in for verified accounts; a separate MySQL
worker schedules it. Offline guest reminders work while the app is visible. See the
[reminder setup and delivery limits](docs/PHASE8.md). Local verification is recorded
in project context; real phone push delivery remains a later release gate.

Phase 7 adds optional verified email/password accounts, a Node/TypeScript/MySQL
backend, offline synchronization and an installable PWA. Local verification and its
limits are recorded in project context. Public/always-on hosting, real email receipt
and physical phone acceptance remain release gates; a working private HTTPS instance
does not clear them. See [local setup and synchronization](docs/PHASE7.md).

Phase 6 adds optional personal rewards, persistent redemption history and weekly
reflection to the existing daily planning, routines, appointments and direction tools.
Features and local release-quality checks are complete within Phase 6 scope. External
release gates remain pending; Orbit is not fully release-verified or published.
The comprehensive 2026-11-05 audit records local repairs and remaining publication
blockers. Earlier conditional local-candidate assessments are historical.
Light, dark and system appearance preferences remain available.
On 2026-10-20 the interface was redesigned as the “Ink & Sun” system (see
[Interface](#interface)); workflows, data and backups are unchanged.
The 2026-10-21 refinement adds compact daily planning, a weekly calendar and
dedicated collection, capture and reflection layouts, retaining both interface languages.
See [Project context](docs/PROJECT_CONTEXT.md) for verification and limitations,
and [Roadmap](docs/ROADMAP.md) for scope and milestone status.

## Interface

Illustrative screenshots from UI iterations with synthetic data (Europe/Rome).
Some predate the current compact headers and phone navigation.

| Today — Day theme                                                   | Today — Night theme                                                  |
| ------------------------------------------------------------------- | -------------------------------------------------------------------- |
| ![Today in the light theme](docs/screenshots/today-day-desktop.png) | ![Today in the dark theme](docs/screenshots/today-night-desktop.png) |

| Phone — Today                                             | Phone — Inbox (Night)                                             | Planner                                                     |
| --------------------------------------------------------- | ----------------------------------------------------------------- | ----------------------------------------------------------- |
| ![Today on a phone](docs/screenshots/today-day-phone.png) | ![Inbox on a phone, dark](docs/screenshots/inbox-night-phone.png) | ![Weekly planner](docs/screenshots/planner-day-desktop.png) |

- **Three orbits:** navigation is grouped by rhythm — Day (Today, Inbox), Week
  (Planner, Habits, Review) and Horizon (Goals, Projects, Rewards); Settings sits apart.
- **Layout:** pages fill the available width, with restrained 2–6px corners on
  panels and controls across the app.
- **Visual signals:** sun orange marks “now” and favourites. Consistent icons and
  labelled states distinguish red urgency/errors, amber caution, blue information
  and green success. Task priority and deadlines remain separate; completed tasks
  retain their priority label without urgency emphasis. Local storage stays neutral.
- **Capture anywhere:** press **N** (outside text fields), use Capture in the
  sidebar or phone navigation drawer. Text goes to Inbox; unsaved text asks
  before it is discarded.
- **Today:** a compact Tasks heading and one searchable task workspace with unlimited
  favourites and four views. Phones use one compact Add/view/search toolbar, with
  search and date controls revealed on demand; desktop retains the weekday strip.
  Expand Also today for appointments,
  rituals, an optional timeline and Inbox.
- **Planner:** Calendar, full-week Agenda and Month views, plus title/note search.
  On narrow screens Calendar shows the selected day, Agenda the full week and Month
  its selected-day detail. A compact
  command bar groups week/date/view controls, and desktop day rows provide direct creation
  actions. Narrow day headers show appointment/open-task counts instead of duplicate
  add buttons. Day counts distinguish appointments from open tasks; routine indicators
  remain separate. [Import .ics](docs/ICS_IMPORT.md) reviews downloaded invitations
  before adding selected appointments, without connecting a mailbox.
- **Collections:** local search and consistent filters for Inbox, Habits, Goals,
  Projects and Rewards. Review separates reflection from activity context; habit
  rows show actual recorded dates for the week.
- **Phones and tablets** (below 1024px) use five equal bottom links — Today, Planner,
  Inbox, Habits and Settings. Open the full navigation drawer with the menu button at the top left,
  beside the Orbit logo.
- **English or Italian:** Settings › Language offers System (Italian when the browser
  prefers Italian), English and Italiano. The change applies instantly, is remembered
  on this device and also localises dates; your own titles and notes are untouched.

Design rules: [Design system](docs/DESIGN_SYSTEM.md). Typefaces Bricolage Grotesque
and Geist (SIL OFL 1.1) are bundled with the app; no fonts load from the internet.

## Everyday use

- **Navigation:** The arrow beside the logo switches between
  the full menu and compact icons. Hover/focus shows each label; the device remembers
  the choice. Phones and tablets retain the full navigation drawer.
- **Today:** Add task opens a dialog: type a title and press Enter, or set a description,
  scheduled date, deadline, priority and project; clearing the scheduled date leaves it
  unscheduled. Use Plan for to view another day (on phones, open Search and date).
  A new task defaults to the displayed day.
- **Task views:** Today includes tasks planned for today and open tasks from earlier days.
  All tasks includes upcoming and unscheduled work. Search titles and notes within
  the selected view. On phones choose the view from the dropdown. Use Completed
  to reopen finished work.
- **Favourites:** Star any number of tasks. Favourites appear first and have their own
  view across all dates; stars survive rescheduling, completion, backups and account sync.
  General priority and deadlines stay independent. Tasks never move automatically.
- **Supporting context:** Expand Also today for appointments, rituals and Inbox.
- **Appointment entry:** choose one date and a start time; the end follows the
  one-hour default or your adjusted duration. Set another end date only for a range
  crossing days. Phone dialogs wait for a field tap before requesting the keyboard.
- **Week selection:** Planner and Review show compact week ranges. Open the calendar
  icon to choose a date; Current week appears when browsing another week.
- **Tasks:** Check to complete or reopen. The labelled three-dot action disclosure
  offers editing, rescheduling and confirmed deletion.
- **Inbox:** Capture text, with Ctrl/Command+Enter as a shortcut. Archive and restore
  captures, or convert them through a prefilled task form. Conversion retains the
  original in Processed and cannot create another task from that processed item.
- **Habits:** Create a daily routine, select ISO weekdays (Monday–Sunday), or choose
  a target of 1–7 days per Monday-based week. Complete or undo habits in Daily Rituals
  on Today. Habits remain separate from tasks and never generate task records.
- **History:** Open a habit’s actions to review/correct the last 14 local dates.
  You can record an extra day; future dates are disabled. Weekly counts use actual,
  distinct completion dates, including days beyond a target. Schedule edits retain
  records; history labels use the current schedule because older schedules are not saved.
- **Stopping a habit:** Archive preserves history and removes it from daily routines.
  Restore from Archived when ready. Permanent deletion is available there with
  explicit confirmation that the habit and its history will both be removed.
- **Planner:** Browse Monday–Sunday weeks or jump to a date; Current week returns
  to now. Calendar, Agenda and Month retain the same selected date. Search covers
  the cached archive; Import .ics opens a reviewed, duplicate-checked file import.
  Open calendar appointments for details, then choose Edit or Delete.
  Add or reschedule tasks, clear their scheduled date to put them in Unscheduled,
  and view routine indicators. Flexible weekly habit targets appear once per week.
- **Appointments:** Add a title, explicit start/end dates and times, and optional
  description. Optional sections add a meeting link, ten resources, ten email contacts
  and three reminders (0–10080 minutes before). Titles open a detail; Join opens the
  meeting and Write email composes a draft in your email app. Editing and deletion
  remain explicit. Settings enables push separately on each verified-account device.
  Times use your current device timezone; a different original zone is labeled.
  Nonexistent clock-change times are rejected. Repeated times require an explicit
  First/Second occurrence. Unchanged time fields retain their exact saved instants.
  Overlapping appointments remain separate; overnight events appear on each day
  they overlap, excluding an end exactly at midnight from the next day.
- **Settings:** Choose the theme and the interface language. Export a backup periodically. Choose a supported file to review its
  contents before explicitly replacing local data; Cancel leaves the database alone.
- **Goals:** Create a small independent intention or long-term direction with optional
  description, horizon and target date. Open details to edit, mark Achieved, reopen,
  pause/resume or archive. Achievement is manual; completed tasks never achieve a goal.
  A passed target date does not change status.
- **Projects:** Create independently or directly under a goal. Associate existing
  projects, move them between goals or remove the link. Project details lead to its
  optional goal and supporting work. Project completion is also a manual action.
- **Project tasks:** Add an unscheduled task or choose a date explicitly. Associate
  existing tasks, edit/complete/reopen with shared controls, or remove their project
  link. Today and Planner show a compact project link; rescheduling preserves it.
  Counts describe completed non-cancelled tasks, with cancelled tasks counted separately.
- **Keeping or removing direction:** Archive retains links and leaves child work in
  Today/Planner. Restore as active returns Active. Permanent deletion is available
  after archiving and requires confirmation: deleting a goal keeps its projects;
  deleting a project keeps its tasks, dates, completion and favourites. Surviving children
  become independent. No work is cascade-deleted.

- **Rewards:** Choose a habit milestone of 1–7 distinct days in the current Monday–Sunday
  week, an achieved goal, or a completed project. Availability follows current data.
  Mark as enjoyed only when you choose; confirmation records your decision and never
  purchases anything. Weekly claims are limited to one per reward/week; goal/project
  claims to one per reward definition. Redeemed shows the saved condition and titles.
- **Reward history:** Corrections, edits and archive never revoke past enjoyment.
  Editing does not reset existing period claims. Archived sources cannot make a reward
  available. Reassign dependent rewards before permanently deleting a source; archived
  rewards still count. An archived reward without history can be removed permanently;
  claimed rewards retain their history. There are no points, scores or automatic rewards.
- **Weekly Review:** Browse current/past Monday–Sunday weeks. Task summaries use actual
  completion times in your viewing timezone, independent of scheduled dates. Habit
  summaries show actual recorded dates and current targets/schedules. Direction is labeled
  current context because goal/project achievement timestamps are not stored.
- **Reflection:** Write optional wins, challenges and next-week focus, then save. Notes
  stay with their week through refresh and an open editor’s midnight rollover. Newer notes
  from another tab are protected against a stale save. Intentions never generate tasks.

## Development

Use Node.js **24 LTS, at least 24.15.0**, and **pnpm 12.10.1**. Versions are pinned
in package.json/pnpm-lock.yaml; .node-version selects the Node 24 line. If pnpm is
not installed, install the pinned version with `npm install --global pnpm@12.10.1`.
Use pnpm for project dependencies; do not add another lockfile.

Build from a Git-backed checkout. The final audit found different Tailwind CSS
output in a source copy without Git metadata; see
[AUD-006](docs/AUDIT_REPORT.md#aud-006--p2-css-source-discovery-depends-on-checkout-context).

```sh
pnpm install --frozen-lockfile --strict-peer-dependencies
pnpm hooks:install
pnpm dev
```

Open [local Orbit](http://127.0.0.1:5173). No account, environment variables, API
keys or backend are required for guest use. For accounts, start Docker Desktop and
run `pnpm dev:full`; MySQL uses 3308, Mailpit 1025/8025 and the API 3001. Settings
contains registration, sign-in and a reviewed guest-data copy. See the
[Phase 7 guide](docs/PHASE7.md) for environment, migrations, tests and installation.
Keep the development server local unless you
intentionally choose otherwise.

| Command                        | Purpose                                                                              |
| ------------------------------ | ------------------------------------------------------------------------------------ |
| `pnpm dev`                     | Start the Vite development server                                                    |
| `pnpm typecheck`               | Run strict TypeScript checks without emitting files                                  |
| `pnpm lint`                    | Run typed ESLint with zero warnings allowed                                          |
| `pnpm format:check`            | Check Prettier formatting                                                            |
| `pnpm format`                  | Apply formatting                                                                     |
| `pnpm quality:check`           | Run repository, formatting, lint, tooling/unit, types, build and distribution checks |
| `pnpm repo:staged`             | Inspect the actual staged files without changing the index                           |
| `pnpm repo:committed`          | Inspect the latest recorded commit without modifying it                              |
| `pnpm test:repository`         | Exercise policy and native hooks in temporary Git fixtures                           |
| `pnpm build:audit`             | Inspect production files, credential exposure and license notices                    |
| `pnpm test`                    | Run Vitest unit/component tests                                                      |
| `pnpm test:watch`              | Watch unit/component tests                                                           |
| `pnpm build`                   | Typecheck and build production assets into dist                                      |
| `pnpm preview`                 | Serve the existing production build locally                                          |
| `pnpm test:e2e`                | Run all three browser regression/accessibility suites                                |
| `pnpm dev:full`                | Start MySQL/Mailpit, migrate, start API and Vite                                     |
| `pnpm db:migrate`              | Apply checksummed server SQL migrations                                              |
| `pnpm test:server`             | MySQL/Mailpit authentication and domain integration tests                            |
| `pnpm test:sync`               | Atomic outbox and two-device MySQL sync tests                                        |
| `pnpm test:pwa`                | Build and test accounts/cold offline/two-version updates in three engines            |
| `pnpm push:keys`               | Generate stable local VAPID keys in ignored .env without printing them               |
| `pnpm dev:notifications`       | Start the independent five-second reminder worker                                    |
| `pnpm test:reminders`          | Run isolated MySQL schedule/lease/retry/privacy integration tests                    |
| `pnpm test:production`         | Build and check same-origin production serving, cache policy and secure cookies      |
| `pnpm test:production:browser` | Build and verify production CSP, routes, theme and validation in three browsers      |

Install the test browsers once, then build before running browser checks:

```sh
pnpm exec playwright install chromium firefox webkit
pnpm build
pnpm test:e2e
```

Linux may need `pnpm exec playwright install --with-deps chromium firefox webkit`. Browser reports
and screenshots are generated under ignored playwright-report/test-results folders.
For one engine, run `pnpm exec playwright test --project=chromium` (or `firefox` /
`webkit`). The suite uses synthetic records in isolated browser contexts, never a
personal browser profile.

## Architecture

```text
src/
  app/                 Routes, destination configuration, error boundary, providers
  components/layout/   Responsive shell, navigation and storage feedback
  components/ui/       Small shared presentation primitives
  features/today/      Task views, search, favourites and compact daily context
  features/tasks/      Shared task forms, rows and planning rules
  features/inbox/      Capture, archive/restore and conversion
  features/habits/     Schedules, routine rows, history and daily integration
  features/planner/    Weekly navigation, agenda and shared scheduling projections
  features/calendar/   Appointment forms, rows, queries and Today integration
  features/direction/  Goals/projects, lifecycle, optional links and task progress
  features/rewards/    Optional eligibility, explicit redemption and preserved history
  features/review/     Accurate weekly summaries and optional saved reflections
  features/settings/   Appearance, storage information and backup controls
  features/account/    Account, migration and conflict interfaces
  features/pwa/        Installation and conservative worker update lifecycle
  notifications/       Device consent, durable deduplication and foreground reminders
  sync/                Durable outbox delivery, pull, rebasing and conflict resolution
  db/                  Versioned Dexie schema, repositories, transactional backups
  lib/                 Dates, backup validation, action and reactive query hooks
  styles/              Semantic light/dark tokens and Tailwind v4 integration
  types/               Runtime Zod schemas and inferred domain types
```

React renders the UI; domain schemas/date rules are independent of React. The
storage provider injects the active guest/account database; features use
repository boundaries rather than embedding transactions in components. Relative
imports keep the small structure explicit. Hash routing and relative assets
support hash navigation. `shared/` owns pure validation/contracts, `server/` owns
Fastify/MySQL/authentication, and `src/sync/` owns offline transaction delivery.
Production serves frontend and API from one origin; no host has been selected.

## Local data and privacy

Guest IndexedDB database `orbit`, schema version 8, contains goals, projects, tasks,
inboxItems, dailyPlans, habits, habitCompletions, calendarEvents, rewards,
rewardRedemptions and weeklyReviews, plus four sync metadata stores. Accounts use
separate namespaces. Additive upgrades from v1–v7 preserve old records and pending operations.
Unique indexes enforce habit/date completions, reward/period claims and one review per
Monday. Weekly queries use completion-time and civil-date indexes.
Dates such as scheduledDate/dueDate are `YYYY-MM-DD`; creation/update/completion times
are ISO instants. Calendar events retain exact UTC endpoints and their origin IANA zone.
Task and habit dates keep their date-only meanings. See [date policy](docs/DECISIONS.md#dec-014--timed-events-and-timezone-policy).
Appearance (`orbit.theme`), language (`orbit.language`) and compact navigation
(`orbit.sidebarCollapsed`) are device preferences.
Cached account identity and pending sign-out state also use localStorage; credentials
and session identifiers are never stored there.

Guest data stays in this browser/origin. Verified accounts synchronize with your
configured Orbit backend, while cached work and edits remain usable offline. The
production app precaches assets for offline reopening after initial online setup.
Browser settings, private browsing restrictions, eviction or a changed origin can
make cached data unavailable. There is no device-data encryption feature.
Storage errors are visible and never trigger a database reset.

Backups include all eleven collections and their relationships, with **format version 7**,
**schema version 8** and an export timestamp. Formats 1/schema 2, 2/schema 3, 3/schema 4, 4/schema 5, 5/schema 6 and 6/schema 7
remain supported. Missing collections normalize to empty arrays: older files clear
current rewards, redemption history and reflections; format 1 also clears habits/history;
formats 1/2 clear events. Settings shows all counts and explicit replacement warnings.
Sync metadata, credentials, push subscriptions/permissions and delivery machinery are excluded. Guest restoration stays local; signed-in
replacement requires connectivity, completed sync and explicit cross-device confirmation.

Settings accepts files up to **20 MiB**, rejecting unsupported versions, unknown fields,
duplicate keys/periods/weeks, invalid conditions, dates, timestamps and live references
before mutation. Restoration replaces all eleven stores in one transaction; failures
preserve prior data. Past redemption snapshots remain valid after source reassignment
or correction. Appearance preferences are excluded. Keep JSON files private: backups
are unencrypted and may contain personal information. Browser storage is not a backup.

## Quality and CI

Native Git hooks check staged contents, commit messages and the recorded commit;
pre-push runs `pnpm quality:check`. Install them with `pnpm hooks:install` after
cloning. They preserve existing hook configurations and never stage or amend work.
See [contributing](CONTRIBUTING.md) for checks, policy boundaries and commands,
and the [repository audit](docs/REPOSITORY_AUDIT.md) for cleanup evidence.

[GitHub Actions](.github/workflows/ci.yml) separates engineering checks from a Chromium,
Firefox and WebKit browser matrix on pull requests and pushes to main. Installation uses
the frozen lockfile; actions are pinned, permissions read-only and checkout credentials
are not persisted. The canonical remote is `gurmilans-dev/Orbit`; the
[Actions dashboard](https://github.com/gurmilans-dev/Orbit/actions) reports the
exact-commit hosted result. A separate weekly source/container workflow and Dependabot
track secrets, image inventories and compatible dependency updates.

Current Phase 8 evidence belongs in [project context](docs/PROJECT_CONTEXT.md) and
the [release gates](docs/RELEASE_READINESS.md); local verification is separate from
hosting and real phone installation.

The 2026-11-06 clean source candidate passes 213 unit/component/database tests,
10 tooling tests, 47 backend cases, 22 sync cases, one production API/static case,
six production browser cases and 25 PWA cases with two explicit browser-capability
skips. See [publication evidence](docs/PUBLICATION.md) for scope and current hosted
checks. The 2026-11-05 audit reconciled 411 browser cases across three engines from
combined baseline/repaired runs; that is historical evidence, not a new green full run.
Browser automation covers synthetic data, responsive layouts and accessibility;
it does not certify full WCAG conformance, manual screen readers or real phone delivery.

Calendar-file import is a one-time copy, without recurring events or ongoing external
calendar synchronization. No achievement timeline, advanced analytics
or optional habit-to-goal links are provided.
Windows WebKit bulk IndexedDB writes were slow in local verification; see the measured limits.
Very large open-task lists remain a performance follow-up. The historical skipped
civil-date display and remaining singular-project copy defects were fixed in the
2026-11-05 audit, with focused regressions retained.
Task summaries change when tasks are reopened or deleted. Habit schedules/archive
intervals are not historical revisions, and weekly reward claims use only the current week.

## Documentation map

| File                                               | Owns                                                               |
| -------------------------------------------------- | ------------------------------------------------------------------ |
| [AGENTS.md](AGENTS.md)                             | Durable engineering rules, reading order, maintenance and handoffs |
| [CLAUDE.md](CLAUDE.md)                             | Claude Code import of shared agent instructions                    |
| [CONTRIBUTING.md](CONTRIBUTING.md)                 | Local hooks, staged review, commit conventions and quality checks  |
| [PUBLIC_RELEASE_AUDIT.md](PUBLIC_RELEASE_AUDIT.md) | Public-source security, privacy, history and release decision      |
| [SECURITY.md](SECURITY.md)                         | Private reporting and operational security boundaries              |
| [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)   | Dependency/asset notices and redistribution review                 |
| [CONFIGURATION.md](docs/CONFIGURATION.md)          | Server environment variables and development/production rules      |
| [CONTAINER_AUDIT.md](docs/CONTAINER_AUDIT.md)      | Per-package container advisories and triage limits                 |
| [PUBLICATION.md](docs/PUBLICATION.md)              | Clean source candidate, current checks and visibility steps        |
| [REPOSITORY_AUDIT.md](docs/REPOSITORY_AUDIT.md)    | Repository cleanup findings, changed files and verification        |
| [PROJECT_CONTEXT.md](docs/PROJECT_CONTEXT.md)      | Actual implementation, verification, limitations and handoff       |
| [DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md)          | Visual tokens, layout, component and interaction standards         |
| [DECISIONS.md](docs/DECISIONS.md)                  | Accepted choices, proposals, rationale and decision history        |
| [ROADMAP.md](docs/ROADMAP.md)                      | Phase scope, deliverables and acceptance criteria                  |
| [PHASE8.md](docs/PHASE8.md)                        | Appointment resources, VAPID/worker setup and push delivery limits |
| [PHASE7.md](docs/PHASE7.md)                        | Local backend setup, sync protocol, recovery and PWA test commands |
| [AUDIT_REPORT.md](docs/AUDIT_REPORT.md)            | Independent final audit, evidence, severity and remediation        |
| [RELEASE_READINESS.md](docs/RELEASE_READINESS.md)  | Current release gates, conditions and prioritized next actions     |

This README owns public orientation, setup and the document map. Other documents
own detailed state, design and decisions; link to them instead of duplicating them.

## Working with coding agents

Open the repository root and follow AGENTS.md. Codex discovers instructions using
its [documented discovery rules](https://learn.chatgpt.com/docs/agent-configuration/agents-md).
CLAUDE.md imports the same rules with `@AGENTS.md`, using Claude Code's
[documented import syntax](https://code.claude.com/docs/en/memory#import-additional-files).
There is no reverse import or cycle. Check that your tool loaded the root rules;
otherwise read them manually. Linked documents require explicit reading. Runtime
instruction loading across different installed agents has not been tested here.

## Phase 7 and release

Keep feature completion separate from release approval. Complete pending external
verification and owner release decisions before claiming a fully verified public release.
The owner approved accounts, MySQL synchronization and PWA installation under
DEC-028/029. External integrations and expanded history remain separately scoped.

## Publication and license

The owner authorized a clean private GitHub source candidate and selected MIT through
delegated license choice on 2026-11-06. Orbit-owned source is covered by [LICENSE](LICENSE);
third-party materials retain their own licenses. Public visibility, hosting and
deployment remain separate actions. The app has no telemetry, remote fonts or external
runtime tracking dependencies. Optional accounts use the configured backend and SMTP.
Production builds include dependency notices in `dist/licenses/dependencies.txt`
and original font/Workbox notices copied from `public/licenses/`. Keep those
third-party notices when distributing the app; they do not license Orbit itself.
Use synthetic fixtures and keep personal records,
real backups and credentials out of Git.

See [third-party materials and redistribution checks](THIRD_PARTY_NOTICES.md) before
distributing source, server dependencies, native tools or container images.
