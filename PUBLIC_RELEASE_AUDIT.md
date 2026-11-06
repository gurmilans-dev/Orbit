# Public release audit — Orbit

Historical 2026-10-26 evidence. The owner-authorized 2026-11-06 preparation and its
current source-publication status are in [publication](docs/PUBLICATION.md). Older
unresolved labels below record their original snapshots, not later remediation.

Date: **2026-10-26**. Baseline: `a9d19ddca7eedb32517f6f87796f2b7339858231`.
Scope: local repository, accessible Git objects, declared dependencies, local test
services and production frontend output. Publication remains unauthorized.

## A. Executive Summary

**RED — DO NOT PUBLISH as a security-cleared release.** The application builds and
the tested account/sync flows work, but MySQL's declared container image still has
unresolved high/critical package matches. License selection, redistribution rights,
Git identity disclosure and a monitored security contact also need owner decisions.
This is not evidence of a compromised account or a demonstrated remote Orbit exploit.

Concrete changes include a vulnerable build dependency patch, production
configuration validation, mandatory SMTP TLS, smaller authentication/notification
request limits, browser security headers, a CSP-compatible theme bootstrap, updated
and digest-pinned Mailpit, safer ignore rules and public-facing documentation.
No domain schema, data migration, account, credential, design or business workflow
was replaced. No Orbit commit, push, history rewrite or deployment was performed.

Gitleaks found no secrets in the seven commits, candidate source files, all 1,063
Git blobs or tested build output. Current private environment values were also
compared internally without printing them. The real `.env` remained unchanged.
An empty scanner result is evidence with limits, not a security guarantee.

Finding totals across sections C, D and E: **20 aggregate findings: 0 CRITICAL,
2 HIGH, 4 MEDIUM, 10 LOW, 4 INFO**. Container CVEs are separately enumerated in
[the container inventory](docs/CONTAINER_AUDIT.md), not counted as 83 independent
application defects. One HIGH concerns the updated Mailpit distribution; the other
remains open for MySQL. Two MEDIUM application risks remain open.

Confidence is high for repository inventory, accessible-object coverage and the
executed checks; moderate for application attack-surface review. This is not a
formal penetration test, legal opinion or full WCAG assessment. Hosted CI,
production infrastructure, real phone delivery and manual assistive technology
remain outside the locally verified scope.

## B. Repository Inventory

The working tree was clean initially: **343 tracked files**, 344 owned files
including the ignored local environment, seven commits, one local `main` branch,
no tags, remotes, remote branches, stash or shallow-history boundary. There is no
submodule, LFS setup, separate package manifest or application Dockerfile.
The package is private; this audit did not enable npm publication.

| Area                             | Architecture and coverage                                                                                                                                                                                                                                             |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Root/hidden configuration        | Package/lock/workspace files, engines, Vite/TypeScript/ESLint/Prettier, `.env.example`, ignore/attributes, native hooks, CI and instructions inspected. Local `.env` read only for bounded internal comparisons; values omitted.                                      |
| `src/app`, components and styles | React 19, HashRouter, providers, shell, error recovery, device preferences and dialogs. Static/security review and regression coverage; no redesign.                                                                                                                  |
| `src/features`                   | Today, tasks, Inbox, habits, Planner/calendar, goals/projects, rewards, Review, settings, account and PWA flows inventoried. Critical account/backup/link/editor flows manually traced; remaining presentation code covered by static checks and browser regressions. |
| `src/db`                         | Dexie v8, eleven collections, additive upgrades, repositories, atomic outbox, backup v7 and legacy imports reviewed/tested. No actual browser profile or personal dataset opened.                                                                                     |
| `shared`                         | Zod contracts, domain schemas, graph validation, civil dates, instants, appointment URLs/contacts/reminders and field rebasing reviewed.                                                                                                                              |
| `src/sync`                       | Session ownership, durable request bytes, ordered outbox, revisions, tombstones, idempotency, conflict resolution, account replacement and guest copying reviewed/tested.                                                                                             |
| `server`                         | Fastify 5, MySQL transactions/migrations, Argon2id auth, session/CSRF, mail, notification routes/worker, endpoint/DNS checks and safe errors manually reviewed.                                                                                                       |
| Notifications/service worker     | Per-device binding/revocation, generic payloads, deduplication, leases/retries, navigation checks, API cache exclusion and conservative updates reviewed/tested.                                                                                                      |
| Scripts and tests                | Development launcher, migration and icon/key tools, native repository policy, fixture isolation, unit/backend/sync/production and three-engine browser/PWA suites inspected.                                                                                          |
| `docs` and assets                | All paths/text included in secret/privacy screening. Eight screenshots visually reviewed; twelve PNGs checked for EXIF/XMP/IPTC. Font/Workbox notices retained; SVG/icon generation traced to repository code.                                                        |
| Git objects                      | Seven commits including reflogs; all **1,564 objects: 1,063 blobs, 494 trees, 7 commits** inventoried. `git fsck` found 822 unreachable objects; all blobs, including unreachable ones, were scanned. No object was deleted.                                          |
| Generated/ignored areas          | Build output scanned. Internal known-secret comparison covered 628 ignored text files, about 1.16 GB at the scan snapshot. 24,043 binary files were counted but not semantically inspected. No ignored artifacts are part of the publication candidate.               |
| Dependencies/containers          | Locked npm dependencies audited, installed license metadata/lifecycle scripts inspected, action pins verified against upstream, official MySQL/Mailpit images scanned. Detailed container caveats are separate.                                                       |

