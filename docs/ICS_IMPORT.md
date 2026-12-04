# Import calendar invitations

In **Planner → Import .ics**, choose an invitation downloaded from an email or
a calendar export. Review the dates, locations, notes, meeting links and contacts, select the
appointments to keep, then confirm **Import selected**. Nothing is written before
confirmation. The first imported day is selected without changing the Planner view.
Imported appointments use the usual detail, Join, Edit, Delete, reminders and backup
flows. Add reminders explicitly afterward in the appointment editor.

## Privacy and offline use

The UTF-8 file is parsed on the device, including while offline in a previously
cached PWA. No mailbox connection, Google/Microsoft authorization, AI service or
file upload is involved. Attachments are ignored, notes are displayed as text, and
saved links are never fetched automatically. Only selected appointments enter the
active workspace; account appointments then follow the existing synchronization
and storage rules. The original file/name, UID and unsupported components are not
persisted. Imported notes, contacts and links are personal data in ordinary backups.
Importing neither accepts an invitation nor sends an RSVP or email.

## Supported data and explicit limits

- One `.ics` file up to 1 MiB, 500 VEVENTs, 40,000 unfolded lines, eight component
  levels and 64,000 characters per unfolded line. Preview renders 50 entries at a time.
- Single timed events with DTSTART and a positive DTEND or DURATION; seconds,
  multi-day intervals, UTC and IANA timezones are preserved. Floating times use a
  valid X-WR-TIMEZONE or the viewing zone captured when opening the import dialog.
  The preview names this behavior. Nonexistent DST times are rejected; repeated
  times use the first occurrence under RFC 5545 and show a warning. Nominal-day
  durations in IANA zones follow civil days, while hours remain elapsed time.
- Custom timezone identifiers require an embedded VTIMEZONE and round-trip validation;
  their instants are stored in the viewing zone with a conversion warning. Nominal
  day/week durations in custom zones are rejected rather than computed in another zone.
- Title, plain-text description/location, supported meeting URLs, up to ten HTTP(S)
  resources without credentials and ten validated organizer/attendee email contacts.
  Invalid/over-limit extras produce a warning. Over-limit title/notes are rejected
  rather than silently truncated. File alarms are not activated.
- A single physical LOCATION becomes the editable place. DESCRIPTION supplies the
  notes. A supported conference URL in LOCATION becomes a meeting link. Multiple
  locations, mixed text and links, or a place longer than 160 Unicode code points
  stay in the notes with a preview warning. Folded lines and escaped punctuation
  are decoded before these checks. Existing imports retain their original notes.
- All-day events, recurring series including detached exceptions, cancellations,
  replies, invalid intervals and unresolved zones remain visibly unavailable.
  Nothing is converted into a partial series, invented time or deletion.

This is a one-time copy, not a calendar subscription: later changes/cancellations
from an organizer do not update Orbit. A file containing multiple versions of one
UID is rejected per affected entry. Import a single current version instead.

## Duplicate protection and persistence

A UUIDv5 in a fixed import namespace derives from the invitation UID, with a
title/start/end fallback when UID is absent. This is identity matching, never an
authorization mechanism. No original UID is stored. The same UID is skipped even
after local edits; import does not overwrite existing appointments. A normalized
title plus exact start/end also detects possible equivalents created manually or
with different UIDs. Possible duplicates are conservatively unavailable in preview.

The write transaction rechecks duplicates and commits all selected additions with
one durable outbox group, or none if any record/outbox write fails. The preview and
selection remain available for retry. Existing account tombstones/conflicts remain
authoritative: reimporting a previously synchronized deletion cannot bypass server
revision checks. Locations use database v9 and portable backup v8. Guest use remains local.

## Engineering

Standards parsing uses pinned, unmodified `ical.js` 2.2.1 (MPL-2.0), without global
timezone registration. See [third-party notices](../THIRD_PARTY_NOTICES.md) for
license/source availability. Parsing, domain validation, transactional persistence
and presentation remain separate. The existing account-keyed StorageProvider resets
the import on account change; unfinished file reads are ignored after replacement/close.

Relevant checks:

```sh
pnpm quality:check
pnpm exec playwright test tests/e2e/ics-import.spec.ts
pnpm test:sync
node scripts/pwa-fixtures.mjs
pnpm exec playwright test --config playwright.pwa.config.ts tests/pwa/ics-import.spec.ts
```

Sync/PWA fixtures require isolated MySQL and Mailpit as documented in
[Phase 7](PHASE7.md). [Project context](PROJECT_CONTEXT.md) owns actual outcomes
and unavailable physical-phone checks.
