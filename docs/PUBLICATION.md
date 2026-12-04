# Source publication

Prepared with owner authorization on **2026-11-06**. Canonical repository:
[gurmilans-dev/Orbit](https://github.com/gurmilans-dev/Orbit).
The private candidate starts from a new repository with one initial source commit.
It does not import the development repository's Git history, environments, runtime
data, personal backups, generated builds or ignored test artifacts.

## Hosted baseline — 2026-12-02

Commit `c142147` passed both hosted workflows after the Planner reflow and
notification fixes. The browser matrix ran 171 E2E cases per engine, 40 passing
PWA cases with two expected simulated-push skips, and six production browser
cases. Backend, unit, source and container checks passed on the same commit.
[Quality checks](https://github.com/gurmilans-dev/Orbit/actions/runs/46972907388) ·
[Source and container security](https://github.com/gurmilans-dev/Orbit/actions/runs/46972907347)

Use the Actions dashboard for later commits. The verification notes below document
earlier snapshots.

The 2026-12-04 remediation candidate addresses the Chromium phone layout failure
at 320px, anonymous registration's dependency on SMTP and Argon2's PHC encoding.
The private branch requires both workflows on its exact commit. Before upgrading
an instance separately, apply migration 004 and verify account email and device
update behavior with the operator's deployment settings.

## Scope and rights

- Orbit-owned work uses [MIT](../LICENSE), chosen through the owner's delegated
  license decision. [Third-party notices](../THIRD_PARTY_NOTICES.md) retain upstream
  font/icon/Workbox/dependency licensing; container binaries are not vendored.
- Commit identity is the authenticated owner's GitHub name and noreply address.
  No personal mailbox, Tailscale hostname or real account dataset is included.
- Source review and code publication do not certify stable v1.0 or a production
  service. No real deployment or existing data-volume upgrade is performed.
- The earlier [comprehensive audit](AUDIT_REPORT.md) remains historical evidence,
  including its limitations and fixes; this document owns the later candidate state.

## Security boundary

**Local remediation verified on 2026-12-02.** The current Orbit-Public worktree
resolves all ten prior npm advisory entries, including the seven in the production
audit on 2026-12-01. Both full and production audits report zero advisories. The
lockfile updates React Router, ESLint and typescript-eslint, with scoped pins for
cross-spawn, glob, minimatch and Terser. Workbox's patched glob override is covered
by builds and browser PWA verification. [DEC-049](DECISIONS.md#dec-049--publication-dependency-remediation)
records why the override is needed and when to remove it.

The pinned MySQL 8.4.13.1 and Mailpit 1.34.1 service images pass the current amd64
Grype gate with targeted package updates. MySQL's five exact FIPS matches remain
visible as reviewed false positives and expire 2027-02-04. See
[container evidence](CONTAINER_AUDIT.md) for all severity counts, vendor evidence
and reproduction. The existing installation retains its own images and data.

The security workflow scans the source tree and reachable Git history with
Gitleaks, then the built service images with Grype. It blocks unreviewed
high/critical/unknown matches, stale databases and expired exceptions. Actions and
tools remain pinned. Scanner archives are checksum-verified. Dependabot tracks
advisories, with routine version PRs paused for the initial publication.

On the earlier commit `43c7648`, security, quality and backend checks passed, and
the browser jobs failed at 1024px with enlarged text. The reflow and notification
follow-up is recorded in [project context](PROJECT_CONTEXT.md#current-development-phase).
Publication requires green results for both workflows on the exact candidate commit.

## Verification and exact-commit status

Local tests use synthetic data and disposable MySQL/Mailpit services. See the latest
[local verification](PROJECT_CONTEXT.md#current-development-phase). The previous
audit's 411 reconciled browser cases are historical evidence.

The authoritative hosted result for the exact main commit is the
[Actions dashboard](https://github.com/gurmilans-dev/Orbit/actions). Require both
**Quality checks** (quality, three browser engines and backend) and
**Source and container security** to pass. Local results do not substitute for
GitHub-hosted execution; do not infer a green run from the presence of workflow files.

Historical local evidence from 2026-11-06:

| Check                           | Result                                                                                                                                                                                           |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Frozen strict-peer installation | Passed in fresh checkout without an environment file.                                                                                                                                            |
| `pnpm quality:check`            | Passed: 213 unit/component/DB and 10 tooling tests; types, lint, format, build, repository/distribution checks.                                                                                  |
| `pnpm test:server`              | 47/47 passed against disposable MySQL 8.4.13 and Mailpit 1.33.0.                                                                                                                                 |
| `pnpm test:sync`                | 8/8 IndexedDB/outbox and 14/14 MySQL/device cases passed.                                                                                                                                        |
| Production API/static test      | 1/1 passed on the fresh build.                                                                                                                                                                   |
| Production browser suite        | 6/6 passed, all three engines at 375/1440px.                                                                                                                                                     |
| Production PWA suite            | 25 passed, two explicit Firefox/WebKit worker-evaluation capability skips; all engines cover cold offline, conservative updates and account isolation. Push transport/display remains simulated. |
| Container gate and regressions  | Passed; complete inventories, five scoped false positives, three positive/negative gate tests.                                                                                                   |
| Candidate privacy               | 375 source files screened; Gitleaks and exact private-environment-value comparison found no matches. Recheck the final commit after recording it.                                                |
| Frontend preservation           | All 27 built files byte-identical to the repaired 2026-11-05 audited application build.                                                                                                          |

Final committed-tree scans are a post-commit read-only check before pushing.
The CI dashboard independently reports the exact hosted result.

The first hosted attempt found a Linux-only fixture error: `node_modules/` does
not ignore a symbolic link named `node_modules`. The fixture now ignores that
exact name and asserts it is absent from the staged files. The production symlink
policy remains enforced. A separate private validation repository retains fixes
and hosted verification; its Git metadata is archived outside the final checkout.
The canonical repository receives a fresh single initial main commit, with no
validation refs, original development history or force-push.

The first hosted Chromium browser job completed with 136 first-attempt passes and
one notification-feedback retry, followed by nine PWA and two production-browser
passes. Its API/device simulation now blocks real service-worker control, matching
the existing mock-only account-limit tests, so native worker fetches cannot bypass
the intended response routes. Production workers remain independently exercised by
the PWA suite. Browser diagnostics are retained as synthetic CI artifacts for seven
days; a successful job is not claimed to imply zero first-attempt failures.
The mock-only notification suite then passed 18/18 local cases (three repetitions,
all engines, EN/IT, no retry). CI records end-to-end traces on the existing first
retry, following [Playwright guidance](https://playwright.dev/docs/best-practices),
and preserves screenshots/error context and reports without recording every
successful heavy layout scan. Assertions, test selection, timeouts and retry count
are unchanged. Local failure tracing and the independent PWA worker suite remain.
The browser job budget is 60 minutes, including setup and PWA/production suites;
the earlier complete Windows WebKit run alone took 47 minutes. This corrects the
old 45-minute workflow budget without extending individual test deadlines or
skipping cases. The final Actions run reports its actual duration.
Hosted jobs explicitly use Ubuntu 24.04, matching the first validation image,
instead of following the announced `ubuntu-latest` migration to Ubuntu 26.

The first Linux WebKit run finished with 127 passes, nine failures and one reminder
retry. The nine failures were exact date-name selectors in calendar/Planner tests:
Linux WebKit formats `en-GB` as `Tuesday 20 October 2026`, while the Windows fixture
expected a comma after the weekday. An official Playwright 1.64.1 Ubuntu 24 container
confirmed the actual Monday/Tuesday/Sunday labels. Selectors now allow that optional
comma and locale whitespace while anchoring every weekday/day/month/year component.
No application date formatting, stored dates or scheduling behavior was changed.
All 27 affected local calendar/Planner cases pass across the three engines without
retry. A minimal hosted locale probe was cancelled after its 10-minute dependency
installation budget; the local Linux container supplied the successful diagnosis.
The final exact-commit Actions run must still pass independently.

## Visibility change

The repository intentionally remains private during validation. To publish after
all exact-commit checks pass:

1. Review the source tree, MIT license, upstream notices and commit metadata.
   Review Actions history, logs and retained diagnostics because the visibility
   change exposes the workflow history and logs. [GitHub visibility guide](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/managing-repository-settings/setting-repository-visibility)
2. Change repository visibility deliberately to public.
3. Enable GitHub private vulnerability reporting, verify **Security → Advisories →
   Report a vulnerability**, and ensure the owner's GitHub security notifications are
   enabled before announcing the repository. Its API returns 404 while this repository
   is private, so no enabled channel is claimed before visibility changes.
4. Enable available secret-scanning/push-protection and protect main with required
   checks appropriate to the account plan. Do not buy or enable paid features implicitly.

The reporting instructions are in [SECURITY.md](../SECURITY.md). Publishing source
does not require exposing MySQL/Mailpit or the development server. `package.json`
remains private to prevent accidental npm package publication.

## Separate stable-release work

Actual SMTP inbox receipt, physical phone install/closed-app push, manual assistive
technology, hosting/process supervision/capacity, production backup recovery and
deployment remain unverified release work. Historical large-open-list performance
and Git/non-Git style-scanning follow-ups are retained in the audit. No v1.0 tag,
public hosted app or uptime guarantee is created by this source-publication task.
