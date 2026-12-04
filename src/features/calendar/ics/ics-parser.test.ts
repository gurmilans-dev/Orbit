import { webcrypto } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { calendarEventDraftSchema } from '../../../types/domain';
import { IcsImportError, maxIcsBytes, parseIcs } from './ics-parser';

beforeEach(() => vi.stubGlobal('crypto', webcrypto));
afterEach(() => vi.unstubAllGlobals());
const calendar = (events: string, extra = '') =>
  `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Orbit//Synthetic tests//EN\r\n${extra}${events}\r\nEND:VCALENDAR`;
const event = (
  extra = '',
  times = 'DTSTART:20261202T090015Z\r\nDTEND:20261202T100030Z',
  uid = 'synthetic-invitation@example.test',
) =>
  `BEGIN:VEVENT\r\nUID:${uid}\r\nSUMMARY:Synthetic meeting\r\n${times}\r\n${extra}\r\nEND:VEVENT`;

describe('reviewed iCalendar import', () => {
  it('reads folded escaped text, UTC seconds, meeting links, locations and contacts without enabling alarms', async () => {
    const items = await parseIcs(
      calendar(
        event(
          'DESCRIPTION:Agenda\\, notes\\nJoin https://meet.google.com/abc-defg-hij\\nA folded\r\n  continuation\r\nLOCATION:Synthetic office\r\nORGANIZER;CN="Synthetic Organizer":mailto:organizer@example.test\r\nATTENDEE;CN="Synthetic Guest":mailto:guest@example.test\r\nURL:https://example.test/agenda\r\nBEGIN:VALARM\r\nACTION:DISPLAY\r\nTRIGGER:-PT15M\r\nDESCRIPTION:Reminder\r\nEND:VALARM',
        ),
      ),
      'Europe/Rome',
    );
    const item = items[0];
    expect(item?.status).toBe('ready');
    if (item?.status !== 'ready')
      throw new Error('Expected supported invitation');
    expect(item.draft).toMatchObject({
      startsAt: '2026-12-02T09:00:15.000Z',
      endsAt: '2026-12-02T10:00:30.000Z',
      meetingUrl: 'https://meet.google.com/abc-defg-hij',
      timeZone: 'UTC',
      reminders: [],
    });
    expect(item.draft.location).toBe('Synthetic office');
    expect(item.draft.description).toBe(
      'Agenda, notes\nJoin https://meet.google.com/abc-defg-hij\nA folded continuation',
    );
    expect(item.draft.contacts?.map((contact) => contact.email)).toEqual([
      'organizer@example.test',
      'guest@example.test',
    ]);
    expect(item.draft.links?.map((link) => link.url)).toEqual([
      'https://example.test/agenda',
    ]);
    expect(calendarEventDraftSchema.parse(item.draft)).toEqual(item.draft);
    expect(item.id).toMatch(/^[a-f0-9-]{14}5[a-f0-9-]+$/);
  });
  it('separates conference URLs and preserves ambiguous or oversized venues for manual review', async () => {
    const meeting = 'https://teams.microsoft.com/l/meetup-join/synthetic';
    const parse = async (location: string) => {
      const [item] = await parseIcs(
        calendar(event('DESCRIPTION:Original notes\r\nLOCATION:' + location)),
        'UTC',
      );
      if (item?.status !== 'ready')
        throw new Error('Expected reviewable event');
      return item;
    };
    const physical = await parse('Cafe\u0301\\,   Sala\r\n  Nord');
    expect(physical.draft.location).toBe('Caf\u00e9, Sala Nord');
    expect(physical.draft.description).toBe('Original notes');
    const remote = await parse(meeting);
    expect(remote.draft.location).toBeUndefined();
    expect(remote.draft.meetingUrl).toBe(meeting);
    for (const [source, expected] of [
      [meeting + ' or Hall', meeting + ' or Hall'],
      ['Microsoft Teams Meeting', 'Microsoft Teams Meeting'],
      ['meet.google.com/synthetic', 'meet.google.com/synthetic'],
      ['A\r\nLOCATION:B', 'A\nB'],
      ['x'.repeat(161), 'x'.repeat(161)],
    ] as const) {
      const uncertain = await parse(source);
      expect(uncertain.warnings).toContain('locationInNotes');
      expect(uncertain.draft.location).toBeUndefined();
      expect(uncertain.draft.description).toBe(
        'Original notes\n\nLocation: ' + expected,
      );
    }
  });
  it('uses the file timezone for floating times, otherwise the explicitly displayed viewing zone', async () => {
    const source = event(
      '',
      'DTSTART:20261202T090000\r\nDTEND:20261202T100000',
    );
    const file = (
      await parseIcs(
        calendar(source, 'X-WR-TIMEZONE:America/New_York\r\n'),
        'Europe/Rome',
      )
    )[0];
    const local = (await parseIcs(calendar(source), 'Europe/Rome'))[0];
    expect(file).toMatchObject({
      status: 'ready',
      draft: {
        startsAt: '2026-12-02T14:00:00.000Z',
        timeZone: 'America/New_York',
      },
      warnings: ['floating'],
    });
    expect(local).toMatchObject({
      status: 'ready',
      draft: { startsAt: '2026-12-02T08:00:00.000Z', timeZone: 'Europe/Rome' },
      warnings: ['floating'],
    });
  });
  it('preserves nominal days and elapsed hours across DST, and uses the specified first repeated occurrence', async () => {
    for (const [duration, expected] of [
      ['P1D', '2026-03-29T08:00:00.000Z'],
      ['PT24H', '2026-03-29T09:00:00.000Z'],
    ]) {
      expect(
        (
          await parseIcs(
            calendar(
              event(
                '',
                `DTSTART;TZID=Europe/Rome:20260328T100000\r\nDURATION:${duration}`,
              ),
            ),
            'Europe/Rome',
          )
        )[0],
      ).toMatchObject({ status: 'ready', draft: { endsAt: expected } });
    }
    expect(
      (
        await parseIcs(
          calendar(
            event(
              '',
              'DTSTART;TZID=Europe/Rome:20261025T023000\r\nDTEND;TZID=Europe/Rome:20261025T033000',
            ),
          ),
          'Europe/Rome',
        )
      )[0],
    ).toMatchObject({
      status: 'ready',
      draft: {
        startsAt: '2026-10-25T00:30:00.000Z',
        endsAt: '2026-10-25T02:30:00.000Z',
      },
      warnings: ['ambiguous'],
    });
  });
  it('resolves a file-local custom timezone without polluting later imports', async () => {
    const definition =
      'BEGIN:VTIMEZONE\r\nTZID:Synthetic Windows Zone\r\nBEGIN:STANDARD\r\nDTSTART:19700101T000000\r\nTZOFFSETFROM:+0100\r\nTZOFFSETTO:+0100\r\nEND:STANDARD\r\nEND:VTIMEZONE\r\n';
    const source = event(
      '',
      'DTSTART;TZID=Synthetic Windows Zone:20261202T100000\r\nDTEND;TZID=Synthetic Windows Zone:20261202T110000',
    );
    expect(
      (await parseIcs(calendar(source, definition), 'Europe/Rome'))[0],
    ).toMatchObject({
      status: 'ready',
      draft: { startsAt: '2026-12-02T09:00:00.000Z', timeZone: 'Europe/Rome' },
      warnings: ['convertedZone'],
    });
    expect((await parseIcs(calendar(source), 'Europe/Rome'))[0]).toMatchObject({
      status: 'unsupported',
      reason: 'timeZone',
    });
  });
  it('rejects invalid dates, DST gaps, missing or negative duration, unknown zones and ambiguous duplicate fields', async () => {
    for (const times of [
      'DTSTART:20260230T090000Z\r\nDTEND:20260301T090000Z',
      'DTSTART;TZID=Europe/Rome:20260329T023000\r\nDTEND;TZID=Europe/Rome:20260329T040000',
      'DTSTART:20261202T090000Z',
      'DTSTART:20261202T090000Z\r\nDURATION:-PT1H',
      'DTSTART;TZID=Unknown/Zone:20261202T090000\r\nDTEND:20261202T100000Z',
      'DTSTART:20261202T090000Z\r\nDTSTART:20261202T080000Z\r\nDTEND:20261202T100000Z',
      'DTSTART:20261202T090000Z\r\nDTEND:20261202T100000Z\r\nDURATION:PT1H',
    ])
      expect(
        (await parseIcs(calendar(event('', times)), 'Europe/Rome'))[0]?.status,
      ).toBe('unsupported');
  });
  it('reports all-day dates, complete recurring groups, replies and cancellations without inventing standalone appointments', async () => {
    expect(
      (
        await parseIcs(
          calendar(
            event(
              '',
              'DTSTART;VALUE=DATE:20261202\r\nDTEND;VALUE=DATE:20261203',
            ),
          ),
          'Europe/Rome',
        )
      )[0],
    ).toMatchObject({ status: 'unsupported', reason: 'allDay' });
    const series = await parseIcs(
      calendar(
        `${event('RRULE:FREQ=WEEKLY;COUNT=4')}\r\n${event('RECURRENCE-ID:20261209T090015Z')}`,
      ),
      'Europe/Rome',
    );
    expect(
      series.map((item) => item.status === 'unsupported' && item.reason),
    ).toEqual(['recurring', 'recurring']);
    expect(
      (
        await parseIcs(calendar(event(), 'METHOD:CANCEL\r\n'), 'Europe/Rome')
      )[0],
    ).toMatchObject({ status: 'unsupported', reason: 'cancelled' });
    expect(
      (await parseIcs(calendar(event(), 'METHOD:REPLY\r\n'), 'Europe/Rome'))[0],
    ).toMatchObject({ status: 'unsupported', reason: 'method' });
  });
  it('derives stable identities from UID and safely falls back to content without persisting the original file', async () => {
    const first = (await parseIcs(calendar(event()), 'Europe/Rome'))[0];
    const updated = (
      await parseIcs(
        calendar(event('DESCRIPTION:Updated context')),
        'Europe/Rome',
      )
    )[0];
    expect(first?.status === 'ready' && first.id).toEqual(
      updated?.status === 'ready' && updated.id,
    );
    const withoutUid = calendar(event()).replace(/UID:.*\r\n/, '');
    const a = (await parseIcs(withoutUid, 'Europe/Rome'))[0];
    const b = (await parseIcs(withoutUid, 'Europe/Rome'))[0];
    expect(a?.status === 'ready' && a.id).toEqual(
      b?.status === 'ready' && b.id,
    );
    expect(JSON.stringify(first)).not.toContain(
      'synthetic-invitation@example.test',
    );
  });
  it('omits unsafe links and invalid contacts, preserves hostile text as text, and never truncates domain content silently', async () => {
    const item = (
      await parseIcs(
        calendar(
          event(
            'DESCRIPTION:<img src="https://example.test/tracker">\\nhttps://user:secret@example.test/meeting\r\nURL:javascript:alert(1)\r\nATTENDEE:mailto:invalid',
          ),
        ),
        'Europe/Rome',
      )
    )[0];
    expect(item).toMatchObject({
      status: 'ready',
      warnings: ['extras'],
      draft: { contacts: [], links: [] },
    });
    expect(item?.status === 'ready' && item.draft.description).toContain(
      '<img',
    );
    const longTitle = calendar(event()).replace(
      'SUMMARY:Synthetic meeting',
      `SUMMARY:${'A'.repeat(201)}`,
    );
    expect((await parseIcs(longTitle, 'Europe/Rome'))[0]?.status).toBe(
      'unsupported',
    );
  });
  it('bounds file bytes, line length, event count and nesting, and rejects broken or empty calendars', async () => {
    for (const [source, code] of [
      ['x'.repeat(maxIcsBytes + 1), 'tooLarge'],
      [calendar(''), 'empty'],
      [calendar(event()).replace('END:VEVENT', 'END:VTODO'), 'invalid'],
      [
        calendar(Array.from({ length: 501 }, () => event()).join('\r\n')),
        'tooMany',
      ],
      ['not a calendar', 'invalid'],
      [calendar('BEGIN:VTODO\r\n'.repeat(10)), 'invalid'],
    ])
      await expect(parseIcs(source ?? '', 'Europe/Rome')).rejects.toMatchObject(
        { code },
      );
    await expect(
      parseIcs(calendar(event()), 'Not/AZone'),
    ).rejects.toBeInstanceOf(IcsImportError);
  });
});
