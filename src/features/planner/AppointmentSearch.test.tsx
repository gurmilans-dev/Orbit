import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { readSearchableCalendarEvents } from '../../db/repositories/calendar-events';
import { calendarEventSchema } from '../../types/domain';
import { AppointmentSearch } from './AppointmentSearch';
vi.mock('../../db/repositories/calendar-events', () => ({
  readSearchableCalendarEvents: vi.fn(),
  deleteCalendarEvent: vi.fn(),
}));
const event = calendarEventSchema.parse({
  id: crypto.randomUUID(),
  title: 'Synthetic Caffè',
  description: 'Meeting notes',
  startsAt: '2028-01-01T08:00:00.000Z',
  endsAt: '2028-01-01T09:00:00.000Z',
  timeZone: 'Europe/Rome',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
});
beforeEach(() => {
  localStorage.setItem('orbit.language', 'en');
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  vi.mocked(readSearchableCalendarEvents)
    .mockReset()
    .mockResolvedValue([event]);
});
afterEach(() => vi.unstubAllGlobals());
function mount(key = 'guest', zone = 'Europe/Rome') {
  return (
    <MemoryRouter>
      <AppointmentSearch
        key={key}
        zone={zone}
        onClose={vi.fn()}
        onEdit={vi.fn()}
        onFeedback={vi.fn()}
        onShowInPlanner={vi.fn()}
      />
    </MemoryRouter>
  );
}
it('reads only for a nonempty search, reuses the collection while typing, and clears stale results immediately', async () => {
  render(mount());
  const input = screen.getByRole('searchbox');
  expect(input).toHaveFocus();
  expect(readSearchableCalendarEvents).not.toHaveBeenCalled();
  await userEvent.type(input, 'caffe');
  expect(
    await screen.findByRole('link', { name: event.title }),
  ).toBeInTheDocument();
  await userEvent.type(input, ' meeting');
  expect(
    await screen.findByRole('link', { name: event.title }),
  ).toBeInTheDocument();
  expect(readSearchableCalendarEvents).toHaveBeenCalledTimes(1);
  await userEvent.clear(input);
  expect(
    screen.queryByRole('link', { name: event.title }),
  ).not.toBeInTheDocument();
  expect(
    screen.getByText('Search in appointment titles, notes or locations.'),
  ).toBeInTheDocument();
});
it('keeps read errors distinct from no matches and retries without losing the query', async () => {
  vi.mocked(readSearchableCalendarEvents)
    .mockRejectedValueOnce(new Error('Synthetic read failure'))
    .mockResolvedValue([event]);
  render(mount());
  await userEvent.type(screen.getByRole('searchbox'), 'caffe');
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'could not be loaded',
  );
  expect(
    screen.queryByText(/No matching appointments/),
  ).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(
    await screen.findByRole('link', { name: event.title }),
  ).toBeInTheDocument();
  expect(screen.getByRole('searchbox')).toHaveValue('caffe');
});
it('limits 5000 matches to 50 rendered rows, expands by 50 and resets on a filter change', async () => {
  vi.mocked(readSearchableCalendarEvents).mockResolvedValue(
    Array.from({ length: 5000 }, (_, i) => ({
      ...event,
      id: crypto.randomUUID(),
      title: `${event.title} ${i}`,
    })),
  );
  render(mount());
  const search = within(screen.getByRole('search'));
  fireEvent.change(search.getByRole('searchbox'), {
    target: { value: 'caffe' },
  });
  expect(
    await screen.findByText('5000 matching appointments'),
  ).toBeInTheDocument();
  const results = screen.getByRole('list');
  expect(results.children).toHaveLength(50);
  await userEvent.click(screen.getByText('Show more', { selector: 'button' }));
  expect(results.children).toHaveLength(100);
  await userEvent.click(search.getByRole('button', { name: 'Past' }));
  expect(screen.queryByRole('list')).not.toBeInTheDocument();
  await userEvent.click(search.getByRole('button', { name: 'All' }));
  expect(screen.getByRole('list').children).toHaveLength(50);
});
it('ignores an old read after the active workspace is replaced', async () => {
  let resolveOld: (events: (typeof event)[]) => void = () => {};
  vi.mocked(readSearchableCalendarEvents).mockReturnValueOnce(
    new Promise((resolve) => {
      resolveOld = resolve;
    }),
  );
  const view = render(mount());
  await userEvent.type(screen.getByRole('searchbox'), 'caffe');
  await waitFor(() =>
    expect(readSearchableCalendarEvents).toHaveBeenCalledTimes(1),
  );
  view.rerender(mount('other-account'));
  resolveOld([event]);
  expect(screen.getByRole('searchbox')).toHaveValue('');
  expect(
    screen.queryByRole('link', { name: event.title }),
  ).not.toBeInTheDocument();
});

it('keeps UTC boundary records readable without navigating to an unsupported local calendar day', async () => {
  vi.mocked(readSearchableCalendarEvents).mockResolvedValue([
    {
      ...event,
      title: 'Synthetic boundary appointment',
      startsAt: '0001-01-01T00:00:00.000Z',
      endsAt: '0001-01-01T01:00:00.000Z',
    },
  ]);
  render(mount('boundary', 'America/New_York'));
  await userEvent.type(screen.getByRole('searchbox'), 'boundary');
  expect(
    await screen.findByRole('link', { name: 'Synthetic boundary appointment' }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole('button', { name: 'Show in planner' }),
  ).toBeDisabled();
});
