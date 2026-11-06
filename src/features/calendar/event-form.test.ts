import { describe, expect, it } from 'vitest';
import type { CalendarEvent } from '../../types/domain';
import {
  eventFormDuration,
  eventFormValues,
  moveEventStart,
  parseEventForm,
} from './event-form';

const event: CalendarEvent = {
  id: '11111111-1111-4111-8111-111111111111',
  title: 'Synthetic precise appointment',
  startsAt: '2026-10-19T08:00:12.345Z',
  endsAt: '2026-10-19T09:00:34.567Z',
  timeZone: 'Europe/Rome',
  createdAt: '2026-10-18T10:00:00.000Z',
  updatedAt: '2026-10-18T10:00:00.000Z',
};
describe('direct appointment scheduling', () => {
  it('needs only a new date and start time to move the default one-hour range', () => {
    const seed = eventFormValues('2026-10-25', 'Europe/Rome');
    const tomorrow = moveEventStart(
      seed,
      { startDate: '2026-10-26' },
      'Europe/Rome',
      3_600_000,
    );
    const next = moveEventStart(
      tomorrow,
      { startTime: '15:00' },
      'Europe/Rome',
      3_600_000,
    );
    expect(next).toMatchObject({
      startDate: '2026-10-26',
      startTime: '15:00',
      endDate: '2026-10-26',
      endTime: '16:00',
      startChoice: '',
      endChoice: '',
    });
    expect(
      parseEventForm(
        { ...next, title: 'Tomorrow at three' },
        seed,
        'Europe/Rome',
        'Europe/Rome',
      ),
    ).toMatchObject({
      startsAt: '2026-10-26T14:00:00.000Z',
      endsAt: '2026-10-26T15:00:00.000Z',
    });
  });
  it('retains an adjusted duration and carries an end across midnight explicitly', () => {
    const values = {
      ...eventFormValues('2026-10-26', 'Europe/Rome'),
      endTime: '09:30',
    };
    const duration = eventFormDuration(values, 'Europe/Rome');
    expect(duration).toBe(1_800_000);
    expect(
      moveEventStart(values, { startTime: '23:45' }, 'Europe/Rome', duration!),
    ).toMatchObject({
      startDate: '2026-10-26',
      endDate: '2026-10-27',
      endTime: '00:15',
    });
  });
  it('keeps gap and repeated times unresolved until an explicit valid choice', () => {
    const seed = eventFormValues('2026-10-25', 'Europe/Rome');
    const repeated = moveEventStart(
      seed,
      { startTime: '02:30' },
      'Europe/Rome',
      3_600_000,
    );
    expect(repeated.startChoice).toBe('');
    expect(() =>
      parseEventForm(
        { ...repeated, title: 'Repeat' },
        seed,
        'Europe/Rome',
        'Europe/Rome',
      ),
    ).toThrow('occurs twice');
    const first = moveEventStart(
      repeated,
      { startChoice: '2026-10-25T00:30:00.000Z' },
      'Europe/Rome',
      3_600_000,
    );
    expect(first).toMatchObject({
      endTime: '02:30',
      endChoice: '2026-10-25T01:30:00.000Z',
    });
    const second = moveEventStart(
      repeated,
      { startChoice: '2026-10-25T01:30:00.000Z' },
      'Europe/Rome',
      3_600_000,
    );
    expect(second).toMatchObject({ endTime: '03:30', endChoice: '' });
    const gapSeed = eventFormValues('2026-03-29', 'Europe/Rome');
    const gap = moveEventStart(
      gapSeed,
      { startTime: '02:30' },
      'Europe/Rome',
      3_600_000,
    );
    expect(() =>
      parseEventForm(
        { ...gap, title: 'Gap' },
        gapSeed,
        'Europe/Rome',
        'Europe/Rome',
      ),
    ).toThrow('does not exist');
  });
});
describe('appointment editing across timezones and clock changes', () => {
  it('preserves precise ordinary instants when time controls are returned to their original values', () => {
    const seed = eventFormValues('2026-10-19', 'Europe/Rome', event);
    // Date/time controls clear occurrence selection on edits; an ordinary hour has no visible selection.
    const restored = {
      ...seed,
      title: 'Renamed after correcting input',
      startChoice: '',
      endChoice: '',
    };
    expect(
      parseEventForm(restored, seed, 'Europe/Rome', 'Europe/Rome', event),
    ).toEqual({ title: 'Renamed after correcting input' });
  });
  it('title/description edits in another timezone do not rewrite either instant or the origin zone', () => {
    const seed = eventFormValues('2026-10-19', 'America/New_York', event);
    expect(seed.startTime).toBe('04:00');
    expect(
      parseEventForm(
        { ...seed, title: 'Renamed', description: 'Context' },
        seed,
        'America/New_York',
        'America/New_York',
        event,
      ),
    ).toEqual({ title: 'Renamed', description: 'Context' });
    expect(
      parseEventForm(seed, seed, 'America/New_York', 'Asia/Tokyo', event),
    ).toEqual({});
  });
  it('changing just the end preserves the precise start and records the viewing zone', () => {
    const seed = eventFormValues('2026-10-19', 'America/New_York', event);
    const patch = parseEventForm(
      { ...seed, endTime: '06:00', endChoice: '' },
      seed,
      'America/New_York',
      'America/New_York',
      event,
    );
    expect(patch).toEqual({
      endsAt: '2026-10-19T10:00:00.000Z',
      timeZone: 'America/New_York',
    });
  });
  it('rejects timezone drift for changed time fields while retaining values', () => {
    const seed = eventFormValues('2026-10-19', 'Europe/Rome', event);
    expect(() =>
      parseEventForm(
        { ...seed, endTime: '12:00' },
        seed,
        'Europe/Rome',
        'America/New_York',
        event,
      ),
    ).toThrow('timezone changed');
  });
  it('requires an explicit end date and strictly positive duration', () => {
    const seed = eventFormValues('2026-10-19', 'Europe/Rome');
    expect(() =>
      parseEventForm(
        { ...seed, title: 'Overnight', startTime: '23:00', endTime: '01:00' },
        seed,
        'Europe/Rome',
        'Europe/Rome',
      ),
    ).toThrow('later than');
    expect(
      parseEventForm(
        {
          ...seed,
          title: 'Overnight',
          startTime: '23:00',
          endDate: '2026-10-20',
          endTime: '01:00',
        },
        seed,
        'Europe/Rome',
        'Europe/Rome',
      ),
    ).toMatchObject({
      startsAt: '2026-10-19T21:00:00.000Z',
      endsAt: '2026-10-19T23:00:00.000Z',
    });
  });
  it('keeps the selected occurrence and sub-minute precision on an unchanged repeated time', () => {
    const repeated = {
      ...event,
      startsAt: '2026-10-25T01:30:12.345Z',
      endsAt: '2026-10-25T02:30:34.567Z',
    };
    const seed = eventFormValues('2026-10-25', 'Europe/Rome', repeated);
    expect(seed.startChoice).toBe('2026-10-25T01:30:00.000Z');
    expect(
      parseEventForm(
        { ...seed, title: 'Renamed' },
        seed,
        'Europe/Rome',
        'Europe/Rome',
        repeated,
      ),
    ).toEqual({ title: 'Renamed' });
    expect(
      parseEventForm(
        { ...seed, startChoice: '2026-10-25T00:30:00.000Z' },
        seed,
        'Europe/Rome',
        'Europe/Rome',
        repeated,
      ),
    ).toEqual({
      startsAt: '2026-10-25T00:30:00.000Z',
      timeZone: 'Europe/Rome',
    });
  });
});
