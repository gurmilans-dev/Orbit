# Server configuration

Guest mode needs no environment file. Copy `.env.example` to an ignored `.env` for
the optional backend. All variables below are server-side; do not prefix secrets
with `VITE_`. Restart the API and reminder worker after changing their configuration.
See [Phase 7](PHASE7.md), [Phase 8](PHASE8.md) and the [security policy](../SECURITY.md).

| Variable                   | Default                  | Purpose                                                                                                         |
| -------------------------- | ------------------------ | --------------------------------------------------------------------------------------------------------------- |
| `NODE_ENV`                 | `development`            | `development`, `test` or `production`; production enables secure cookies/static app and stricter configuration. |
| `APP_ORIGIN`               | `http://127.0.0.1:5173`  | Exact browser origin, without credentials, path, query, fragment or trailing slash. Production requires HTTPS.  |
| `HOST`                     | `127.0.0.1`              | API bind address; keep loopback behind a deliberate reverse proxy.                                              |
| `PORT`                     | `3001`                   | API listening port.                                                                                             |
| `MYSQL_HOST`               | `127.0.0.1`              | MySQL host.                                                                                                     |
| `MYSQL_PORT`               | `3308`                   | Host-side port for local Compose.                                                                               |
| `MYSQL_DATABASE`           | `orbit`                  | Database name; letters, digits and underscores only.                                                            |
| `MYSQL_USER`               | `orbit`                  | Application database user; use least privilege in deployment.                                                   |
| `MYSQL_PASSWORD`           | Development-only example | Use a private nonempty password in production; documented local defaults are rejected there.                    |
| `SMTP_HOST`                | `127.0.0.1`              | Mailpit locally, or the chosen SMTP provider.                                                                   |
| `SMTP_PORT`                | `1025`                   | Local Mailpit port; providers commonly use 465 or 587.                                                          |
| `SMTP_SECURE`              | `false`                  | `true` for implicit TLS; `false` for STARTTLS. Production requires TLS in either case.                          |
| `SMTP_USER`                | Empty                    | Optional SMTP authentication user.                                                                              |
| `SMTP_PASSWORD`            | Empty                    | Provider credential/app password; never a frontend setting.                                                     |
| `MAIL_FROM`                | Local Orbit sender       | Sender permitted by the mail provider.                                                                          |
| `VAPID_PUBLIC_KEY`         | Empty                    | Public Web Push key returned by notification configuration.                                                     |
| `VAPID_PRIVATE_KEY`        | Empty                    | Server-only push signing key; keep stable and private.                                                          |
| `VAPID_SUBJECT`            | Synthetic contact        | Provider-valid contact URI, usually an owner-approved `mailto:` address.                                        |
| `MYSQL_ROOT_PASSWORD`      | Development-only example | Compose initialization only. Changing this variable does not rotate credentials in an existing MySQL volume.    |
| `TEST_MYSQL_ROOT_PASSWORD` | Development-only example | Test fixture administrator for isolated `orbit_test_*` databases. Never target a production database service.   |

All configured API/MySQL/SMTP ports must be integers from 1 through 65535. Local
Compose publishes MySQL, Mailpit SMTP and Mailpit UI on loopback only. Do not expose
the test inbox or database through a public proxy. Test fixtures use synthetic mail.

Production frontend and API share one origin. Build with `pnpm build`, then start
the API with `pnpm start` under production configuration and the separate reminder
worker when enabled. Run migrations deliberately against the intended database;
keep backups and verify deployment-specific TLS, privileges and recovery procedures.
Do not run destructive test fixtures against a production MySQL instance.

## Restart an existing Windows installation

The source candidate builds pinned MySQL 8.4.13.1 and Mailpit 1.34.1 images with
targeted OS package fixes. Copying source files leaves existing containers in place.
`docker compose up`/`pnpm db:up` can replace service containers; before deliberately
applying these image changes, back up the database, verify MySQL's supported upgrade
procedure and restoration, and preserve the existing volume. Use `compose start`
below when the intent is only to restart the original installation. The publication
audit tests new disposable services, not the owner's existing-volume upgrade.

For an existing Windows/Tailscale installation whose API returns a database error
after Docker stops, restore the existing MySQL container from the repository root:

```powershell
docker desktop start
docker compose start --wait mysql
```

This starts the existing container without replacing its image or data volume.
If the backend is already running, its connection pool can reconnect without a new
build. If stopped, run `pnpm start`; run `pnpm dev:notifications` in a separate
terminal for appointment push delivery. Avoid starting duplicate processes. Apply
`pnpm db:migrate` after backend updates, before the API restart, when migrations
are pending. A routine service restart does not require rebuilding the frontend.
The PC and Docker must stay running; Tailscale must be connected on the phone.
Automatic startup at Windows login is a separate operating-system configuration.

## Account and upload budgets

These optional server variables have defaults and require no changes to an existing
`.env`. Apply migration `003_account_budgets_and_recovery.sql` with `pnpm db:migrate`
before restarting the API. The migration creates additive tables; it does not rewrite
users, sessions, domain records, history, IndexedDB or pending operations.

