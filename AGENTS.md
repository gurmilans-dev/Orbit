# Working on Orbit

Orbit is a Personal Life OS: a calm, intentional and personal system for organizing
everyday life while progressing toward meaningful goals. Today is its main screen.
Ordinary responsibilities and personal or spiritual rituals belong alongside work.
Activities may stand alone; do not require a project, goal or numerical target.

The agreed direction is a local-first React/TypeScript application with IndexedDB/Dexie.
Owner-approved Phase 7 adds an optional Node/TypeScript/MySQL account backend, offline
synchronization and a PWA (DEC-028/029), preserving account-free use. Inspect the
repository and current verification evidence before making claims.
Owner-approved Phase 8 adds appointment resources/contacts and opt-in device push
reminders (DEC-033); consult docs/PHASE8.md for the worker and delivery limits.

## Start every meaningful task

Read in this order, even if no previous conversation is available:

1. This file, including applicable instructions in the working directory's ancestry.
2. [Project context](docs/PROJECT_CONTEXT.md).
3. The relevant phase in [Roadmap](docs/ROADMAP.md).
4. [Design system](docs/DESIGN_SYSTEM.md) for UI work.
5. Relevant entries in [Decisions](docs/DECISIONS.md).
6. The affected source, configuration and tests, if present.

Check Git status and compare documentation with the actual files and behavior.
Investigate discrepancies using code, verification and Git history. Observed
evidence outranks unsupported status claims; accepted requirements and decisions
remain binding until explicitly changed. Do not assume tools load linked Markdown
automatically: read it explicitly when needed. The README owns the document map
and instruction-loading references. Do not begin a later phase without owner direction.

## Implement with care

- Use maintainable, strictly typed TypeScript; avoid unchecked casts and unjustified
  `any`. Validate external input at boundaries.
- Separate presentation, domain rules and persistence. Start simple; introduce
  abstractions and dependencies only for a concrete need within the agreed stack.
- Handle failures explicitly. Preserve user input and show actionable recovery.
- Follow existing conventions and accessible semantic UI patterns. Keep changes
  focused; avoid unrelated refactoring and invented functionality.
- Follow the design system. New typography, spacing, colors or interaction
  conventions need a justified decision. Proposed conventions are not owner approval;
  record their acceptance or revision before adopting them as permanent standards.

## Protect data and privacy

- Preserve IndexedDB data during schema changes; use explicit, verified migrations.
  Never silently reset, delete or recreate a database to recover from errors.
- Keep calendar dates timezone-safe. Distinguish date-only values from instants;
  inspect the current decision and schema before changing either representation.
- Never commit personal records, real backups, database exports, credentials,
  sensitive environment values or private conversation transcripts. Use synthetic fixtures.
- Do not add telemetry or external transfers of user data without authorization.
  This includes integrations and remotely loaded assets that introduce network calls.

## Verify honestly

Before claiming implementation complete, run relevant tests, type checking, linting
and the production build when applicable. Verify affected UI in a browser when
tooling is available, including keyboard use and responsive behavior. Exercise
persistence and migration failure paths when affected. Use meaningful tests of
behavior and risks; do not write tests that merely mirror implementation.

Use commands that actually exist in the repository. Record commands, outcomes and
coverage limits in the project context. If a check is unavailable or fails, say so;
do not report a pass. Documentation-only work needs link/structure review and
`git diff --check`, not an invented application build.

## Maintain memory and leave a handoff

Include necessary documentation changes in the same development change:

- Update project context for meaningful implementation, verification, constraints,
  blockers and limitations. Keep its handoff short: work done, remaining work,
  first files to inspect and unresolved decisions.
- Update the roadmap only when milestone progress or scope changes.
- Record material product/architecture choices in the decision log with stable IDs;
  preserve accepted history and supersede decisions explicitly.
- Update the design system when a convention is approved or changed, distinguishing
  proposals from implemented behavior.

Do not create noisy status edits for trivial formatting changes. Keep each fact
in its owner document and link to it elsewhere. Do not paste chats or long logs.
When handing work to another agent, state the scope, changed files, checks and
remaining issues. If agents work concurrently, agree on file ownership first;
one integrator reviews the combined change and updates the shared handoff.

## Git and completion

Use focused changes and descriptive English commit messages. Preserve unrelated
work and history. Never force-push. Publishing a repository, pushing changes or
deploying requires explicit authorization. Public visibility does not select an
open-source license; do not add one without authorization.

Follow [CONTRIBUTING.md](CONTRIBUTING.md): install the native hooks after cloning,
run the quality gate and review the staged diff before an authorized commit.
Post-commit checks inspect the recorded result without rewriting it. Preserve
required notices and legitimate tool configuration; never bypass a failed check
by adding a blanket exclusion.

A task is complete only when the scoped work, relevant verification and necessary
documentation updates are complete. Explicitly record unavailable validation and
unresolved work rather than replacing factual status with optimistic summaries.
