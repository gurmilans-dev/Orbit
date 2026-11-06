import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router';
import { readCalendarEvents } from '../../db/repositories/calendar-events';
import { PersistenceError } from '../../db/storage-errors';
import { DayAppointments } from './DayAppointments';

vi.mock('../../db/repositories/calendar-events', () => ({
  readCalendarEvents: vi.fn(),
}));

it('distinguishes loading and read failure from an empty day and offers a working retry', async () => {
  let rejectRead: (reason: unknown) => void = () => {
    throw new Error('Query not started');
  };
  const pending = new Promise<never>((_resolve, reject) => {
    rejectRead = reject;
  });
  vi.mocked(readCalendarEvents)
    .mockReturnValueOnce(pending)
    .mockResolvedValue([]);
  render(
    <MemoryRouter>
      <DayAppointments date="2026-10-19" />
    </MemoryRouter>,
  );
  expect(screen.getByRole('status')).toHaveTextContent('Loading appointments');
  await waitFor(() => expect(readCalendarEvents).toHaveBeenCalled());
  rejectRead(
    new PersistenceError(
      'Synthetic read failure. Please retry.',
      new Error('Synthetic cause'),
    ),
  );
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Synthetic read failure',
  );
  expect(
    screen.queryByText('No appointments for this day.'),
  ).not.toBeInTheDocument();
  await userEvent.click(
    screen.getByRole('button', { name: 'Try loading appointments again' }),
  );
  expect(
    await screen.findByText('No appointments for this day.'),
  ).toBeInTheDocument();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});
