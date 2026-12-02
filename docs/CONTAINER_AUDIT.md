# Container dependency audit

## Orbit-Public remediation — 2026-12-02

Grype 0.122.1 scanned both final linux/amd64 images with its verified release binary
and v6 advisory database built 2026-12-02T06:27:14Z. The container gate passed:

| Built image          | Raw critical / high / medium / low / unknown | Blocking matches                          |
| -------------------- | -------------------------------------------- | ----------------------------------------- |
| Orbit MySQL 8.4.13.1 | 0 / 5 / 16 / 0 / 0                           | 0 after five exact Oracle FIPS mismatches |
| Orbit Mailpit 1.34.1 | 0 / 0 / 3 / 0 / 0                            | 0                                         |

- The [MySQL Dockerfile](../docker/mysql/Dockerfile) pins the official 8.4.13.1
  rebuild of the 8.4.13 tag, keeps the MySQL Shell removal and installs Oracle's
  fixed `sqlite-libs-3.34.1-12.el9_9`. The updated base resolved the previously
  blocking curl, Kerberos, util-linux and libxml2 matches. The SQLite update
  resolves the newly reported [ELSA-2026-104830](https://linux.oracle.com/errata/ELSA-2026-104830.html).
- The [Mailpit Dockerfile](../docker/mailpit/Dockerfile) pins the official
  [1.34.1 release](https://github.com/axllent/mailpit/releases/tag/v1.34.1). Its
  Alpine 3.24 package update resolves the image's 13 high and two unknown raw
  matches through OpenSSL 3.5.10-r0 and BusyBox 1.37.0-r32. The 1.33.0 base's
  critical zlib match is absent. The upstream entrypoint and health check remain.
- The [FIPS exception rules](../security/container-exceptions.json) carry forward
  the same advisories, packages, fix ranges and February 4 expiry. Only the exact
  installed OpenSSL RPM version changed. Oracle's ordinary package was verified
  with its RPM changelog. Upstream OpenSSL 3.5.9 includes CVE-2026-84782's fix and
  the prior 3.5 series fixes for ELSA-2026-50075.
  [OpenSSL release notes](https://www.openssl-library.org/news/openssl-3.5-notes/)
- Medium matches remain in the reports. Review the exact OS pins when upstream
  rebuilds include them. Other architectures and upgrades of existing data volumes
  need separate validation.

Reproduce with a checksum-verified Grype and a current advisory database:

```sh
mkdir -p test-results
docker compose build mysql mailpit
grype docker:orbit-mysql:8.4.13.1 --platform linux/amd64 -o json --file test-results/mysql-grype.json
grype docker:orbit-mailpit:1.34.1 --platform linux/amd64 -o json --file test-results/mailpit-grype.json
node scripts/check-container-audit.mjs test-results/mysql-grype.json test-results/mailpit-grype.json
```

The [security workflow](../.github/workflows/security.yml) builds and scans the same
images. Build-only commands leave existing service containers and volumes in place.

## Historical publication candidate — 2026-11-06

Grype 0.121.2 (official Windows binary, upstream SHA-256 verified) scanned complete
linux/amd64 inventories using its valid v6 database built 2026-11-06. No severity
filter or scanner suppression was applied. Raw reports stay in ignored local
test-results; CI repeats the complete scans and prints the gate summary.

| Image                                 | Raw critical/high/medium/low matches | Treatment                                                                                                                                                 |
| ------------------------------------- | ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Official MySQL 8.4.13, before removal | 1 / 13 / 24 / 4                      | Nine high/critical Python matches originate in MySQL Shell; five high RPM matches are FIPS-channel false positives.                                       |
| Orbit MySQL 8.4.13 runtime            | 0 / 5 / 17 / 0                       | MySQL Shell and its Python cache removed; five exact-version false positives reviewed below. Zero unreviewed high/critical matches.                       |
| Mailpit 1.33.0                        | 0 / 0 / 3 / 0                        | Updating 1.32.0 removes the x/net high match. BusyBox CVE-2025-60876 remains medium/unfixed; this synthetic-mail development service stays loopback-only. |

MySQL's base is pinned to official multi-platform index
`sha256:a81d043930e51745522bd5c430961cf8286f0a23f0a9a2a6e0108f7ea71b0902`
(8.4.13, registry revision `c92fbc392511086e6c1500f28a21421413f0bb51`).
The owned [Dockerfile](../docker/mysql/Dockerfile) removes only `mysql-shell` and
its unowned compiled Python cache. Official mysqld, mysql, mysqladmin and entrypoint
remain. [Upstream Dockerfile](https://github.com/docker-library/mysql/blob/c92fbc392511086e6c1500f28a21421413f0bb51/8.4/Dockerfile.oracle)
describes the included optional shell. No running application container or data
volume was upgraded; verification uses a new disposable MySQL instance.

### Exact-version FIPS triage

Oracle's FIPS validation packages carry epoch **10**, while the installed ordinary
OpenSSL RPM has epoch **1**, and GnuTLS has no such FIPS epoch. Comparing these
channels as a single stream incorrectly marks newer, already patched ordinary RPMs.
Both vendor errata and the installed RPM changelogs were inspected:

- [ELSA-2026-50075](https://linux.oracle.com/errata/ELSA-2026-50075.html): the FIPS
  `10:3.5.1-7.0.1.el9_7_fips` patch corresponds to the older ordinary OpenSSL stream;
  installed `1:3.5.8-2.0.1.el9_8` includes later upstream fixes. Two matches.
- [ELSA-2026-500448](https://linux.oracle.com/errata/ELSA-2026-500448.html): installed
  ordinary `1:3.5.8-2.0.1.el9_8` contains the CVE-2026-84782 fix shown in its RPM
  changelog; scanner expects the same patched build with the FIPS epoch/suffix.
  Two matches.
- [ELSA-2026-50346](https://linux.oracle.com/errata/ELSA-2026-50346.html): ordinary
  GnuTLS `3.8.10-9.el9_8` contains the security patches introduced at `3.8.10-4`;
  scanner compares it against FIPS `10:3.8.10-4.el9_8_fips`. One match.

[Exceptions](../security/container-exceptions.json) expire **2027-02-04** and match
exact advisory, RPM name, installed version, namespace and fixed-version range.
[The gate](../scripts/check-container-audit.mjs) retains raw counts, requires a valid
database at most seven days old and blocks new high/critical/unknown findings.
Regression cases reject changed versions/namespaces/ranges, new advisories, expired
exceptions and invalid/stale reports. This is not an image-wide severity waiver.
Medium matches stay visible and are not claimed patched or fully triaged.

## Historical audit — 2026-10-26

Companion evidence for [PUBLIC_RELEASE_AUDIT.md](../PUBLIC_RELEASE_AUDIT.md).
Docker Scout 1.21.0 scanned official registry images for **linux/amd64**, without
severity filtering in the final scans. Counts are scanner rule IDs per image, not
confirmed exploitable Orbit vulnerabilities. Package matches can exceed rule counts.
No supplied exception or blanket suppression was added. Other architectures were
not scanned. Original local MySQL/Mailpit containers and their data were not replaced.

The initial local image scans reported MySQL 54 high/critical IDs (6 critical,
48 high) and Mailpit 35 (5 critical, 30 high). Registry scans and explicit platform
selection differ; use the final image/platform tables below for release decisions.

Mailpit was updated from v1.30 to v1.32.0, pinned to its OCI multi-platform index
`sha256:0790692be935ea4420d085694f7985b1f692ca6a8771ab0e0bd8ba75ac180498`.
A separate local container passed SMTP registration, verification, login, recovery
and reset using synthetic mail; it was removed afterward. The existing local test
inbox remains on its old image until the owner deliberately replaces it.

## Triage and limits

- **CVE-2023-42821: FALSE_POSITIVE for the reported Mailpit dependency.** Scout's
  range is `>=0`, while the [Go project's affected range](https://pkg.go.dev/vuln/GO-2023-2074)
  ends before `v0.0.0-20230922105210-14b16010c2ee`. The installed 2026 commit
  `6c848fa1b723` is 198 commits ahead of that patch, with zero commits behind
  (upstream GitHub comparison). No global suppression was created.
- **Vendor severities differ.** For example Scout marks CVE-2026-114406 critical,
  while the [Oracle advisory](https://linux.oracle.com/cve/CVE-2026-114406.html)
  gives CVSS 6.8 and a Critical vendor impact category. Keep both facts; do not
  treat every scanner label as a demonstrated critical app exploit.
- The [Go HTTP/2 advisory record](https://nvd.nist.gov/vuln/detail/CVE-2026-78663)
  describes affected components; whether an embedded utility or a configured server
  actually reaches the affected function needs image-level analysis.
- All other rows below are **NOT_VERIFIED for Orbit exploitability** and remain
  open dependency matches pending vendor/entry-point triage and patched-image tests.
  Loopback port bindings reduce exposure; they do not patch packages. Do not publish
  the stack as security-cleared or expose the development database/inbox publicly.
- No container OS upgrades, database volume migration, image rebuild, production
  restart or credential rotation was performed. A fresh current MySQL tag still
  has high/critical matches, so merely pulling it is not a verified remediation.

## mysql:8.4

83 scanner IDs; 84 package matches. Severity counts: UNSPECIFIED 1, LOW 6, MEDIUM 31, HIGH 39, CRITICAL 6.

| Advisory            | Reported severity | Component and installed version                                      | Scanner fixed version           | Triage                           |
| ------------------- | ----------------- | -------------------------------------------------------------------- | ------------------------------- | -------------------------------- |
| CVE-2026-111943     | UNSPECIFIED       | stdlib@1.24.6; oraclelinux/ca-certificates@2025.2.80_v9.0.305-91.el9 | 1.26.10                         | NOT_VERIFIED; open package match |
| CVE-2026-27448      | LOW               | pyopenssl@25.3.0                                                     | 26.0.0                          | NOT_VERIFIED; open package match |
| CVE-2026-34073      | LOW               | cryptography@46.0.5                                                  | 46.0.6                          | NOT_VERIFIED; open package match |
| CVE-2026-1703       | LOW               | pip@25.3                                                             | 26.0                            | NOT_VERIFIED; open package match |
| CVE-2026-27139      | LOW               | stdlib@1.24.6                                                        | 1.25.8                          | NOT_VERIFIED; open package match |
| CVE-2026-39824      | LOW               | golang.org/x/sys@0.1.0                                               | 0.44.0                          | NOT_VERIFIED; open package match |
| CVE-2026-44405      | LOW               | paramiko@4.0.0                                                       | not fixed                       | NOT_VERIFIED; open package match |
| CVE-2026-8643       | MEDIUM            | pip@25.3                                                             | 26.1.2                          | NOT_VERIFIED; open package match |
| CVE-2025-58183      | MEDIUM            | stdlib@1.24.6                                                        | 1.24.8                          | NOT_VERIFIED; open package match |
| CVE-2026-3219       | MEDIUM            | pip@25.3                                                             | 26.1                            | NOT_VERIFIED; open package match |
| CVE-2025-47912      | MEDIUM            | stdlib@1.24.6                                                        | 1.24.8                          | NOT_VERIFIED; open package match |
| CVE-2025-58185      | MEDIUM            | stdlib@1.24.6                                                        | 1.24.8                          | NOT_VERIFIED; open package match |
| CVE-2025-58186      | MEDIUM            | stdlib@1.24.6                                                        | 1.24.8                          | NOT_VERIFIED; open package match |
| CVE-2025-58189      | MEDIUM            | stdlib@1.24.6                                                        | 1.24.8                          | NOT_VERIFIED; open package match |
| CVE-2025-61724      | MEDIUM            | stdlib@1.24.6                                                        | 1.24.8                          | NOT_VERIFIED; open package match |
| CVE-2025-61730      | MEDIUM            | stdlib@1.24.6                                                        | 1.24.12                         | NOT_VERIFIED; open package match |
| CVE-2026-39825      | MEDIUM            | stdlib@1.24.6                                                        | 1.25.10                         | NOT_VERIFIED; open package match |
| CVE-2026-42505      | MEDIUM            | stdlib@1.24.6                                                        | 1.25.12                         | NOT_VERIFIED; open package match |
| CVE-2026-42507      | MEDIUM            | stdlib@1.24.6                                                        | 1.25.11                         | NOT_VERIFIED; open package match |
| CVE-2026-6357       | MEDIUM            | pip@25.3                                                             | 26.1                            | NOT_VERIFIED; open package match |
| CVE-2026-32288      | MEDIUM            | stdlib@1.24.6                                                        | 1.25.9                          | NOT_VERIFIED; open package match |
| CVE-2026-61801      | MEDIUM            | github.com/moby/sys@0.1.0#user                                       | 0.4.1                           | NOT_VERIFIED; open package match |
| CVE-2026-13346      | MEDIUM            | pip@25.3                                                             | 26.2.0                          | NOT_VERIFIED; open package match |
| CVE-2026-56860      | MEDIUM            | stdlib@1.24.6                                                        | 1.25.13                         | NOT_VERIFIED; open package match |
| CVE-2026-27142      | MEDIUM            | stdlib@1.24.6                                                        | 1.25.8                          | NOT_VERIFIED; open package match |
| CVE-2026-32289      | MEDIUM            | stdlib@1.24.6                                                        | 1.25.9                          | NOT_VERIFIED; open package match |
| CVE-2026-39823      | MEDIUM            | stdlib@1.24.6                                                        | 1.25.10                         | NOT_VERIFIED; open package match |
| CVE-2026-39826      | MEDIUM            | stdlib@1.24.6                                                        | 1.25.10                         | NOT_VERIFIED; open package match |
| CVE-2026-56858      | MEDIUM            | stdlib@1.24.6                                                        | 1.25.13                         | NOT_VERIFIED; open package match |
| CVE-2026-94448      | MEDIUM            | stdlib@1.24.6                                                        | 1.26.9                          | NOT_VERIFIED; open package match |
| CVE-2026-97030      | MEDIUM            | stdlib@1.24.6                                                        | 1.26.9                          | NOT_VERIFIED; open package match |
| CVE-2026-32282      | MEDIUM            | stdlib@1.24.6                                                        | 1.25.9                          | NOT_VERIFIED; open package match |
| CVE-2025-61727      | MEDIUM            | stdlib@1.24.6                                                        | 1.24.11                         | NOT_VERIFIED; open package match |
| CVE-2025-61728      | MEDIUM            | stdlib@1.24.6                                                        | 1.24.12                         | NOT_VERIFIED; open package match |
| CVE-2026-27145      | MEDIUM            | stdlib@1.24.6                                                        | 1.25.11                         | NOT_VERIFIED; open package match |
| CVE-2026-39892      | MEDIUM            | cryptography@46.0.5                                                  | 46.0.7                          | NOT_VERIFIED; open package match |
| CVE-2026-69248      | MEDIUM            | cryptography@46.0.5                                                  | 49.0.0                          | NOT_VERIFIED; open package match |
| CVE-2026-97688      | MEDIUM            | urllib3@2.6.3                                                        | 2.8.0                           | NOT_VERIFIED; open package match |
| CVE-2026-113470     | HIGH              | oraclelinux/ca-certificates@2025.2.80_v9.0.305-91.el9                | 0:2025.2.80_v9.0.305-91.0.1.el9 | NOT_VERIFIED; open package match |
| CVE-2026-27459      | HIGH              | pyopenssl@25.3.0                                                     | 26.0.0                          | NOT_VERIFIED; open package match |
| CVE-2025-58187      | HIGH              | stdlib@1.24.6                                                        | 1.24.9                          | NOT_VERIFIED; open package match |
| CVE-2025-58188      | HIGH              | stdlib@1.24.6                                                        | 1.24.8                          | NOT_VERIFIED; open package match |
| CVE-2025-61723      | HIGH              | stdlib@1.24.6                                                        | 1.24.8                          | NOT_VERIFIED; open package match |
| CVE-2025-61725      | HIGH              | stdlib@1.24.6                                                        | 1.24.8                          | NOT_VERIFIED; open package match |
| CVE-2025-61726      | HIGH              | stdlib@1.24.6                                                        | 1.24.12                         | NOT_VERIFIED; open package match |
| CVE-2025-61729      | HIGH              | stdlib@1.24.6                                                        | 1.24.11                         | NOT_VERIFIED; open package match |
| CVE-2026-25679      | HIGH              | stdlib@1.24.6                                                        | 1.25.8                          | NOT_VERIFIED; open package match |
| CVE-2026-32280      | HIGH              | stdlib@1.24.6                                                        | 1.25.9                          | NOT_VERIFIED; open package match |
| CVE-2026-32281      | HIGH              | stdlib@1.24.6                                                        | 1.25.9                          | NOT_VERIFIED; open package match |
| CVE-2026-32283      | HIGH              | stdlib@1.24.6                                                        | 1.25.9                          | NOT_VERIFIED; open package match |
| CVE-2026-33811      | HIGH              | stdlib@1.24.6                                                        | 1.25.10                         | NOT_VERIFIED; open package match |
| CVE-2026-33814      | HIGH              | stdlib@1.24.6                                                        | 1.25.10                         | NOT_VERIFIED; open package match |
| CVE-2026-33818      | HIGH              | stdlib@1.24.6                                                        | 1.25.13                         | NOT_VERIFIED; open package match |
| CVE-2026-39820      | HIGH              | stdlib@1.24.6                                                        | 1.25.10                         | NOT_VERIFIED; open package match |
| CVE-2026-39836      | HIGH              | stdlib@1.24.6                                                        | 1.25.10                         | NOT_VERIFIED; open package match |
| CVE-2026-42499      | HIGH              | stdlib@1.24.6                                                        | 1.25.10                         | NOT_VERIFIED; open package match |
| CVE-2026-42504      | HIGH              | stdlib@1.24.6                                                        | 1.25.11                         | NOT_VERIFIED; open package match |
| CVE-2026-56853      | HIGH              | stdlib@1.24.6                                                        | 1.25.13                         | NOT_VERIFIED; open package match |
| CVE-2026-56859      | HIGH              | stdlib@1.24.6                                                        | 1.25.13                         | NOT_VERIFIED; open package match |
| CVE-2026-56862      | HIGH              | stdlib@1.24.6                                                        | 1.25.13                         | NOT_VERIFIED; open package match |
| CVE-2026-56866      | HIGH              | stdlib@1.24.6                                                        | 1.26.9                          | NOT_VERIFIED; open package match |
| CVE-2026-78659      | HIGH              | stdlib@1.24.6                                                        | 1.26.9                          | NOT_VERIFIED; open package match |
| CVE-2026-78660      | HIGH              | stdlib@1.24.6                                                        | 1.26.9                          | NOT_VERIFIED; open package match |
| CVE-2026-78667      | HIGH              | stdlib@1.24.6                                                        | 1.26.9                          | NOT_VERIFIED; open package match |
| CVE-2026-78669      | HIGH              | stdlib@1.24.6                                                        | 1.26.9                          | NOT_VERIFIED; open package match |
| CVE-2026-94439      | HIGH              | stdlib@1.24.6                                                        | 1.26.9                          | NOT_VERIFIED; open package match |
| CVE-2026-94440      | HIGH              | stdlib@1.24.6                                                        | 1.26.9                          | NOT_VERIFIED; open package match |
| CVE-2026-97031      | HIGH              | stdlib@1.24.6                                                        | 1.26.9                          | NOT_VERIFIED; open package match |
| CVE-2026-97032      | HIGH              | stdlib@1.24.6                                                        | 1.26.9                          | NOT_VERIFIED; open package match |
| GHSA-537c-gmf6-5ccf | HIGH              | cryptography@46.0.5                                                  | 48.0.1                          | NOT_VERIFIED; open package match |
| CVE-2026-97687      | HIGH              | urllib3@2.6.3                                                        | 2.8.0                           | NOT_VERIFIED; open package match |
| CVE-2026-39822      | HIGH              | stdlib@1.24.6                                                        | 1.25.12                         | NOT_VERIFIED; open package match |
| CVE-2026-44431      | HIGH              | urllib3@2.6.3                                                        | 2.7.0                           | NOT_VERIFIED; open package match |
| CVE-2026-69247      | HIGH              | cryptography@46.0.5                                                  | 50.0.0                          | NOT_VERIFIED; open package match |
| CVE-2026-69249      | HIGH              | cryptography@46.0.5                                                  | 49.0.0                          | NOT_VERIFIED; open package match |
| CVE-2026-44432      | HIGH              | urllib3@2.6.3                                                        | 2.7.0                           | NOT_VERIFIED; open package match |
| CVE-2026-97689      | HIGH              | urllib3@2.6.3                                                        | 2.8.0                           | NOT_VERIFIED; open package match |
| CVE-2026-114406     | CRITICAL          | oraclelinux/ca-certificates@2025.2.80_v9.0.305-91.el9                | 0:2026.2.92_v9.0.319-90.3.el9_8 | NOT_VERIFIED; open package match |
| CVE-2026-78663      | CRITICAL          | stdlib@1.24.6                                                        | 1.26.9                          | NOT_VERIFIED; open package match |
| GHSA-6q48-6c7w-9gw2 | CRITICAL          | certifi@2026.2.25                                                    | 2026.10.19                      | NOT_VERIFIED; open package match |
| CVE-2026-39821      | CRITICAL          | stdlib@1.24.6                                                        | 1.25.13                         | NOT_VERIFIED; open package match |
| CVE-2026-56857      | CRITICAL          | stdlib@1.24.6                                                        | 1.26.9                          | NOT_VERIFIED; open package match |
| CVE-2025-68121      | CRITICAL          | stdlib@1.24.6                                                        | 1.24.13                         | NOT_VERIFIED; open package match |

## axllent/mailpit:v1.32.0 (pinned index)

3 scanner IDs; 3 package matches. Severity counts: UNSPECIFIED 2, HIGH 1.

| Advisory        | Reported severity | Component and installed version                                  | Scanner fixed version | Triage                              |
| --------------- | ----------------- | ---------------------------------------------------------------- | --------------------- | ----------------------------------- |
| CVE-2026-107891 | UNSPECIFIED       | alpine/musl@1.2.6-r3                                             | 1.2.6-r6              | NOT_VERIFIED; open package match    |
| GO-2026-5932    | UNSPECIFIED       | golang.org/x/crypto@0.58.0                                       | not fixed             | NOT_VERIFIED; open package match    |
| CVE-2023-42821  | HIGH              | github.com/gomarkdown/markdown@0.0.0-20261022144421-6c848fa1b723 | not fixed             | FALSE_POSITIVE (see evidence above) |
