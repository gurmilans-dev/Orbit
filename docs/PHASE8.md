# Appointment resources and reminders

Phase 8 implements the owner's plan under [DEC-033](DECISIONS.md#dec-033--appointment-resources-and-consent-based-reminders).
Implementation and verification are local. There is no hosted notification service yet.

## Use

Open an appointment title or calendar block for its read-only detail. **Edit appointment**
is explicit. The editor has optional Meeting and links, Email contacts and Reminders
disclosures. Join meeting appears in the row and detail; other resources stay in the
detail. Write email opens the device's email application with an encoded subject;
Orbit never sends an email, reads a mailbox or fetches saved resource URLs.

An appointment allows one meeting URL, ten labelled links, ten email contacts and
three distinct reminder offsets. Offsets are elapsed minutes before the exact UTC
start, from 0 to 10080. Quick choices are At the start, 15 minutes, 30 minutes,
1 hour, 1 day and Custom. Custom has a numeric quantity and Minutes/Hours/Days.
Positive fractions of hours/days are accepted when they resolve to whole minutes;
zero is available only through At the start. Invalid, empty, negative, sub-minute,
duplicate and over-seven-day durations cannot be saved. Equivalent units share the
same canonical offset, so 60 minutes and 1 hour are duplicates. A day means 24
elapsed hours, including across daylight-saving changes. Creating an appointment
does not enable any reminder automatically.

Only the presentation changes: domain records, sync/outbox and backups still store
stable reminder UUIDs and integer `minutesBefore`. No schema or backup upgrade is
needed. Legacy 5/10/120-minute and other saved offsets open as exact custom values;
whole hours/days use natural units. Details show canonical readable units. Changing
only the representation of an unchanged offset does not patch or reschedule it.

In **Settings → Appointment notifications**, a verified account can enable this
device, disable it even offline, inspect browser permission and send a test. Permission
is requested only by the enable button. Language follows this device's EN/IT choice.
Other devices have independent consent. Guests and devices without enabled push
receive deduplicated in-app reminders while Orbit is visible; there are no closed-app
guarantees for those devices. Hidden tabs wait until visible and drop expired notices.

Offline appointment changes stay in the durable outbox. The detail warns that the
cloud reminder schedule is pending. During a conflict, the committed server version
keeps its schedule until an explicit resolution commits. Changes to notes, links,
contacts, title or end time do not replay an already scheduled reminder.

## Local setup

Use the [Phase 7 account/MySQL setup](PHASE7.md) first. Docker Desktop's engine
must be running. MySQL binds to 127.0.0.1:3308 and Mailpit to 1025/8025.

```sh
pnpm db:up
pnpm db:migrate
pnpm push:keys
# Separate terminals; restart an existing API after creating keys:
pnpm dev:server
pnpm dev
pnpm dev:notifications
```

Vite's development server does not install the production service worker. To
exercise the local PWA, first stop that Vite process, build, then serve the preview
on the **same origin** configured in `APP_ORIGIN` (the default is port 5173):

```sh
pnpm build
pnpm preview --port 5173 --strictPort
```

