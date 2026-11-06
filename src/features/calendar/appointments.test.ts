import { expect, it } from 'vitest';
import { calendarEventSchema } from '../../../shared/domain';
import {
  appointmentUrlSchema,
  contactMailto,
} from '../../../shared/appointments';
import { eventFormValues, parseEventForm } from './event-form';
const event = () =>
  calendarEventSchema.parse({
    id: crypto.randomUUID(),
    title: 'Synthetic meeting',
    startsAt: '2026-10-25T00:30:00.123Z',
    endsAt: '2026-10-25T02:30:00.456Z',
    timeZone: 'Europe/Rome',
    createdAt: '2026-10-19T09:00:00.000Z',
    updatedAt: '2026-10-19T09:00:00.000Z',
  });
it('accepts explicit web links, rejects executable and credential-bearing URLs, and encodes email drafts', () => {
  for (const value of [
    'javascript:alert(1)',
    'data:text/html,hello',
    'file:///etc/passwd',
    'https://user:secret@example.test/x',
    'www.example.test',
  ])
    expect(appointmentUrlSchema.safeParse(value).success).toBe(false);
  expect(
    appointmentUrlSchema.parse(' https://example.test/meeting?q=a%20b '),
  ).toBe('https://example.test/meeting?q=a%20b');
  const href = contactMailto('person+tag@example.test', 'Meet & discuss? #1');
  expect(href).toBe(
    'mailto:person%2Btag%40example.test?subject=Meet%20%26%20discuss%3F%20%231',
  );
});
it('bounds collections, preserves stable identifiers and rejects duplicate reminder offsets', () => {
  const saved = event();
  const reminders = [0, 15, 10080].map((minutesBefore) => ({
    id: crypto.randomUUID(),
    minutesBefore,
  }));
  expect(calendarEventSchema.parse({ ...saved, reminders }).reminders).toEqual(
    reminders,
  );
  expect(
    calendarEventSchema.safeParse({
      ...saved,
      reminders: [...reminders, { id: crypto.randomUUID(), minutesBefore: 30 }],
    }).success,
  ).toBe(false);
  expect(
    calendarEventSchema.safeParse({
      ...saved,
      reminders: [
        { id: crypto.randomUUID(), minutesBefore: 15 },
        { id: crypto.randomUUID(), minutesBefore: 15 },
      ],
    }).success,
  ).toBe(false);
  expect(
    calendarEventSchema.safeParse({
      ...saved,
      links: Array.from({ length: 11 }, () => ({
        id: crypto.randomUUID(),
        label: 'Resource',
        url: 'https://example.test',
      })),
    }).success,
  ).toBe(false);
});
it('changing resources patches only that field and keeps repeated-time precision and untouched remote fields', () => {
  const original = event();
  const seed = eventFormValues('2026-10-25', 'Europe/Rome', original);
  const links = [
    {
      id: crypto.randomUUID(),
      label: 'Notes',
      url: 'https://example.test/notes',
    },
  ];
  expect(
    parseEventForm(
      { ...seed, links },
      seed,
      'Europe/Rome',
      'America/New_York',
      original,
    ),
  ).toEqual({ links });
  expect(
    parseEventForm(
      { ...seed, title: 'Renamed' },
      seed,
      'Europe/Rome',
      'Europe/Rome',
      original,
    ),
  ).toEqual({ title: 'Renamed' });
});