| Variable                           | Default               | Purpose                                                                                                                                            |
| ---------------------------------- | --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ACCOUNT_REQUESTS_PER_MINUTE`      | `180`                 | Persistent, shared account bucket for sync and private notification endpoints, checked before body parsing. Existing IP limits remain independent. |
| `SYNC_MAX_REQUEST_BYTES`           | `33554432` (32 MiB)   | Maximum sync JSON request. Other bodies retain the 16 KiB limit.                                                                                   |
| `SYNC_MAX_MUTATIONS`               | `5000`                | Mutations in an ordinary push group. Reviewed guest-copy groups use the live-record allowance; requests remain atomic.                             |
| `ACCOUNT_MAX_RECORDS`              | `20000`               | Live records across all eleven collections, also the maximum records in a guest copy/replacement.                                                  |
| `ACCOUNT_MAX_RECORD_KEYS`          | `50000`               | Live and deleted domain identities together. Tombstones are retained.                                                                              |
| `ACCOUNT_MAX_DATA_BYTES`           | `33554432` (32 MiB)   | Sum of canonical UTF-8 JSON bytes for live record values, enforced on the staged account.                                                          |
| `ACCOUNT_MAX_SYNC_HISTORY_BYTES`   | `134217728` (128 MiB) | Logical JSON bytes for committed changes, operation acknowledgements, conflicts and resolutions.                                                   |
| `ACCOUNT_MAX_SYNC_HISTORY_ENTRIES` | `100000`              | Combined change-group, operation and conflict rows. A normal applied operation consumes two entries.                                               |
| `ACCOUNT_MAX_CONFLICTS`            | `100`                 | Unresolved conflicts. Resolve existing comparisons to free slots.                                                                                  |

Budgets are checked under the existing account serialization lock. Any failure rolls
back records, reminder scheduling, revisions, history reservations and acknowledgements
together. An acknowledged operation may still be retried at capacity without spending
the budget again. History is initialized conservatively from existing SQL JSON when
an older account first writes. It is never pruned automatically: old operation IDs and
deletion markers remain authoritative. JSON budgets are application payload budgets,
not exact MySQL disk/index/notification-log measurements or hosting resource guarantees.

The pre-load guard checks SQL live/key counts and a two-times-byte ceiling, allowing
for MySQL JSON formatting overhead; staged canonical JSON enforces the exact write
budget. Existing over-limit records remain in SQL. If a legacy workspace exceeds a
configured pre-load ceiling, raise the relevant limit after reviewing its size; do
not delete or reset data to regain access. History exhaustion needs an administrator
budget increase; deleting tasks does not erase retained history. Conflicts and all
local unsent work remain available on their originating device, with EN/IT feedback.
Quota-blocked groups pause with their dependants; unrelated changes and deletions may
continue, allowing the same device to free live-data capacity. History exhaustion
pauses further pushes until the administrator increases that retained-history budget.

Additional fixed bounds: four simultaneous bulk sync requests and four Argon2 jobs
per API process, 32 database connection waiters, 20 active sessions per account and
10 push devices per account. New logins clean expired sessions; active sessions are
not evicted to make space. Revoking a push device frees its subscription slot.
Change-feed pagination respects a byte budget without splitting transaction groups;
one complete large group may exceed that page target. A synthetic 5,001-record import,
replacement, retry and two-device quota recovery are covered by integration tests.
Tune limits against the intended host and workload; edge connection/bandwidth controls
and physical database capacity remain deployment responsibilities.

## Private password recovery

`POST /api/v1/auth/forgot` durably enqueues all valid addresses through the same SQL
path and returns `202 {"ok":true}` without looking up users or waiting for SMTP.
The message confirms the request and does not promise successful delivery. Invalid
input, Origin/CSRF checks and request/queue pressure still return their ordinary
non-account-specific errors. SMTP errors cannot change a known address's response.
This follows the [OWASP recovery guidance](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html);
resource boundaries follow [OWASP API resource-consumption guidance](https://api-security.owasp.org/editions/2023/en/0xa4-unrestricted-resource-consumption/).

The API polls the MySQL queue every second; no new process or VAPID configuration is
needed. It uses recoverable 60-second leases, a 30-minute request lifetime and at
most five SMTP attempts, with backoff. Restarting resumes pending work. Requests
coalesce while pending; completed requests have a 60-second cooldown and three
accepted requests per address/hour, shared across IPs and API processes. Suppression
returns the same response for registered and unregistered addresses. The queue holds
at most 1,000 address slots; full-queue and IP limits return `429` with retry guidance.

Only the worker looks up the account and creates a reset token. Tokens remain hashed
in `email_tokens`; no raw token or complete message is stored in the queue or logs.
The queue temporarily stores the normalized address to deliver the request. It clears
that address on completion, expiry or exhausted retries and removes old address-hash
throttle rows after the hour window. Private diagnostics contain only approved SMTP
error categories. SMTP acceptance is not inbox receipt; after a crash or ambiguous
SMTP failure, delivery may repeat and the latest issued link is authoritative.
Signed-in verification resend retains explicit, retryable SMTP feedback.

Registration uses a separate queue with the same polling, lease, retry, cooldown
and retention rules. Migration `004_verification_queue.sql` adds it without
rewriting pending recovery requests. A valid registration request returns the
same accepted response for new, verified and unverified addresses, even during
an SMTP outage. Accepted requests use a 250 ms minimum response window after
input validation, including a concurrent registration. This absorbs ordinary
database timing differences. Only a new account or an unverified account with matching
credentials can schedule verification. If the verification queue is full,
the API logs the condition for eligible requests and the signed-in resend
remains available. A concurrent queued send and signed-in resend can leave up
to two active verification links. Using one invalidates both.

Focused regression commands (isolated synthetic MySQL/Mailpit fixtures):

```sh
pnpm exec tsx --test server/tests/recovery-privacy.test.ts server/tests/account-budgets.test.ts
pnpm test:server
pnpm test:sync
pnpm exec playwright test tests/e2e/account-feedback.spec.ts tests/e2e/account-limits.spec.ts
```