Keep the API and worker in their separate terminals. Preview inherits the API
[proxy configuration](https://vite.dev/config/preview-options#preview-proxy).
Wait for Orbit's offline-ready state before enabling notifications. Loopback testing
does not make this origin reachable from a phone or verify real OS delivery.

`push:keys` creates a VAPID pair in the ignored `.env`, without printing either key.
It refuses to overwrite existing nonempty keys. Keep that pair stable; changing it
requires devices to subscribe again. `.env.example` lists `VAPID_PUBLIC_KEY`,
`VAPID_PRIVATE_KEY` and `VAPID_SUBJECT`. Set the subject to an appropriate contact
mailto/HTTPS URL before hosting. Only the public key is exposed by the API. Never
put private keys in `VITE_*`, source control, exports or browser storage.

The worker is independent from Fastify. It polls every five seconds, drains bounded
batches and releases connections on SIGINT/SIGTERM. Multiple worker processes may
run: InnoDB claims with SKIP LOCKED, a 30-second lease and bounded deadlock retries
protect concurrent acquisition. Restarted workers recover abandoned leases. A
transport deadline is ten seconds. Retriable failures use bounded backoff only until
five minutes after the due instant; old notifications are expired, not replayed.

The implementation machine's API was restarted after migration 002 and local key
generation. Automatic background worker startup was rejected by the execution policy
(“blocked by policy”); run `pnpm dev:notifications` in a terminal when using local push.
No actual push subscription or physical-device delivery was created by the tests.

## Troubleshooting a failed test notification

Phone permission and Orbit's local enabled flag do not prove that the server still
has its subscription or that the push provider will accept delivery. The test action
now renews the existing browser subscription on the server before sending, without
another permission prompt. It detects an exposed application-server key mismatch;
disable and explicitly re-enable the device to replace an old-key subscription.

Feedback distinguishes expired sessions, CSRF/account changes, missing subscriptions,
permission denial, missing VAPID configuration, provider 401/403, rate limits, outages
and transport timeouts. A 404/410 removes only the exact failed endpoint, protecting
a newer replacement. Notification API calls have a 20-second browser deadline; the
transport's existing ten-second deadline includes reading a bounded failure response.

The API/worker terminal logs `Orbit push rejected (HTTP ..., category)` or an
allowlisted connection category. Failure responses are inspected up to 2048 bytes
for known provider reason codes (for example `BadJwtToken` or `VapidPkHashMismatch`);
raw responses, endpoints, keys, JWTs, addresses and appointment contents are never logged.
For provider 401/403, check stable matching `VAPID_PUBLIC_KEY`/`VAPID_PRIVATE_KEY`
and a real `VAPID_SUBJECT` contact URI. The subject can be `mailto:` plus the existing
SMTP account; it does not enable reminder emails. Do not regenerate keys as a routine
retry, because devices subscribed with the previous public key must subscribe again.
See [Apple's provider reasons](https://developer.apple.com/documentation/usernotifications/sending-web-push-notifications-in-web-apps-and-browsers)
and the [Web Push library](https://github.com/web-push-libs/web-push).

After changing `.env` or server source, restart **both** the API (`pnpm start`) and
the notification worker (`pnpm dev:notifications`). After a frontend build, allow the
PWA to download its update and close all Orbit windows so it can activate. Then use
Disable, Enable and Send test on the affected device. Keep its account verified and
connected through Tailscale. A successful provider response still is not proof of
physical display; check the actual phone.

Focused checks:

```sh
pnpm exec vitest run src/notifications src/sync/api.test.ts --maxWorkers=2
pnpm exec tsx --test server/tests/notifications.test.ts server/tests/push-feedback.test.ts
pnpm build
pnpm exec playwright test tests/e2e/notification-feedback.spec.ts --workers=2
node scripts/pwa-fixtures.mjs
pnpm exec playwright test --config playwright.pwa.config.ts tests/pwa/notifications.spec.ts tests/pwa/offline.spec.ts --grep 'custom production worker|cold offline reopening' --workers=1
```

## Contracts, persistence and privacy

`shared/appointments.ts` validates optional `meetingUrl`, `links`, `contacts` and
`reminders` in every calendar-event boundary. Links allow HTTP/HTTPS and reject
embedded credentials. Resource/contact/reminder IDs are UUIDs unique within their
field. Existing full-record outbox, copying, conflict comparison and backup paths
preserve these fields. Lists resolve as whole fields, without item-level merging;
untouched fields rebase onto the current server version.

Phase 8 introduced IndexedDB v8 as an additive compatibility boundary, with no rewriting of v7 records
or pending operations. Portable backup format v7/schema v8 imports formats 1–6.
Appointment locations subsequently introduced v9 and backup format 8, including
imports of format 7. A location can accompany a meeting URL. Directions and
Copy address appear in the detail view. The address, search and copy action work
offline. Route availability depends on the selected map application and its
downloaded maps. The device preference is excluded from sync and backups.
Changing a place leaves reminder timing
alone, and the push payload contains only the existing generic notification data.

Notifications use a separate `orbit-device-notifications` database for local consent,
the active account/installation, durable receipts and pending revocations. These
records, browser permissions, VAPID material and delivery logs are excluded from all
portable backups and the eleven domain collections. Expired local receipts are
pruned after seven days; SQL attempt history has no automatic retention policy yet.

The versioned notification API is:

| Method | `/api/v1/notifications/…` | Contract                                                              |
| ------ | ------------------------- | --------------------------------------------------------------------- |
| GET    | `config`                  | Enabled state and public VAPID key                                    |
| POST   | `subscribe`               | Expected account, installation UUID, validated subscription and EN/IT |
| POST   | `unsubscribe`             | Expected account and installation UUID; idempotent                    |
| POST   | `test`                    | Expected account and installation UUID; rate limited                  |

All mutations require a verified session, CSRF and a matching expected account.
Private notification routes also share the account request budget. An account may
register ten push devices; renewal of an existing device remains allowed at capacity.
Disable notifications on an unused device to free a slot. See
[account budgets](CONFIGURATION.md#account-and-upload-budgets).
There is no admin send endpoint. Migration `002_notifications.sql` adds subscription,
event generation, schedule, delivery and attempt tables. Every appointment commit,
delete, conflict decision and account replacement reconciles schedules in its same
account-locked transaction. Failed commits cannot leave a new schedule behind.

The sender uses web-push encryption/VAPID with a checked HTTPS transport. It rejects
credentials, alternate ports, local/private/reserved IPs and unsafe DNS answers,
connects to the checked resolved address, and never follows redirects or environment
proxies. A 404/410 deletes only the exact stale subscription; an in-flight stale
response cannot delete a replacement. No endpoint, contact, meeting URL or appointment
content is logged. System notification title/body remain generic. Delivery status
`sent` means the push service accepted the request, not that the user read it.

Logout/account changes disable the device binding before network operations and
coordinate through the existing account-change lock/storage events. Offline revocation
is durable. The worker payload contains identifiers and expiry, not private event
content. Its click handler checks the current account/installation; the detail checks
the expected account again. Missing/deleted events show unavailable. Existing windows
and their drafts are preserved when a notification opens another destination.

## PWA and verification commands

The custom `service-worker/sw.ts` is compiled with Vite PWA `injectManifest`.
It precaches complete production assets and has no API response cache, skipWaiting,
clientsClaim or forced reload. Downloaded updates activate once controlled windows
close. The two-version fixtures copy the actual compiled custom worker and change
only the fixture HTML revision, preserving push/privacy code during lifecycle tests.

```sh
pnpm test -- --maxWorkers=2
pnpm test:server
pnpm test:reminders
pnpm test:sync
pnpm build
pnpm test:e2e
pnpm test:pwa
pnpm test:production
pnpm typecheck
pnpm lint
pnpm format:check
```

Server tests use isolated disposable MySQL databases and Mailpit. Reminder delivery
tests inject a sender; no external push service is contacted. The Chromium production
worker test uses real service-worker code and IndexedDB with simulated subscription,
permission, display and click opening. On this Windows headless Chromium,
`navigator.permissions` grants notification permission but `Notification.permission`
still reports denied; automation is not evidence of native notification display.
That worker-evaluation case is explicitly skipped in Firefox/WebKit, while portable
logic has unit tests and offline/update/account flows run in all three engines.

Actual commands/results and corrections are recorded in
[project context](PROJECT_CONTEXT.md#phase-8-verification-2026-10-22) and the
[release gates](RELEASE_READINESS.md). These do not certify real Web Push delivery.

## Later release gate

A phone needs an always-available backend/worker, a reachable HTTPS origin, production
configuration and explicit device permission. On iPhone/iPad, install the app on the
Home Screen before requesting Web Push. Validate real delivery, cold starts, revocation,
locked-screen privacy and notification clicks on physical Android and Apple devices
before release. Connection, browser policies and the operating system affect delivery.

Primary references checked during implementation:
[Vite PWA custom worker](https://vite-pwa-org.netlify.app/guide/inject-manifest),
[WebKit Home Screen push requirements](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/),
[Push API](https://developer.mozilla.org/en-US/docs/Web/API/Push_API).

Automatic email delivery, Gmail/Outlook access, invitations/RSVP, recurring events,
task reminders, hosting and deployment remain outside this phase.
