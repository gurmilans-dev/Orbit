# Source publication

Prepared with owner authorization on **2026-11-06**. Canonical repository:
[gurmilans-dev/Orbit](https://github.com/gurmilans-dev/Orbit).
The private candidate starts from a new repository with one initial source commit.
It does not import the development repository's Git history, environments, runtime
data, personal backups, generated builds or ignored test artifacts.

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

The pinned MySQL 8.4.13 runtime removes unused MySQL Shell and its vulnerable Python
environment. Mailpit 1.33.0 is pinned by digest. Complete current amd64 scans show
zero critical and five high MySQL matches, all specifically reviewed Oracle FIPS
false positives, with no unreviewed high/critical match. Mailpit has zero high/critical.
Exact-version exceptions expire 2027-02-04. See [container evidence](CONTAINER_AUDIT.md)
for raw counts, vendor references and reproduction; medium findings remain visible.

Current `pnpm audit --prod --json` reports zero advisories. The full audit reports
two moderate and one low build-only advisory through current Workbox/deepmerge.
The application does not use those paths to process untrusted domain imports or
patterns. Controlled builds, lockfile policy and preserved notices remain required;
no arbitrary major override or blanket advisory exclusion is used. Dependabot tracks
security advisories. Routine version PRs are paused for the initial publication
(`open-pull-requests-limit: 0`); enabling them later must preserve MySQL 8.4 rather
than automatically selecting a new major. This is an explicit bounded residual risk, not an
advisory-free claim.

The security workflow scans candidate files and all candidate commits with Gitleaks,
then complete image inventories with a fresh Grype database. It fails for new
high/critical/unknown matches, stale databases or expired exceptions. Tools and
actions are version-pinned; downloaded scanner archives are checksum-verified.

## Verification and exact-commit status

Local tests use synthetic data and disposable MySQL/Mailpit services, never the
existing personal database or environment. Commands and final local results are
recorded below before the initial commit. The previous audit's 411 reconciled
browser cases are historical evidence, not a new full browser run.

The authoritative hosted result for the exact main commit is the
[Actions dashboard](https://github.com/gurmilans-dev/Orbit/actions). Require both
**Quality checks** (quality, three browser engines and backend) and
**Source and container security** to pass. Local results do not substitute for
GitHub-hosted execution; do not infer a green run from the presence of workflow files.

Local evidence on the final application sources, 2026-11-06:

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

1. Review the source tree, MIT license, upstream notices and clean commit metadata.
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