Architecture: browser → injected guest/account IndexedDB → durable outbox/API →
same-origin Fastify → per-account InnoDB transactions/change feed. SMTP delivers
account links; a separate worker sends generic Web Push via the device's provider.
No remote URL previews, mailbox access, telemetry or external font loading was found.

Explicit omissions: external/unavailable Git refs, other machines and user backups,
database volume contents, production systems, all optional native packages on other
platforms, semantic review of ignored binary traces and exploitability of every
container package. Dependency source was not reviewed line by line. Static import
analysis covered 226 baseline TS/TSX files and found no runtime import cycles;
this is not a proof covering generated or dynamically computed module loading.

## C. Security Findings

Severity describes the scoped risk. Scanner package severity and confirmed
application exploitability are distinguished; no exploit against real data was run.

| ID      | Severity | Area/File                                              | Descrizione                                                                                                                                                                                                 | Stato                      | Remediation                                                                                                                                                                                                                                                                                                                                                             |
| ------- | -------- | ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| SEC-001 | LOW      | `pnpm-lock.yaml`                                       | Confirmed advisory GHSA-m5mm-p8h7-m29v in indirect `serialize-javascript` 7.1.2, through Workbox/Terser. Build-time component; the app does not serialize attacker-controlled functions to HTML.            | FIXED                      | Updated only this transitive package to 7.1.4 within the existing semver range. Final npm audit has zero advisories.                                                                                                                                                                                                                                                    |
| SEC-002 | MEDIUM   | `server/config.ts`                                     | Production previously accepted an empty database password; malformed app origins could pass URL parsing and break origin/link handling.                                                                     | FIXED                      | Reject empty/whitespace and documented development passwords in production; require canonical HTTP(S) origin, HTTPS in production, and valid ports. Regression tests cover boundaries.                                                                                                                                                                                  |
| SEC-003 | MEDIUM   | `server/mail.ts`                                       | Production SMTP could fall back to plaintext if a relay did not support STARTTLS, exposing account links or authentication on that transport.                                                               | FIXED                      | Require TLS in production, retaining implicit TLS and local plaintext development. A synthetic SMTP server proves rejection before AUTH or token delivery.                                                                                                                                                                                                              |
| SEC-004 | LOW      | `server/app.ts`                                        | Auth/notification JSON inherited the 64 MiB bulk-sync allowance, unnecessarily increasing unauthenticated parsing exposure. No exhaustion attack was performed.                                             | FIXED                      | Set these routes to 16 KiB; preserve bulk sync compatibility. Oversized requests return a generic 413. Broader resource quotas remain SEC-007.                                                                                                                                                                                                                          |
| SEC-005 | LOW      | Server responses, HTML/bootstrap                       | Browser hardening was absent for static content. Adding CSP initially blocked the existing inline theme initialization.                                                                                     | FIXED                      | Added CSP/frame denial/no-referrer/nosniff; extracted local theme bootstrap and enabled Zod jitless before browser/worker schemas. Final production browser checks pass all six engine/viewport cases without CSP violations. Existing inline positioning styles remain allowed; executable inline scripts/eval do not.                                                 |
| SEC-006 | MEDIUM   | `server/auth.ts`, `server/tests/account-email.test.ts` | Confirmed recovery account enumeration during SMTP failure: registered addresses receive 503, absent addresses 200. Healthy delivery also has a plausible timing side channel.                              | FIXED (2026-10-27)         | Follow-up DEC-042: uniform 202 after durable enqueue with no account lookup or SMTP in the request. Bounded shared queue/cooldown, leases, private retries and redacted diagnostics; signed-in resend feedback retained. Synthetic known/unknown/outage/restart tests cover the repaired path.                                                                          |
| SEC-007 | MEDIUM   | `server/sync.ts`, shared graph                         | Plausible resource exhaustion: 64 MiB sync bodies, up to 100,000 mutations and whole-account validation/load without account quotas; IP limits alone do not establish a safe resource budget.               | FIXED (scoped, 2026-10-27) | Follow-up DEC-042: pre-body account/IP/admission limits, bounded sync bodies/groups/imports, locked live-data/identity/history/conflict budgets, sessions/push-device bounds and complete rollback. Tested 5,001-record imports/replacements and offline quota recovery. Hosting capacity and SQL notification-log retention remain separate limits; see configuration. |
| SEC-008 | HIGH     | `compose.yaml` / MySQL image                           | Official current `mysql:8.4` on linux/amd64 still reports 83 advisory IDs: 6 scanner-critical, 39 high, 31 medium, 6 low, 1 unspecified. This is package evidence; Orbit exploitability remains unverified. | NEEDS_MANUAL_ACTION        | Triage entry points and vendor severity, choose/rebuild a patched compatible image, pin its digest and rerun isolated migration/auth/sync tests before replacing any volume-backed instance. A fresh pull alone did not clear findings.                                                                                                                                 |
| SEC-009 | HIGH     | `compose.yaml` / Mailpit                               | Old v1.30 image had 35 high/critical scanner IDs.                                                                                                                                                           | FIXED                      | Updated declared image to v1.32.0 with immutable multi-platform digest. Isolated SMTP/API/account compatibility passed. Remaining high match is SEC-013; lower/unclassified matches are SEC-014. The existing local inbox was deliberately not replaced.                                                                                                                |
| SEC-010 | LOW      | `.gitignore`                                           | Private key/container certificate bundles, local database files and dump directories lacked explicit ignore protection. No such sensitive tracked file was found.                                           | FIXED                      | Added targeted patterns; retained SQL migrations, lockfile and required notices. Ignore rules do not sanitize history.                                                                                                                                                                                                                                                  |
| SEC-011 | INFO     | Git metadata                                           | One real author/committer identity remains in the seven commits. Publishing would disclose that metadata; authorization is not established by the technical scan.                                           | NEEDS_MANUAL_ACTION        | Owner must approve disclosure or authorize a separate history-cleanup plan. No identity or history changed; values omitted here.                                                                                                                                                                                                                                        |
| SEC-012 | LOW      | `SECURITY.md` / GitHub setup                           | Security policy was missing; a monitored private disclosure channel is still not configured/verified.                                                                                                       | NEEDS_MANUAL_ACTION        | Policy added. Owner must select a private contact or enable GitHub private reporting when eligible and verify notifications. No contact/SLA was invented.                                                                                                                                                                                                               |
| SEC-013 | INFO     | Mailpit / CVE-2023-42821                               | Scout reports all versions vulnerable, conflicting with the upstream affected range. The installed 2026 commit includes the 2023 patch.                                                                     | FALSE_POSITIVE             | Verified upstream Go advisory and Git ancestry; documented this specific match without global suppression.                                                                                                                                                                                                                                                              |
| SEC-014 | LOW      | Updated Mailpit packages                               | Final all-severity scan still reports two unspecified-severity IDs (`musl` and Go crypto); exploitability and vendor classifications were not established.                                                  | NOT_VERIFIED               | See per-package versions/fixes in the container inventory; triage/update before claiming an entirely cleared image. No unsupported severity upgrade or zero-vulnerability claim.                                                                                                                                                                                        |

