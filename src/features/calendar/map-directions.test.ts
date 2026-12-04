import { expect, it, vi } from 'vitest';
import {
  locationSchema,
  normalizeLocation,
  isMapDestination,
} from '../../../shared/appointments';
import {
  directionsUrl,
  readMapsProvider,
  saveMapsProvider,
} from './map-directions';

it('counts Unicode code points after NFC and whitespace normalization', () => {
  expect(normalizeLocation('  Cafe\u0301\t Nord ')).toBe('Caf\u00e9 Nord');
  expect(locationSchema.safeParse('\u{1f3db}'.repeat(160)).success).toBe(true);
  for (const invalid of [
    '\u{1f3db}'.repeat(161),
    '',
    'a\u0000b',
    '\ud800',
    null,
  ]) {
    expect(locationSchema.safeParse(invalid).success).toBe(false);
  }
  expect(isMapDestination('Online https://meet.google.com/example')).toBe(
    false,
  );
});
it('encodes the entire address as one inert destination on each fixed host', () => {
  const address = 'Synthetic &destination=elsewhere #1? <label> / %';
  for (const provider of ['google', 'apple'] as const) {
    const url = new URL(directionsUrl(address, provider));
    expect(url.protocol).toBe('https:');
    expect(url.host).toBe(
      provider === 'google' ? 'www.google.com' : 'maps.apple.com',
    );
    expect(url.searchParams.getAll('destination')).toEqual([address]);
    expect(url.hash).toBe('');
    expect([...url.searchParams.keys()]).toEqual(
      provider === 'google' ? ['api', 'destination'] : ['destination'],
    );
  }
});
it('remembers the provider on this device and keeps the choice if storage is blocked', () => {
  vi.spyOn(Storage.prototype, 'getItem').mockReturnValue('unrecognized');
  expect(readMapsProvider()).toBe('google');
  const write = vi
    .spyOn(Storage.prototype, 'setItem')
    .mockImplementationOnce(() => {
      throw new Error('Blocked');
    });
  try {
    expect(saveMapsProvider('apple')).toBe(false);
    expect(readMapsProvider()).toBe('apple');
    expect(saveMapsProvider('google')).toBe(true);
    expect(write).toHaveBeenLastCalledWith('orbit.maps-provider', 'google');
  } finally {
    vi.restoreAllMocks();
  }
});
