# Orbit

Orbit is a personal planner for tasks, appointments, and routines. It stores data
in the browser and works without an account. An optional self-hosted server syncs
data between devices.

![Orbit Planner showing a month of appointments and the selected day's tasks](docs/screenshots/planner-month.png)

- **Today** shows scheduled and overdue tasks, favourites, and completed work.
  Capture a note to Inbox and turn it into a task when you are ready.
- **Planner** has Calendar, Agenda, and Month views. Search titles, notes, and places, or preview a downloaded `.ics` file before adding its appointments.
- An appointment can have a street address and an online meeting link. Open its
  details to copy the address or get directions. Choose Google Maps or Apple Maps
  in Settings on each device.
- **Habits and projects** keep routines, goals, and project work alongside your
  calendar. Weekly Review uses recorded task completions and habit check-ins.

Orbit has English and Italian interfaces, light and dark themes, and device
settings for the start page and Planner view.

## Run locally

Use Node.js 24 (24.15.0 or later within that major) and pnpm 12.10.1. Install the
pinned pnpm with `npm install --global pnpm@12.10.1` if needed.

```sh
git clone https://github.com/gurmilans-dev/Orbit.git
cd Orbit
pnpm install --frozen-lockfile --strict-peer-dependencies
pnpm dev
```

Open [Orbit on localhost](http://127.0.0.1:5173). Guest mode needs only the
frontend. To try installation and offline reopening, run `pnpm build` and
`pnpm preview`, then open [the production preview](http://127.0.0.1:4173).
For phone installation, open your HTTPS address and follow the installation
instructions in Settings. [Installation guide](docs/PHASE7.md)

### Accounts and device sync

With Docker Compose running, start the local stack.

```sh
pnpm dev:full
```

The command starts MySQL and Mailpit, applies database migrations, and runs the
API and frontend. Create an account in Settings and open
[Mailpit](http://127.0.0.1:8025) for verification and password-reset emails.
The development stack uses MySQL on 3308, SMTP on 1025, and the API on 3001.

Each signed-in device keeps a local copy. Edits made offline sync after
reconnection. When two devices edit the same record, Orbit keeps both versions
available for review. You can copy an existing guest workspace into an account
from Settings. [Account and sync guide](docs/PHASE7.md)

Verified accounts can opt into appointment push reminders per device. Push
requires Web Push keys, an HTTPS origin for remote access, and a running reminder
worker. Guest reminders appear while Orbit is open.
[Reminder setup](docs/PHASE8.md) · [Server configuration](docs/CONFIGURATION.md)

## Data and backups

- Guest data stays in IndexedDB for the current browser profile and origin.
  Clearing site data removes the local workspace. Use Settings to export a JSON
  backup and review an import before replacing data.
- Sync sends account records to the server you configure. Signing out hides the
  workspace while preserving its local cache and pending edits. Local data and
  exported backups are readable by anyone with access to the profile or file.
- Calendar import reads the file on the device. It copies selected timed events
  once. Recurring series, all-day events, and mailbox sync are outside the import
  flow. [Calendar import guide](docs/ICS_IMPORT.md)

## Development

The frontend uses React, TypeScript, Vite, and Dexie. The optional Fastify API
stores account data in MySQL. Client and server share data contracts in
`shared/`. The production service worker lives in `service-worker/`.

| Path      | Contents                                             |
| --------- | ---------------------------------------------------- |
| `src/`    | App screens, IndexedDB repositories, and sync client |
| `server/` | API, SQL migrations, and reminder worker             |
| `shared/` | Validation and API contracts                         |
| `tests/`  | Browser, PWA, sync, and repository tests             |

Install the repository hooks with `pnpm hooks:install` before contributing.

| Command                | Checks                                                                        |
| ---------------------- | ----------------------------------------------------------------------------- |
| `pnpm quality:check`   | Formatting, lint, types, unit tests, production build, and distribution audit |
| `pnpm test:e2e`        | Browser regressions in Chromium, Firefox, and WebKit                          |
| `pnpm test:server`     | Backend integration against local MySQL and Mailpit                           |
| `pnpm test:sync`       | Offline outbox and multi-device sync                                          |
| `pnpm test:pwa`        | Production worker, accounts, offline reopening, and updates                   |
| `pnpm test:production` | Same-origin API and production static serving                                 |

Install test browsers with `pnpm exec playwright install chromium firefox webkit`.
Run `pnpm build` before the E2E suite. Backend, sync, and PWA tests use disposable
databases and test mail. [Contributing guide](CONTRIBUTING.md) ·
[CI results](https://github.com/gurmilans-dev/Orbit/actions)

## Documentation map

- Setup and operation. [Configuration](docs/CONFIGURATION.md),
  [accounts and offline sync](docs/PHASE7.md), and
  [appointments and reminders](docs/PHASE8.md).
- Project design. [Project context](docs/PROJECT_CONTEXT.md),
  [roadmap](docs/ROADMAP.md), [decisions](docs/DECISIONS.md), and
  [design system](docs/DESIGN_SYSTEM.md).
- Release and security. [Publication checks](docs/PUBLICATION.md),
  [release readiness](docs/RELEASE_READINESS.md), and
  [security reporting](SECURITY.md).
- Repository instructions. [AGENTS.md](AGENTS.md) defines the working conventions.
  [CLAUDE.md](CLAUDE.md) imports them. See the
  [AGENTS.md discovery rules](https://learn.chatgpt.com/docs/agent-configuration/agents-md)
  and [CLAUDE.md import syntax](https://code.claude.com/docs/en/memory#import-additional-files).

## License

Orbit's source is available under the [MIT License](LICENSE).
[Third-party notices](THIRD_PARTY_NOTICES.md) cover bundled libraries, fonts,
and other materials.