Security controls inspected positively: parameterized SQL with dynamic database
names constrained in fixtures/config; authenticated account ownership on every
domain API; expected-account checks; locked, revision-checked transactions;
Argon2id hashing; revocable sessions and hashed, single-use email verification/recovery
codes with expiry; HttpOnly/Secure production cookies; Origin/JSON/session-CSRF defenses;
rate limits; generic API errors; no permissive CORS/admin endpoint; React text
rendering without raw HTML/eval; validated HTTP(S) resource URLs without credentials;
encoded mailto; public-address-only push endpoints with checked DNS lookup and no
redirect following. These observations do not prove absence of all attack paths.

SEC-006 is assessed against [OWASP recovery guidance](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html):
anonymous responses should avoid disclosing account existence through message or timing.
The SMTP-outage difference was reproduced in the 2026-10-26 baseline. The
2026-10-27 owner-approved follow-up replaces it with uniform durable enqueue;
[configuration](docs/CONFIGURATION.md#private-password-recovery) records policy and
[project context](docs/PROJECT_CONTEXT.md#account-hardening-verification-2026-10-27) records current verification.
The original audit date and remaining publication verdict are unchanged.

## D. Code Quality Findings

| ID    | Severity | Finding                                                                                                                                                             | Status/action                                                                                                                                                                           |
| ----- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Q-001 | LOW      | Project memory still described committed work as uncommitted. Several screenshots predate the current compact UI.                                                   | FIXED: current handoff identifies baseline commit and historical entries; README labels illustrative screenshots accurately.                                                            |
| Q-002 | LOW      | Existing PWA plugin emits the `inlineDynamicImports` deprecation warning. Building with the owner's production `.env` also emits Vite's NODE_ENV warning.           | OPEN: builds succeed; no warning suppression or private environment edit. The isolated no-env build avoids the latter warning. Follow compatible upstream plugin configuration updates. |
| Q-003 | LOW      | Earlier product audit records large-list interaction cost, a skipped historical civil-day label edge case, plural copy and Git-context-dependent Tailwind scanning. | NOT_VERIFIED in this audit: historical evidence remains linked in `docs/AUDIT_REPORT.md`; no claim of fresh reproduction or broad fix. Reproducibility here uses Git-backed checkouts.  |

Strict static checks, tests and import analysis found no new type/lint failure or
runtime import cycle. Larger account/sync components merit targeted maintenance,
but size alone did not justify a refactor. No feature was removed to pass checks.
Test orchestration initially overlapped builds serving the same `dist`; that caused
a missing worker MIME failure. Stable-output reruns are recorded separately below.
The first new CSP smoke also caught the inline-bootstrap incompatibility; it was
corrected rather than allowing arbitrary inline JavaScript.

## E. Dependencies & Licensing

| ID      | Severity | Finding                                                                                                                                                               | Status/action                                                                                                                               |
| ------- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| LIC-001 | INFO     | No project LICENSE or approved licensing conditions. `private: true` prevents accidental npm publication but grants no open-source license.                           | NEEDS_MANUAL_ACTION: owner selects conditions and confirms the copyright holder; no license added.                                          |
| LIC-002 | INFO     | Repository provenance is visible for logo/icons/screenshots, but legal ownership, trademark clearance and redistribution permission cannot be established from code.  | NEEDS_MANUAL_ACTION: owner confirms rights and applicable third-party obligations. Notices retained and distribution boundaries documented. |
| LIC-003 | LOW      | Transitive `glob` 11.1.0 carries a maintainer deprecation/support warning through build tooling, despite the final advisory audit reporting zero npm vulnerabilities. | OPEN: use a supported compatible upstream Workbox/toolchain update. No forced major override or unsupported exploitation claim.             |

`pnpm audit --json` initially reported one LOW issue; the final run reports zero
critical/high/moderate/low/info advisories across the reported 760 dependency total.
Only `serialize-javascript` changed (7.1.2 → 7.1.4); no new direct dependency or major
upgrade. See [the maintainer advisory](https://github.com/yahoo/serialize-javascript/security/advisories/GHSA-m5mm-p8h7-m29v)
and [patched release](https://github.com/yahoo/serialize-javascript/releases/tag/v7.1.4).

The lockfile has integrity resolutions, no Git/file/link/private package sources,
and installs with strict peer checks. Only argon2's native install and esbuild's
postinstall are allowed/executed in the installed dependency set. The narrow existing
minimum-release-age exception for one pinned Fastify static version was retained;
it is not a global policy bypass. Dependency source trust is not proven by checksums.
Node 24.17.0 meets the declared range; Node 24 remains an [official LTS line](https://nodejs.org/en/about/previous-releases).

Installed Windows license inventory: 604 grouped entries; MIT 508, Apache-2.0 30,
ISC 24, BSD-2-Clause 11, BSD-3-Clause 9, BlueOak-1.0.0 8, MPL-2.0 5, MIT-0 3,
OFL-1.1 2, plus one each CC-BY-4.0, CC0-1.0, MIT-or-CC0 and combined
Apache-2.0/LGPL-3.0-or-later. No unknown license was reported in that installed set.
Optional packages on other platforms and image licensing are not thereby cleared.
MPL server dependency `web-push`, native Sharp/libvips and caniuse data need the
distribution-specific reviews described in [third-party notices](THIRD_PARTY_NOTICES.md).
No incompatible project license can be ruled in/out before LIC-001 is decided.

Container CVEs, component versions, scanner fixed versions and triage limits are
listed individually in [CONTAINER_AUDIT.md](docs/CONTAINER_AUDIT.md). Scout findings
are separate from npm audit. No existing database volume was replaced or purged and no production service was restarted. Tests used isolated `orbit_test_*` databases.

## F. Git & History Findings

Final screening initially flagged an ordinary English lifecycle phrase in this
report as a generic API-key pattern. Manual inspection confirmed it was prose;
the sentence was clarified and rescanned without exclusions. The privacy heuristic
also matched package/version PURLs, a deliberately synthetic URL-userinfo fixture
and an upstream maintainer contact. These are not owner records or live credentials.

- Current candidate: no detected real credentials, personal records, database dumps,
  dependency directories or generated sensitive artifacts tracked. `.env.example`
  contains explicitly synthetic local development values and empty private fields.
- History: seven commits/all refs/reflogs checked; 574 unique reachable blobs and
  all 1,063 stored blobs scanned, including unreachable content. No secret match.
  `git fsck --full --unreachable --no-reflogs` succeeds; unreachable objects were
  retained. No historical credential revocation requirement was established.
- Known current private MySQL/SMTP/VAPID values were compared internally against
  public files, historical/all blobs and generated text, including encoded forms.
  No match; values never included in this report. This cannot identify an unknown,
  low-entropy or no-longer-available credential with certainty.
- Personal Git identity remains an explicit disclosure decision (SEC-011). Third-party
  attribution/deprecation contacts are legitimate upstream metadata, not owner PII;
  they were not stripped. No owner-specific local path or private tailnet address
  was detected in candidate source/history by the bounded checks.
- The largest tracked source artifact is the roughly 252 KB lockfile. Screenshots
  are intentional documentation assets, not disposable build output. All twelve
  PNGs lacked EXIF/XMP/IPTC; eight screenshots showed synthetic or empty UI.
- No rewrite is authorized. If future scanning finds a real credential: first revoke
  it, assess exposure, then review a dedicated cleanup mapping/backup and coordinate
  an explicitly authorized history rewrite. `.gitignore` alone does not fix history.

## G. Changes Applied

| File                                  | Reason                                                                                               |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `.env.example`                        | Document canonical origins and production SMTP TLS without credentials.                              |
| `.github/PULL_REQUEST_TEMPLATE.md`    | Add scoped verification and private-data review prompts.                                             |
| `.github/workflows/ci.yml`            | Add high-severity npm advisory gate and per-engine production CSP regression.                        |
| `.gitignore`                          | Exclude private key bundles, local database files and dump/secrets directories.                      |
| `PUBLIC_RELEASE_AUDIT.md`             | Record A–K findings, actual evidence, limits and release verdict.                                    |
| `README.md`                           | Link current audit/security/configuration/notices and new test command; qualify older screenshots.   |
| `SECURITY.md`                         | Document private reporting and operating boundaries without inventing a contact.                     |
| `THIRD_PARTY_NOTICES.md`              | Document material provenance, original notices and redistribution review.                            |
| `compose.yaml`                        | Upgrade/test Mailpit v1.32.0 and pin its multi-platform digest; preserve MySQL/volume configuration. |
| `docs/CONFIGURATION.md`               | Document every server, Compose and test environment variable safely.                                 |
| `docs/CONTAINER_AUDIT.md`             | List all final image advisory IDs, components, versions, fixes and triage limits.                    |
| `docs/DECISIONS.md`                   | Record DEC-041 hardening and publication evidence boundaries.                                        |
| `docs/PHASE7.md`                      | Explain stricter origin/password/port and production SMTP configuration.                             |
| `docs/PROJECT_CONTEXT.md`             | Separate current committed baseline, local audit changes and historical snapshots.                   |
| `docs/RELEASE_READINESS.md`           | Record current RED public-release gate and unresolved decisions.                                     |
| `docs/ROADMAP.md`                     | Record audit scope without inventing a product phase or release approval.                            |
| `index.html`                          | Load the same pre-paint theme bootstrap from a same-origin asset.                                    |
| `package.json`                        | Add the production browser test shortcut; dependency declarations unchanged.                         |
| `playwright.production.config.ts`     | Run six actual-production CSP browser cases in three engines.                                        |
| `pnpm-lock.yaml`                      | Patch only transitive serialize-javascript 7.1.2 to 7.1.4.                                           |
| `public/theme-init.js`                | Preserve theme initialization without executable inline script.                                      |
| `server/app.ts`                       | Add small-route body limits and production browser security headers/CSP.                             |
| `server/config.ts`                    | Reject unsafe production settings and invalid ports; handle malformed URLs as validation errors.     |
| `server/mail.ts`                      | Require TLS for production SMTP delivery.                                                            |
| `server/tests/config.test.ts`         | Test accepted settings and password/origin/port/error boundaries.                                    |
| `server/tests/mail-transport.test.ts` | Prove plaintext relay rejection before AUTH/account-token delivery.                                  |
| `service-worker/sw.ts`                | Initialize CSP-compatible Zod runtime before worker schemas.                                         |
| `src/lib/zod-runtime.ts`              | Use supported jitless browser/worker validation and avoid optional eval probing.                     |
| `src/main.tsx`                        | Initialize validation runtime before application schemas.                                            |
| `tests/production/browser-server.ts`  | Serve actual production headers/assets using isolated MySQL fixtures.                                |
| `tests/production/browser.spec.ts`    | Verify routes, saved theme, invalid/valid form input and persistence without CSP/runtime errors.     |
| `tests/production/static.test.ts`     | Check response headers, external bootstrap MIME, body limits and bulk-sync compatibility.            |
| `tests/setup.ts`                      | Run browser unit/sync tests with the same jitless validation configuration.                          |

Ignored evidence/scripts/tools are under `test-results/public-release-audit/`, including
redacted scanner JSON, package/license inventories, test logs and an isolated source
copy. Gitleaks 8.30.1 came from its official release; its SHA-256 matched the official
asset digest before execution. A fake-token probe verified redaction. No global tool
installation, remote script, real email/push send, secret rotation or personal-data
cleanup occurred. The one temporary audit Mailpit container was stopped/removed;
existing containers, local `.env`, real data and Git index/history were preserved.

## H. Verification Results

Results apply to the stated local snapshots. Broad regression reconciliation and
final affected-runtime checks are distinguished; there is no claim of one green
399-case run on the last bundle. Ignored sanitized logs are under
`test-results/public-release-audit/`.

| Command/check                                                                                                  | Result  | Evidence/limits                                                                                                                                                                                                                            |
| -------------------------------------------------------------------------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Git inventory/all-object enumeration and `git fsck`                                                            | PASS    | Seven commits, all refs/reflogs and 1,063 stored blobs; 822 unreachable objects retained, no corruption.                                                                                                                                   |
| Gitleaks 8.30.1 Git/current/all-objects/build with `--redact=100`                                              | PASS    | Zero findings in executed scans; fake-token probe verified redaction. Final candidate/build rescanned after report finalization.                                                                                                           |
| Internal private-environment comparisons                                                                       | PASS    | No tested public/history/generated match; actual `.env` hash unchanged. No values printed.                                                                                                                                                 |
| `pnpm audit --json` before patch                                                                               | FAIL    | One LOW serialize-javascript advisory.                                                                                                                                                                                                     |
| `pnpm audit --json` after patch                                                                                | PASS    | Zero npm advisories; no new dependency/major upgrade.                                                                                                                                                                                      |
| `pnpm licenses list --json`                                                                                    | PASS    | 604 installed Windows metadata entries. Rights/license compatibility remain owner decisions.                                                                                                                                               |
| `pnpm quality:check` on final runtime code                                                                     | PASS    | Repository/format/lint, 6 tooling cases, 212 unit/component/DB cases using jitless browser validation, strict app/server/worker types, production build and build audit.                                                                   |
| `pnpm test:server`                                                                                             | PASS    | 25/25, including config validation and plaintext-SMTP rejection; synthetic isolated fixtures.                                                                                                                                              |
| `pnpm test:sync` with final browser test setup                                                                 | PASS    | 8 outbox + 10 two-device cases, all collections, conflicts, in-flight edits, retries and tombstones.                                                                                                                                       |
| Initial `pnpm test:production` during overlapping builds                                                       | FAIL    | Temporary missing worker returned HTML MIME. Orchestration error retained; not a claimed pass.                                                                                                                                             |
| Stable final `pnpm exec tsx --test tests/production/*.test.ts`                                                 | PASS    | 1/1 same-origin static/cache/cookies/header/bootstrap/body-limit case.                                                                                                                                                                     |
| Initial production CSP smoke fixtures                                                                          | FAIL    | Caught inline bootstrap, then Zod optional eval probing. Both compatibility problems corrected; unsafe-eval was not allowed.                                                                                                               |
| `pnpm exec playwright test --config playwright.production.config.ts`                                           | PASS    | 6/6: actual production headers, nine destinations, 375/1440px, saved dark theme, invalid/valid task submission and persistence; zero policy violations/page errors in three engines.                                                       |
| `pnpm exec playwright test --workers=4`                                                                        | FAIL    | 398/399 passed in 27.1 minutes; sole Chromium direction-layout failure was unsupported worker MIME during build overlap.                                                                                                                   |
| Focused foundation/direction rerun with `--grep 'responsive themes\|1024px' --workers=3`                       | PASS    | 18/18 in three engines, including the failed case. Combined broad-snapshot evidence covers 399 distinct cases; not a single green final full run. Final jitless/CSP changes separately passed the unit, production-browser and PWA checks. |
| `node scripts/pwa-fixtures.mjs` + `pnpm exec playwright test --config playwright.pwa.config.ts`                | PASS    | Final assets: 22 passed, 2 capability skips for worker evaluation in Firefox/WebKit. Chrome simulated-worker and unit handling pass. Cold offline, account isolation and two-version updates pass; no real push service was used.          |
| Isolated Git-backed source copy: `pnpm install --frozen-lockfile --strict-peer-dependencies` then `pnpm build` | PASS    | No root `.env` or node_modules copied; shared pnpm store reused. All 27 built files are byte-identical to the final root build. Both precache 28 entries.                                                                                  |
| Isolated Mailpit v1.32.0 SMTP/API/account compatibility                                                        | PASS    | Registration, verification, verified login, recovery/reset and upstream patch ancestry; temporary container removed.                                                                                                                       |
| Docker Scout local/current registry, final all-severity linux/amd64 scans                                      | FAIL    | MySQL 83 advisory IDs/84 package matches unresolved. Mailpit 3 IDs: one specific high false positive, two unclassified matches. See companion inventory. CLI success does not mean a clean image.                                          |
| Official action SHA lookup/workflow inspection                                                                 | PASS    | All three immutable SHAs resolve to official Node 24 action sources; read-only permissions, no persisted credentials, PR-target, deploy or artifacts. Hosted execution NOT RUN.                                                            |
| Production deployment/HTTPS, real inbox/push, physical phone and manual assistive technology                   | NOT RUN | Outside local fixture scope/authorization. No personal browser profile or real recipient accessed.                                                                                                                                         |

Do not rebuild a directory being served by active tests. Final browser checks used
completed stable output. CI now enforces high/critical npm advisories and production
CSP checks, but not an image vulnerability gate. Docker Scout emitted Windows
temporary-file cleanup warnings while producing reports; its existing installation
was not silently upgraded. Real SMTP TLS/HTTPS delivery and actual OS push remain
unverified, rather than inferred from fixture success.

## I. Remaining Risks

Unresolved MySQL image matches are the leading technical blocker. An update must
be verified against the same architecture, entry points and data/migration behavior;
do not substitute a new MySQL major or destroy an existing volume to clear a scanner.
The 2026-10-27 DEC-042 follow-up closes the scoped recovery-disclosure and
application-budget findings with local verification. Host capacity, edge controls,
notification SQL-log retention and real-provider delivery remain deployment limits.
Mailpit has lower/unclassified package matches pending triage despite the high-match
false positive and the tested upgrade.

Legal/publication decisions are separate: project license, rights, Git identity and
a monitored private security channel. Metadata checks do not prove GDPR compliance.
Account content and JSON backups are not encrypted by Orbit; cached work intentionally
survives sign-out. SMTP receives account addresses and links; push providers receive
encrypted generic payloads and delivery metadata. There is no verified hosted account
deletion/retention policy. Before operating a service for others, define retention,
erasure, backups, processor/provider terms and secure hosting; do not promise compliance
from this repository audit.

No real-provider inbox delivery, OS push acceptance/display, smartphone keyboard, hosted Linux
CI or manual assistive technology was checked. Historical product-audit limitations
remain; successful build/tests do not establish unlimited-data performance or perfect
date labeling across every historical timezone transition.

## J. Manual Actions Required

1. Resolve **SEC-008** using vendor advisories and an explicitly tested patched MySQL
   image/digest. Record any demonstrably inapplicable CVE individually with evidence;
   do not suppress all base-image results. Rerun migrations/auth/sync on a new test DB
   and review the existing data/backup plan before replacing the running service.
2. Choose the project license/copyright conditions and confirm rights for code, logo,
   images, fonts, dependencies and any future distribution package. Keep original notices.
3. Approve public Git author/committer metadata, or separately authorize a reviewed
   history sanitation. No detected credential currently requires rotation; rotate any
   subsequently discovered real exposure before cleanup.
4. Establish and test a monitored private vulnerability-reporting route. When authorized,
   configure GitHub private reporting/secret scanning and run the pinned hosted workflow
   in a private repository before treating it as verified CI.
5. Apply migration 003 and restart the API to activate the tested recovery queue and
   account budgets (DEC-042). Review configured defaults against existing account size
   and hosting capacity; do not prune idempotency/deletion history to reclaim quota.
   Complete real-provider and deployment-specific capacity checks separately.
6. Triage remaining Mailpit package notices and the deprecated glob/toolchain warning.
   When replacing the old local inbox with the pinned version, preserve any wanted
   messages first; the audit did not restart it or touch the MySQL volume.
7. Complete deployment/HTTPS/SMTP, real-phone/PWA/push and accessibility checks before
   advertising a production-ready hosted product. Keep these distinct from source review.
8. Review final staged source, notices and fresh redacted scans. Obtain explicit release
   approval before any commit/push/publication/deployment action outside this audit.

## K. Final Publication Verdict

**RED — DO NOT PUBLISH.** The current default MySQL container has unresolved
high/critical scanner matches requiring vendor/entry-point triage and remediation.
No confirmed secret leak or cross-account data exposure was found, but that does not
clear the supply-chain blocker or substitute for licensing/disclosure decisions.

To reach GREEN, close the technical blocker with tested evidence, satisfy the owner
license/rights/identity/reporting decisions, reconcile every applicable final test
and explicitly resolve or scope remaining application risks. This report records
the decision; it does not authorize publication.

### Release gate checklist

| Gate                                                     | Status       | Reason                                                                                                                                                                                                                      |
| -------------------------------------------------------- | ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| No real credentials in publishable files                 | PASS         | Redacted scanner and bounded actual-value comparisons found none; final candidate/build rescan completed at handoff.                                                                                                        |
| Accessible Git history checked for sensitive information | PASS         | All refs/reflogs and all stored blobs, including unreachable content.                                                                                                                                                       |
| Compromised credentials revoked/rotated                  | PASS         | Not applicable: no compromise established. No rotation performed or falsely claimed.                                                                                                                                        |
| No unauthorized personal data                            | NOT VERIFIED | Synthetic source/screenshots checked; public author/committer disclosure still needs owner approval.                                                                                                                        |
| No confidential business information                     | PASS         | None identified in audited files; no external ownership/confidentiality attestation implied.                                                                                                                                |
| No unresolved critical/high vulnerability                | FAIL         | MySQL package matches unresolved; exploitability not blanket-proven or dismissed.                                                                                                                                           |
| Dependencies and supply chain checked                    | PASS         | npm/lock/install scripts/actions/licenses/images checked; open findings remain explicit.                                                                                                                                    |
| Project license defined                                  | FAIL         | Owner decision pending; no LICENSE added.                                                                                                                                                                                   |
| Redistribution rights verified                           | NOT VERIFIED | Ownership and distribution-specific obligations need confirmation.                                                                                                                                                          |
| `.gitignore` correct                                     | PASS         | Domain fixtures/migrations/notices preserved; private/generated patterns reviewed.                                                                                                                                          |
| Public configuration safe                                | PASS         | Synthetic examples, loopback services, server-only credentials, stronger production validation.                                                                                                                             |
| README updated                                           | PASS         | Setup/current scope/audit/security/configuration/notices documented.                                                                                                                                                        |
| Setup reproducible                                       | PASS         | Frozen strict install/build in a Git-backed no-env copy; every final built file matches root.                                                                                                                               |
| Build verified                                           | PASS         | Strict app/server/worker types, final production build, 28-entry precache and distribution audit.                                                                                                                           |
| Applicable tests verified                                | PASS         | Final engineering/unit/backend/sync/static/production-browser/PWA checks pass; broad regression failure reconciled by 18 passing targeted cases. Explicit capability skips and physical/hosted omissions remain documented. |
| CI/CD configured securely                                | PASS         | Immutable official action pins/read-only/no deployment; hosted execution remains NOT RUN.                                                                                                                                   |
| No sensitive tracked artifact                            | PASS         | Intentional synthetic screenshots/notices only; generated reports/data/env excluded.                                                                                                                                        |
| No open publication blocker                              | FAIL         | Image findings and owner license/rights/disclosure decisions.                                                                                                                                                               |
