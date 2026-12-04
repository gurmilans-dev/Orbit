# Accounts, synchronization and PWA

Phase 7 is local implementation under DEC-028/029. It adds a personal account while
preserving optional guest use. Hosting, production SMTP, HTTPS deployment, hands-on
phone installation, team sharing, social login and push notifications are outside scope.
This is the historical Phase 7 boundary; [Phase 8](PHASE8.md) now adds optional
appointment push reminders and extends schemas/backups.
Current verification and remaining gates live in [project context](PROJECT_CONTEXT.md).

## Run locally

Use Node 24 and the pinned pnpm version. Start Docker Desktop's Linux engine first.
The Compose services bind only to loopback: MySQL 8.4 on **3308**, Mailpit SMTP on
**1025**, and [Mailpit's inbox](http://127.0.0.1:8025) on **8025**. Port 3307 was already
occupied on the implementation machine. Keep the development passwords local.

```sh
pnpm install --frozen-lockfile --strict-peer-dependencies
pnpm dev:full
```

This starts Compose, waits for health, applies migrations, and starts the API on
127.0.0.1:3001 and Vite on 127.0.0.1:5173. Stop existing Orbit processes on those
ports before using the combined command. Separate commands:

```sh
pnpm db:up
pnpm db:migrate
pnpm dev:server
# In another terminal:
pnpm dev
```

Defaults work with Compose. Copy [.env.example](../.env.example) to `.env` when
overriding them; never commit credentials. `APP_ORIGIN` must exactly match the
browser origin, including the port. Use **127.0.0.1**, consistently, rather than
mixing it with localhost. Vite proxies `/api` to the API; database and SMTP settings
never enter the frontend build. `pnpm dev` alone still supports guest use.

`APP_ORIGIN` must be a canonical HTTP(S) origin without credentials, paths, query,
fragment or trailing slash. Production requires HTTPS and a nonempty database
password different from the documented development defaults. All configured ports
must be integers from 1 through 65535. Production account email requires TLS:
`SMTP_SECURE=true` for implicit TLS (usually 465), or `false` for mandatory STARTTLS
(usually 587). A plaintext-only local Mailpit relay is supported in development/test.
See the [security policy](../SECURITY.md) for deployment boundaries.

Create an account in Settings, follow its verification link in Mailpit, then sign in.
Settings offers a reviewed copy of guest data; signing in does not migrate it
automatically. Language and appearance remain device preferences. A second browser
profile provides a separate device for local testing. A server running only on the
PC's loopback address cannot be reached from a physical phone.

## Account email troubleshooting

Registration and recovery show progress, preserve failed inputs, and keep an explicit
“Check your email” dialog open after the request completes. Already registered users
can sign in or recover their password there. A successful SMTP request means the mail
service accepted the message, not that it reached the inbox; check spam too.

If the initial email failed after account creation, registering again with the **same
email and password** retries verification for that unverified account. It preserves
the account and does not create a duplicate. A verified account or mismatching password
gets the same generic registration response without sending another message. Alternatively,
sign in to an unverified account and use **Resend verification email**.

Registration and signed-in resend SMTP failures return `503 email_delivery_failed`; the API terminal records only a
safe category, such as `EAUTH` or `ETIMEDOUT`, never addresses, passwords, tokens or raw
SMTP responses. Check server-side `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, optional
`SMTP_USER`/`SMTP_PASSWORD`, and `MAIL_FROM`, then restart `pnpm start` to load changes.
For Gmail, use port 465, `SMTP_SECURE=true`, and an app password for the SMTP user.
The default Mailpit configuration delivers only to the local test inbox on port 8025.
SMTP connection/greeting/idle limits and a 45-second browser authentication deadline
turn stalled requests into retry feedback. Synchronization keeps its existing timing.

Anonymous password recovery now returns a uniform `202` after durable enqueue,
independently of account existence or SMTP availability. The API retries delivery
asynchronously; the dialog confirms the request without claiming the email arrived.
Migration 003 also adds shared request and atomic data/history budgets. Apply
`pnpm db:migrate` before restarting the API; no new `.env` values or separate recovery
worker command are required. See [recovery and quota operations](CONFIGURATION.md#private-password-recovery).

Focused checks (synthetic isolated MySQL data and Mailpit, never real recipients):

```sh
pnpm exec tsx --test server/tests/account-email.test.ts server/tests/phase7.test.ts
pnpm exec vitest run src/sync/api.test.ts src/i18n/i18n.test.tsx --maxWorkers=2
pnpm build
pnpm exec playwright test tests/e2e/account-feedback.spec.ts --workers=2
node scripts/pwa-fixtures.mjs
pnpm exec playwright test --config playwright.pwa.config.ts tests/pwa/accounts.spec.ts --workers=1
```

## Persistence and protocol

- `shared/` contains pure Zod domain schemas, graph validation and versioned wire
  contracts. Civil dates and canonical UTC strings keep their existing precision;
  SQL stores JSON values without converting domain dates to MySQL DATE/DATETIME.
- `server/migrations/` contains immutable, checksummed SQL migrations. Migration DDL
  is restart-safe because MySQL DDL implicitly commits. A named lock prevents two
  migrators from running together. No migration silently resets data.
- MySQL owns users, hashed sessions/tokens, account sequence heads, domain records,
  committed change groups, operation results and durable conflicts. Every domain
  key includes its account. Collection schemas and cross-record relationships are
  validated inside the same account-locked InnoDB transaction. Natural keys have SQL
  uniqueness constraints as a second guard.
- Guest IndexedDB stays `orbit`. Each account uses `orbit-account-<uuid>`. v6 adds
  `syncOutbox`, `syncVersions`, `syncMeta`, and `syncConflicts`; v1–v5 stay intact.
  A DBCore middleware captures all domain mutations, including bulk/range deletes,
  and writes one outbox group in the same native transaction. Failure of either side
  rolls back both. Explicit sync transactions include metadata and never echo back
  into the outbox. UI repositories receive the active database through the provider.
- A push freezes exact request bytes with an operation UUID before sending. Replays
  return the recorded result; UUID reuse with different input is rejected. The server
  account lock assigns a **committed transaction sequence**, represented as a string
  so JavaScript integer precision cannot corrupt a cursor. Pull pages never split a
  transaction. Acknowledgements re-read/rebase subsequent queued groups and preserve
  newer local edits. Web Locks coordinate same-account sync between tabs.
- Server versions, pending local candidates and conflicts are durable. The local
  projection overlays pending work on the server baseline; invalid relationship
  combinations leave the previous valid projection intact until review. Conflicting
  groups and queued dependants pause; independent pushes continue. Tombstones are
  retained indefinitely in this version. There is no unverified tombstone cleanup.
- Conflict decisions apply changed fields onto the current server version and
  revalidate the complete graph. Unique-date/week/claim collisions compare the
  matching server record, including a different UUID. Choosing the device version
  can explicitly replace that counterpart with a tombstone. Resolution requests are
  durable and idempotent; resolution feed entries clear the originating pending
  group even when the decision comes from another device.

The `/api/v1` endpoints are:

| Endpoint                                                       | Purpose                                                |
| -------------------------------------------------------------- | ------------------------------------------------------ |
| `GET auth/session`                                             | Account and CSRF token, or an anonymous response       |
| `POST auth/register`, `auth/login`, `auth/logout`              | Optional account lifecycle                             |
| `POST auth/verify`, `auth/resend`, `auth/forgot`, `auth/reset` | Expiring one-use email actions                         |
| `GET sync/bootstrap?accountId=…`                               | Consistent account snapshot, versions and cursor       |
| `GET sync/changes?accountId=…&cursor=…`                        | Complete committed transaction groups                  |
| `POST sync/push`                                               | Idempotent revision-checked mutation group             |
| `GET sync/conflicts?accountId=…`                               | Account's unresolved comparisons                       |
| `POST sync/resolve`                                            | Conditional, idempotent conflict decision              |
| `POST sync/replace`                                            | Explicit atomic replacement against an expected cursor |

Synchronization requires a verified session. All sync reads/writes pin an expected
account and reject a cookie belonging to another account. Passwords use Argon2id
(19 MiB, two iterations, one lane). Server-side session cookies are opaque, HttpOnly,
SameSite=Lax and Secure in production. Mutations require the configured Origin and
JSON; existing sessions additionally require their CSRF token. Authentication has
rate limits. Verification/reset tokens and session identifiers are stored as SHA-256
digests. Password recovery revokes every session. API responses use
`Cache-Control: no-store`.

Expired sessions pause sync and preserve the local queue. Previously signed-in
devices can open cached work offline. First login and account switching require a
connection. Signing out hides the namespace and opens guest data; offline revocation
is queued before the next login. Cached personal data remains in this browser, so
sign-out is not deletion or encryption of the device's IndexedDB.

## Backups and installation

Portable format **6 / schema 7** includes the eleven domain collections, never
credentials, sessions, outbox, cursors or conflicts. Formats **1–5** still import.
DEC-031 adds task favourites and an additive v7 compatibility boundary; existing v6
records and outbox metadata remain unchanged. Guest restore is a local atomic replacement; export works offline. Signed-in
replacement requires successful synchronization, no conflicts, connectivity, an
expected cursor and explicit confirmation about every device. Export a backup first.

The production manifest includes 192/512 icons, a maskable icon and an Apple icon,
all derived from Orbit's existing mark. Regenerate with `pnpm icons`. The production
service worker precaches the complete app, bundled fonts and assets. API responses
are excluded. Settings reports readiness after successful installation, with Android,
iPhone/iPad and desktop instructions. Browser installation support varies; real phone
installation and iOS storage behavior still need hands-on checks.

Updates download while the app is open and wait until **all controlled Orbit windows
close**. No forced reload, `skipWaiting`, or `clientsClaim` is used. Hosting must serve
the frontend and API from one HTTPS origin, revalidate `sw.js`/HTML/manifest and retain
assets needed by existing clients during deployment. Do not replace a live build
directory while running browser verification: deleting an old Workbox script mid-run
caused MIME errors in the first intermediate regression run.

## Verify

```sh
pnpm db:up
pnpm db:migrate
pnpm test
pnpm test:server
pnpm test:sync
pnpm test:pwa
pnpm test:production
pnpm lint
pnpm format:check
pnpm typecheck
pnpm build
pnpm test:e2e
```

`test:server` and the MySQL half of `test:sync` create uniquely named synthetic test
databases, using local root access (`TEST_MYSQL_ROOT_PASSWORD` overrides the Compose
development password). They drop their own database after a normal run. Mailpit gets
synthetic example.test emails. `test:pwa` builds the app and produces two real Workbox
versions under ignored `test-results/pwa-builds`, then tests on loopback port 4179 with
an isolated MySQL database. It exercises real browser service workers without HTTP
cache reuse or mocked offline app responses. The test server/control endpoints are
test-only files and are never served by the production backend.

`test:production` builds and checks the actual same-origin production server's asset
MIME types, revalidation policy, API exclusion, traversal handling and Secure cookies.

Run the browser suites sequentially against a frozen build. Chromium, Firefox and
WebKit are required (`pnpm exec playwright install chromium firefox webkit`). No
personal browser profile or dataset is used. Generated reports are ignored. These
checks do not certify real smartphone installation, macOS/iOS Safari, manual screen
readers, hosted CI, production email delivery or HTTPS deployment.

## Upgrading devices that store appointment locations

Upgrade the backend before serving the new frontend. The sync v2 endpoints live
under /api/v1/sync/v2. A new client facing the previous server keeps its outbox
and reports an update requirement. Released clients use the original sync routes
and can rename a located event. The server checks its revision and preserves the
unseen field. An old build cannot replace an account containing locations or
resolve a conflict involving a location. Its existing UI may report a generic
failure. Open the updated app to finish such operations. A pending conflict choice
from the older app must be reviewed again if it involved a hidden location and
was never committed.

The v9 upgrade retains cached records, queued requests and their operation IDs.
New code refreshes server versions once even if the device has an existing sync
cursor. Previously open PWA windows keep their drafts until the normal worker
update. A profile upgraded to v9 needs a compatible app to reopen it. Export a
backup before changing an installation. The tested mixed-version setup uses one
dual-protocol backend. Running the previous backend against a database that has
already accepted v2 writes falls outside that verification.

To exercise two built clients, build the released c40d374 checkout and the
candidate separately. Set ORBIT_LEGACY_DIST to the released dist directory and
run the following in the candidate with the local test database and mail service
available. The test uses Chromium and loopback port 5187.

    pnpm exec tsx --test tests/compat/location.test.ts
