import { describe, expect, it } from 'vitest';
import { resolveInitialEntry } from './initial-entry';

const origin = 'https://orbit.example.test/';
describe('initial installed app entry', () => {
  it.each(['today', 'planner'] as const)(
    'resolves marked and legacy standalone entry to %s',
    (page) => {
      expect(resolveInitialEntry(`${origin}?launch=pwa`, true, page)).toBe(
        `${origin}#/${page}`,
      );
      expect(resolveInitialEntry(`${origin}#/today`, true, page)).toBe(
        `${origin}#/${page}`,
      );
      expect(
        resolveInitialEntry(`${origin}?launch=pwa#/today`, true, page),
      ).toBe(`${origin}#/${page}`);
    },
  );
  it.each([
    '#/today',
    '#/planner',
    '#/settings',
    '#/planner?event=synthetic&account=synthetic',
  ])('preserves explicit browser link %s', (hash) => {
    expect(resolveInitialEntry(`${origin}${hash}`, false, 'planner')).toBe(
      `${origin}${hash}`,
    );
  });
  it.each([
    '#/planner?event=synthetic&account=synthetic',
    '#/today?event=synthetic',
    '#/settings',
    '#/inbox',
  ])(
    'preserves installed deep link %s and removes only the launch marker',
    (hash) => {
      expect(
        resolveInitialEntry(`${origin}?launch=pwa${hash}`, true, 'today'),
      ).toBe(`${origin}${hash}`);
    },
  );
  it('preserves unrelated parameters and normal standalone destinations', () => {
    expect(
      resolveInitialEntry(
        `${origin}?launch=pwa&token=synthetic#/today`,
        true,
        'planner',
      ),
    ).toBe(`${origin}?token=synthetic#/today`);
    expect(
      resolveInitialEntry(`${origin}?token=synthetic#/today`, true, 'planner'),
    ).toBe(`${origin}?token=synthetic#/today`);
    expect(resolveInitialEntry(`${origin}#/planner`, true, 'today')).toBe(
      `${origin}#/planner`,
    );
  });
});
