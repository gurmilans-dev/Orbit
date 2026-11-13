import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, it, vi } from 'vitest';
import { readPlannerView, readStartPage } from './navigation-preferences';
import {
  NavigationPreferencesProvider,
  PlannerSessionProvider,
} from './NavigationPreferencesProvider';
import {
  useNavigationPreferences,
  usePlannerSession,
} from './navigation-context';

beforeEach(() => localStorage.clear());

function Probe() {
  const preferences = useNavigationPreferences();
  const session = usePlannerSession();
  return (
    <>
      <output>{`${preferences.getStartPage()} / ${preferences.getPlannerView()} / ${session.date ?? 'today'}`}</output>
      <button
        onClick={() => {
          preferences.setStartPage('planner');
          preferences.setPlannerView('month');
          session.setDate('2026-12-31');
        }}
      >
        Change
      </button>
      <p>
        {preferences.startFeedback} {preferences.viewFeedback}
      </p>
    </>
  );
}
function Tree({ workspace = 'guest' }: { workspace?: string }) {
  return (
    <NavigationPreferencesProvider>
      <PlannerSessionProvider key={workspace}>
        <Probe />
      </PlannerSessionProvider>
    </NavigationPreferencesProvider>
  );
}
it('validates unavailable or malformed stored preferences and uses compatible defaults', () => {
  localStorage.setItem('orbit.start-page', '/settings');
  localStorage.setItem('orbit.planner-view', 'unknown');
  expect(readStartPage()).toBe('today');
  expect(readPlannerView()).toBe('calendar');
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new Error('Synthetic read denial');
  });
  expect(readStartPage()).toBe('today');
  expect(readPlannerView()).toBe('calendar');
});
it('preserves failed writes during the visit and resets only the date at an account boundary', async () => {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('Synthetic quota');
  });
  const tree = render(<Tree />);
  await userEvent.click(screen.getByRole('button', { name: 'Change' }));
  expect(screen.getByRole('status')).toHaveTextContent(
    'planner / month / 2026-12-31',
  );
  expect(screen.getByText('unsaved unsaved')).toBeInTheDocument();
  tree.rerender(<Tree workspace="other-account" />);
  expect(screen.getByRole('status')).toHaveTextContent(
    'planner / month / today',
  );
  tree.unmount();
  render(<Tree />);
  expect(screen.getByRole('status')).toHaveTextContent(
    'today / calendar / today',
  );
});
it('stores device preferences but not the date; subsequent reads observe another tab without events', async () => {
  const tree = render(<Tree />);
  await userEvent.click(screen.getByRole('button', { name: 'Change' }));
  tree.unmount();
  render(<Tree />);
  expect(screen.getByRole('status')).toHaveTextContent(
    'planner / month / today',
  );
  act(() => localStorage.setItem('orbit.planner-view', 'agenda'));
  expect(readPlannerView()).toBe('agenda');
  expect(Object.keys(localStorage).sort()).toEqual([
    'orbit.planner-view',
    'orbit.start-page',
  ]);
});
