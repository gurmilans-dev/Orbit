import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router';
import { StorageContext } from '../../app/providers/storage-context';
import {
  NavigationPreferencesProvider,
  PlannerSessionProvider,
} from '../../app/providers/NavigationPreferencesProvider';
import { readPlanningData } from '../../db/repositories/daily-plans';
import { readCalendarEvents } from '../../db/repositories/calendar-events';
import { readHabitData } from '../../db/repositories/habits';
import { calendarEventSchema } from '../../types/domain';
import { PlannerPage } from './PlannerPage';
import { PersistenceError } from '../../db/storage-errors';

vi.mock('../../lib/use-local-day', () => ({ useLocalDay: () => '2026-10-19' }));
vi.mock('../../lib/use-viewing-time-zone', () => ({
  useViewingTimeZone: () => 'Europe/Rome',
}));
vi.mock('../../db/repositories/daily-plans', () => ({
  readPlanningData: vi.fn(),
}));
vi.mock('../../db/repositories/calendar-events', () => ({
  readCalendarEvents: vi.fn(),
  deleteCalendarEvent: vi.fn(),
}));
vi.mock('../../db/repositories/habits', () => ({ readHabitData: vi.fn() }));

const event = calendarEventSchema.parse({
  id: crypto.randomUUID(),
  title: 'Synthetic visible appointment',
  startsAt: '2026-10-19T08:00:00.000Z',
  endsAt: '2026-10-19T09:00:00.000Z',
  timeZone: 'Europe/Rome',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
});

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem('orbit.planner-view', 'month');
  vi.mocked(readPlanningData)
    .mockReset()
    .mockResolvedValue({ tasks: [], plans: [] });
  vi.mocked(readCalendarEvents).mockReset().mockResolvedValue([event]);
  vi.mocked(readHabitData)
    .mockReset()
    .mockResolvedValue({ habits: [], completions: [] });
});
function renderMonth() {
  return render(
    <MemoryRouter>
      <NavigationPreferencesProvider>
        <PlannerSessionProvider>
          <StorageContext
            value={{ state: { status: 'ready' }, retry: vi.fn() }}
          >
            <PlannerPage />
          </StorageContext>
        </PlannerSessionProvider>
      </NavigationPreferencesProvider>
    </MemoryRouter>,
  );
}
it('keeps appointments readable when routines fail, with pending task counts distinct from zero', async () => {
  vi.mocked(readHabitData).mockRejectedValue(
    new PersistenceError(
      'Synthetic routine read failure',
      new Error('Synthetic cause'),
    ),
  );
  vi.mocked(readPlanningData).mockReturnValue(new Promise(() => {}));
  renderMonth();
  expect(
    await screen.findByRole('link', { name: event.title }, { timeout: 5000 }),
  ).toBeInTheDocument();
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Synthetic routine read failure',
  );
  expect(screen.queryByText('No appointments.')).not.toBeInTheDocument();
  const button = screen.getByRole('button', {
    name: /^Monday,?\s+19\s+October\s+2026$/,
  });
  expect(button).toHaveAttribute(
    'aria-description',
    expect.stringContaining('1 appointment, Task count unavailable'),
  );
  expect(readCalendarEvents).toHaveBeenCalledWith(
    expect.anything(),
    '2026-09-27T22:00:00.000Z',
    '2026-11-01T23:00:00.000Z',
  );
});
it('clears the previous period while loading, handles failure without fake empty days and retries', async () => {
  let reject: (reason: unknown) => void = () => {
    throw new Error('Not initialized');
  };
  const pending = new Promise<never>((_, fail) => {
    reject = fail;
  });
  vi.mocked(readCalendarEvents)
    .mockResolvedValueOnce([event])
    .mockReturnValueOnce(pending)
    .mockResolvedValue([]);
  renderMonth();
  expect(
    await screen.findByRole('link', { name: event.title }, { timeout: 5000 }),
  ).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Next month' }));
  await waitFor(() => expect(readCalendarEvents).toHaveBeenCalledTimes(2));
  expect(
    screen.queryByRole('link', { name: event.title }),
  ).not.toBeInTheDocument();
  expect(screen.getByText('Loading appointments…')).toBeInTheDocument();
  expect(screen.queryByText('No appointments.')).not.toBeInTheDocument();
  reject(
    new PersistenceError(
      'Synthetic calendar failure',
      new Error('Synthetic cause'),
    ),
  );
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Synthetic calendar failure',
  );
  expect(screen.queryByText('No appointments.')).not.toBeInTheDocument();
  await userEvent.click(
    screen.getByRole('button', { name: 'Try loading appointments again' }),
  );
  expect(await screen.findByText('No appointments.')).toBeInTheDocument();
});
