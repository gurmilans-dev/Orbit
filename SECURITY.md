# Security policy

Orbit is a local-first personal planner with an optional account server. No public
release or security support period has been announced. Current audit results and
verification and release boundaries are in [publication](docs/PUBLICATION.md).

## Reporting a vulnerability

Do not include credentials, personal backups, account data or working exploit
details in a public issue or pull request. Use synthetic records and a minimal
reproduction. Include the affected commit, environment, impact and relevant steps.

The canonical repository is [gurmilans-dev/Orbit](https://github.com/gurmilans-dev/Orbit).
While this candidate is private, coordinate privately with its owner; never post
sensitive details in an issue. GitHub's private vulnerability reporting endpoint is
unavailable for this private repository (HTTP 404). When changing visibility, the
owner must enable private vulnerability reporting and verify the button before
announcing the repository. Then use **Security → Advisories → Report a vulnerability**.
No personal email address is published and no unverified reporting inbox is claimed.

GitHub documents [how to enable private reporting](https://docs.github.com/en/code-security/how-tos/report-and-fix-vulnerabilities/configure-vulnerability-reporting/configure-for-a-repository).
No response-time or remediation SLA is promised.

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

## Checks before a release

Run `pnpm quality:check`, `pnpm audit`, the backend/sync/production suites and the
browser/PWA suites documented in the README. Run a redacted secret scanner against
both candidate files and all Git refs. Review the staged diff and generated output.
If a real credential was committed, revoke/rotate it before an authorized history
cleanup; deleting the file alone is insufficient. Never publish raw scanner logs,
test traces or production data as evidence.
