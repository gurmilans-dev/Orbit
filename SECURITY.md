# Security policy

Orbit is a local-first personal planner with an optional account server. No public
release or security support period has been announced. Current audit results and
verification and release boundaries are in [publication](docs/PUBLICATION.md).

## Reporting a vulnerability

Open **Security → Advisories → Report a vulnerability** in the Orbit repository.
If the form is unavailable, contact the repository owner privately.
[Orbit security advisories](https://github.com/gurmilans-dev/Orbit/security/advisories)

Include the affected commit, environment, impact, and steps to reproduce it with
example data. Keep credentials, backups, account data, and reproduction details
in the private report.

## Operating boundaries

- Use Node 24 LTS and the pinned pnpm lockfile; keep dependency notices.
- Keep `.env`, private keys, SMTP credentials, database dumps and real JSON backups
  outside Git. Ignore rules do not remove previously committed content.
- Production requires a canonical HTTPS `APP_ORIGIN`, a private, nonempty database
  password and a TLS-capable SMTP relay. Port 465 uses `SMTP_SECURE=true`; port 587
  uses `false` with mandatory STARTTLS in production. Plaintext Mailpit is for local
  development and tests only. Database TLS/network isolation remain deployment work.
- Frontend/API use one origin. Do not expose MySQL or Mailpit publicly. Reverse-proxy
  rate limits, HTTPS, process supervision and backups need deployment verification.
- Sessions use revocable hashed server-side tokens and HttpOnly cookies. Offline
  account caches and downloaded backups are not encrypted by Orbit. Signing out
  hides a workspace and retains cached data/unsent edits; it does not erase a device.
- Push is opt-in per device, uses generic notification text, and requires the
  backend and worker. Real phone delivery is a separate verification gate.

## Appointment addresses

Addresses are personal data in the local workspace, optional account sync and
portable backups. Opening an appointment or importing an invitation performs no
map lookup. Directions passes only the address as a URL-encoded destination to
the selected HTTPS provider after a click. Orbit supplies no coordinates, event
identifier, title, notes or referrer. The external service may keep its own
request history. Copy address writes plain text to the device clipboard on request.

## Checks before a release

Run `pnpm quality:check`, `pnpm audit`, the backend/sync/production suites and the
browser/PWA suites documented in the README. Run a redacted secret scanner against
both candidate files and all Git refs. Review the staged diff and generated output.
If a real credential was committed, revoke/rotate it before an authorized history
cleanup; deleting the file alone is insufficient. Never publish raw scanner logs,
test traces or production data as evidence.
