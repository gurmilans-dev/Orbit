import { expect, it } from 'vitest';
import {
  eventReminderSchema,
  appointmentExtras,
} from '../../../shared/appointments';
import { reminderMinutes, reminderQuantity } from '../../../shared/reminders';
import { eventFormValues, parseEventForm } from './event-form';
import { calendarEventSchema } from '../../../shared/domain';
import { reminderDue } from '../../../shared/notifications';

it('normalizes all units and accepts exact whole-minute fractional hours/days', () => {
  expect(reminderMinutes('60', 'minutes')).toBe(60);
  expect(reminderMinutes('1', 'hours')).toBe(60);
  expect(reminderMinutes('2', 'hours')).toBe(120);
  expect(reminderMinutes('1', 'days')).toBe(1440);
  expect(reminderMinutes('1.5', 'hours')).toBe(90);
  expect(reminderMinutes('0.5', 'days')).toBe(720);
  for (const [quantity, unit] of [
    ['10080', 'minutes'],
    ['168', 'hours'],
    ['7', 'days'],
  ] as const)
    expect(reminderMinutes(quantity, unit)).toBe(10080);
});

it('rejects empty, malformed, zero, negative, infinite, sub-minute and out-of-range custom durations', () => {
  for (const quantity of [
    '',
    ' ',
    '0',
    '-1',
    'NaN',
    'Infinity',
    'no',
    '0x10',
    '1e2',
    '1.5',
    '10081',
  ])
    expect(reminderMinutes(quantity, 'minutes')).toBeNaN();
  expect(reminderMinutes('0.001', 'hours')).toBeNaN();
  expect(reminderMinutes('169', 'hours')).toBeNaN();
  expect(reminderMinutes('8', 'days')).toBeNaN();
  expect(
    eventReminderSchema.parse({ id: crypto.randomUUID(), minutesBefore: 0 })
      .minutesBefore,
  ).toBe(0);
});

it('shared validation catches equivalent durations, zero duplicates and more than three reminders', () => {
  const entry = (minutesBefore: number) => ({
    id: crypto.randomUUID(),
    minutesBefore,
  });
  expect(
    appointmentExtras.reminders.safeParse([
      entry(reminderMinutes('60', 'minutes')),
      entry(reminderMinutes('1', 'hours')),
    ]).success,
  ).toBe(false);
  expect(
    appointmentExtras.reminders.safeParse([entry(0), entry(0)]).success,
  ).toBe(false);
  expect(
    appointmentExtras.reminders.safeParse([
      entry(0),
      entry(15),
      entry(60),
      entry(1440),
    ]).success,
  ).toBe(false);
  for (const minutes of [NaN, Infinity, -1, 0.5, 10081])
    expect(eventReminderSchema.safeParse(entry(minutes)).success).toBe(false);
});

it('every legacy positive minute offset roundtrips exactly into the new quantity/unit fields', () => {
  for (let minutes = 1; minutes <= 10080; minutes++) {
    const input = reminderQuantity(minutes);
    expect(reminderMinutes(input.quantity, input.unit)).toBe(minutes);
  }
  expect(reminderQuantity(120)).toEqual({ quantity: '2', unit: 'hours' });
  expect(reminderQuantity(10080)).toEqual({ quantity: '7', unit: 'days' });
  expect(reminderQuantity(5)).toEqual({ quantity: '5', unit: 'minutes' });
});

it('equivalent unit edits do not change reminder ids, precise event times or untouched-field patches', () => {
  const original = calendarEventSchema.parse({
    id: crypto.randomUUID(),
    title: 'Synthetic legacy reminder',
    startsAt: '2027-03-28T01:30:00.123Z',
    endsAt: '2027-03-28T02:30:00.456Z',
    timeZone: 'Europe/Rome',
    createdAt: '2026-10-25T12:00:00.000Z',
    updatedAt: '2026-10-25T12:00:00.000Z',
    reminders: [{ id: crypto.randomUUID(), minutesBefore: 60 }],
  });
  const seed = eventFormValues('2027-03-28', 'Europe/Rome', original);
  const same = {
    ...seed,
    reminders: seed.reminders.map((entry) => ({
      ...entry,
      minutesBefore: reminderMinutes('1', 'hours'),
    })),
  };
  expect(
    parseEventForm(same, seed, 'Europe/Rome', 'Europe/Rome', original),
  ).toEqual({});
  const changed = {
    ...seed,
    reminders: seed.reminders.map((entry) => ({
      ...entry,
      minutesBefore: reminderMinutes('2', 'days'),
    })),
  };
  expect(
    parseEventForm(changed, seed, 'Europe/Rome', 'Europe/Rome', original),
  ).toEqual({
    reminders: [{ ...original.reminders![0], minutesBefore: 2880 }],
  });
  expect(reminderDue(original.startsAt, reminderMinutes('1', 'days'))).toBe(
    Date.parse('2027-03-27T01:30:00.123Z'),
  );
});
